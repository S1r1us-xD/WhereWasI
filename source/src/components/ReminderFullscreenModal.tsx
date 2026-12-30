import React, { useEffect, useState } from "react";
import { Bell, Check, Clock, Coffee } from "lucide-react";

export interface FiredReminderEvent {
  id: string;
  title: string;
  message: string;
  isBreak: boolean;
  breakDurationSeconds?: number;
}

interface ReminderFullscreenModalProps {
  event: FiredReminderEvent;
  onDismiss: () => void;
  onSnooze: (minutes: number) => void;
}

export const ReminderFullscreenModal: React.FC<ReminderFullscreenModalProps> = ({
  event,
  onDismiss,
  onSnooze,
}) => {
  const [breakCountdown, setBreakCountdown] = useState<number>(
    event.isBreak ? Math.max(0, event.breakDurationSeconds || 30) : 0
  );

  useEffect(() => {
    if (!event.isBreak || breakCountdown <= 0) return;
    const id = window.setInterval(() => {
      setBreakCountdown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [event.isBreak, breakCountdown > 0]);

  const now = new Date();
  const timeStr = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")} ${
    now.getHours() >= 12 ? "PM" : "AM"
  }`;

  const totalBreak = Math.max(1, event.breakDurationSeconds || 30);
  const breakProgress = event.isBreak
    ? Math.round(((totalBreak - breakCountdown) / totalBreak) * 100)
    : 0;

  return (
    <div className="fullscreen-reminder-overlay" role="dialog" aria-modal="true">
      <div className="fullscreen-reminder-card">
        <div className="fs-rem-badge">
          {event.isBreak ? <Coffee size={15} /> : <Bell size={15} />}
          <span>{event.isBreak ? "REGULAR BREAK" : "REMINDER"}</span>
          <span className="fs-rem-sep">·</span>
          <span>{timeStr}</span>
        </div>

        <h1 className="fs-rem-title">{event.title}</h1>

        {event.message && <p className="fs-rem-message">{event.message}</p>}

        {event.isBreak && (event.breakDurationSeconds || 0) > 0 && (
          <div className="fs-break-timer-box">
            <div className="fs-break-digits">
              {breakCountdown > 0 ? (
                <>
                  {String(Math.floor(breakCountdown / 60)).padStart(2, "0")}:
                  {String(breakCountdown % 60).padStart(2, "0")}
                </>
              ) : (
                "Break complete"
              )}
            </div>
            <div className="progress-track" style={{ maxWidth: 360, height: 6 }}>
              <div className="progress-fill" style={{ width: `${breakProgress}%` }} />
            </div>
          </div>
        )}

        <div className="fs-rem-actions">
          <button
            type="button"
            className="btn btn-primary btn-resume-big"
            onClick={onDismiss}
          >
            <Check size={16} />
            {event.isBreak ? "Back to reading" : "Done"}
          </button>

          <button
            type="button"
            className="btn btn-resume-big"
            onClick={() => onSnooze(5)}
          >
            <Clock size={15} />
            Snooze 5 min
          </button>

          <button
            type="button"
            className="btn btn-resume-big"
            onClick={() => onSnooze(15)}
          >
            Snooze 15 min
          </button>
        </div>
      </div>
    </div>
  );
};
