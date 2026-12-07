"use client";

import { useEffect, useRef, useState } from "react";

const clouds = [
  { top: "8%", width: 220, dur: 34, delay: -6, rtl: false },
  { top: "24%", width: 300, dur: 38, delay: -20, rtl: true },
  { top: "46%", width: 200, dur: 30, delay: -12, rtl: false },
  { top: "66%", width: 280, dur: 36, delay: -26, rtl: true },
  { top: "84%", width: 240, dur: 32, delay: -2, rtl: false },
];

type Star = {
  key: number;
  left: number;
  top: number;
  size: number;
  sparkle: boolean;
  dur: number;
  delay: number;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);

function makeStar(others: Star[], initial: boolean): Star {
  let position = { left: between(3, 97), top: between(3, 97) };
  for (let attempt = 0; attempt < 12; attempt++) {
    const next = { left: between(3, 97), top: between(3, 97) };
    position = next;
    if (others.every((s) => Math.hypot(s.left - next.left, (s.top - next.top) * 0.6) > 12)) break;
  }
  return {
    ...position,
    key: Math.random(),
    size: Math.round(between(3, 22)),
    sparkle: Math.random() < 0.45,
    dur: between(5, 10),
    delay: initial ? between(0, 6) : 0,
  };
}

/** Gece göğü: kayan bulutlar + yanıp sönen yıldızlar (yalnızca istemcide üretilir). */
export function Sky() {
  const [stars, setStars] = useState<Star[]>([]);
  const [paused, setPaused] = useState(false);
  const current = useRef<Star[]>([]);

  useEffect(() => {
    const initial: Star[] = [];
    for (let i = 0; i < 14; i++) initial.push(makeStar(initial, true));
    current.current = initial;
    setStars(initial);
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const respawn = (index: number) => {
    const next = current.current.slice();
    next[index] = makeStar(
      next.filter((_, i) => i !== index),
      false,
    );
    current.current = next;
    setStars(next);
  };

  return (
    <div className={paused ? "lk-sky paused" : "lk-sky"} aria-hidden="true">
      <div className="lk-sky-shimmer" />
      {clouds.map((cloud) => (
        <div
          key={cloud.top}
          className={cloud.rtl ? "lk-cloud rtl" : "lk-cloud"}
          style={
            {
              top: cloud.top,
              width: cloud.width,
              "--dur": `${cloud.dur}s`,
              "--delay": `${cloud.delay}s`,
            } as React.CSSProperties
          }
        >
          <svg viewBox="0 0 300 100" fill="currentColor" aria-hidden="true">
            <path d="M60 100a40 40 0 0 1-4-79.8A56 56 0 0 1 160 14a46 46 0 0 1 84 26 30 30 0 0 1 2 60z" />
          </svg>
        </div>
      ))}
      {stars.map((star, index) => (
        <div
          key={star.key}
          className="lk-star"
          onAnimationEnd={() => respawn(index)}
          style={
            {
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: star.size,
              height: star.size,
              "--dur": `${star.dur}s`,
              "--delay": `${star.delay}s`,
            } as React.CSSProperties
          }
        >
          {star.sparkle && star.size > 7 ? (
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 0c.6 6.2 2.8 9.4 12 12-9.2 2.6-11.4 5.8-12 12-.6-6.2-2.8-9.4-12-12 9.2-2.6 11.4-5.8 12-12z" />
            </svg>
          ) : (
            <svg viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
              <circle cx="5" cy="5" r="5" />
            </svg>
          )}
        </div>
      ))}
    </div>
  );
}
