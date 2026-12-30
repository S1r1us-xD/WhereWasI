import React, { useEffect, useState } from "react";
import type { AppTheme } from "../types";

interface ThemeClockProps {
  theme: AppTheme;
  compact?: boolean;
}

export const ThemeClock: React.FC<ThemeClockProps> = ({ theme, compact = false }) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [use24h, setUse24h] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();

  const secDeg = seconds * 6;
  const minDeg = minutes * 6 + seconds * 0.1;
  const hrDeg = (hours % 12) * 30 + minutes * 0.5;

  const formattedTime = use24h
    ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
    : `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;

  const clockHint = "Click to toggle 12h / 24h";

  // 1. BOLD CARBON DIGITAL CHRONOGRAPH (Completely distinct from Gothic analog watch!)
  if (theme === "carbon") {
    const secStr = String(seconds).padStart(2, "0");
    return (
      <button
        type="button"
        className={`theme-clock carbon-clock ${compact ? "is-compact" : ""}`}
        onClick={() => setUse24h((v) => !v)}
        title={clockHint}
      >
        <span className="carbon-clock-led" aria-hidden="true" />
        <span className="clock-readout carbon-readout">
          {formattedTime}
          {!compact && <span className="carbon-clock-sec">:{secStr}</span>}
        </span>
      </button>
    );
  }

  // 2. GOTHIC CATHEDRAL WATCH CLOCK
  if (theme === "gothic") {
    return (
      <button
        type="button"
        className={`theme-clock gothic-clock ${compact ? "is-compact" : ""}`}
        onClick={() => setUse24h((v) => !v)}
        title={clockHint}
      >
        <svg
          className="clock-dial"
          width={compact ? 26 : 30}
          height={compact ? 26 : 30}
          viewBox="0 0 36 36"
          fill="none"
        >
          <circle cx="18" cy="18" r="16" fill="#12090a" stroke="#514646" strokeWidth="1.4" />
          <circle cx="18" cy="18" r="13.8" fill="#1d090a" stroke="#6c1415" strokeWidth="1" />
          <polygon points="18,5.5 19.3,7.6 18,9.4 16.7,7.6" fill="#dedce1" />
          <polygon points="30.5,18 28.4,19.3 26.6,18 28.4,16.7" fill="#dedce1" opacity="0.85" />
          <polygon points="18,30.5 19.3,28.4 18,26.6 16.7,28.4" fill="#dedce1" opacity="0.85" />
          <polygon points="5.5,18 7.6,19.3 9.4,18 7.6,16.7" fill="#dedce1" opacity="0.85" />
          <circle cx="18" cy="18" r="7.5" stroke="#514646" strokeWidth="0.6" strokeDasharray="2 2" opacity="0.55" />

          <g transform={`rotate(${hrDeg} 18 18)`}>
            <path d="M18 19.5V10.5" stroke="#dedce1" strokeWidth="1.9" strokeLinecap="round" />
          </g>
          <g transform={`rotate(${minDeg} 18 18)`}>
            <path d="M18 20V8.2" stroke="#dedce1" strokeWidth="1.3" strokeLinecap="round" />
          </g>
          <g transform={`rotate(${secDeg} 18 18)`}>
            <path d="M18 21.5V7" stroke="#9e2427" strokeWidth="0.9" strokeLinecap="round" />
          </g>
          <circle cx="18" cy="18" r="2.1" fill="#6c1415" stroke="#dedce1" strokeWidth="0.8" />
        </svg>

        <span className="clock-readout gothic-readout">{formattedTime}</span>
      </button>
    );
  }

  // 3. COZY CAT-EARED CLOCK
  return (
    <button
      type="button"
      className={`theme-clock cozy-clock ${compact ? "is-compact" : ""}`}
      onClick={() => setUse24h((v) => !v)}
      title={clockHint}
    >
      <svg
        className="clock-dial"
        width={compact ? 28 : 32}
        height={compact ? 28 : 32}
        viewBox="0 0 38 38"
        fill="none"
      >
        <path
          d="M8.5 14L6.5 5.5L15 10Z"
          fill="var(--cat-body)"
          stroke="var(--accent)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M29.5 14L31.5 5.5L23 10Z"
          fill="var(--cat-body)"
          stroke="var(--accent)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M9.5 12L8.5 8L12.8 10.5Z" fill="var(--cat-ear-inner)" />
        <path d="M28.5 12L29.5 8L25.2 10.5Z" fill="var(--cat-ear-inner)" />

        <circle cx="19" cy="21" r="14" fill="var(--bg-card)" stroke="var(--accent)" strokeWidth="1.7" />
        <circle cx="19" cy="21" r="11.5" fill="var(--bg-surface)" opacity="0.6" />

        <circle cx="19" cy="10.2" r="1.3" fill="var(--accent)" />
        <circle cx="29.8" cy="21" r="1.2" fill="var(--accent)" opacity="0.7" />
        <circle cx="19" cy="31.8" r="1.2" fill="var(--accent)" opacity="0.7" />
        <circle cx="8.2" cy="21" r="1.2" fill="var(--accent)" opacity="0.7" />

        <ellipse cx="13.2" cy="23.8" rx="1.8" ry="1.1" fill="var(--accent)" opacity="0.3" />
        <ellipse cx="24.8" cy="23.8" rx="1.8" ry="1.1" fill="var(--accent)" opacity="0.3" />

        <g transform={`rotate(${hrDeg} 19 21)`}>
          <path d="M19 21V14.2" stroke="var(--text-primary)" strokeWidth="2" strokeLinecap="round" />
        </g>
        <g transform={`rotate(${minDeg} 19 21)`}>
          <path d="M19 21V11.8" stroke="var(--text-primary)" strokeWidth="1.4" strokeLinecap="round" />
        </g>
        <g transform={`rotate(${secDeg} 19 21)`}>
          <path d="M19 23.5V11" stroke="var(--accent)" strokeWidth="1" strokeLinecap="round" />
        </g>
        <circle cx="19" cy="21" r="1.9" fill="var(--accent)" />
      </svg>

      <span className="clock-readout cozy-readout">{formattedTime}</span>
    </button>
  );
};
