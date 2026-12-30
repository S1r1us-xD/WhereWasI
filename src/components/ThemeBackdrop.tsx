import React, { useRef, useState } from "react";
import type { AppTheme } from "../types";
import { audioEngine } from "../utils/ambientAudio";

interface ThemeBackdropProps {
  theme: AppTheme;
}

const ROSE_PETALS = [
  { left: "8%", delay: "0s", dur: "11s", size: 12 },
  { left: "22%", delay: "3.2s", dur: "13s", size: 10 },
  { left: "39%", delay: "1.6s", dur: "10.5s", size: 14 },
  { left: "58%", delay: "4.8s", dur: "12.5s", size: 11 },
  { left: "74%", delay: "2.1s", dur: "11.8s", size: 13 },
  { left: "89%", delay: "5.5s", dur: "13.5s", size: 10 },
];

const COZY_PAWS = [
  { left: "7%", top: "24%", delay: "0s", rot: "-14deg" },
  { left: "19%", top: "72%", delay: "2.2s", rot: "12deg" },
  { left: "84%", top: "22%", delay: "1.4s", rot: "18deg" },
  { left: "90%", top: "56%", delay: "3.1s", rot: "-10deg" },
  { left: "48%", top: "14%", delay: "4.0s", rot: "8deg" },
];

export const ThemeBackdrop: React.FC<ThemeBackdropProps> = ({ theme }) => {
  // === GOTHIC INTERACTIVE CROW & ROSE STATE ===
  const [crowState, setCrowState] = useState<"perched" | "flying" | "arriving">("perched");
  const [crowVariant, setCrowVariant] = useState(0);
  const [featherBurst, setFeatherBurst] = useState(0);
  const [roseBurst, setRoseBurst] = useState(0);
  const crowTimers = useRef<number[]>([]);

  // === COZY INTERACTIVE BACKGROUND CATS STATE ===
  const [sleepyAwake, setSleepyAwake] = useState(false);
  const [sleepyMsg, setSleepyMsg] = useState<string | null>(null);
  const [playPounce, setPlayPounce] = useState(false);
  const [playMsg, setPlayMsg] = useState<string | null>(null);
  const [walkerPaused, setWalkerPaused] = useState(false);
  const [walkerMsg, setWalkerMsg] = useState<string | null>(null);

  const handleDisturbCrow = () => {
    if (crowState !== "perched") return;
    audioEngine.playSoftChime("crow");
    setCrowState("flying");
    setFeatherBurst((k) => k + 1);

    crowTimers.current.forEach((t) => window.clearTimeout(t));
    crowTimers.current = [];

    // A new raven swoops in and lands on the branch 3.2s later!
    const t1 = window.setTimeout(() => {
      setCrowVariant((v) => (v + 1) % 3);
      setCrowState("arriving");
    }, 3200);
    const t2 = window.setTimeout(() => {
      setCrowState("perched");
    }, 4400);
    crowTimers.current.push(t1, t2);
  };

  const handleTouchRose = () => {
    audioEngine.playSoftChime("hug");
    setRoseBurst((k) => k + 1);
  };

  const handleWakeSleepyBgCat = () => {
    audioEngine.playSoftChime("purr");
    setSleepyAwake(true);
    const lines = [
      "mrrrow~ 5 more minutes…",
      "purrrr~ cozy reading weather!",
      "nyaa~ okay I'm awake!",
    ];
    setSleepyMsg(lines[Math.floor(Math.random() * lines.length)]);
    window.setTimeout(() => {
      setSleepyAwake(false);
      setSleepyMsg(null);
    }, 3800);
  };

  const handlePlayLeftCat = () => {
    audioEngine.playSoftChime("purr");
    setPlayPounce(true);
    const lines = ["pounce! got the butterfly!", "mew mew!", "almost caught it!"];
    setPlayMsg(lines[Math.floor(Math.random() * lines.length)]);
    window.setTimeout(() => {
      setPlayPounce(false);
      setPlayMsg(null);
    }, 2800);
  };

  const handlePetWalkingCat = () => {
    audioEngine.playSoftChime("purr");
    setWalkerPaused(true);
    const lines = ["hello, reader!", "purrr~ strolling by!", "happy reading!"];
    setWalkerMsg(lines[Math.floor(Math.random() * lines.length)]);
    window.setTimeout(() => {
      setWalkerPaused(false);
      setWalkerMsg(null);
    }, 3000);
  };

  // === CARBON INTERACTIVE GEOMETRIC STATE ===
  const [pulseKey, setPulseKey] = useState(0);

  if (theme === "carbon") {
    return (
      <div className="ambient-layer carbon-scene" aria-hidden="false">
        {/* Clean subtle corner depth glow strictly from #0A7075 & #274D60 (zero clumsy wallpaper!) */}
        <div className="carbon-edge-glow-tr" aria-hidden="true" />
        <div className="carbon-edge-glow-bl" aria-hidden="true" />
        <div className="carbon-stripe-bar" aria-hidden="true" />

        {/* Creative angled architectural accent lines (top-left edge only) */}
        <svg className="carbon-corner-tl" width="180" height="160" viewBox="0 0 180 160" fill="none" aria-hidden="true">
          <path d="M0 44L44 0M0 72L72 0M0 100L100 0" stroke="#274d60" strokeOpacity="0.45" strokeWidth="1.2" />
          <path d="M18 118V22H114" stroke="#0a7075" strokeOpacity="0.55" strokeWidth="1.4" />
          <rect x="14" y="18" width="8" height="8" fill="#0c969c" />
          <circle cx="114" cy="22" r="2.5" fill="#6ba3be" />
        </svg>

        {/* Floating minimal 3D isometric wireframe cube (top-right edge only) */}
        <svg className="carbon-iso-cube" width="136" height="136" viewBox="0 0 136 136" fill="none" aria-hidden="true">
          <g className="carbon-cube-float">
            <polygon points="68,14 114,40 114,92 68,118 22,92 22,40" fill="#032f30" fillOpacity="0.28" stroke="#0a7075" strokeWidth="1.3" />
            <path d="M68 14V66M68 66L114 40M68 66L22 40M68 66V118" stroke="#0c969c" strokeOpacity="0.55" strokeWidth="1.1" />
            <polygon points="68,42 88,54 88,78 68,90 48,78 48,54" fill="none" stroke="#6ba3be" strokeOpacity="0.45" strokeWidth="1" />
            <circle cx="68" cy="66" r="3" fill="#0c969c" />
          </g>
        </svg>

        {/* Subtle animated audio/telemetry equalizer bars (bottom-left edge) */}
        <div className="carbon-telemetry-bl" aria-hidden="true">
          <span className="ct-bar b1" />
          <span className="ct-bar b2" />
          <span className="ct-bar b3" />
          <span className="ct-bar b4" />
          <span className="ct-bar b5" />
        </div>

        {/* Interactive sleek compass-turbine ring (bottom-right edge — click for cyan-teal wave) */}
        <div
          className="carbon-radar-corner"
          onClick={() => {
            audioEngine.playSoftChime("hug");
            setPulseKey((k) => k + 1);
          }}
          role="button"
          tabIndex={-1}
          title="Click for pulse"
        >
          {pulseKey > 0 && <span key={pulseKey} className="carbon-sonar-ping" />}
          <svg width="176" height="176" viewBox="0 0 176 176" fill="none">
            <circle cx="102" cy="102" r="64" stroke="#274d60" strokeWidth="1.2" strokeDasharray="8 6" className="carbon-ring-spin" />
            <polygon points="102,52 146,77 146,127 102,152 58,127 58,77" stroke="#0a7075" strokeWidth="1.2" />
            <circle cx="102" cy="102" r="30" stroke="#0c969c" strokeOpacity="0.55" strokeWidth="1.2" />
            <path d="M102 66V78M102 126V138M66 102H78M126 102H138" stroke="#6ba3be" strokeWidth="1.4" strokeLinecap="round" />
            <polygon points="102,94 110,102 102,110 94,102" fill="#0c969c" />
          </svg>
        </div>
      </div>
    );
  }

  if (theme === "gothic") {
    const crowEyeColor =
      crowVariant === 0 ? "#dedce1" : crowVariant === 1 ? "#c72c30" : "#e6c999";

    return (
      <div className="ambient-layer gothic-scene" aria-hidden="false">
        <div className="smoke-plume smoke-plume-1" />
        <div className="smoke-plume smoke-plume-2" />
        <div className="smoke-plume smoke-plume-3" />
        <div className="gothic-moon" />

        {/* Distant soaring ravens */}
        <div className="gothic-raven-flight raven-flight-1" aria-hidden="true">
          <svg width="78" height="36" viewBox="0 0 80 38" fill="none">
            <path
              className="raven-wing-left"
              d="M40 22C31 12 18 7 4 11C13 15 21 20 27 25C32 23 36 22 40 22Z"
              fill="#2a1f21"
              stroke="#514646"
              strokeWidth="0.9"
            />
            <path
              className="raven-wing-right"
              d="M40 22C49 12 62 7 76 11C67 15 59 20 53 25C48 23 44 22 40 22Z"
              fill="#2a1f21"
              stroke="#514646"
              strokeWidth="0.9"
            />
            <ellipse cx="40" cy="23" rx="6" ry="3.2" fill="#1e1517" />
          </svg>
        </div>

        <div className="gothic-raven-flight raven-flight-2" aria-hidden="true">
          <svg width="56" height="28" viewBox="0 0 80 38" fill="none">
            <path
              className="raven-wing-left"
              d="M40 22C31 12 18 7 4 11C13 15 21 20 27 25C32 23 36 22 40 22Z"
              fill="#332628"
            />
            <path
              className="raven-wing-right"
              d="M40 22C49 12 62 7 76 11C67 15 59 20 53 25C48 23 44 22 40 22Z"
              fill="#332628"
            />
            <ellipse cx="40" cy="23" rx="5.5" ry="3" fill="#23191b" />
          </svg>
        </div>

        {/* INTERACTIVE Perched Gothic Crow on Thorny Branch (Click to startle it -> flies away -> new crow arrives!) */}
        <div className="gothic-perched-wrap">
          {featherBurst > 0 && (
            <div key={featherBurst} className="crow-feathers-burst" aria-hidden="true">
              <span className="raven-feather f1" />
              <span className="raven-feather f2" />
              <span className="raven-feather f3" />
            </div>
          )}

          <svg
            className="gothic-perched-crow"
            width="230"
            height="196"
            viewBox="0 0 230 196"
            fill="none"
          >
            {/* Thorny branch */}
            <path
              d="M-10 132C42 126 98 118 168 124C185 126 198 122 212 115"
              stroke="#514646"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.6"
            />
            <path
              d="M55 125L49 116M110 121L116 112M152 123L146 132"
              stroke="#514646"
              strokeWidth="1.8"
              opacity="0.52"
            />

            {/* Interactive Crow */}
            <g
              className={`crow-actor crow-state-${crowState}`}
              onClick={handleDisturbCrow}
              role="button"
              tabIndex={-1}
            >
              <title>Click to startle the raven — another will land soon</title>
              {crowState === "flying" || crowState === "arriving" ? (
                /* Spread flapping wings in flight! */
                <g>
                  <path
                    className="raven-wing-left"
                    d="M104 96C80 72 52 56 26 68C48 80 68 92 84 106Z"
                    fill="#1a1113"
                    stroke="#6c1415"
                    strokeWidth="1.2"
                  />
                  <path
                    className="raven-wing-right"
                    d="M104 96C128 70 156 54 182 68C160 80 140 92 124 106Z"
                    fill="#1a1113"
                    stroke="#6c1415"
                    strokeWidth="1.2"
                  />
                  <ellipse cx="104" cy="99" rx="14" ry="8" fill="#140d0f" stroke="#514646" strokeWidth="1" />
                  <path d="M117 97L131 99L117 103Z" fill="#514646" />
                  <circle cx="112" cy="97" r="2" fill={crowEyeColor} />
                </g>
              ) : (
                /* Perched breathing crow */
                <g className="crow-breathe">
                  <path
                    d="M84 121C78 106 81 84 96 72C102 67 109 64 116 66C122 68 126 73 128 76L143 79L129 85C128 96 121 108 111 116L95 144L79 138L84 121Z"
                    fill="#191113"
                    stroke="#514646"
                    strokeWidth="1.3"
                  />
                  <path
                    d="M92 86C100 84 108 92 106 106C98 110 90 107 87 100"
                    stroke="#6c1415"
                    strokeWidth="1.3"
                    opacity="0.82"
                  />
                  <circle cx="120" cy="75" r="2.2" fill={crowEyeColor} className="crow-eye-blink" />
                  <path
                    d="M98 118V125M106 117V124"
                    stroke="#514646"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </g>
              )}
            </g>

            {/* Interactive Blooming Rose on branch */}
            <g
              transform="translate(154, 96)"
              className="gothic-rose-interactive"
              onClick={handleTouchRose}
            >
              <title>Click rose for drifting petals</title>
              <circle cx="14" cy="14" r="14" fill="#410a0a" opacity="0.92" />
              <path d="M14 3C20 3 25 8 24 14C23 20 18 24 13 24C7 24 4 19 5 13C6 7 10 4 14 3Z" fill="#6c1415" />
              <path d="M14 7C18 7 20 10 19 14C18 17 15 19 12 18C9 17 8 14 9 11C10 8 12 7 14 7Z" fill="#8e1b1d" />
              <path d="M14 10C16 10 17 12 16 14C15 15 13 15 12 14C11 13 12 10 14 10Z" fill="#410a0a" />
            </g>
          </svg>
        </div>

        {/* Interactive Corner Gothic Rose Cluster (bottom-right) */}
        <svg
          className="gothic-rose-corner gothic-rose-interactive"
          width="240"
          height="220"
          viewBox="0 0 240 220"
          fill="none"
          onClick={handleTouchRose}
        >
          <title>Click the gothic roses</title>
          <path
            d="M245 205C195 192 160 165 132 115M225 225C195 185 188 145 196 92"
            stroke="#514646"
            strokeWidth="2.4"
            opacity="0.45"
          />
          <g transform="translate(110, 86)">
            <circle cx="26" cy="26" r="24" fill="#410a0a" opacity="0.9" />
            <path d="M26 7C37 7 45 16 43 27C41 37 33 44 23 44C13 44 7 35 9 24C11 14 18 7 26 7Z" fill="#6c1415" />
            <path d="M26 13C33 13 38 19 36 26C34 32 29 36 23 35C17 34 15 28 17 22C19 16 22 13 26 13Z" fill="#891c1e" />
            <path d="M26 19C30 19 31 22 30 25C29 28 25 29 23 27C21 25 23 19 26 19Z" fill="#410a0a" />
          </g>
          <g transform="translate(174, 68)">
            <circle cx="18" cy="18" r="16" fill="#410a0a" opacity="0.88" />
            <path d="M18 6C25 6 30 12 29 19C28 26 22 30 16 29C10 28 6 22 8 15C10 9 14 6 18 6Z" fill="#6c1415" />
            <path d="M18 11C22 11 24 15 23 19C22 22 18 24 15 22C13 20 15 11 18 11Z" fill="#410a0a" />
          </g>
        </svg>

        {/* Extra petal swirl burst whenever she clicks a rose! */}
        {roseBurst > 0 && (
          <div key={roseBurst} className="rose-click-swirl" aria-hidden="true">
            <span className="swirl-petal sp1" />
            <span className="swirl-petal sp2" />
            <span className="swirl-petal sp3" />
            <span className="swirl-petal sp4" />
            <span className="swirl-petal sp5" />
          </div>
        )}

        {/* Slowly falling crimson rose petals */}
        {ROSE_PETALS.map((p, i) => (
          <span
            key={i}
            className="falling-rose-petal"
            style={{
              left: p.left,
              width: p.size,
              height: p.size * 0.72,
              animationDelay: p.delay,
              animationDuration: p.dur,
            }}
          />
        ))}
      </div>
    );
  }

  // === COZY THEME UNIQUE INTERACTIVE CAT WORLD ===
  // 1) Sleeping cat in bottom-right (click to wake up & stretch!)
  // 2) Playful butterfly-chasing cat in bottom-left (click to pounce!)
  // 3) Walking cat strolling along the bottom edge (click to pause & pet!)
  return (
    <div className="ambient-layer cozy-scene">
      <div className="smoke-plume smoke-plume-1" />
      <div className="smoke-plume smoke-plume-2" />
      <div className="smoke-plume smoke-plume-3" />

      {COZY_PAWS.map((p, i) => (
        <svg
          key={i}
          className="cozy-bg-paw"
          width="34"
          height="34"
          viewBox="0 0 36 36"
          fill="none"
          style={{
            left: p.left,
            top: p.top,
            animationDelay: p.delay,
            transform: `rotate(${p.rot})`,
          }}
        >
          <ellipse cx="18" cy="23" rx="7.5" ry="6" fill="var(--accent)" opacity="0.16" />
          <circle cx="9.5" cy="14" r="3.2" fill="var(--accent)" opacity="0.16" />
          <circle cx="15" cy="10" r="3.2" fill="var(--accent)" opacity="0.16" />
          <circle cx="21.5" cy="10" r="3.2" fill="var(--accent)" opacity="0.16" />
          <circle cx="27" cy="14" r="3.2" fill="var(--accent)" opacity="0.16" />
        </svg>
      ))}

      {/* 1. WALKING CAT strolling peacefully across the bottom of the cozy shelf! */}
      <div
        className={`cozy-walking-cat ${walkerPaused ? "is-paused" : ""}`}
        onClick={handlePetWalkingCat}
        role="button"
        tabIndex={-1}
        title="Click to pet the walking cat"
      >
        {walkerMsg && <span className="bg-cat-bubble">{walkerMsg}</span>}
        <svg width="86" height="58" viewBox="0 0 86 58" fill="none">
          {/* Upright happy walking tail */}
          <path
            className="cat-tail-sway"
            d="M18 30C8 24 6 12 14 7"
            stroke="var(--cat-body)"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          {/* Walking legs */}
          <g className={walkerPaused ? "" : "walker-legs-a"}>
            <rect x="24" y="38" width="5.5" height="14" rx="2.7" fill="var(--cat-paw)" stroke="var(--cat-outline)" strokeWidth="1.3" />
            <rect x="48" y="38" width="5.5" height="14" rx="2.7" fill="var(--cat-paw)" stroke="var(--cat-outline)" strokeWidth="1.3" />
          </g>
          <g className={walkerPaused ? "" : "walker-legs-b"}>
            <rect x="31" y="38" width="5.5" height="14" rx="2.7" fill="var(--cat-body-alt)" stroke="var(--cat-outline)" strokeWidth="1.3" />
            <rect x="55" y="38" width="5.5" height="14" rx="2.7" fill="var(--cat-body-alt)" stroke="var(--cat-outline)" strokeWidth="1.3" />
          </g>
          {/* Body */}
          <ellipse cx="40" cy="31" rx="22" ry="12" fill="var(--cat-body)" stroke="var(--cat-outline)" strokeWidth="1.6" />
          <path d="M32 20V26M38 19V25M44 20V26" stroke="var(--cat-stripe)" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
          {/* Head facing right */}
          <g className="cat-head-bob">
            <path d="M55 17L53 6L64 13Z" fill="var(--cat-body)" stroke="var(--cat-outline)" strokeWidth="1.5" strokeLinejoin="round" className="cat-ear-left" />
            <path d="M67 13L76 6L74 17Z" fill="var(--cat-body)" stroke="var(--cat-outline)" strokeWidth="1.5" strokeLinejoin="round" className="cat-ear-right" />
            <ellipse cx="64" cy="23" rx="12" ry="10.5" fill="var(--cat-body)" stroke="var(--cat-outline)" strokeWidth="1.6" />
            {walkerPaused ? (
              <g>
                <path d="M58 22Q60.5 19 63 22" stroke="var(--cat-outline)" strokeWidth="1.6" strokeLinecap="round" fill="none" />
                <path d="M67 22Q69.5 19 72 22" stroke="var(--cat-outline)" strokeWidth="1.6" strokeLinecap="round" fill="none" />
              </g>
            ) : (
              <g className="cat-blink">
                <circle cx="60.5" cy="21.5" r="2" fill="var(--cat-outline)" />
                <circle cx="61.2" cy="20.8" r="0.7" fill="#fff" />
                <circle cx="69.5" cy="21.5" r="2" fill="var(--cat-outline)" />
                <circle cx="70.2" cy="20.8" r="0.7" fill="#fff" />
              </g>
            )}
            <circle cx="57" cy="25" r="2.2" fill="var(--accent)" opacity="0.45" />
            <circle cx="73" cy="25" r="2.2" fill="var(--accent)" opacity="0.45" />
            <path d="M63 25Q64.5 27 66 25Q67.5 27 69 25" stroke="var(--cat-outline)" strokeWidth="1.3" strokeLinecap="round" />
          </g>
        </svg>
      </div>

      {/* 2. INTERACTIVE SLEEPING CAT (bottom-right) — click to wake up & stretch! */}
      <div
        className={`cozy-corner-cat is-interactive ${sleepyAwake ? "is-awake" : ""}`}
        onClick={handleWakeSleepyBgCat}
        role="button"
        tabIndex={-1}
        title="Click to wake & pet the sleeping cat"
      >
        {sleepyMsg && <span className="bg-cat-bubble">{sleepyMsg}</span>}
        {!sleepyAwake && (
          <>
            <span className="corner-cat-zzz z1">z</span>
            <span className="corner-cat-zzz z2">z</span>
            <span className="corner-cat-zzz z3">Z</span>
          </>
        )}
        <svg width="168" height="108" viewBox="0 0 168 108" fill="none">
          <ellipse cx="86" cy="94" rx="64" ry="11" fill="var(--accent)" opacity="0.16" />
          <path
            className={`cat-tail-sway ${sleepyAwake ? "tail-excited" : ""}`}
            d="M132 82C152 80 160 66 151 54C144 45 133 50 135 58"
            stroke="var(--cat-body)"
            strokeWidth="11"
            strokeLinecap="round"
            fill="none"
          />
          <g className={sleepyAwake ? "cat-stretch-up" : "cat-breathe"}>
            <ellipse cx="92" cy="72" rx="48" ry="26" fill="var(--cat-body)" stroke="var(--cat-outline)" strokeWidth="2" />
            <path d="M82 48C84 55 88 58 92 59M96 47C98 54 102 58 106 59M110 50C111 56 114 60 117 61" stroke="var(--cat-stripe)" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
          </g>
          <g className={sleepyAwake ? "cat-head-perk" : "cat-head-bob"}>
            <path d="M36 52L30 28L51 42Z" fill="var(--cat-body)" stroke="var(--cat-outline)" strokeWidth="2" strokeLinejoin="round" className="cat-ear-left" />
            <path d="M37 47L34 34L46 42Z" fill="var(--cat-ear-inner)" />
            <path d="M68 42L82 28L79 52Z" fill="var(--cat-body)" stroke="var(--cat-outline)" strokeWidth="2" strokeLinejoin="round" className="cat-ear-right" />
            <path d="M70 43L79 34L77 47Z" fill="var(--cat-ear-inner)" />
            <ellipse cx="56" cy="60" rx="26" ry="22" fill="var(--cat-body)" stroke="var(--cat-outline)" strokeWidth="2" />
            {sleepyAwake ? (
              <g>
                <circle cx="46" cy="58" r="3.6" fill="var(--cat-outline)" />
                <circle cx="47.3" cy="56.6" r="1.3" fill="#ffffff" />
                <circle cx="66" cy="58" r="3.6" fill="var(--cat-outline)" />
                <circle cx="67.3" cy="56.6" r="1.3" fill="#ffffff" />
              </g>
            ) : (
              <g>
                <path d="M43 59Q47 63 51 59" stroke="var(--cat-outline)" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                <path d="M61 59Q65 63 69 59" stroke="var(--cat-outline)" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              </g>
            )}
            <ellipse cx="40" cy="65" rx="4.8" ry="2.8" fill="var(--accent)" opacity={sleepyAwake ? 0.6 : 0.38} />
            <ellipse cx="72" cy="65" rx="4.8" ry="2.8" fill="var(--accent)" opacity={sleepyAwake ? 0.6 : 0.38} />
            <path d="M52 65Q54 68 56 65Q58 68 60 65" stroke="var(--cat-outline)" strokeWidth="1.7" strokeLinecap="round" fill="none" />
            <ellipse cx="56" cy="62.5" rx="2.3" ry="1.6" fill="var(--accent)" />
          </g>
          <ellipse cx="44" cy="83" rx="10" ry="6.5" fill="var(--cat-paw)" stroke="var(--cat-outline)" strokeWidth="1.8" />
          <ellipse cx="67" cy="83" rx="10" ry="6.5" fill="var(--cat-paw)" stroke="var(--cat-outline)" strokeWidth="1.8" />
        </svg>
      </div>

      {/* 3. INTERACTIVE PLAYFUL CAT chasing a fluttering butterfly (bottom-left) */}
      <div
        className={`cozy-corner-cat-left is-interactive ${playPounce ? "is-pouncing" : ""}`}
        onClick={handlePlayLeftCat}
        role="button"
        tabIndex={-1}
        title="Click to make the cat pounce"
      >
        {playMsg && <span className="bg-cat-bubble">{playMsg}</span>}
        {/* Fluttering little pastel butterfly */}
        <svg className="cozy-butterfly" width="26" height="22" viewBox="0 0 26 22" fill="none">
          <ellipse cx="8" cy="10" rx="6" ry="5" fill="var(--accent)" opacity="0.78" />
          <ellipse cx="18" cy="10" rx="6" ry="5" fill="var(--accent)" opacity="0.78" />
          <ellipse cx="9" cy="15" rx="4" ry="3.5" fill="var(--cat-ear-inner)" opacity="0.85" />
          <ellipse cx="17" cy="15" rx="4" ry="3.5" fill="var(--cat-ear-inner)" opacity="0.85" />
          <rect x="12" y="6" width="2" height="12" rx="1" fill="var(--cat-outline)" />
        </svg>

        <svg width="114" height="90" viewBox="0 0 114 90" fill="none">
          <g className={playPounce ? "cat-happy-hop" : "cat-breathe"}>
            <path d="M24 46L18 20L42 35Z" fill="var(--cat-body-alt)" stroke="var(--cat-outline)" strokeWidth="2" strokeLinejoin="round" className="cat-ear-left" />
            <path d="M25 40L22 27L36 35Z" fill="var(--cat-ear-inner)" />
            <path d="M68 35L92 20L86 46Z" fill="var(--cat-body-alt)" stroke="var(--cat-outline)" strokeWidth="2" strokeLinejoin="round" className="cat-ear-right" />
            <path d="M74 35L88 27L85 40Z" fill="var(--cat-ear-inner)" />
            <ellipse cx="55" cy="64" rx="34" ry="30" fill="var(--cat-body-alt)" stroke="var(--cat-outline)" strokeWidth="2" />
            {/* Playful wide eyes looking up at the butterfly */}
            <g className="cat-blink">
              <circle cx="43" cy="56" r="3.7" fill="var(--cat-outline)" />
              <circle cx="44.2" cy="54.2" r="1.4" fill="#ffffff" />
              <circle cx="67" cy="56" r="3.7" fill="var(--cat-outline)" />
              <circle cx="68.2" cy="54.2" r="1.4" fill="#ffffff" />
            </g>
            <ellipse cx="35" cy="63" rx="4.6" ry="2.6" fill="var(--accent)" opacity="0.45" />
            <ellipse cx="75" cy="63" rx="4.6" ry="2.6" fill="var(--accent)" opacity="0.45" />
            <path d="M51 63Q53 66 55 63Q57 66 59 63" stroke="var(--cat-outline)" strokeWidth="1.7" strokeLinecap="round" fill="none" />
            {/* Raised playful paw swatting upward! */}
            <ellipse className="cat-bat-paw" cx="84" cy="52" rx="8" ry="6" fill="var(--cat-paw)" stroke="var(--cat-outline)" strokeWidth="1.8" />
          </g>
        </svg>
      </div>
    </div>
  );
};
