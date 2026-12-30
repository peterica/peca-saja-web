import type React from "react";

const paths = {
  home: "M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z",
  book: "M12 7c-2-1.6-4.700-2-8-2v13c3.300 0 6 .400 8 2 2-1.600 4.700-2 8-2V5c-3.300 0-6 .400-8 2zm0 0v13",
  quiz: "M9 9.200a3 3 0 1 1 4.600 2.500c-1 .7-1.600 1.200-1.600 2.500m0 3v.1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  note: "M6 4h12v16H6zM9.500 9.500l5 5m0-5-5 5",
  parent:
    "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20c.8-3.500 3.800-5 7.500-5s6.700 1.500 7.500 5",
} as const;

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

const STAR =
  "M50 10 61.500 35.500 89.500 38.500 68.500 57.200 74.500 84.700 50 70.500 25.500 84.700 31.500 57.200 10.500 38.500 38.500 35.500z";

/** 도감판·단계 표시·완료 화면이 함께 쓰는 별 스티커 */
export function Star({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`star ${className}`}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <path className="star-edge" d={STAR} />
      <path className="star-fill" d={STAR} />
    </svg>
  );
}

/** 별 스티커가 떨어져 붙고 작은 별이 튀는 완료 애니메이션 */
export function StarSticker({ mastered = false }: { mastered?: boolean }) {
  return (
    <div className={`sticker ${mastered ? "mastered" : ""}`} aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <span
          className="spark"
          key={i}
          style={{ "--turn": `${i * 45 + 22}deg` } as React.CSSProperties}
        >
          <Star />
        </span>
      ))}
      <Star className="sticker-star" />
    </div>
  );
}
