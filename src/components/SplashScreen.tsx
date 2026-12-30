import React, { useEffect, useState } from "react";
import type { AppTheme } from "../types";

interface SplashScreenProps {
  theme: AppTheme;
  onComplete: () => void;
}

const PARTICLES = [
  { left: "12%", top: "78%", delay: "0.1s", dur: "3.8s", size: 6 },
  { left: "21%", top: "64%", delay: "0.5s", dur: "4.4s", size: 4 },
  { left: "30%", top: "82%", delay: "0.2s", dur: "4.0s", size: 7 },
  { left: "41%", top: "75%", delay: "0.8s", dur: "3.6s", size: 5 },
  { left: "50%", top: "86%", delay: "0.3s", dur: "4.2s", size: 6 },
  { left: "61%", top: "72%", delay: "0.7s", dur: "3.9s", size: 5 },
  { left: "72%", top: "80%", delay: "0.4s", dur: "4.5s", size: 7 },
  { left: "83%", top: "68%", delay: "0.9s", dur: "3.7s", size: 5 },
  { left: "18%", top: "30%", delay: "0.6s", dur: "4.1s", size: 4 },
  { left: "80%", top: "26%", delay: "0.2s", dur: "4.3s", size: 5 },
  { left: "35%", top: "22%", delay: "1.0s", dur: "3.8s", size: 4 },
  { left: "66%", top: "20%", delay: "0.5s", dur: "4.0s", size: 5 },
];

export const SplashScreen: React.FC<SplashScreenProps> = ({
  theme,
  onComplete,
}) => {
  const [stage, setStage] = useState<"opening" | "parting">("opening");

  const triggerExit = () => {
    if (stage === "parting") return;
    setStage("parting");
    window.setTimeout(onComplete, 750);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      triggerExit();
    }, 3400);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const titleText = "WhereWasI?";
  const subtitleText = "PDF Book Reader";
  const isCozy = theme === "cozy";
  const isCarbon = theme === "carbon";

  return (
    <div
      className={`splash-overlay ${stage === "parting" ? "splash-parting" : ""}`}
      onClick={triggerExit}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
          triggerExit();
        }
      }}
      aria-label="Enter WhereWasI?"
    >
      <div className="splash-curtain splash-curtain-left" aria-hidden="true" />
      <div className="splash-curtain splash-curtain-right" aria-hidden="true" />

      <div className="splash-candle-glow" aria-hidden="true" />
      <div className="splash-orbit-ring" aria-hidden="true" />
      <div className="splash-vignette" aria-hidden="true" />

      <div className="splash-sparkles" aria-hidden="true">
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className={`splash-sparkle ${i % 3 === 0 ? "is-heart" : ""}`}
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
              animationDuration: p.dur,
            }}
          />
        ))}
      </div>

      <div className="splash-center">
        <div className="anim-book-stage" aria-hidden="true">
          <div className="anim-heart-burst">
            <svg width="42" height="42" viewBox="0 0 42 42" fill="none">
              <path
                d="M11 6H31C32.7 6 34 7.3 34 9V37L21 29.5L8 37V9C8 7.3 9.3 6 11 6Z"
                fill={isCarbon ? "#0c969c" : isCozy ? "var(--accent)" : "#6c1415"}
                stroke={isCarbon ? "#6ba3be" : isCozy ? "#ffffff" : "#dedce1"}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            <span className="anim-spark-dot dot-1" />
            <span className="anim-spark-dot dot-2" />
            <span className="anim-spark-dot dot-3" />
            <span className="anim-spark-dot dot-4" />
          </div>

          <div className="anim-book">
            <div className="anim-book-cover-left" />
            <div className="anim-book-cover-right" />
            <div className="anim-book-spine" />
            <div className="anim-page anim-page-1" />
            <div className="anim-page anim-page-2" />
            <div className="anim-page anim-page-3" />
            <div className="anim-book-ribbon" />
          </div>
        </div>

        <span className="splash-kicker">resume every page</span>

        <h1 className="splash-title" aria-label={titleText}>
          {titleText.split("").map((ch, idx) => (
            <span
              key={idx}
              className="splash-letter"
              style={{ animationDelay: `${0.45 + idx * 0.065}s` }}
            >
              {ch === " " ? "\u00A0" : ch}
            </span>
          ))}
        </h1>

        <div className="splash-divider">
          <span className="splash-divider-line line-left" />
          <span className="splash-divider-diamond" />
          <span className="splash-divider-line line-right" />
        </div>

        <p className="splash-dedication" aria-label={subtitleText}>
          {subtitleText.split("").map((ch, idx) => (
            <span
              key={idx}
              className="splash-ded-char"
              style={{ animationDelay: `${1.15 + idx * 0.03}s` }}
            >
              {ch === " " ? "\u00A0" : ch}
            </span>
          ))}
        </p>

        <span className="splash-hint">opening your library…</span>
      </div>
    </div>
  );
};
