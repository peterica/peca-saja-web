import { useSyncExternalStore } from "react";
import { items } from "./data";
import type { AppState, Profile, Round, StudyStatus } from "./types";

const KEY = "peca_saja_state_v1";
const backupVersion = 1;
const listeners = new Set<() => void>();
const emptyProfile = (
  id: string,
  nickname: string,
  avatar: string,
  level: number,
): Profile => ({
  id,
  nickname,
  avatar,
  level,
  completed: {},
  favorites: [],
  wrongIds: [],
  dailyLog: {},
  stars: 0,
});
export const defaultState = (): AppState => ({
  version: 1,
  activeProfileId: "sprout",
  pin: null,
  profiles: [
    emptyProfile("sprout", "새싹", "🌱", 1),
    emptyProfile("stem", "줄기", "🌿", 2),
    emptyProfile("fruit", "열매", "🍎", 3),
  ],
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validState(value: unknown): value is AppState {
  if (
    !isRecord(value) ||
    value.version !== backupVersion ||
    !Array.isArray(value.profiles) ||
    value.profiles.length !== 3
  )
    return false;
  if (
    value.pin !== null &&
    !(typeof value.pin === "string" && /^\d{4}$/.test(value.pin))
  )
    return false;
  if (typeof value.activeProfileId !== "string") return false;
  const validId = (id: unknown) =>
    Number.isInteger(id) && Number(id) >= 1 && Number(id) <= 60;
  if (
    !value.profiles.every((p) => {
      if (
        !isRecord(p) ||
        typeof p.id !== "string" ||
        typeof p.nickname !== "string" ||
        typeof p.avatar !== "string" ||
        !Number.isInteger(p.level) ||
        !isRecord(p.completed) ||
        !Array.isArray(p.favorites) ||
        !Array.isArray(p.wrongIds) ||
        !isRecord(p.dailyLog) ||
        !Number.isFinite(p.stars)
      )
        return false;
      if (!p.favorites.every(validId) || !p.wrongIds.every(validId))
        return false;
      if (
        !Object.entries(p.dailyLog).every(
          ([day, ids]) =>
            /^\d{4}-\d{2}-\d{2}$/.test(day) &&
            Array.isArray(ids) &&
            ids.every(validId),
        )
      )
        return false;
      return Object.entries(p.completed).every(([id, rounds]) => {
        if (!validId(Number(id)) || !isRecord(rounds)) return false;
        return Object.entries(rounds).every(
          ([round, record]) =>
            (round === "1" || round === "2") &&
            isRecord(record) &&
            (record.status === "done" || record.status === "mastered") &&
            typeof record.updatedAt === "string" &&
            !Number.isNaN(Date.parse(record.updatedAt)),
        );
      });
    })
  )
    return false;
  if (new Set(value.profiles.map((p) => p.id)).size !== 3) return false;
  return value.profiles.some((p) => p.id === value.activeProfileId);
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (validState(parsed)) return parsed;
    }
  } catch {
    /* Storage can be blocked. Keep the app usable in memory. */
  }
  return defaultState();
}

let current = loadState();
function emit(next: AppState) {
  current = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* In-memory fallback. */
  }
  listeners.forEach((listener) => listener());
}
// 다른 탭에서 바뀐 기록을 받아 와, 오래된 상태로 덮어쓰지 않게 한다.
window.addEventListener("storage", (event) => {
  if (event.key !== KEY && event.key !== null) return;
  current = loadState();
  listeners.forEach((listener) => listener());
});
export const getState = () => current;
export const useAppState = () =>
  useSyncExternalStore(
    (callback) => {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    () => current,
  );
export const activeProfile = (state: AppState) =>
  state.profiles.find((p) => p.id === state.activeProfileId) ??
  state.profiles[0];
function updateProfile(id: string, updater: (profile: Profile) => Profile) {
  emit({
    ...current,
    profiles: current.profiles.map((p) => (p.id === id ? updater(p) : p)),
  });
}
export const selectProfile = (id: string) => {
  if (current.profiles.some((p) => p.id === id))
    emit({ ...current, activeProfileId: id });
};
export const editProfile = (
  id: string,
  changes: Pick<Profile, "nickname" | "avatar" | "level">,
) => updateProfile(id, (p) => ({ ...p, ...changes }));
export const setPin = (pin: string) => {
  if (!/^\d{4}$/.test(pin)) throw new Error("PIN은 숫자 4자리여야 해요.");
  emit({ ...current, pin });
};
export const resetProfile = (id: string) =>
  updateProfile(id, (p) => ({
    ...emptyProfile(p.id, p.nickname, p.avatar, p.level),
  }));

export const todayKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const currentRound = (profile: Profile): Round =>
  items.every((item) => !!profile.completed[item.id]?.[1]) ? 2 : 1;
export const roundCount = (profile: Profile, round: Round) =>
  items.filter((item) => !!profile.completed[item.id]?.[round]).length;
export const completion = (
  profile: Profile,
  id: number,
  round = currentRound(profile),
) => profile.completed[id]?.[round];
export function nextItem(profile: Profile) {
  const round = currentRound(profile);
  const pending = items.filter((item) => !completion(profile, item.id, round));
  if (!pending.length) return null;
  if (round === 1) return pending[0];
  return (
    pending.find((item) => profile.wrongIds.includes(item.id)) ??
    pending.find(
      (item) => profile.completed[item.id]?.[1]?.status !== "mastered",
    ) ??
    pending[0]
  );
}
export function streakCount(profile: Profile) {
  let date = new Date();
  if (!profile.dailyLog[todayKey(date)]?.length)
    date.setDate(date.getDate() - 1);
  let count = 0;
  while (profile.dailyLog[todayKey(date)]?.length) {
    count++;
    date.setDate(date.getDate() - 1);
  }
  return count;
}
export function recordStudy(id: number, status: StudyStatus) {
  const profile = activeProfile(current);
  const round = currentRound(profile);
  const day = todayKey();
  const star = status === "done" && !profile.completed[id]?.[round];
  updateProfile(profile.id, (p) => ({
    ...p,
    completed: {
      ...p.completed,
      [id]: {
        ...p.completed[id],
        [round]: { status, updatedAt: new Date().toISOString() },
      },
    },
    dailyLog: {
      ...p.dailyLog,
      [day]: [...new Set([...(p.dailyLog[day] ?? []), id])],
    },
    stars: p.stars + (star ? 1 : 0),
  }));
  return {
    star,
    roundUp: round === 1 && currentRound(activeProfile(current)) === 2,
  };
}
export function toggleFavorite(id: number) {
  const profile = activeProfile(current);
  updateProfile(profile.id, (p) => ({
    ...p,
    favorites: p.favorites.includes(id)
      ? p.favorites.filter((x) => x !== id)
      : [...p.favorites, id],
  }));
}
export function markWrong(id: number) {
  const profile = activeProfile(current);
  updateProfile(profile.id, (p) => ({
    ...p,
    wrongIds: [...new Set([...p.wrongIds, id])],
  }));
}
export function markCorrect(id: number) {
  const profile = activeProfile(current);
  updateProfile(profile.id, (p) => ({
    ...p,
    wrongIds: p.wrongIds.filter((x) => x !== id),
    stars: p.stars + 1,
  }));
}
export function parseBackup(text: string): AppState {
  let value: unknown = null;
  try {
    value = JSON.parse(text);
  } catch {
    /* 아래에서 형식 오류로 함께 안내한다. */
  }
  if (!validState(value))
    throw new Error(
      "백업 형식이 올바르지 않아요. 앱에서 내보낸 JSON 파일을 선택해 주세요.",
    );
  const { version, activeProfileId, profiles, pin } = value;
  return { version, activeProfileId, profiles, pin };
}
export const importBackup = (state: AppState) => emit(state);
export function exportBackup() {
  return JSON.stringify(
    { ...current, exportedAt: new Date().toISOString() },
    null,
    2,
  );
}
