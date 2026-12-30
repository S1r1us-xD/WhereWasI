import React, { useState } from "react";
import { Bell, Coffee, Play, Plus, Trash2, X } from "lucide-react";
import type { AppSettings, Reminder, ReminderKind } from "../types";
import type { FiredReminderEvent } from "./ReminderFullscreenModal";

interface RemindersModalProps {
  settings: AppSettings;
  startInAddMode?: boolean;
  onSaveSettings: (next: AppSettings) => Promise<void>;
  onTestPopup: (event: FiredReminderEvent) => void;
  onClose: () => void;
}

export const RemindersModal: React.FC<RemindersModalProps> = ({
  settings,
  startInAddMode = false,
  onSaveSettings,
  onTestPopup,
  onClose,
}) => {
  const [tab, setTab] = useState<"custom" | "breaks">(startInAddMode ? "custom" : "custom");
  const [showForm, setShowForm] = useState(startInAddMode);

  // New reminder form
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [kind, setKind] = useState<ReminderKind>("interval");
  const [intervalMinutes, setIntervalMinutes] = useState("30");
  const [timeHhmm, setTimeHhmm] = useState("21:00");

  // Regular breaks draft
  const [breakMins, setBreakMins] = useState(String(settings.breakReminderMinutes));
  const [breakDur, setBreakDur] = useState(String(settings.breakDurationSeconds || 30));
  const [breakMsg, setBreakMsg] = useState(
    settings.breakMessage || "Look away from the screen, stretch, and grab some water."
  );

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const mins = Math.max(1, parseInt(intervalMinutes, 10) || 15);
    const created: Reminder = {
      id: `rem-${Date.now()}`,
      title: title.trim(),
      message: message.trim(),
      kind,
      intervalMinutes: mins,
      timeHhmm: kind === "time" ? timeHhmm : null,
      triggerAtMs: kind === "once" ? Date.now() + mins * 60 * 1000 : null,
      enabled: true,
    };
    await onSaveSettings({
      ...settings,
      reminders: [...settings.reminders, created],
    });
    setTitle("");
    setMessage("");
    setShowForm(false);
  };

  const handleToggleReminder = async (id: string) => {
    const next = settings.reminders.map((r) => {
      if (r.id !== id) return r;
      const enabled = !r.enabled;
      return {
        ...r,
        enabled,
        triggerAtMs:
          enabled && r.kind === "once"
            ? Date.now() + Math.max(1, r.intervalMinutes) * 60 * 1000
            : r.triggerAtMs,
      };
    });
    await onSaveSettings({ ...settings, reminders: next });
  };

  const handleDeleteReminder = async (id: string) => {
    await onSaveSettings({
      ...settings,
      reminders: settings.reminders.filter((r) => r.id !== id),
    });
  };

  const handleSaveBreakConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedInterval = Math.max(0, parseInt(breakMins, 10) || 0);
    const parsedDur = Math.max(0, parseInt(breakDur, 10) || 0);
    await onSaveSettings({
      ...settings,
      breakReminderMinutes: parsedInterval,
      breakDurationSeconds: parsedDur,
      breakMessage: breakMsg.trim() || "Time for a quick break.",
    });
  };

  const formatSchedule = (r: Reminder) => {
    if (r.kind === "time") return `Daily at ${r.timeHhmm || "21:00"}`;
    if (r.kind === "once") return `Once (in ${r.intervalMinutes} min)`;
    return `Every ${r.intervalMinutes} min`;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <Bell size={20} style={{ color: "var(--accent-bright)" }} />
            Reminders & Breaks
          </h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="shelf-tabs" style={{ marginBottom: 16, width: "fit-content" }}>
          <button
            className={`shelf-tab ${tab === "custom" ? "active" : ""}`}
            onClick={() => setTab("custom")}
          >
            Custom Reminders ({settings.reminders.length})
          </button>
          <button
            className={`shelf-tab ${tab === "breaks" ? "active" : ""}`}
            onClick={() => setTab("breaks")}
          >
            Regular Breaks
          </button>
        </div>

        {tab === "custom" ? (
          <>
            {!showForm ? (
              <div style={{ marginBottom: 14 }}>
                <button
                  className="btn btn-primary"
                  onClick={() => setShowForm(true)}
                >
                  <Plus size={15} />
                  Add Custom Reminder
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleAddReminder}
                className="letter-parchment"
                style={{ padding: "16px 18px", marginBottom: 16 }}
              >
                <div className="field-group">
                  <label className="field-label">Reminder Title</label>
                  <input
                    className="field-input"
                    placeholder="e.g. Drink water, Posture check, Stop reading"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                <div className="field-group">
                  <label className="field-label">Message (optional)</label>
                  <input
                    className="field-input"
                    placeholder="Shown on the full-screen popup"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div className="field-group">
                    <label className="field-label">Schedule Type</label>
                    <select
                      className="field-input"
                      value={kind}
                      onChange={(e) => setKind(e.target.value as ReminderKind)}
                    >
                      <option value="interval">Repeat every X minutes</option>
                      <option value="once">One-time in X minutes</option>
                      <option value="time">Specific time daily</option>
                    </select>
                  </div>

                  {kind === "time" ? (
                    <div className="field-group">
                      <label className="field-label">Time</label>
                      <input
                        type="time"
                        className="field-input"
                        value={timeHhmm}
                        onChange={(e) => setTimeHhmm(e.target.value)}
                        required
                      />
                    </div>
                  ) : (
                    <div className="field-group">
                      <label className="field-label">Minutes</label>
                      <input
                        type="number"
                        min={1}
                        max={720}
                        className="field-input"
                        value={intervalMinutes}
                        onChange={(e) => setIntervalMinutes(e.target.value)}
                        required
                      />
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
                  <button type="button" className="btn" onClick={() => setShowForm(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save Reminder
                  </button>
                </div>
              </form>
            )}

            {settings.reminders.length === 0 ? (
              <div className="sidebar-empty" style={{ padding: "32px 16px" }}>
                No custom reminders yet. Add one above — when it triggers, a full-screen popup will
                alert you without losing your page.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                {settings.reminders.map((r) => (
                  <div
                    key={r.id}
                    className="toggle-row"
                    style={{ marginBottom: 0, gap: 12 }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontSize: "0.88rem",
                          fontWeight: 600,
                          opacity: r.enabled ? 1 : 0.5,
                        }}
                      >
                        {r.title}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: 2 }}>
                        {formatSchedule(r)}
                        {r.message ? ` · ${r.message}` : ""}
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: "4px 8px", fontSize: "0.74rem" }}
                        onClick={() => {
                          onClose();
                          onTestPopup({
                            id: r.id,
                            title: r.title,
                            message: r.message,
                            isBreak: false,
                          });
                        }}
                        title="Preview full-screen popup"
                      >
                        <Play size={12} />
                        Test
                      </button>

                      <input
                        type="checkbox"
                        checked={r.enabled}
                        onChange={() => handleToggleReminder(r.id)}
                        style={{ width: 17, height: 17, accentColor: "var(--accent)" }}
                        title="Enable / disable"
                      />

                      <button
                        type="button"
                        className="btn btn-icon btn-ghost"
                        style={{ width: 28, height: 28 }}
                        onClick={() => handleDeleteReminder(r.id)}
                        title="Delete reminder"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <form onSubmit={handleSaveBreakConfig}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className="field-group">
                <label className="field-label">Break Every (minutes, 0 = off)</label>
                <input
                  type="number"
                  min={0}
                  max={360}
                  className="field-input"
                  value={breakMins}
                  onChange={(e) => setBreakMins(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label">Break Countdown (seconds)</label>
                <input
                  type="number"
                  min={0}
                  max={900}
                  className="field-input"
                  value={breakDur}
                  onChange={(e) => setBreakDur(e.target.value)}
                />
              </div>
            </div>

            <div className="field-group">
              <label className="field-label">Break Screen Message</label>
              <textarea
                className="field-textarea"
                rows={2}
                value={breakMsg}
                onChange={(e) => setBreakMsg(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  onClose();
                  onTestPopup({
                    id: "break-preview",
                    title: "Take a quick break",
                    message: breakMsg,
                    isBreak: true,
                    breakDurationSeconds: Math.max(5, parseInt(breakDur, 10) || 30),
                  });
                }}
              >
                <Coffee size={14} />
                Preview Break Screen
              </button>

              <button type="submit" className="btn btn-primary">
                Save Break Schedule
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
