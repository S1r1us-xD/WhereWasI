import React, { useState } from "react";
import { Settings, Sparkles, X } from "lucide-react";
import type { AppSettings, AppTheme, CozyColor, ReaderLayout } from "../types";
import { COZY_PALETTES } from "./LibraryView";

interface SettingsModalProps {
  settings: AppSettings;
  onSave: (next: AppSettings) => Promise<void>;
  onOpenReminders: () => void;
  onReplaySplash: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onSave,
  onOpenReminders,
  onReplaySplash,
  onClose,
}) => {
  const [draft, setDraft] = useState<AppSettings>({ ...settings });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(draft);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <Settings size={20} style={{ color: "var(--accent-bright)" }} />
            Preferences
          </h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label">Display Name (optional)</label>
            <input
              className="field-input"
              placeholder="Leave blank for default greeting"
              value={draft.readerName}
              onChange={(e) => setDraft({ ...draft, readerName: e.target.value })}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Theme</label>
              <select
                className="field-input"
                value={draft.theme}
                onChange={(e) =>
                  setDraft({ ...draft, theme: e.target.value as AppTheme })
                }
              >
                <option value="carbon">Carbon (Bold Dark)</option>
                <option value="gothic">Gothic</option>
                <option value="cozy">Cozy</option>
              </select>
            </div>

            <div className="field-group">
              <label className="field-label">Default Book Layout</label>
              <select
                className="field-input"
                value={draft.defaultLayout}
                onChange={(e) =>
                  setDraft({ ...draft, defaultLayout: e.target.value as ReaderLayout })
                }
              >
                <option value="continuous">Continuous Scroll</option>
                <option value="single">Single Page Focus</option>
                <option value="spread">Two-Page Open Book</option>
              </select>
            </div>
          </div>

          {draft.theme === "cozy" && (
            <div className="field-group">
              <label className="field-label">Cozy Color Palette</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {COZY_PALETTES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`option-chip ${draft.cozyColor === p.id ? "active" : ""}`}
                    onClick={() => setDraft({ ...draft, cozyColor: p.id as CozyColor })}
                    style={{ flexDirection: "row", alignItems: "center", gap: 7 }}
                  >
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: "50%",
                        backgroundColor: p.dot,
                        display: "inline-block",
                      }}
                    />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Regular Break Interval (min, 0 = off)</label>
              <input
                type="number"
                min={0}
                max={360}
                className="field-input"
                value={draft.breakReminderMinutes}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    breakReminderMinutes: Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
            </div>

            <div className="field-group">
              <label className="field-label">Break Duration (seconds)</label>
              <input
                type="number"
                min={0}
                max={900}
                className="field-input"
                value={draft.breakDurationSeconds}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    breakDurationSeconds: Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Break Popup Message</label>
            <input
              className="field-input"
              value={draft.breakMessage}
              onChange={(e) => setDraft({ ...draft, breakMessage: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label className="field-label">Late-Night Rest Guard</label>
            <select
              className="field-input"
              value={draft.restGuardHour}
              onChange={(e) =>
                setDraft({ ...draft, restGuardHour: Number(e.target.value) })
              }
            >
              <option value={-1}>Off</option>
              <option value={23}>After 11:00 PM</option>
              <option value={0}>After 12:00 AM</option>
              <option value={1}>After 1:00 AM</option>
              <option value={2}>After 2:00 AM</option>
            </select>
          </div>

          <label className="toggle-row" style={{ cursor: "pointer" }}>
            <div>
              <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                Invert PDF Colors (Black ↔ White)
              </div>
              <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
                Dark reading mode for bright white PDFs (shortcut: I)
              </div>
            </div>
            <input
              type="checkbox"
              checked={draft.invertPdfColors}
              onChange={(e) => setDraft({ ...draft, invertPdfColors: e.target.checked })}
              style={{ width: 18, height: 18, accentColor: "var(--accent-crimson)" }}
            />
          </label>

          <label className="toggle-row" style={{ cursor: "pointer" }}>
            <div>
              <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                Auto-resume last book on launch
              </div>
              <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
                Jump straight back to your last saved page when opening the app
              </div>
            </div>
            <input
              type="checkbox"
              checked={draft.autoResumeOnLaunch}
              onChange={(e) => setDraft({ ...draft, autoResumeOnLaunch: e.target.checked })}
              style={{ width: 18, height: 18, accentColor: "var(--accent-crimson)" }}
            />
          </label>

          <label className="toggle-row" style={{ cursor: "pointer" }}>
            <div>
              <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                Show startup animation
              </div>
              <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
                Play the opening book animation when launching WhereWasI?
              </div>
            </div>
            <input
              type="checkbox"
              checked={draft.showSplashOnLaunch}
              onChange={(e) => setDraft({ ...draft, showSplashOnLaunch: e.target.checked })}
              style={{ width: 18, height: 18, accentColor: "var(--accent-crimson)" }}
            />
          </label>

          <label className="toggle-row" style={{ cursor: "pointer" }}>
            <div>
              <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                Background effects
              </div>
              <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
                Theme backdrop graphics behind the library
              </div>
            </div>
            <input
              type="checkbox"
              checked={draft.showAmbientBackdrop}
              onChange={(e) => setDraft({ ...draft, showAmbientBackdrop: e.target.checked })}
              style={{ width: 18, height: 18, accentColor: "var(--accent-crimson)" }}
            />
          </label>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 18,
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  onClose();
                  onOpenReminders();
                }}
              >
                Manage Reminders
              </button>
              <button
                type="button"
                className="btn btn-rose"
                onClick={() => {
                  onClose();
                  onReplaySplash();
                }}
              >
                <Sparkles size={14} />
                Replay Intro
              </button>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving…" : "Save Preferences"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
