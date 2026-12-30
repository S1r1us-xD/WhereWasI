import React from "react";
import type { AppTheme } from "../types";

interface AppLogoProps {
  theme: AppTheme;
  size?: number;
}

export const AppLogo: React.FC<AppLogoProps> = ({ theme, size = 44 }) => {
  const isGothic = theme === "gothic";
  const isCarbon = theme === "carbon";

  const bgStart = isCarbon ? "#0c969c" : isGothic ? "#6c1415" : "var(--accent-btn-start)";
  const bgEnd = isCarbon ? "#032f30" : isGothic ? "#240708" : "var(--accent-btn-end)";
  const strokeCol = isCarbon ? "#e6f4f5" : isGothic ? "#dedce1" : "#ffffff";
  const ribbonCol = isCarbon ? "#6ba3be" : isGothic ? "#b32428" : "#ffffff";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="app-logo-svg"
      aria-label="WhereWasI? Logo"
    >
      <defs>
        <linearGradient id="wwiCrestBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={bgStart} />
          <stop offset="100%" stopColor={bgEnd} />
        </linearGradient>
      </defs>

      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx={isCarbon ? "13" : "16"}
        fill="url(#wwiCrestBg)"
        stroke={strokeCol}
        strokeOpacity={isGothic || isCarbon ? "0.45" : "0.7"}
        strokeWidth="1.6"
      />

      <polygon
        points="32,10 35.5,14.5 32,19 28.5,14.5"
        fill={strokeCol}
        opacity="0.95"
      />

      <path
        d="M32 45C26.5 41.8 19 41.2 12 43V26C19 24.4 26.5 25.4 32 29"
        fill={isCarbon ? "#0b1120" : isGothic ? "#160d0f" : "rgba(255,255,255,0.22)"}
        stroke={strokeCol}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 45C37.5 41.8 45 41.2 52 43V26C45 24.4 37.5 25.4 32 29"
        fill={isCarbon ? "#0b1120" : isGothic ? "#160d0f" : "rgba(255,255,255,0.22)"}
        stroke={strokeCol}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d="M36 27.5V51L39.5 47.8L43 51V26.8"
        fill={ribbonCol}
        stroke={isCarbon ? "#0f172a" : isGothic ? "#dedce1" : "var(--accent-bright)"}
        strokeWidth="0.9"
      />
    </svg>
  );
};
