import React from "react";
import { Keyboard, X } from "lucide-react";

interface ShortcutsModalProps {
  onClose: () => void;
}

const SHORTCUTS: [string, string][] = [
  ["← / → or PageUp / PageDown", "Previous / next page"],
  ["Ctrl + F", "Search exact lines inside the PDF"],
  ["B", "Toggle silk ribbon bookmark on current page"],
  ["I", "Invert PDF colors (Black ↔ White)"],
  ["+ / -", "Zoom in / zoom out"],
  ["0", "Fit page to window width"],
  ["R", "Rotate pages 90° clockwise"],
  ["F", "Toggle distraction-free fullscreen"],
  ["?", "Open / close this shortcuts guide"],
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <Keyboard size={20} style={{ color: "var(--accent-bright)" }} />
            Keyboard Shortcuts
          </h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {SHORTCUTS.map(([keys, desc]) => (
            <div
              key={keys}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: "9px 12px",
                borderRadius: 10,
                background: "var(--bg-surface)",
                border: "1px solid var(--border-subtle)",
                fontSize: "0.84rem",
              }}
            >
              <span style={{ color: "var(--text-secondary)" }}>{desc}</span>
              <kbd className="shortcut-kbd">{keys}</kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
