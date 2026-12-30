import React, { useRef, useState } from "react";
import { audioEngine } from "../utils/ambientAudio";

interface ButtonCatProps {
  variant?: "playful" | "sleepy" | "peek";
  align?: "left" | "right" | "center";
}

const WAKE_LINES = [
  "mrrp~ ready to read?",
  "purrrr~ big stretch!",
  "one more chapter~",
  "good to see you!",
];

const PLAY_LINES = [
  "mew! catch the yarn!",
  "new book time!",
  "boop!",
  "purr~ let's read!",
];

const PEEK_LINES = [
  "check your saved quotes!",
  "favorite lines inside~",
  "psst~ click again!",
  "mew~",
];

// Interactive living cats perched on top of main Cozy buttons!
// Click any cat to wake it up, make it hop & bat yarn, or purr with hearts!
export const ButtonCat: React.FC<ButtonCatProps> = ({
  variant = "playful",
  align = "right",
}) => {
  const [awake, setAwake] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const timerRef = useRef<number | null>(null);

  const handlePet = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    audioEngine.playSoftChime("purr");
    setAwake(true);
    setBurstKey((k) => k + 1);

    const pool =
      variant === "sleepy"
        ? WAKE_LINES
        : variant === "peek"
        ? PEEK_LINES
        : PLAY_LINES;
    setBubble(pool[Math.floor(Math.random() * pool.length)]);

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setAwake(false);
      setBubble(null);
    }, 3400);
  };

  if (variant === "sleepy") {
    return (
      <span
        className={`button-cat align-${align} is-interactive ${awake ? "is-awake" : ""}`}
        onClick={handlePet}
        role="button"
        tabIndex={-1}
        title="Click to wake & pet kitty"
      >
        {bubble && <span className="cat-speech-bubble">{bubble}</span>}
        {burstKey > 0 && awake && (
          <span key={burstKey} className="cat-click-hearts">
            <span>♡</span>
            <span>♡</span>
          </span>
        )}
        <span className="button-cat-heart">♡</span>
        {!awake && <span className="button-cat-zzz">z</span>}

        <svg width="66" height="40" viewBox="0 0 66 40" fill="none">
          <path
            className={`cat-tail-sway ${awake ? "tail-excited" : ""}`}
            d={awake ? "M49 27C59 22 62 11 55 6" : "M49 30C58 29 61 22 57 17"}
            stroke="var(--cat-body)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <g className={awake ? "cat-stretch-up" : "cat-breathe"}>
            <ellipse
              cx="35"
              cy={awake ? 25 : 28}
              rx="19"
              ry={awake ? 12 : 10}
              fill="var(--cat-body)"
              stroke="var(--cat-outline)"
              strokeWidth="1.5"
            />
            <path
              d="M32 18C33 21 35 22.5 37 23M39 18.5C40 21 42 22.5 44 23"
              stroke="var(--cat-stripe)"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.6"
            />
          </g>
          <g className={awake ? "cat-head-perk" : "cat-head-bob"}>
            <path
              d="M12 20L9 9L20 15Z"
              fill="var(--cat-body)"
              stroke="var(--cat-outline)"
              strokeWidth="1.4"
              strokeLinejoin="round"
              className="cat-ear-left"
            />
            <path d="M13 17L11.5 12L17.5 15Z" fill="var(--cat-ear-inner)" />
            <path
              d="M26 15L33 9L32 20Z"
              fill="var(--cat-body)"
              stroke="var(--cat-outline)"
              strokeWidth="1.4"
              strokeLinejoin="round"
              className="cat-ear-right"
            />
            <path d="M27.5 15L31.5 12L30.5 17Z" fill="var(--cat-ear-inner)" />
            <ellipse
              cx="21"
              cy="23"
              rx="11"
              ry="9.2"
              fill="var(--cat-body)"
              stroke="var(--cat-outline)"
              strokeWidth="1.5"
            />
            {awake ? (
              /* Wide sparkly awake eyes when clicked! */
              <g>
                <circle cx="17.5" cy="22.2" r="2.2" fill="var(--cat-outline)" />
                <circle cx="18.2" cy="21.4" r="0.85" fill="#ffffff" />
                <circle cx="24.8" cy="22.2" r="2.2" fill="var(--cat-outline)" />
                <circle cx="25.5" cy="21.4" r="0.85" fill="#ffffff" />
                <path
                  d="M19.2 25.5Q21 27.5 22.8 25.5"
                  stroke="var(--cat-outline)"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              /* Peaceful sleeping closed eyes */
              <g>
                <path d="M15.5 23Q17.5 25 19.5 23" stroke="var(--cat-outline)" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M22.5 23Q24.5 25 26.5 23" stroke="var(--cat-outline)" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M19.5 26Q21 27.5 22.5 26" stroke="var(--cat-outline)" strokeWidth="1.2" strokeLinecap="round" />
              </g>
            )}
            <circle cx="14" cy="25.5" r="2.1" fill="var(--accent)" opacity={awake ? 0.65 : 0.42} />
            <circle cx="28" cy="25.5" r="2.1" fill="var(--accent)" opacity={awake ? 0.65 : 0.42} />
          </g>
          <ellipse cx="15" cy="34.5" rx="4.5" ry="3.1" fill="var(--cat-paw)" stroke="var(--cat-outline)" strokeWidth="1.3" />
          <ellipse cx="26" cy="34.5" rx="4.5" ry="3.1" fill="var(--cat-paw)" stroke="var(--cat-outline)" strokeWidth="1.3" />
        </svg>
      </span>
    );
  }

  if (variant === "peek") {
    return (
      <span
        className={`button-cat align-${align} is-interactive ${awake ? "is-awake" : ""}`}
        onClick={handlePet}
        role="button"
        tabIndex={-1}
        title="Click to boop kitty"
      >
        {bubble && <span className="cat-speech-bubble">{bubble}</span>}
        {burstKey > 0 && awake && (
          <span key={burstKey} className="cat-click-hearts">
            <span>♡</span>
            <span>♡</span>
          </span>
        )}
        <span className="button-cat-heart">♡</span>
        <svg width="54" height="34" viewBox="0 0 54 34" fill="none">
          <g className={awake ? "cat-happy-hop" : "cat-head-bob"}>
            <path d="M12 17L9 5L21 12Z" fill="var(--cat-body-alt)" stroke="var(--cat-outline)" strokeWidth="1.4" strokeLinejoin="round" className="cat-ear-left" />
            <path d="M13 14L11.5 8.5L18 12Z" fill="var(--cat-ear-inner)" />
            <path d="M33 12L45 5L42 17Z" fill="var(--cat-body-alt)" stroke="var(--cat-outline)" strokeWidth="1.4" strokeLinejoin="round" className="cat-ear-right" />
            <path d="M36 12L42.5 8.5L41 14Z" fill="var(--cat-ear-inner)" />
            <ellipse cx="27" cy="22" rx="15" ry="11.5" fill="var(--cat-body-alt)" stroke="var(--cat-outline)" strokeWidth="1.5" />
            {awake ? (
              /* Super happy ^ ^ eyes when petted */
              <g>
                <path d="M18.5 20.5Q21 17.5 23.5 20.5" stroke="var(--cat-outline)" strokeWidth="1.7" strokeLinecap="round" fill="none" />
                <path d="M30.5 20.5Q33 17.5 35.5 20.5" stroke="var(--cat-outline)" strokeWidth="1.7" strokeLinecap="round" fill="none" />
              </g>
            ) : (
              <g className="cat-blink">
                <circle cx="21.5" cy="20.5" r="2.1" fill="var(--cat-outline)" />
                <circle cx="22.2" cy="19.8" r="0.7" fill="#ffffff" />
                <circle cx="32.5" cy="20.5" r="2.1" fill="var(--cat-outline)" />
                <circle cx="33.2" cy="19.8" r="0.7" fill="#ffffff" />
              </g>
            )}
            <circle cx="17.5" cy="23.5" r="2.4" fill="var(--accent)" opacity={awake ? 0.7 : 0.42} />
            <circle cx="36.5" cy="23.5" r="2.4" fill="var(--accent)" opacity={awake ? 0.7 : 0.42} />
            <path d="M24.5 24Q25.8 26 27 24Q28.2 26 29.5 24" stroke="var(--cat-outline)" strokeWidth="1.2" strokeLinecap="round" />
          </g>
          <ellipse cx="15" cy="30" rx="4.2" ry="2.8" fill="var(--cat-paw)" stroke="var(--cat-outline)" strokeWidth="1.3" />
          <ellipse cx="39" cy="30" rx="4.2" ry="2.8" fill="var(--cat-paw)" stroke="var(--cat-outline)" strokeWidth="1.3" />
        </svg>
      </span>
    );
  }

  // Playful awake cat batting a pastel yarn ball on top of the button!
  return (
    <span
      className={`button-cat align-${align} is-interactive ${awake ? "is-awake" : ""}`}
      onClick={handlePet}
      role="button"
      tabIndex={-1}
      title="Click to play with kitty"
    >
      {bubble && <span className="cat-speech-bubble">{bubble}</span>}
      {burstKey > 0 && awake && (
        <span key={burstKey} className="cat-click-hearts">
          <span>♡</span>
          <span>♡</span>
        </span>
      )}
      <span className="button-cat-heart">♡</span>
      <svg width="76" height="40" viewBox="0 0 76 40" fill="none">
        {/* Rolling pastel yarn ball that the cat bats! */}
        <g className={`yarn-ball-roll ${awake ? "yarn-fast" : ""}`}>
          <circle cx="9" cy="31" r="6" fill="var(--accent)" stroke="var(--cat-outline)" strokeWidth="1.2" />
          <path d="M5 29C8 27 11 29 13 32M6 34C9 32 12 30 14 28" stroke="#ffffff" strokeWidth="1" opacity="0.7" />
        </g>

        {/* Happy curved upright tail */}
        <path
          className={`cat-tail-sway ${awake ? "tail-excited" : ""}`}
          d="M59 26C68 22 72 12 66 6"
          stroke="var(--cat-body)"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Awake playful cat body */}
        <g className={awake ? "cat-happy-hop" : "cat-breathe"}>
          <rect x="24" y="16" width="37" height="19" rx="9.5" fill="var(--cat-body)" stroke="var(--cat-outline)" strokeWidth="1.5" />
          <path d="M42 17V22M48 17V22M54 18V22" stroke="var(--cat-stripe)" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
          {/* Head */}
          <path d="M20 18L17 7L27 13Z" fill="var(--cat-body)" stroke="var(--cat-outline)" strokeWidth="1.4" strokeLinejoin="round" className="cat-ear-left" />
          <path d="M21 15L19.5 10L25 13Z" fill="var(--cat-ear-inner)" />
          <path d="M33 13L42 7L40 18Z" fill="var(--cat-body)" stroke="var(--cat-outline)" strokeWidth="1.4" strokeLinejoin="round" className="cat-ear-right" />
          <path d="M35 13L40 10L39 15Z" fill="var(--cat-ear-inner)" />
          <ellipse cx="30" cy="21" rx="11" ry="9.2" fill="var(--cat-body)" stroke="var(--cat-outline)" strokeWidth="1.5" />
          <g className="cat-blink">
            <circle cx="26" cy="20" r="2" fill="var(--cat-outline)" />
            <circle cx="26.6" cy="19.3" r="0.7" fill="#ffffff" />
            <circle cx="33.5" cy="20" r="2" fill="var(--cat-outline)" />
            <circle cx="34.1" cy="19.3" r="0.7" fill="#ffffff" />
          </g>
          <circle cx="22.5" cy="23" r="2" fill="var(--accent)" opacity="0.48" />
          <circle cx="37.5" cy="23" r="2" fill="var(--accent)" opacity="0.48" />
          <path d="M27.6 23.5Q28.8 25 30 23.5Q31.2 25 32.4 23.5" stroke="var(--cat-outline)" strokeWidth="1.2" strokeLinecap="round" />
        </g>

        {/* Batting front paw animated! */}
        <ellipse
          className="cat-bat-paw"
          cx="18"
          cy="31"
          rx="4.6"
          ry="3"
          fill="var(--cat-paw)"
          stroke="var(--cat-outline)"
          strokeWidth="1.3"
        />
        <ellipse cx="34" cy="34" rx="4.4" ry="2.9" fill="var(--cat-paw)" stroke="var(--cat-outline)" strokeWidth="1.3" />
      </svg>
    </span>
  );
};
