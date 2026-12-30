import React, { useCallback, useEffect, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Sparkles, Upload } from "lucide-react";
import { api } from "./api";
import { BookEditModal } from "./components/BookEditModal";
import { LibraryView } from "./components/LibraryView";
import { NotesModal } from "./components/NotesModal";
import { PdfReader } from "./components/PdfReader";
import {
  ReminderFullscreenModal,
  type FiredReminderEvent,
} from "./components/ReminderFullscreenModal";
import { RemindersModal } from "./components/RemindersModal";
import { RestGuardModal } from "./components/RestGuardModal";
import { SettingsModal } from "./components/SettingsModal";
import { ShortcutsModal } from "./components/ShortcutsModal";
import { SplashScreen } from "./components/SplashScreen";
import { ThemeBackdrop } from "./components/ThemeBackdrop";
import type { AppSettings, AppTheme, Book, CozyColor, LibraryPayload } from "./types";
import { audioEngine } from "./utils/ambientAudio";

interface Toast {
  id: number;
  message: string;
  variant: "gold" | "rose";
}

export const App: React.FC = () => {
  const [library, setLibrary] = useState<LibraryPayload | null>(null);
  const [showSplash, setShowSplash] = useState(true);
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [openAtPage, setOpenAtPage] = useState<number | null>(null);

  const [notesOpen, setNotesOpen] = useState(false);
  const [remindersModal, setRemindersModal] = useState<{ open: boolean; addMode: boolean }>({
    open: false,
    addMode: false,
  });
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [restSnoozeUntil, setRestSnoozeUntil] = useState<number>(0);
  const [restPrompt, setRestPrompt] = useState<{
    bookId: string;
    bookTitle: string;
    savedPage: number;
  } | null>(null);

  // Live Reminders & Regular Breaks state
  const [breakSecondsLeft, setBreakSecondsLeft] = useState<number>(45 * 60);
  const [firedReminder, setFiredReminder] = useState<FiredReminderEvent | null>(null);

  // Refs keep the 1-second scheduler drift-free across library state updates
  const libraryRef = useRef<LibraryPayload | null>(null);
  const firedReminderRef = useRef<FiredReminderEvent | null>(null);
  const nextTriggerMapRef = useRef<Record<string, number>>({});
  const firedMinuteStampRef = useRef<Record<string, string>>({});

  useEffect(() => {
    libraryRef.current = library;
  }, [library]);

  useEffect(() => {
    firedReminderRef.current = firedReminder;
  }, [firedReminder]);

  const notify = useCallback((message: string, variant: "gold" | "rose" = "gold") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const refreshLibrary = useCallback(async () => {
    const payload = await api.getLibrary();
    setLibrary(payload);
    return payload;
  }, []);

  // Sync break countdown only when the configured interval changes
  const breakMinsConfig = library?.settings.breakReminderMinutes ?? 45;
  useEffect(() => {
    setBreakSecondsLeft(breakMinsConfig > 0 ? breakMinsConfig * 60 : 0);
  }, [breakMinsConfig]);

  // Sync trigger targets when reminders list changes (and silently expire stale one-time reminders)
  useEffect(() => {
    const cur = library;
    if (!cur) return;
    const list = cur.settings.reminders || [];
    const now = Date.now();
    const map = nextTriggerMapRef.current;
    let expiredAny = false;

    const cleanedList = list.map((r) => {
      if (!r.enabled) {
        delete map[r.id];
        return r;
      }
      if (r.kind === "once") {
        const target = r.triggerAtMs || now + Math.max(1, r.intervalMinutes) * 60 * 1000;
        // If a one-time reminder expired >5 mins ago while the app was closed, disable quietly
        if (now - target > 5 * 60 * 1000) {
          delete map[r.id];
          expiredAny = true;
          return { ...r, enabled: false };
        }
        map[r.id] = target;
      } else if (r.kind === "interval") {
        if (!map[r.id]) {
          map[r.id] = now + Math.max(1, r.intervalMinutes) * 60 * 1000;
        }
      }
      return r;
    });

    const validIds = new Set(list.map((r) => r.id));
    for (const key of Object.keys(map)) {
      if (!validIds.has(key)) delete map[key];
    }

    if (expiredAny) {
      api
        .updateSettings({ ...cur.settings, reminders: cleanedList })
        .then(setLibrary)
        .catch(() => {});
    }
  }, [library?.settings.reminders]);

  // Single drift-free 1-second scheduler for Regular Breaks & Custom Reminders
  useEffect(() => {
    const id = window.setInterval(() => {
      const cur = libraryRef.current;
      if (!cur || firedReminderRef.current) return;

      const settings = cur.settings;
      const nowMs = Date.now();
      const nowDate = new Date(nowMs);
      const hhmmNow = `${String(nowDate.getHours()).padStart(2, "0")}:${String(
        nowDate.getMinutes()
      ).padStart(2, "0")}`;
      const dayStamp = `${nowDate.getFullYear()}-${nowDate.getMonth()}-${nowDate.getDate()}@${hhmmNow}`;

      // 1) Regular break countdown
      if (settings.breakReminderMinutes > 0) {
        setBreakSecondsLeft((prev) => {
          if (prev <= 1) {
            audioEngine.playSoftChime("done");
            setFiredReminder({
              id: "__regular_break__",
              title: "Take a break",
              message:
                settings.breakMessage ||
                "Look away from the screen, stretch, and grab some water.",
              isBreak: true,
              breakDurationSeconds: settings.breakDurationSeconds || 30,
            });
            return settings.breakReminderMinutes * 60;
          }
          return prev - 1;
        });
      }

      // 2) Custom user reminders
      for (const r of settings.reminders) {
        if (!r.enabled) continue;

        if (r.kind === "time") {
          if (r.timeHhmm === hhmmNow && firedMinuteStampRef.current[r.id] !== dayStamp) {
            firedMinuteStampRef.current[r.id] = dayStamp;
            audioEngine.playSoftChime("done");
            setFiredReminder({
              id: r.id,
              title: r.title,
              message: r.message,
              isBreak: false,
            });
            break;
          }
        } else {
          const target = nextTriggerMapRef.current[r.id];
          if (!target) continue;
          if (nowMs >= target) {
            audioEngine.playSoftChime("done");
            setFiredReminder({
              id: r.id,
              title: r.title,
              message: r.message,
              isBreak: false,
            });

            if (r.kind === "interval") {
              nextTriggerMapRef.current[r.id] =
                nowMs + Math.max(1, r.intervalMinutes) * 60 * 1000;
            } else {
              delete nextTriggerMapRef.current[r.id];
              const disabledList = settings.reminders.map((item) =>
                item.id === r.id ? { ...item, enabled: false } : item
              );
              api
                .updateSettings({ ...settings, reminders: disabledList })
                .then(setLibrary)
                .catch(() => {});
            }
            break;
          }
        }
      }
    }, 1000);

    return () => window.clearInterval(id);
  }, []);

  const importPaths = useCallback(
    async (paths: string[], openImmediately = true) => {
      const pdfPaths = paths.filter((p) => p.toLowerCase().endsWith(".pdf"));
      if (pdfPaths.length === 0) {
        notify("Select a valid .pdf file.", "rose");
        return;
      }

      let lastImportedBook: Book | null = null;
      for (const path of pdfPaths) {
        try {
          const res = await api.importPdfFromPath(path);
          lastImportedBook = res.book;
          if (res.alreadyExisted) {
            notify(`Resumed "${res.book.title}" at page ${res.book.currentPage}.`, "rose");
          } else {
            notify(`Added "${res.book.title}".`, "gold");
          }
        } catch (err) {
          notify(`Import failed: ${String(err)}`, "rose");
        }
      }

      await refreshLibrary();
      if (openImmediately && lastImportedBook) {
        setOpenAtPage(null);
        setActiveBookId(lastImportedBook.id);
      }
    },
    [notify, refreshLibrary]
  );

  // Initial load + handle CLI launch file
  useEffect(() => {
    (async () => {
      try {
        const payload = await refreshLibrary();
        if (!payload.settings.showSplashOnLaunch) {
          setShowSplash(false);
        }
        const launchFile = await api.takeLaunchFile();
        if (launchFile) {
          await importPaths([launchFile], true);
        } else if (payload.settings.autoResumeOnLaunch && payload.books.length > 0) {
          const next = payload.books.find((b) => b.shelf !== "finished") || payload.books[0];
          setOpenAtPage(null);
          setActiveBookId(next.id);
        }
      } catch (err) {
        notify(`Could not load library: ${String(err)}`, "rose");
      }
    })();
  }, [refreshLibrary, importPaths, notify]);

  // Global `?` shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      } else if (e.key === "Escape" && shortcutsOpen) {
        setShortcutsOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcutsOpen]);

  // Native Tauri drag-and-drop PDF import
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    (async () => {
      try {
        unlisten = await getCurrentWindow().onDragDropEvent((event) => {
          if (event.payload.type === "enter" || event.payload.type === "over") {
            setIsDraggingFile(true);
          } else if (event.payload.type === "leave") {
            setIsDraggingFile(false);
          } else if (event.payload.type === "drop") {
            setIsDraggingFile(false);
            if (event.payload.paths && event.payload.paths.length > 0) {
              importPaths(event.payload.paths, true);
            }
          }
        });
      } catch {
        // outside tauri window
      }
    })();

    return () => {
      if (unlisten) unlisten();
    };
  }, [importPaths]);

  const handlePickPdfFiles = async () => {
    try {
      const paths = await api.pickPdfFiles();
      if (paths.length > 0) {
        await importPaths(paths, true);
      }
    } catch (err) {
      notify(`Could not open file dialog: ${String(err)}`, "rose");
    }
  };

  const handleToggleFavorite = async (book: Book) => {
    const updated = await api.updateBookMeta({
      bookId: book.id,
      isFavorite: !book.isFavorite,
    });
    setLibrary(updated);
  };

  const handleDeleteBook = async (book: Book) => {
    const confirmed = window.confirm(
      `Remove "${book.title}" from your library? Your original PDF file on disk is not deleted.`
    );
    if (!confirmed) return;
    const updated = await api.deleteBook(book.id);
    setLibrary(updated);
    if (activeBookId === book.id) {
      setActiveBookId(null);
      setOpenAtPage(null);
    }
    notify(`Removed "${book.title}".`);
  };

  const rawTheme = library?.settings.theme;
  const activeTheme: AppTheme =
    rawTheme === "gothic" || rawTheme === "cozy" || rawTheme === "carbon"
      ? rawTheme
      : "carbon";
  const activeCozyColor: CozyColor = library?.settings.cozyColor || "pink";

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", activeTheme);
    document.documentElement.setAttribute("data-cozy-color", activeCozyColor);
  }, [activeTheme, activeCozyColor]);

  const handleSaveSettings = async (next: AppSettings) => {
    const updated = await api.updateSettings(next);
    setLibrary(updated);
    notify("Settings saved.", "gold");
  };

  const handleSwitchTheme = async (theme: AppTheme) => {
    if (!library || library.settings.theme === theme) return;
    const updated = await api.updateSettings({
      ...library.settings,
      theme,
    });
    setLibrary(updated);
  };

  const handleSwitchCozyColor = async (cozyColor: CozyColor) => {
    if (!library || library.settings.cozyColor === cozyColor) return;
    const updated = await api.updateSettings({
      ...library.settings,
      cozyColor,
    });
    setLibrary(updated);
  };

  const handleToggleInvert = async (invertPdfColors: boolean) => {
    if (!library) return;
    const updated = await api.updateSettings({
      ...library.settings,
      invertPdfColors,
    });
    setLibrary(updated);
  };

  const handleTriggerRestGuard = useCallback(
    (bookTitle: string, savedPage: number) => {
      audioEngine.playSoftChime("done");
      const closingId = activeBookId || "";
      setActiveBookId(null);
      setOpenAtPage(null);
      setRestPrompt({ bookId: closingId, bookTitle, savedPage });
      refreshLibrary();
    },
    [activeBookId, refreshLibrary]
  );

  const handleOpenBookGuarded = useCallback(
    (book: Book, specificPage: number | null = null) => {
      const target = library?.settings.restGuardHour ?? -1;
      if (target >= 0 && Date.now() > restSnoozeUntil) {
        const hr = new Date().getHours();
        const inWindow =
          target === 23 ? hr >= 23 || hr < 5 : hr >= target && hr < 5;
        if (inWindow) {
          audioEngine.playSoftChime("done");
          setRestPrompt({
            bookId: book.id,
            bookTitle: book.title,
            savedPage: specificPage || book.currentPage,
          });
          return;
        }
      }
      setOpenAtPage(specificPage);
      setActiveBookId(book.id);
    },
    [library?.settings.restGuardHour, restSnoozeUntil]
  );

  const handleSnoozeFiredReminder = (minutes: number) => {
    if (!firedReminder) return;
    if (firedReminder.isBreak) {
      setBreakSecondsLeft(minutes * 60);
    } else {
      const snoozeTarget = Date.now() + minutes * 60 * 1000;
      nextTriggerMapRef.current[firedReminder.id] = snoozeTarget;
      if (library) {
        const exists = library.settings.reminders.find((r) => r.id === firedReminder.id);
        if (exists && !exists.enabled) {
          const reEnabled = library.settings.reminders.map((r) =>
            r.id === firedReminder.id
              ? { ...r, enabled: true, triggerAtMs: snoozeTarget }
              : r
          );
          api
            .updateSettings({ ...library.settings, reminders: reEnabled })
            .then(setLibrary)
            .catch(() => {});
        }
      }
    }
    setFiredReminder(null);
    notify(`Snoozed for ${minutes} min.`);
  };

  const activeBook = library?.books.find((b) => b.id === activeBookId) || null;
  const activeReminderCount =
    library?.settings.reminders.filter((r) => r.enabled).length || 0;

  return (
    <>
      {showSplash && (
        <SplashScreen
          theme={activeTheme}
          onComplete={() => setShowSplash(false)}
        />
      )}

      {(library?.settings.showAmbientBackdrop ?? true) && !activeBook && (
        <ThemeBackdrop theme={activeTheme} />
      )}

      <div className="app-shell">
        {library && activeBook ? (
          <PdfReader
            book={activeBook}
            initialPage={openAtPage}
            settings={library.settings}
            restSnoozeUntil={restSnoozeUntil}
            onTriggerRestGuard={handleTriggerRestGuard}
            onLibraryUpdated={(updated) => setLibrary(updated)}
            onSwitchTheme={handleSwitchTheme}
            onSwitchCozyColor={handleSwitchCozyColor}
            onToggleInvert={handleToggleInvert}
            onOpenReminders={() => setRemindersModal({ open: true, addMode: false })}
            onOpenShortcuts={() => setShortcutsOpen(true)}
            onClose={() => {
              setActiveBookId(null);
              setOpenAtPage(null);
              refreshLibrary();
            }}
            onNotify={notify}
          />
        ) : library ? (
          <LibraryView
            books={library.books}
            settings={library.settings}
            stats={library.stats}
            onImportClick={handlePickPdfFiles}
            onOpenBook={(book) => handleOpenBookGuarded(book, null)}
            onOpenBookAtPage={(book, page) => handleOpenBookGuarded(book, page)}
            onToggleFavorite={handleToggleFavorite}
            onEditBook={(book) => setEditingBook(book)}
            onDeleteBook={handleDeleteBook}
            onSwitchTheme={handleSwitchTheme}
            onSwitchCozyColor={handleSwitchCozyColor}
            onOpenNotes={() => setNotesOpen(true)}
            onOpenReminders={() => setRemindersModal({ open: true, addMode: false })}
            onOpenShortcuts={() => setShortcutsOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            activeReminderCount={activeReminderCount}
            breakSecondsLeft={breakSecondsLeft}
            breakEnabled={library.settings.breakReminderMinutes > 0}
          />
        ) : null}
      </div>

      {/* Drag & Drop Overlay */}
      {isDraggingFile && (
        <div className="drag-drop-overlay">
          <div className="drag-drop-box">
            <Upload size={44} style={{ color: "var(--accent-bright)" }} />
            <h3>Drop PDF to open</h3>
            <p>Already in your library? It will resume at your last saved page.</p>
          </div>
        </div>
      )}

      {notesOpen && library && (
        <NotesModal
          books={library.books}
          onLibraryUpdated={(updated) => setLibrary(updated)}
          onOpenBookAtPage={(book, page) => handleOpenBookGuarded(book, page)}
          onNotify={notify}
          onClose={() => setNotesOpen(false)}
        />
      )}

      {remindersModal.open && library && (
        <RemindersModal
          settings={library.settings}
          startInAddMode={remindersModal.addMode}
          onSaveSettings={handleSaveSettings}
          onTestPopup={(ev) => {
            audioEngine.playSoftChime("done");
            setFiredReminder(ev);
          }}
          onClose={() => setRemindersModal({ open: false, addMode: false })}
        />
      )}

      {shortcutsOpen && <ShortcutsModal onClose={() => setShortcutsOpen(false)} />}

      {settingsOpen && library && (
        <SettingsModal
          settings={library.settings}
          onSave={handleSaveSettings}
          onOpenReminders={() => setRemindersModal({ open: true, addMode: false })}
          onReplaySplash={() => setShowSplash(true)}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {editingBook && (
        <BookEditModal
          book={editingBook}
          onSave={async (updates) => {
            const updated = await api.updateBookMeta({
              bookId: editingBook.id,
              title: updates.title,
              author: updates.author,
              shelf: updates.shelf,
              coverDataUrl: updates.coverDataUrl,
              resetCover: updates.resetCover,
            });
            setLibrary(updated);
            notify("Updated book details.");
          }}
          onClose={() => setEditingBook(null)}
        />
      )}

      {restPrompt && (
        <RestGuardModal
          bookTitle={restPrompt.bookTitle}
          savedPage={restPrompt.savedPage}
          onRestNow={() => {
            setRestPrompt(null);
            notify("Progress saved.", "rose");
          }}
          onSnooze={() => {
            const targetId = restPrompt.bookId;
            setRestSnoozeUntil(Date.now() + 15 * 60 * 1000);
            setRestPrompt(null);
            if (targetId) {
              setOpenAtPage(null);
              setActiveBookId(targetId);
            }
            notify("Snoozed 15 min.", "gold");
          }}
        />
      )}

      {/* Full-Screen Custom Reminder & Regular Break Takeover Popup */}
      {firedReminder && (
        <ReminderFullscreenModal
          event={firedReminder}
          onDismiss={() => setFiredReminder(null)}
          onSnooze={handleSnoozeFiredReminder}
        />
      )}

      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-item ${t.variant}`}>
            <Sparkles
              size={15}
              style={{
                color: t.variant === "rose" ? "var(--rose)" : "var(--accent-bright)",
                flexShrink: 0,
              }}
            />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </>
  );
};

export default App;
