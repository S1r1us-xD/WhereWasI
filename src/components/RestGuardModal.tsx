import React from "react";
import { Moon } from "lucide-react";

interface RestGuardModalProps {
  savedPage?: number | null;
  bookTitle?: string | null;
  onRestNow: () => void;
  onSnooze: () => void;
}

export const RestGuardModal: React.FC<RestGuardModalProps> = ({
  savedPage,
  bookTitle,
  onRestNow,
  onSnooze,
}) => {
  const now = new Date();
  const timeStr = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")} ${
    now.getHours() >= 12 ? "PM" : "AM"
  }`;

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ maxWidth: 460, textAlign: "center" }}>
        <div
          style={{
            width: 52,
            height: 52,
            margin: "0 auto 12px",
            borderRadius: "50%",
            background: "var(--accent-dim)",
            border: "1px solid var(--border-strong)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--accent-bright)",
          }}
        >
          <Moon size={22} />
        </div>

        <h2
          className="modal-title"
          style={{ justifyContent: "center", marginBottom: 12, fontSize: "1.55rem" }}
        >
          Late-Night Rest Guard · {timeStr}
        </h2>

        <div className="letter-parchment" style={{ textAlign: "left" }}>
          <div className="letter-body">
            {savedPage ? `Page ${savedPage}` : "Your current spot"}
            {bookTitle ? ` of "${bookTitle}"` : ""} is saved. Close the book for tonight or snooze
            for 15 minutes.
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
          <button
            className="btn btn-primary btn-resume-big"
            style={{ width: "100%" }}
            onClick={onRestNow}
          >
            Close book
          </button>

          <button
            className="btn btn-ghost"
            style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}
            onClick={onSnooze}
          >
            Snooze 15 min
          </button>
        </div>
      </div>
    </div>
  );
};
