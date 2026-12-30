import React from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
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
  parseBackup,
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
import { Icon, Star, StarSticker } from "./icons";
import "./style.css";

function Shell({ children }: { children: React.ReactNode }) {
  const state = useAppState();
  const profile = activeProfile(state);
  const { pathname } = useLocation();
  const studying = pathname.startsWith("/study/");
  const streak = streakCount(profile);
  React.useEffect(() => {
    // 최신 Chrome의 scrollTo는 Promise를 반환하므로 정리 함수로 넘기지 않는다.
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className={`app-shell ${studying ? "studying" : ""}`}>
      <header className="site-header">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Star />
          </span>
          <span>
            패카스쿨 <small>사자성어</small>
          </span>
        </Link>
        <div className="header-actions">
          <span className="badge" aria-label={`${streak}일 연속 학습`}>
            🔥 {streak}일<span className="badge-more"> 연속</span>
          </span>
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
      {!studying && (
        <nav className="bottom-nav" aria-label="주 메뉴">
          <NavLink to="/" end>
            <Icon name="home" />
            <span>오늘</span>
          </NavLink>
          <NavLink to="/packs">
            <Icon name="book" />
            <span>도감</span>
          </NavLink>
          <NavLink to="/quiz">
            <Icon name="quiz" />
            <span>퀴즈</span>
          </NavLink>
          <NavLink to="/wrong">
            <Icon name="note" />
            <span>오답</span>
          </NavLink>
          <NavLink to="/parent">
            <Icon name="parent" />
            <span>부모</span>
          </NavLink>
        </nav>
      )}
    </div>
  );
}

function StickerBoard({ profile }: { profile: Profile }) {
  const round = currentRound(profile);
  const count = roundCount(profile, round);
  const next = nextItem(profile);
  return (
    <section className="board">
      <div className="row between">
        <h2>{round}회독 별 스티커판</h2>
        <strong className="board-count">
          {round}회독 {count} / 60
        </strong>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label={`${round}회독 진행`}
        aria-valuenow={count}
        aria-valuemin={0}
        aria-valuemax={60}
      >
        <div style={{ width: `${(count / 60) * 100}%` }} />
      </div>
      <div className="board-rows" aria-hidden="true">
        {packNames.map((name, pack) => (
          <div className="board-row" key={name}>
            <span>{name}</span>
            {items
              .filter((item) => item.pack === pack + 1)
              .map((item) => (
                <Star
                  key={item.id}
                  className={`${profile.completed[item.id]?.[round]?.status ?? "blank"} ${next?.id === item.id ? "next" : ""}`}
                />
              ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/** 성어나 프로필이 바뀌면 학습·퀴즈 진행 상태를 새로 시작한다. */
function StudyRoute() {
  const { id } = useParams();
  return <Study key={`${useAppState().activeProfileId}-${id}`} />;
}
function QuizRoute() {
  return <Quiz key={useAppState().activeProfileId} />;
}

function Home() {
  const state = useAppState();
  const profile = activeProfile(state);
  const item = nextItem(profile);
  const todayStudied = (profile.dailyLog[todayKey()] ?? []).length > 0;
  return (
    <div className="page home-page">
      <h1>
        {profile.avatar} {profile.nickname}, 오늘도 한 걸음!
      </h1>
      {item ? (
        <section className="hero-card">
          <span className="pill">
            #{item.code} · {item.packName}
          </span>
          {todayStudied && <span className="pill soft">오늘 학습 완료 🎉</span>}
          <h2>{item.title}</h2>
          <div className="hero-hanja hanja" lang="ko-Hani">
            {item.hanja}
          </div>
          <p>{item.summary}</p>
          <Link className="button star-button" to={`/study/${item.id}`}>
            학습 시작 →
          </Link>
        </section>
      ) : (
        <section className="hero-card">
          <h2>60편을 모두 배웠어요! 🎉</h2>
          <p>도감에서 다시 보고, 퀴즈로 실력을 확인해 보세요.</p>
          <Link className="button star-button" to="/packs">
            도감 보기
          </Link>
        </section>
      )}
      <StickerBoard profile={profile} />
      <div className="quick-links">
        <Link to="/packs">
          <Icon name="book" />
          60편 도감
        </Link>
        <Link to="/quiz">
          <Icon name="quiz" />
          복습 퀴즈
        </Link>
        <Link to="/wrong">
          <Icon name="note" />
          오답 노트
        </Link>
        <Link to="/parent">
          <Icon name="parent" />
          부모 모드
        </Link>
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
      <p className="tile-hint">한자를 누르면 크게 보여요.</p>
      {item.id === 57 && (
        <p className="tile-hint">
          ‘兩’의 음은 ‘량’이지만, ‘일거양득’에서는 ‘양’으로 읽어요.
        </p>
      )}
      {item.id === 29 && (
        <p className="tile-hint">
          ‘백문이불여일견’의 ‘이’는 한자가 아니라 읽기 좋게 넣은 우리말이에요.
        </p>
      )}
    </>
  );
}

const showInView = (node: HTMLElement | null) => {
  node?.scrollIntoView({ block: "nearest" });
};

function Study() {
  const { id } = useParams();
  const item = byId(Number(id));
  const [step, setStep] = React.useState(0);
  const [finished, setFinished] = React.useState<{
    status: "done" | "mastered";
    star: boolean;
    roundUp: boolean;
  } | null>(null);
  const touchStart = React.useRef<{ x: number; y: number } | null>(null);
  const state = useAppState();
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
    setFinished({ status, ...recordStudy(item.id, status) });
  };
  const goTo = (target: number) => {
    setStep(Math.min(4, Math.max(0, target)));
    window.scrollTo(0, 0);
  };
  const next = finished ? nextItem(activeProfile(state)) : null;
  const content = [
    <div className="video-frame">
      <iframe
        title={`${item.title} 영상`}
        src={`https://www.youtube-nocookie.com/embed/${item.youtubeId}`}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
      <a
        className="button secondary"
        href={item.youtubeUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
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
      <div className="meaning-result">
        <span>합치면</span>
        {item.summary}
      </div>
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
      {item.tableMission !== item.tableQuestion && (
        <>
          <h3>식탁 미션</h3>
          <p>{item.tableMission}</p>
        </>
      )}
      {!finished ? (
        <div className="action-stack">
          <button className="button star-button" onClick={() => finish("done")}>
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
        <div className="success" role="status" ref={showInView}>
          <StarSticker mastered={finished.status === "mastered"} />
          <strong>
            {finished.status === "mastered"
              ? "이미 아는 성어예요!"
              : "잘했어요!"}
          </strong>
          <p>
            {finished.roundUp
              ? "60편을 모두 만났어요. 이제 2회독을 시작해요!"
              : finished.star
                ? "별 스티커를 하나 붙였어요."
                : "오늘의 학습을 기록했어요."}
          </p>
          <Link
            className="button primary"
            to={next ? `/study/${next.id}` : "/packs"}
          >
            {next ? `다음 추천: ${next.title} →` : "도감 보기 →"}
          </Link>
          <Link className="button secondary" to="/">
            스티커판 보기
          </Link>
        </div>
      )}
    </div>,
  ];
  return (
    <div
      className="page study-page"
      onTouchStart={(e) => {
        const touch = e.touches[0];
        touchStart.current = { x: touch.clientX, y: touch.clientY };
      }}
      onTouchEnd={(e) => {
        if (touchStart.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStart.current.x;
        const dy = e.changedTouches[0].clientY - touchStart.current.y;
        if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2)
          goTo(step + (dx < 0 ? 1 : -1));
        touchStart.current = null;
      }}
    >
      <div className="study-head">
        <div className="row between">
          <Link className="back-link" to="/packs">
            ← 도감
          </Link>
          <span className="pill">
            #{item.code} · {item.packName}
          </span>
        </div>
        <h1>
          {item.title} <small className="hanja">{item.hanja}</small>
        </h1>
        <div className="step-dots" aria-label="학습 단계">
          {labels.map((label, index) => (
            <button
              key={label}
              className={
                step === index ? "active" : index < step ? "passed" : ""
              }
              onClick={() => goTo(index)}
              aria-label={`${index + 1}단계 ${label}`}
              aria-current={step === index ? "step" : undefined}
            >
              <Star />
            </button>
          ))}
        </div>
      </div>
      <section className="study-card" key={step}>
        <h2>
          {labels[step]} <span className="step-label">{step + 1} / 5</span>
        </h2>
        {content[step]}
      </section>
      <div className="study-controls">
        <button
          className="button secondary"
          disabled={step === 0}
          onClick={() => goTo(step - 1)}
        >
          ← 이전
        </button>
        <button
          className="button primary"
          disabled={step === 4}
          onClick={() => goTo(step + 1)}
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
      query.trim() &&
      !`${item.title} ${item.hanja} ${item.summary}`
        .toLowerCase()
        .includes(query.trim().toLowerCase())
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
      <h1>60편 도감</h1>
      <div className="tabs" role="group" aria-label="팩 선택">
        {["전체", ...packNames].map((name, i) => (
          <button
            aria-pressed={pack === i}
            className={pack === i ? "selected" : ""}
            key={name}
            onClick={() => setPack(i)}
          >
            {name} <small>{i ? 12 : 60}</small>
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
      <div className="filters" role="group" aria-label="학습 상태 필터">
        {["전체", "미학습", "완료", "이미 알아요", "즐겨찾기"].map((name) => (
          <button
            aria-pressed={filter === name}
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
                <span
                  className={`status ${second?.status ?? first?.status ?? "blank"}`}
                >
                  <Star />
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

function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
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
    const pool = shuffle(
      items.filter((item) => profile.completed[item.id]?.[1]),
    );
    const selected = profile.wrongIds.includes(retryId) ? byId(retryId) : null;
    if (selected) pool.unshift(selected);
    // 배운 성어가 3편 이상이면 그 안에서만 내고, 모자랄 때만 도감 전체로 채운다.
    const fallback = new Set(pool).size < 3;
    setUsedFallback(fallback);
    if (fallback) pool.push(...shuffle(items));
    setSession(
      [...new Set(pool)].slice(0, 5).map((item) => ({
        ...item,
        quiz: { ...item.quiz, choices: shuffle(item.quiz.choices) },
      })),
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
        <h1>복습 퀴즈</h1>
        <p className="lead">
          한 번에 3~5문제. 배운 성어가 부족하면 도감 전체에서 함께 나와요.
        </p>
        <div className="mode-grid">
          <button className="mode-card" onClick={() => start("situation")}>
            <strong>상황 → 사자성어</strong>
            <span>이야기를 읽고 알맞은 성어를 골라요.</span>
          </button>
          <button className="mode-card" onClick={() => start("matching")}>
            <strong>한자·뜻 짝짓기</strong>
            <span>한자를 보고 알맞은 뜻을 골라요.</span>
          </button>
        </div>
      </div>
    );
  if (index >= session.length)
    return (
      <div className="page">
        <section className="quiz-finish">
          <div className="score-stars" aria-hidden="true">
            {session.map((item, i) => (
              <Star key={item.id} className={i < score ? "done" : "blank"} />
            ))}
          </div>
          <h1>퀴즈 완료!</h1>
          <p>
            {session.length}문제 중 {score}문제 정답
          </p>
          <h2>오늘의 저녁 식탁에서 써먹어 보기!</h2>
          <ul className="recap">
            {session.map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong> {item.summary}
              </li>
            ))}
          </ul>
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
      <h1>{mode === "situation" ? "상황 → 사자성어" : "한자·뜻 짝짓기"}</h1>
      {usedFallback && (
        <p className="notice">
          완료한 성어가 부족해 도감 전체에서 문제를 가져왔어요.
        </p>
      )}
      <div className="progress-block">
        {index + 1} / {session.length} 문제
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
          <div
            className={`feedback ${isCorrect ? "good" : ""}`}
            role="status"
            ref={showInView}
          >
            {isCorrect && <StarSticker />}
            <strong>
              {isCorrect
                ? "정답이에요! 별 +1"
                : `아쉬워요. 정답은 ${item.title}!`}
            </strong>
            {!isCorrect && (
              <Link to={`/study/${item.id}`}>스토리 카드로 복습하기 →</Link>
            )}
            <button
              className="button primary"
              onClick={() => {
                setIndex((i) => i + 1);
                window.scrollTo(0, 0);
                setAnswer(null);
                setShowHint(false);
              }}
            >
              {index + 1 < session.length ? "다음 문제 →" : "결과 보기 →"}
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
  const [pinNotice, setPinNotice] = React.useState("");
  const [restoreError, setRestoreError] = React.useState("");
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
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const restore = async (file?: File) => {
    if (!file) return;
    setRestoreError("");
    try {
      const parsed = parseBackup(await file.text());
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
      setRestoreError(
        err instanceof Error ? err.message : "파일을 읽지 못했어요.",
      );
    }
  };
  if (!unlocked)
    return (
      <div className="page parent-page">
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
              {profile.avatar} {profile.nickname}{" "}
              <small>Lv.{profile.level}</small>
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
                  {row.profile.nickname} · {todayKey(new Date(row.date))}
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
                setPinNotice("PIN을 변경했어요.");
              } catch (err) {
                setPinNotice(
                  err instanceof Error ? err.message : "오류가 났어요.",
                );
              }
            }}
          >
            변경
          </button>
        </div>
        {pinNotice && <p role="status">{pinNotice}</p>}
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
        {restoreError && (
          <p className="error" role="alert">
            {restoreError}
          </p>
        )}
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
          <Route path="/study/:id" element={<StudyRoute />} />
          <Route path="/packs" element={<Packs />} />
          <Route path="/quiz" element={<QuizRoute />} />
          <Route path="/wrong" element={<Wrong />} />
          <Route path="/parent" element={<Parent />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </Shell>
    </HashRouter>
  </React.StrictMode>,
);
