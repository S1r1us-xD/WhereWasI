import React, { useMemo, useState } from "react";
import {
  Bell,
  Bookmark,
  BookOpen,
  ChevronDown,
  Clock,
  Edit3,
  Flame,
  Heart,
  Keyboard,
  Moon,
  Palette,
  Play,
  Plus,
  Search,
  Settings,
  Shield,
  StickyNote,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from "lucide-react";
import { formatDuration, formatRelativeTime, getTimeGreeting } from "../api";
import type { AppSettings, AppTheme, Book, CozyColor, ReadingStats } from "../types";
import { AMBIENT_TRACKS, audioEngine, type AmbientTrack } from "../utils/ambientAudio";
import { AppLogo } from "./AppLogo";
import { ButtonCat } from "./ButtonCat";
import { ThemeClock } from "./ThemeClock";

export const COZY_PALETTES: { id: CozyColor; label: string; dot: string }[] = [
  { id: "pink", label: "Blush Pink", dot: "#ea789b" },
  { id: "lavender", label: "Lavender", dot: "#9c7ae0" },
  { id: "matcha", label: "Matcha", dot: "#74b382" },
  { id: "peach", label: "Peach", dot: "#ed946b" },
  { id: "sky", label: "Sky", dot: "#73aae3" },
];

export const THEME_OPTIONS: { id: AppTheme; label: string; desc: string }[] = [
  { id: "carbon", label: "Carbon", desc: "Deep teal, steel & stealth dark" },
  { id: "gothic", label: "Gothic", desc: "Obsidian, crimson & smoke" },
  { id: "cozy", label: "Cozy", desc: "Soft pastel palette & cats" },
];

type ShelfSort = "recent" | "title" | "progress" | "added";

interface LibraryViewProps {
  books: Book[];
  settings: AppSettings;
  stats: ReadingStats;
  onImportClick: () => void;
  onOpenBook: (book: Book) => void;
  onOpenBookAtPage: (book: Book, page: number) => void;
  onToggleFavorite: (book: Book) => void;
  onEditBook: (book: Book) => void;
  onDeleteBook: (book: Book) => void;
  onSwitchTheme: (theme: AppTheme) => void;
  onSwitchCozyColor: (color: CozyColor) => void;
  onOpenNotes: () => void;
  onOpenReminders: () => void;
  onOpenShortcuts: () => void;
  onOpenSettings: () => void;
  activeReminderCount: number;
  breakSecondsLeft: number;
  breakEnabled: boolean;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  books,
  settings,
  stats,
  onImportClick,
  onOpenBook,
  onOpenBookAtPage,
  onToggleFavorite,
  onEditBook,
  onDeleteBook,
  onSwitchTheme,
  onSwitchCozyColor,
  onOpenNotes,
  onOpenReminders,
  onOpenShortcuts,
  onOpenSettings,
  activeReminderCount,
  breakSecondsLeft,
  breakEnabled,
}) => {
  const isCozy = settings.theme === "cozy";
  const [shelfFilter, setShelfFilter] = useState<"all" | "reading" | "favorites" | "finished">("all");
  const [sortBy, setSortBy] = useState<ShelfSort>("recent");
  const [search, setSearch] = useState("");
  const [audioPopover, setAudioPopover] = useState(false);
  const [themeDropdown, setThemeDropdown] = useState(false);
  const [ambientTrack, setAmbientTrack] = useState<AmbientTrack>(audioEngine.getTrack());
  const [ambientVolume, setAmbientVolume] = useState<number>(audioEngine.getVolume());
  const [noteIndex, setNoteIndex] = useState(0);

  const progressOf = (b: Book) => {
    if (!b.totalPages || b.totalPages <= 0) return 0;
    return Math.min(100, Math.round((b.currentPage / b.totalPages) * 100));
  };

  const allNotes = useMemo(() => {
    const items: { book: Book; page: number; quote?: string | null; text: string }[] = [];
    for (const b of books) {
      for (const n of b.notes) {
        if (n.text.trim() || (n.quote && n.quote.trim())) {
          items.push({ book: b, page: n.page, quote: n.quote, text: n.text });
        }
      }
    }
    return items;
  }, [books]);

  const continueBook = useMemo(() => {
    const active = books.filter((b) => b.shelf !== "finished");
    return active[0] || books[0] || null;
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = books.filter((b) => {
      if (shelfFilter === "reading" && b.shelf !== "reading") return false;
      if (shelfFilter === "finished" && b.shelf !== "finished") return false;
      if (shelfFilter === "favorites" && !b.isFavorite) return false;
      if (q) {
        const matchTitle = b.title.toLowerCase().includes(q);
        const matchAuthor = (b.author || "").toLowerCase().includes(q);
        return matchTitle || matchAuthor;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "title") {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === "progress") {
      sorted.sort((a, b) => progressOf(b) - progressOf(a));
    } else if (sortBy === "added") {
      sorted.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
    }
    return sorted;
  }, [books, shelfFilter, search, sortBy]);

  const handleAudioSelect = (track: AmbientTrack) => {
    audioEngine.setTrack(track);
    setAmbientTrack(track);
  };

  const activeThemeMeta =
    THEME_OPTIONS.find((t) => t.id === settings.theme) || THEME_OPTIONS[0];

  const themeIcon = (id: AppTheme) => {
    if (id === "carbon") return <Shield size={13} />;
    if (id === "gothic") return <Moon size={13} />;
    return <Heart size={13} />;
  };

  return (
    <div
      className="library-container"
      onClick={() => {
        if (audioPopover) setAudioPopover(false);
        if (themeDropdown) setThemeDropdown(false);
      }}
    >
      {/* Top Navbar */}
      <header className="editorial-nav">
        <div className="nav-monogram">
          <AppLogo theme={settings.theme} size={42} />
          <div>
            <div className="nav-brand-name">WhereWasI?</div>
            <div className="nav-brand-sub">pdf reader</div>
          </div>
          <ThemeClock theme={settings.theme} />
        </div>

        <nav className="nav-links">
          <div className="cat-btn-wrap">
            {isCozy && <ButtonCat variant="peek" align="center" />}
            <button
              className="nav-link-btn"
              onClick={onOpenNotes}
              title="View, create, and edit notes across all books"
            >
              <StickyNote size={14} />
              notes
            </button>
          </div>

          <button
            className={`nav-link-btn ${activeReminderCount > 0 || breakEnabled ? "active" : ""}`}
            onClick={onOpenReminders}
            title="Manage custom reminders & regular breaks"
          >
            <Bell size={14} />
            reminders
            {breakEnabled && breakSecondsLeft > 0 ? (
              <span className="nav-reminder-badge">
                {Math.floor(breakSecondsLeft / 60)}:
                {String(breakSecondsLeft % 60).padStart(2, "0")}
              </span>
            ) : activeReminderCount > 0 ? (
              <span className="nav-reminder-badge">{activeReminderCount}</span>
            ) : null}
          </button>

          {/* Ambient Sounds Popover */}
          <div className="popover-wrap" onClick={(e) => e.stopPropagation()}>
            <button
              className={`nav-link-btn ${ambientTrack !== "off" ? "active" : ""}`}
              onClick={() => {
                setAudioPopover((v) => !v);
                setThemeDropdown(false);
              }}
              title="Background reading audio"
            >
              {ambientTrack === "off" ? <VolumeX size={14} /> : <Volume2 size={14} />}
              sounds
            </button>
            {audioPopover && (
              <div className="popover-panel">
                <div className="popover-heading">Background Audio</div>
                <div className="option-grid">
                  {AMBIENT_TRACKS.map((t) => (
                    <button
                      key={t.id}
                      className={`option-chip ${ambientTrack === t.id ? "active" : ""}`}
                      onClick={() => handleAudioSelect(t.id)}
                    >
                      <span>{t.label}</span>
                      <span className="option-chip-hint">{t.hint}</span>
                    </button>
                  ))}
                </div>
                {ambientTrack !== "off" && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                    <Volume2 size={14} style={{ color: "var(--accent-bright)" }} />
                    <input
                      type="range"
                      min={0.04}
                      max={0.75}
                      step={0.03}
                      value={ambientVolume}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setAmbientVolume(v);
                        audioEngine.setVolume(v);
                      }}
                      style={{ flex: 1, accentColor: "var(--accent-crimson)" }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Clean Theme Dropdown Menu (Carbon / Gothic / Cozy) */}
          <div className="popover-wrap" onClick={(e) => e.stopPropagation()}>
            <button
              className={`nav-link-btn theme-dropdown-trigger ${themeDropdown ? "active" : ""}`}
              onClick={() => {
                setThemeDropdown((v) => !v);
                setAudioPopover(false);
              }}
              title="Switch theme"
            >
              <Palette size={14} />
              {activeThemeMeta.label}
              <ChevronDown size={13} />
            </button>
            {themeDropdown && (
              <div className="popover-panel" style={{ width: 245 }}>
                <div className="popover-heading">Theme</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {THEME_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      className={`option-chip ${settings.theme === t.id ? "active" : ""}`}
                      onClick={() => {
                        onSwitchTheme(t.id);
                        if (t.id !== "cozy") setThemeDropdown(false);
                      }}
                    >
                      <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        {themeIcon(t.id)}
                        {t.label}
                      </span>
                      <span className="option-chip-hint">{t.desc}</span>
                    </button>
                  ))}
                </div>

                {settings.theme === "cozy" && (
                  <>
                    <div className="popover-heading" style={{ marginTop: 6 }}>
                      Cozy Color
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", paddingTop: 2 }}>
                      {COZY_PALETTES.map((p) => (
                        <button
                          key={p.id}
                          className={`cozy-swatch ${settings.cozyColor === p.id ? "active" : ""}`}
                          style={{ backgroundColor: p.dot }}
                          onClick={() => onSwitchCozyColor(p.id)}
                          title={p.label}
                          aria-label={p.label}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            className="nav-link-btn"
            onClick={onOpenShortcuts}
            title="Keyboard shortcuts (?)"
          >
            <Keyboard size={14} />
          </button>

          <button className="nav-link-btn" onClick={onOpenSettings} title="Settings">
            <Settings size={14} />
          </button>

          <div className="cat-btn-wrap">
            {isCozy && <ButtonCat variant="playful" align="right" />}
            <button className="btn btn-primary" onClick={onImportClick}>
              <Plus size={15} />
              Add PDF
            </button>
          </div>
        </nav>
      </header>

      {/* Masthead */}
      <section className="editorial-masthead">
        <h1 className="masthead-title">WhereWasI?</h1>
        <p className="masthead-sub">{getTimeGreeting(settings.readerName)}</p>
      </section>

      {/* Continue Reading Card */}
      {continueBook && (
        <section className="resume-hero">
          <div className="resume-ribbon-deco" aria-hidden="true" />

          <div
            className="resume-cover"
            onClick={() => onOpenBook(continueBook)}
            style={{ cursor: "pointer" }}
          >
            {continueBook.coverDataUrl ? (
              <img src={continueBook.coverDataUrl} alt={continueBook.title} />
            ) : (
              <BookOpen size={38} style={{ color: "var(--accent-bright)", opacity: 0.7 }} />
            )}
          </div>

          <div>
            <div className="resume-badge">Continue Reading</div>
            <h2 className="resume-title">{continueBook.title}</h2>
            <div className="resume-meta">
              <span>
                <strong>
                  Page {continueBook.currentPage}
                  {continueBook.totalPages > 0 ? ` / ${continueBook.totalPages}` : ""}
                </strong>
              </span>
              {continueBook.totalPages > 0 && <span>{progressOf(continueBook)}%</span>}
              <span>{formatRelativeTime(continueBook.lastReadAt)}</span>
              {continueBook.bookmarks.length > 0 && (
                <span>
                  {continueBook.bookmarks.length} bookmark
                  {continueBook.bookmarks.length === 1 ? "" : "s"}
                </span>
              )}
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${Math.max(continueBook.currentPage > 1 ? 3 : 0, progressOf(continueBook))}%`,
                }}
              />
            </div>
          </div>

          <div className="resume-cta">
            <div className="cat-btn-wrap">
              {isCozy && <ButtonCat variant="sleepy" align="right" />}
              <button
                className="btn btn-primary btn-resume-big"
                onClick={() => onOpenBook(continueBook)}
              >
                <Play size={16} fill="currentColor" />
                Resume Page {continueBook.currentPage}
              </button>
            </div>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
              Scroll spot saved
            </span>
          </div>
        </section>
      )}

      {/* Stats Strip */}
      <section className="stats-strip">
        <div className="stat-card">
          <div className="stat-icon">
            <Flame size={18} />
          </div>
          <div>
            <div className="stat-value">
              {stats.streakDays} {stats.streakDays === 1 ? "day" : "days"}
            </div>
            <div className="stat-label">Streak</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon sage">
            <Clock size={18} />
          </div>
          <div>
            <div className="stat-value">{formatDuration(stats.todaySeconds)}</div>
            <div className="stat-label">Today</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <BookOpen size={18} />
          </div>
          <div>
            <div className="stat-value">
              {stats.totalBooks}{" "}
              <span style={{ fontSize: "0.78rem", fontWeight: 500, color: "var(--text-muted)" }}>
                ({stats.finishedBooks} done)
              </span>
            </div>
            <div className="stat-label">Books</div>
          </div>
        </div>

        <div
          className="stat-card"
          onClick={onOpenNotes}
          style={{ cursor: "pointer" }}
          title="Open Notes"
        >
          <div className="stat-icon rose">
            <Bookmark size={18} />
          </div>
          <div>
            <div className="stat-value">{stats.totalBookmarks + stats.totalNotes}</div>
            <div className="stat-label">Bookmarks & Notes</div>
          </div>
        </div>
      </section>

      {/* Recent Notes Strip */}
      {allNotes.length > 0 && (() => {
        const active = allNotes[noteIndex % allNotes.length];
        return (
          <section className="quote-treasury-card">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <span className="popover-heading" style={{ color: "var(--accent-bright)" }}>
                Recent Notes ({allNotes.length})
              </span>
              <div style={{ display: "flex", gap: 6 }}>
                {allNotes.length > 1 && (
                  <button
                    className="btn btn-ghost"
                    style={{ padding: "3px 9px", fontSize: "0.74rem" }}
                    onClick={() => setNoteIndex((i) => (i + 1) % allNotes.length)}
                  >
                    Next →
                  </button>
                )}
                <button
                  className="btn btn-ghost"
                  style={{ padding: "3px 9px", fontSize: "0.74rem" }}
                  onClick={onOpenNotes}
                >
                  Open Notes
                </button>
              </div>
            </div>
            <p
              className="treasury-quote-text"
              onClick={() => onOpenBookAtPage(active.book, active.page)}
              title="Open book at this page"
            >
              {active.quote ? `“${active.quote}”` : active.text}
            </p>
            {active.quote && active.text && (
              <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginBottom: 6 }}>
                {active.text}
              </p>
            )}
            <div className="treasury-quote-meta">
              <span>
                {active.book.title} · Page {active.page}
              </span>
            </div>
          </section>
        );
      })()}

      {/* Bookshelf */}
      {books.length === 0 ? (
        <section className="empty-library">
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: 14,
              background: "var(--accent-dim)",
              border: "1px solid var(--border-strong)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--accent-bright)",
            }}
          >
            <Upload size={24} />
          </div>
          <h2>No books yet</h2>
          <p>
            Drop a PDF anywhere on this window or click below. Your page, scroll position, and
            notes are saved automatically — even if you re-open the same file later.
          </p>
          <div className="cat-btn-wrap" style={{ marginTop: 12 }}>
            {isCozy && <ButtonCat variant="sleepy" align="right" />}
            <button className="btn btn-primary btn-resume-big" onClick={onImportClick}>
              <Plus size={16} />
              Add PDF
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="shelf-toolbar">
            <div className="shelf-tabs">
              {(
                [
                  ["all", `All (${books.length})`],
                  ["reading", "Reading"],
                  ["favorites", "Favorites"],
                  ["finished", "Finished"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  className={`shelf-tab ${shelfFilter === id ? "active" : ""}`}
                  onClick={() => setShelfFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <select
                className="field-input"
                style={{ width: "auto", padding: "7px 11px", fontSize: "0.82rem" }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ShelfSort)}
                aria-label="Sort books"
              >
                <option value="recent">Recently Read</option>
                <option value="title">Title (A–Z)</option>
                <option value="progress">Progress</option>
                <option value="added">Recently Added</option>
              </select>

              <div className="search-box">
                <Search size={15} style={{ color: "var(--text-muted)" }} />
                <input
                  placeholder="Filter books…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>

          {filteredBooks.length === 0 ? (
            <div className="sidebar-empty" style={{ padding: "48px 20px" }}>
              No books match this filter.
            </div>
          ) : (
            <div className="books-grid">
              {filteredBooks.map((book) => {
                const pct = progressOf(book);
                const statusLabel =
                  book.shelf === "finished"
                    ? "Done"
                    : book.totalPages > 0
                    ? `${pct}%`
                    : "Unread";

                return (
                  <article
                    key={book.id}
                    className="book-card"
                    onClick={() => onOpenBook(book)}
                  >
                    <div className="book-card-cover">
                      {book.coverDataUrl ? (
                        <img src={book.coverDataUrl} alt={book.title} />
                      ) : (
                        <div className="book-cover-fallback">
                          <BookOpen size={30} style={{ opacity: 0.75 }} />
                          <span className="book-cover-fallback-title">{book.title}</span>
                        </div>
                      )}

                      <div className="book-page-pill">
                        p. {book.currentPage}
                        {book.totalPages > 0 ? ` / ${book.totalPages}` : ""}
                      </div>

                      <div
                        className="book-card-actions"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          className={`book-mini-btn ${book.isFavorite ? "fav" : ""}`}
                          onClick={() => onToggleFavorite(book)}
                          title={book.isFavorite ? "Unfavorite" : "Favorite"}
                        >
                          <Heart size={14} fill={book.isFavorite ? "currentColor" : "none"} />
                        </button>
                        <button
                          className="book-mini-btn"
                          onClick={() => onEditBook(book)}
                          title="Edit details & cover"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          className="book-mini-btn"
                          onClick={() => onDeleteBook(book)}
                          title="Remove from library"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="book-card-body">
                      <h3 className="book-card-title" title={book.title}>
                        {book.title}
                      </h3>
                      {book.author && <div className="book-card-author">{book.author}</div>}

                      <div className="book-card-footer">
                        <div className="book-card-meta-row">
                          <span>{formatRelativeTime(book.lastReadAt)}</span>
                          <span style={{ color: "var(--accent-bright)" }}>{statusLabel}</span>
                        </div>
                        <div className="progress-track" style={{ height: 5 }}>
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
