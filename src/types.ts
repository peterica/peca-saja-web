export type Round = 1 | 2;
export type StudyStatus = "done" | "mastered";

export interface SajaItem {
  id: number;
  code: string;
  pack: 1 | 2 | 3 | 4 | 5;
  packName: string;
  title: string;
  hanja: string;
  summary: string;
  story: string[];
  hanjaChars: { char: string; hun: string; eum: string }[];
  meaningParts: { hanja: string; reading: string; meaning: string }[];
  tableQuestion: string;
  tableMission: string;
  youtubeId: string;
  youtubeUrl: string;
  durationSec?: number;
  relatedSajaIds?: number[];
  relatedProverb?: string;
  quiz: {
    situation: string;
    choices: string[];
    answer: string;
    hintInitial: string;
  };
}

export interface Completion {
  status: StudyStatus;
  updatedAt: string;
}
export interface Profile {
  id: string;
  nickname: string;
  avatar: string;
  level: number;
  completed: Record<number, Partial<Record<Round, Completion>>>;
  favorites: number[];
  wrongIds: number[];
  dailyLog: Record<string, number[]>;
  stars: number;
}
export interface AppState {
  version: 1;
  activeProfileId: string;
  profiles: Profile[];
  pin: string | null;
}
