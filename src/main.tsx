import React from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { items, byId, packNames } from "./data";
import {
  activeProfile,
  currentRound,
  editProfile,
  exportBackup,
  importBackup,
  markCorrect,
  markWrong,
  nextItem,
  recordStudy,
  resetProfile,
  roundCount,
  selectProfile,
  setPin,
  streakCount,
  todayKey,
  toggleFavorite,
  useAppState,
} from "./state";
import type { Profile, SajaItem } from "./types";
import "./style.css";

function Shell({ children }: { children: React.ReactNode }) {
  const state = useAppState();
  const profile = activeProfile(state);
  return (
    <div className="app-shell">
      <header className="site-header">
        <Link to="/" className="brand">
          🌳 패카스쿨 <small>사자성어</small>
        </Link>
        <div className="header-actions">
          <span className="badge">🔥 {streakCount(profile)}일 연속</span>
          <label className="profile-picker">
            <span className="sr-only">학습 프로필</span>
            <select
              value={state.activeProfileId}
              onChange={(e) => selectProfile(e.target.value)}
            >
              {state.profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.avatar} {p.nickname}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>
      <main>{children}</main>
      <nav className="bottom-nav" aria-label="주 메뉴">
        <NavLink to="/" end>
          🏠<span>오늘</span>
        </NavLink>
        <NavLink to="/packs">
          📚<span>도감</span>
        </NavLink>
        <NavLink to="/quiz">
          ⭐<span>퀴즈</span>
        </NavLink>
        <NavLink to="/wrong">
          📝<span>오답</span>
        </NavLink>
        <NavLink to="/parent">
          ⚙️<span>부모</span>
        </NavLink>
      </nav>
    </div>
  );
}

function Progress({ profile }: { profile: Profile }) {
  const round = currentRound(profile);
  const count = roundCount(profile, round);
  return (
    <div className="progress-block">
      <div className="row between">
        <strong>{round}회독</strong>
        <span>{count} / 60</span>
      </div>
      <div className="progress-track">
        <div style={{ width: `${(count / 60) * 100}%` }} />
      </div>
    </div>
  );
}

function Home() {
  const state = useAppState();
  const profile = activeProfile(state);
  const item = nextItem(profile);
  const todayStudied = (profile.dailyLog[todayKey()] ?? []).length > 0;
  return (
    <div className="page home-page">
      <div className="eyebrow">오늘의 배움</div>
      <h1>
        {profile.avatar} {profile.nickname}, 오늘도 한 걸음!
      </h1>
      <p className="lead">
        영상 보고, 이야기 읽고, 저녁 식탁에서 한마디 해 봐요.
      </p>
      {item ? (
        <section className="hero-card">
          <span className="pill">
            #{item.code} · {item.packName}
          </span>
          {todayStudied && <span className="pill soft">오늘 학습 완료 🎉</span>}
          <h2>{item.title}</h2>
          <div className="hero-hanja hanja">{item.hanja}</div>
          <p>{item.summary}</p>
          <Link className="button primary" to={`/study/${item.id}`}>
            학습 시작 →
          </Link>
        </section>
      ) : (
        <section className="hero-card">
          <h2>60편을 모두 배웠어요! 🎉</h2>
          <p>도감에서 다시 보고, 퀴즈로 실력을 확인해 보세요.</p>
          <Link className="button primary" to="/packs">
            도감 보기
          </Link>
        </section>
      )}
      <Progress profile={profile} />
      <div className="quick-links">
        <Link to="/packs">📚 60편 도감</Link>
        <Link to="/quiz">⭐ 복습 퀴즈</Link>
        <Link to="/wrong">📝 오답 노트</Link>
        <Link to="/parent">⚙️ 부모 모드</Link>
      </div>
    </div>
  );
}

function HanjaGrid({ item }: { item: SajaItem }) {
  const [selected, setSelected] = React.useState<number | null>(null);
  return (
    <>
      <div
        className={`hanja-grid ${item.hanjaChars.length === 6 ? "six" : ""}`}
      >
        {item.hanjaChars.map((part, index) => (
          <button
            className={`hanja-tile ${selected === index ? "selected" : ""}`}
            key={index}
            onClick={() => setSelected(selected === index ? null : index)}
            aria-pressed={selected === index}
          >
            <strong className="hanja">{part.char}</strong>
            <span>
              {part.hun} {part.eum}
            </span>
          </button>
        ))}
      </div>
      <p className="tile-hint">한자를 누르면 훈음이 강조돼요.</p>
    </>
  );
}

function Study() {
  const { id } = useParams();
  const item = byId(Number(id));
  const [step, setStep] = React.useState(0);
  const [finished, setFinished] = React.useState(false);
  const touchStart = React.useRef<number | null>(null);
  React.useEffect(() => {
    setStep(0);
    setFinished(false);
  }, [id]);
  if (!item)
    return (
      <div className="page">
        <h1>성어를 찾지 못했어요.</h1>
        <Link to="/packs">도감으로</Link>
      </div>
    );
  const labels = [
    "영상 보기",
    "이야기 읽기",
    "한자 훈음",
    "뜻 합치기",
    "식탁 미션",
  ];
  const finish = (status: "done" | "mastered") => {
    recordStudy(item.id, status);
    setFinished(true);
  };
  const content = [
    <div className="video-frame">
      <iframe
        title={`${item.title} 영상`}
        src={`https://www.youtube-nocookie.com/embed/${item.youtubeId}`}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        loading="lazy"
      />
      <a href={item.youtubeUrl} target="_blank" rel="noopener noreferrer">
        유튜브에서 보기 ↗
      </a>
    </div>,
    <div className="story-copy">
      {item.story.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      <blockquote>{item.summary}</blockquote>
    </div>,
    <HanjaGrid item={item} />,
    <div className="meaning-card">
      <div className="meaning-parts">
        {item.meaningParts.map((part, i) => (
          <div key={i}>
            <b className="hanja">{part.hanja}</b>
            <span>{part.reading}</span>
            <p>{part.meaning}</p>
          </div>
        ))}
      </div>
      <div className="meaning-result">{item.summary}</div>
      {item.relatedSajaIds?.map((relatedId) => {
        const related = byId(relatedId);
        return (
          related && (
            <Link
              className="related-chip"
              key={relatedId}
              to={`/study/${relatedId}`}
            >
              ↔ #{related.code} {related.title}
            </Link>
          )
        );
      })}
      {item.relatedProverb && (
        <span className="related-chip">↔ {item.relatedProverb}</span>
      )}
    </div>,
    <div className="mission-card">
      <h3>오늘의 질문</h3>
      <p>{item.tableQuestion}</p>
      <h3>식탁 미션</h3>
      <p>{item.tableMission}</p>
      {!finished ? (
        <div className="action-stack">
          <button className="button primary" onClick={() => finish("done")}>
            ⭐ 오늘 배웠어요!
          </button>
          <button
            className="button secondary"
            onClick={() => finish("mastered")}
          >
            이미 알아요 (건너뛰기)
          </button>
        </div>
      ) : (
        <div className="success">
          <strong>⭐ 잘했어요!</strong>
          <p>오늘의 학습을 기록했어요.</p>
          <Link className="button primary" to="/">
            다음 추천 보기 →
          </Link>
        </div>
      )}
    </div>,
  ];
  return (
    <div
      className="page study-page"
      onTouchStart={(e) => {
        touchStart.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStart.current === null) return;
        const delta = e.changedTouches[0].clientX - touchStart.current;
        if (Math.abs(delta) > 70)
          setStep((s) => Math.min(4, Math.max(0, s + (delta < 0 ? 1 : -1))));
        touchStart.current = null;
      }}
    >
      <Link className="back-link" to="/packs">
        ← 도감
      </Link>
      <div className="eyebrow">
        #{item.code} · {item.packName}
      </div>
      <h1>
        {item.title} <small className="hanja">{item.hanja}</small>
      </h1>
      <div className="step-dots" aria-label="학습 단계">
        {labels.map((label, index) => (
          <button
            key={label}
            className={step === index ? "active" : ""}
            onClick={() => setStep(index)}
            aria-label={`${index + 1}단계 ${label}`}
            aria-current={step === index ? "step" : undefined}
          />
        ))}
      </div>
      <section className="study-card">
        <span className="step-label">{step + 1} / 5</span>
        <h2>{labels[step]}</h2>
        {content[step]}
      </section>
      <div className="study-controls">
        <button
          className="button secondary"
          disabled={step === 0}
          onClick={() => setStep((s) => s - 1)}
        >
          ← 이전
        </button>
        <button
          className="button primary"
          disabled={step === 4}
          onClick={() => setStep((s) => s + 1)}
        >
          다음 →
        </button>
      </div>
    </div>
  );
}

function Packs() {
  const profile = activeProfile(useAppState());
  const [pack, setPack] = React.useState(0);
  const [filter, setFilter] = React.useState("전체");
  const [query, setQuery] = React.useState("");
  const filtered = items.filter((item) => {
    if (pack && item.pack !== pack) return false;
    if (
      query &&
      !`${item.title} ${item.hanja} ${item.summary}`
        .toLowerCase()
        .includes(query.toLowerCase())
    )
      return false;
    const first = profile.completed[item.id]?.[1];
    const second = profile.completed[item.id]?.[2];
    if (filter === "미학습") return !first;
    if (filter === "완료") return first?.status === "done" || !!second;
    if (filter === "이미 알아요")
      return first?.status === "mastered" || second?.status === "mastered";
    if (filter === "즐겨찾기") return profile.favorites.includes(item.id);
    return true;
  });
  return (
    <div className="page">
      <div className="eyebrow">다섯 가지 이야기 꾸러미</div>
      <h1>60편 도감</h1>
      <div className="tabs" role="tablist" aria-label="팩 선택">
        {["전체", ...packNames].map((name, i) => (
          <button
            role="tab"
            aria-selected={pack === i}
            className={pack === i ? "selected" : ""}
            key={name}
            onClick={() => setPack(i)}
          >
            {i ? `${i} ${name} (12)` : "전체 (60)"}
          </button>
        ))}
      </div>
      <label className="search-label">
        <span className="sr-only">성어 검색</span>
        <input
          type="search"
          placeholder="제목, 한자, 뜻 검색"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="filters" aria-label="학습 상태 필터">
        {["전체", "미학습", "완료", "이미 알아요", "즐겨찾기"].map((name) => (
          <button
            className={filter === name ? "selected" : ""}
            key={name}
            onClick={() => setFilter(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <p className="result-count">{filtered.length}편</p>
      <div className="item-grid">
        {filtered.map((item) => {
          const first = profile.completed[item.id]?.[1],
            second = profile.completed[item.id]?.[2];
          return (
            <article className="item-card" key={item.id}>
              <div className="row between">
                <span className="pill">
                  #{item.code} · {item.packName}
                </span>
                <button
                  className="favorite"
                  onClick={() => toggleFavorite(item.id)}
                  aria-label={`${item.title} 즐겨찾기 ${profile.favorites.includes(item.id) ? "해제" : "추가"}`}
                  aria-pressed={profile.favorites.includes(item.id)}
                >
                  {profile.favorites.includes(item.id) ? "★" : "☆"}
                </button>
              </div>
              <Link to={`/study/${item.id}`}>
                <h2>{item.title}</h2>
                <div className="hanja">{item.hanja}</div>
                <p>{item.summary}</p>
                <span className="status">
                  {second
                    ? "2회독 완료"
                    : first?.status === "mastered"
                      ? "이미 알아요"
                      : first
                        ? "1회독 완료"
                        : "미학습"}
                </span>
              </Link>
            </article>
          );
        })}
      </div>
      {!filtered.length && <p className="empty">조건에 맞는 성어가 없어요.</p>}
    </div>
  );
}

type QuizMode = "situation" | "matching";
function Quiz() {
  const state = useAppState();
  const profile = activeProfile(state);
  const [params] = useSearchParams();
  const retryId = Number(params.get("retry"));
  const [mode, setMode] = React.useState<QuizMode>("situation");
  const [session, setSession] = React.useState<SajaItem[] | null>(null);
  const [index, setIndex] = React.useState(0);
  const [answer, setAnswer] = React.useState<string | null>(null);
  const [showHint, setShowHint] = React.useState(false);
  const [score, setScore] = React.useState(0);
  const [usedFallback, setUsedFallback] = React.useState(false);
  const start = (chosenMode: QuizMode) => {
    const completed = items.filter((item) => profile.completed[item.id]?.[1]);
    const pool = [...completed.sort(() => Math.random() - 0.5)];
    setUsedFallback(completed.length < 3);
    for (const item of [...items].sort(() => Math.random() - 0.5))
      if (pool.length < 5 && !pool.some((p) => p.id === item.id))
        pool.push(item);
    const selected = byId(retryId);
    if (selected) pool.unshift(selected);
    setSession(
      [...new Map(pool.map((item) => [item.id, item])).values()].slice(0, 5),
    );
    setMode(chosenMode);
    setIndex(0);
    setAnswer(null);
    setShowHint(false);
    setScore(0);
  };
  if (!session)
    return (
      <div className="page">
        <div className="eyebrow">짧고 재미있는 복습</div>
        <h1>복습 퀴즈</h1>
        <p className="lead">
          한 번에 5문제. 배운 성어가 부족하면 도감 전체에서 함께 나와요.
        </p>
        <div className="mode-grid">
          <button className="mode-card" onClick={() => start("situation")}>
            <strong>🎭 상황 → 사자성어</strong>
            <span>이야기를 읽고 알맞은 성어를 골라요.</span>
          </button>
          <button className="mode-card" onClick={() => start("matching")}>
            <strong>🀄 한자·뜻 짝짓기</strong>
            <span>한자를 보고 알맞은 뜻을 골라요.</span>
          </button>
        </div>
      </div>
    );
  if (index >= session.length)
    return (
      <div className="page">
        <section className="quiz-finish">
          <div className="giant-star">⭐</div>
          <h1>퀴즈 완료!</h1>
          <p>
            {session.length}문제 중 {score}문제 정답
          </p>
          <p>오늘의 저녁 식탁에서 써먹어 보기!</p>
          <div className="action-stack">
            <button className="button primary" onClick={() => start(mode)}>
              다시 풀기
            </button>
            <Link className="button secondary" to="/wrong">
              오답 노트 보기
            </Link>
          </div>
        </section>
      </div>
    );
  const item = session[index];
  const isCorrect = answer === item.title;
  const options = item.quiz.choices.map((title) =>
    mode === "situation"
      ? { value: title, label: title }
      : {
          value: title,
          label: items.find((x) => x.title === title)?.summary ?? title,
        },
  );
  const choose = (value: string) => {
    if (answer) return;
    setAnswer(value);
    if (value === item.title) {
      markCorrect(item.id);
      setScore((s) => s + 1);
    } else markWrong(item.id);
  };
  return (
    <div className="page">
      <div className="eyebrow">
        {mode === "situation" ? "상황 → 사자성어" : "한자·뜻 짝짓기"}
      </div>
      <h1>복습 퀴즈</h1>
      {usedFallback && (
        <p className="notice">
          완료한 성어가 부족해 도감 전체에서 문제를 가져왔어요.
        </p>
      )}
      <div className="progress-block">
        {index + 1} / {session.length}
        <div className="progress-track">
          <div style={{ width: `${(index / session.length) * 100}%` }} />
        </div>
      </div>
      <section className="quiz-card">
        <h2>
          {mode === "situation" ? (
            item.quiz.situation
          ) : (
            <>
              <span className="hanja quiz-hanja">{item.hanja}</span>
              <br />이 한자의 뜻은?
            </>
          )}
        </h2>
        <button className="hint-button" onClick={() => setShowHint(true)}>
          💡 초성 힌트
        </button>
        {showHint && <span className="hint">{item.quiz.hintInitial}</span>}
        <div className="choices">
          {options.map((option) => (
            <button
              key={option.value}
              className={
                answer
                  ? option.value === item.title
                    ? "correct"
                    : option.value === answer
                      ? "incorrect"
                      : ""
                  : ""
              }
              onClick={() => choose(option.value)}
              disabled={!!answer}
            >
              {option.label}
            </button>
          ))}
        </div>
        {answer && (
          <div className={`feedback ${isCorrect ? "good" : ""}`}>
            <strong>
              {isCorrect
                ? "⭐ 정답이에요! 별 +1"
                : `아쉬워요. 정답은 ${item.title}!`}
            </strong>
            {!isCorrect && (
              <Link to={`/study/${item.id}`}>스토리 카드로 복습하기 →</Link>
            )}
            <button
              className="button primary"
              onClick={() => {
                setIndex((i) => i + 1);
                setAnswer(null);
                setShowHint(false);
              }}
            >
              다음 문제 →
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function Wrong() {
  const profile = activeProfile(useAppState());
  const wrong = profile.wrongIds
    .map(byId)
    .filter((item): item is SajaItem => !!item);
  return (
    <div className="page">
      <div className="eyebrow">틀린 문제 다시 보기</div>
      <h1>오답 노트</h1>
      <p className="lead">퀴즈에서 맞히면 오답 목록에서 자동으로 빠져요.</p>
      {wrong.length ? (
        <div className="item-grid">
          {wrong.map((item) => (
            <article className="item-card" key={item.id}>
              <span className="pill">#{item.code}</span>
              <h2>{item.title}</h2>
              <div className="hanja">{item.hanja}</div>
              <p>{item.summary}</p>
              <div className="row gap">
                <Link className="button secondary" to={`/study/${item.id}`}>
                  다시 배우기
                </Link>
                <Link className="button primary" to={`/quiz?retry=${item.id}`}>
                  재도전
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty">
          아직 오답이 없어요. 퀴즈를 풀어 볼까요?{" "}
          <Link to="/quiz">퀴즈 시작 →</Link>
        </div>
      )}
    </div>
  );
}

function Parent() {
  const state = useAppState();
  const [unlocked, setUnlocked] = React.useState(false);
  const [pinInput, setPinInput] = React.useState("");
  const [error, setError] = React.useState("");
  const [newPin, setNewPin] = React.useState("");
  const fileInput = React.useRef<HTMLInputElement>(null);
  const unlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput)) {
      setError("숫자 4자리를 입력해 주세요.");
      return;
    }
    if (!state.pin) {
      setPin(pinInput);
      setUnlocked(true);
    } else if (pinInput === state.pin) setUnlocked(true);
    else setError("PIN이 맞지 않아요.");
  };
  const backup = () => {
    const blob = new Blob([exportBackup()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `peca-saja-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const restore = async (file?: File) => {
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (
        !window.confirm(
          "현재 이 기기의 학습 기록을 백업 파일의 기록으로 바꿀까요?",
        )
      )
        return;
      importBackup(parsed);
      setUnlocked(false);
      setPinInput("");
      setError("복원했어요. PIN으로 다시 들어가 주세요.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "파일을 읽지 못했어요.");
    }
  };
  if (!unlocked)
    return (
      <div className="page parent-page">
        <div className="eyebrow">보호자 전용</div>
        <h1>부모 모드</h1>
        <form className="pin-card" onSubmit={unlock}>
          <p>
            {state.pin
              ? "설정한 PIN을 입력해 주세요."
              : "처음 사용할 4자리 PIN을 설정해 주세요."}
          </p>
          <label>
            4자리 PIN
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength={4}
              autoComplete="off"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4));
                setError("");
              }}
            />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="button primary">
            {state.pin ? "잠금 풀기" : "PIN 설정하기"}
          </button>
        </form>
      </div>
    );
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    return {
      key: todayKey(d),
      label: ["일", "월", "화", "수", "목", "금", "토"][d.getDay()],
    };
  });
  const recent = state.profiles
    .flatMap((profile) =>
      Object.entries(profile.completed).flatMap(([id, rounds]) =>
        Object.values(rounds)
          .filter(Boolean)
          .map((record) => ({
            profile,
            item: byId(Number(id)),
            date: record!.updatedAt,
          })),
      ),
    )
    .filter((row) => row.item)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 12);
  return (
    <div className="page parent-page">
      <div className="eyebrow">보호자 전용</div>
      <div className="row between">
        <h1>부모 모드</h1>
        <button className="text-button" onClick={() => setUnlocked(false)}>
          잠그기
        </button>
      </div>
      <h2>학습 현황</h2>
      <div className="parent-grid">
        {state.profiles.map((profile) => (
          <section className="panel" key={profile.id}>
            <h3>
              {profile.avatar} {profile.nickname}
            </h3>
            <p>
              1회독 {roundCount(profile, 1)} / 60 · 2회독{" "}
              {roundCount(profile, 2)} / 60
            </p>
            <p>
              🔥 {streakCount(profile)}일 연속 · ⭐ {profile.stars}개
            </p>
            <div className="week-dots" aria-label="최근 7일 학습">
              {days.map((day) => (
                <div key={day.key} title={day.key}>
                  <span
                    className={
                      profile.dailyLog[day.key]?.length ? "active" : ""
                    }
                  />
                  {day.label}
                </div>
              ))}
            </div>
            <ProfileEditor profile={profile} />
            <button
              className="danger-button"
              onClick={() => {
                if (
                  window.confirm(
                    `${profile.nickname}의 학습 기록을 초기화할까요?`,
                  )
                )
                  if (
                    window.confirm(
                      "이 작업은 되돌릴 수 없어요. 정말 초기화할까요?",
                    )
                  )
                    resetProfile(profile.id);
              }}
            >
              학습 기록 초기화
            </button>
          </section>
        ))}
      </div>
      <section className="panel">
        <h2>최근 저녁 식탁 질문</h2>
        {recent.length ? (
          <ul className="question-list">
            {recent.map((row, i) => (
              <li key={`${row.profile.id}-${row.item!.id}-${i}`}>
                <small>
                  {row.profile.nickname} · {row.date.slice(0, 10)}
                </small>
                <strong>{row.item!.title}</strong>
                <span>{row.item!.tableQuestion}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>아직 완료한 학습이 없어요.</p>
        )}
      </section>
      <section className="panel">
        <h2>PIN 변경</h2>
        <div className="row gap">
          <input
            aria-label="새 PIN"
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4}"
            maxLength={4}
            placeholder="새 PIN 4자리"
            value={newPin}
            onChange={(e) =>
              setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))
            }
          />
          <button
            className="button secondary"
            onClick={() => {
              try {
                setPin(newPin);
                setNewPin("");
                setError("PIN을 변경했어요.");
              } catch (err) {
                setError(err instanceof Error ? err.message : "오류가 났어요.");
              }
            }}
          >
            변경
          </button>
        </div>
        {error && <p role="status">{error}</p>}
      </section>
      <section className="panel">
        <h2>데이터 백업·복원</h2>
        <p>
          이 기기의 프로필과 학습 기록을 JSON 파일로 옮길 수 있어요. 백업
          파일에는 PIN도 포함돼요.
        </p>
        <div className="row gap">
          <button className="button secondary" onClick={backup}>
            JSON 내보내기
          </button>
          <button
            className="button secondary"
            onClick={() => fileInput.current?.click()}
          >
            JSON 가져오기
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              void restore(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      </section>
    </div>
  );
}

function ProfileEditor({ profile }: { profile: Profile }) {
  const [nickname, setNickname] = React.useState(profile.nickname);
  const [avatar, setAvatar] = React.useState(profile.avatar);
  const [level, setLevel] = React.useState(profile.level);
  React.useEffect(() => {
    setNickname(profile.nickname);
    setAvatar(profile.avatar);
    setLevel(profile.level);
  }, [profile.nickname, profile.avatar, profile.level]);
  return (
    <form
      className="profile-edit"
      onSubmit={(e) => {
        e.preventDefault();
        editProfile(profile.id, {
          nickname: nickname.trim().slice(0, 16) || profile.nickname,
          avatar,
          level,
        });
      }}
    >
      <label>
        별명
        <input
          value={nickname}
          maxLength={16}
          onChange={(e) => setNickname(e.target.value)}
        />
      </label>
      <label>
        아바타
        <select value={avatar} onChange={(e) => setAvatar(e.target.value)}>
          {["🌱", "🌿", "🍎", "🌻", "🦊", "🐳", "⭐"].map((icon) => (
            <option key={icon}>{icon}</option>
          ))}
        </select>
      </label>
      <label>
        레벨
        <select
          value={level}
          onChange={(e) => setLevel(Number(e.target.value))}
        >
          {[1, 2, 3].map((n) => (
            <option key={n} value={n}>
              Lv.{n}
            </option>
          ))}
        </select>
      </label>
      <button className="button secondary">저장</button>
    </form>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <Shell>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/study/:id" element={<Study />} />
          <Route path="/packs" element={<Packs />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/wrong" element={<Wrong />} />
          <Route path="/parent" element={<Parent />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </Shell>
    </HashRouter>
  </React.StrictMode>,
);
