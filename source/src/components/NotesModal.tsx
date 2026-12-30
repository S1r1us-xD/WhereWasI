import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  Copy,
  Download,
  Edit3,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import { api } from "../api";
import type { Book, LibraryPayload } from "../types";

const NOTE_COLORS = [
  { id: "blue", label: "Steel Blue", hex: "#3b82f6" },
  { id: "crimson", label: "Crimson", hex: "#942022" },
  { id: "rose", label: "Rose", hex: "#de6b8f" },
  { id: "sage", label: "Sage", hex: "#6ea884" },
];

interface NotesModalProps {
  books: Book[];
  onLibraryUpdated: (payload: LibraryPayload) => void;
  onOpenBookAtPage: (book: Book, page: number) => void;
  onNotify: (msg: string, variant?: "gold" | "rose") => void;
  onClose: () => void;
}

export const NotesModal: React.FC<NotesModalProps> = ({
  books,
  onLibraryUpdated,
  onOpenBookAtPage,
  onNotify,
  onClose,
}) => {
  const [query, setQuery] = useState("");
  const [selectedBookId, setSelectedBookId] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Add-note form state
  const [creating, setCreating] = useState(false);
  const [newBookId, setNewBookId] = useState<string>(books[0]?.id || "");
  const [newPage, setNewPage] = useState<string>("1");
  const [newQuote, setNewQuote] = useState("");
  const [newText, setNewText] = useState("");
  const [newColor, setNewColor] = useState("blue");

  // Inline edit-note state
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editQuote, setEditQuote] = useState("");
  const [editText, setEditText] = useState("");
  const [editColor, setEditColor] = useState("blue");

  const allEntries = useMemo(() => {
    const list: {
      id: string;
      book: Book;
      page: number;
      quote?: string | null;
      text: string;
      color: string;
    }[] = [];
    for (const book of books) {
      for (const n of book.notes) {
        list.push({
          id: n.id,
          book,
          page: n.page,
          quote: n.quote,
          text: n.text,
          color: n.color,
        });
      }
    }
    return list;
  }, [books]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allEntries.filter((e) => {
      if (selectedBookId !== "all" && e.book.id !== selectedBookId) return false;
      if (!q) return true;
      return (
        (e.quote || "").toLowerCase().includes(q) ||
        e.text.toLowerCase().includes(q) ||
        e.book.title.toLowerCase().includes(q)
      );
    });
  }, [allEntries, query, selectedBookId]);

  const booksWithNotes = useMemo(
    () => books.filter((b) => b.notes.length > 0),
    [books]
  );

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      onNotify("Could not copy note.", "rose");
    }
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetBook = books.find((b) => b.id === newBookId) || books[0];
    if (!targetBook || (!newText.trim() && !newQuote.trim())) return;

    const parsedPage = Math.max(1, parseInt(newPage, 10) || 1);
    const clampedPage =
      targetBook.totalPages > 0 ? Math.min(parsedPage, targetBook.totalPages) : parsedPage;

    const updated = await api.addNote({
      bookId: targetBook.id,
      page: clampedPage,
      text: newText,
      quote: newQuote || null,
      color: newColor,
    });
    onLibraryUpdated(updated);
    setNewQuote("");
    setNewText("");
    setCreating(false);
    onNotify(`Saved note on page ${clampedPage}.`);
  };

  const startEdit = (entry: (typeof allEntries)[number]) => {
    setEditingKey(entry.id);
    setEditQuote(entry.quote || "");
    setEditText(entry.text);
    setEditColor(entry.color || "blue");
  };

  const handleSaveEdit = async (bookId: string, noteId: string) => {
    if (!editText.trim() && !editQuote.trim()) return;
    const updated = await api.updateNote({
      bookId,
      noteId,
      text: editText,
      quote: editQuote || null,
      color: editColor,
    });
    onLibraryUpdated(updated);
    setEditingKey(null);
    onNotify("Updated note.");
  };

  const handleDelete = async (bookId: string, noteId: string) => {
    const updated = await api.deleteNote(bookId, noteId);
    onLibraryUpdated(updated);
    onNotify("Deleted note.");
  };

  const handleExportBook = async (book: Book) => {
    try {
      const dest = await api.pickExportPath(book.title);
      if (!dest) return;
      await api.exportNotesMarkdown(book.id, dest);
      onNotify(`Exported "${book.title}" notes.`);
    } catch (err) {
      onNotify(`Export failed: ${String(err)}`, "rose");
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <StickyNote size={20} style={{ color: "var(--accent-bright)" }} />
            Notes
          </h2>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {books.length > 0 && !creating && (
              <button
                className="btn btn-primary"
                style={{ padding: "6px 12px", fontSize: "0.8rem" }}
                onClick={() => {
                  const chosen =
                    selectedBookId !== "all" ? selectedBookId : books[0]?.id || "";
                  const b = books.find((x) => x.id === chosen);
                  setNewBookId(chosen);
                  setNewPage(String(b?.currentPage || 1));
                  setCreating(true);
                }}
              >
                <Plus size={14} />
                New Note
              </button>
            )}
            <button className="btn btn-icon btn-ghost" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Create New Note Form */}
        {creating && (
          <form
            onSubmit={handleCreateNote}
            className="letter-parchment"
            style={{ padding: "16px 18px", marginBottom: 16 }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "1fr 110px", gap: 10, marginBottom: 10 }}>
              <div className="field-group" style={{ marginBottom: 0 }}>
                <label className="field-label">Book</label>
                <select
                  className="field-input"
                  value={newBookId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setNewBookId(id);
                    const b = books.find((x) => x.id === id);
                    if (b) setNewPage(String(b.currentPage || 1));
                  }}
                >
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group" style={{ marginBottom: 0 }}>
                <label className="field-label">Page</label>
                <input
                  type="number"
                  min={1}
                  className="field-input"
                  value={newPage}
                  onChange={(e) => setNewPage(e.target.value)}
                />
              </div>
            </div>

            <div className="field-group" style={{ marginBottom: 10 }}>
              <label className="field-label">Excerpt / Highlight (optional)</label>
              <input
                className="field-input"
                placeholder="Paste a line from the book…"
                value={newQuote}
                onChange={(e) => setNewQuote(e.target.value)}
              />
            </div>

            <div className="field-group" style={{ marginBottom: 12 }}>
              <label className="field-label">Note</label>
              <textarea
                className="field-textarea"
                rows={3}
                placeholder="Write your note…"
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                autoFocus
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", gap: 7 }}>
                {NOTE_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setNewColor(c.id)}
                    title={c.label}
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: "50%",
                      background: c.hex,
                      border: newColor === c.id ? "2px solid var(--text-primary)" : "1px solid transparent",
                      cursor: "pointer",
                    }}
                  />
                ))}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="btn" onClick={() => setCreating(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Note
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Search & Book Filter */}
        <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
          <div className="search-box" style={{ flex: 1, minWidth: 200 }}>
            <Search size={14} style={{ color: "var(--text-muted)" }} />
            <input
              placeholder="Search notes…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            className="field-input"
            style={{ width: "auto", minWidth: 165 }}
            value={selectedBookId}
            onChange={(e) => setSelectedBookId(e.target.value)}
          >
            <option value="all">All books ({allEntries.length})</option>
            {booksWithNotes.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title} ({b.notes.length})
              </option>
            ))}
          </select>
        </div>

        {/* Notes List */}
        {filtered.length === 0 ? (
          <div className="sidebar-empty" style={{ padding: "40px 20px" }}>
            {allEntries.length === 0
              ? books.length === 0
                ? "Add a PDF first, then take notes while reading or from here."
                : "No notes yet. Click New Note above or highlight text inside any PDF."
              : "No notes match your search."}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filtered.map((entry) => {
              const isEditing = editingKey === entry.id;
              const colHex = NOTE_COLORS.find((c) => c.id === entry.color)?.hex || "#3b82f6";
              const copyPayload = entry.quote
                ? `"${entry.quote}"${entry.text ? `\n${entry.text}` : ""} — ${entry.book.title} (p. ${entry.page})`
                : `${entry.text} — ${entry.book.title} (p. ${entry.page})`;

              return (
                <div
                  key={entry.id}
                  className="letter-parchment"
                  style={{
                    marginBottom: 0,
                    padding: "14px 16px",
                    borderLeft: `3px solid ${colHex}`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      marginBottom: 8,
                    }}
                  >
                    <button
                      className="btn btn-ghost"
                      style={{ padding: "2px 6px", fontSize: "0.78rem", color: "var(--accent-bright)" }}
                      onClick={() => {
                        onClose();
                        onOpenBookAtPage(entry.book, entry.page);
                      }}
                      title="Jump straight to this page"
                    >
                      <BookOpen size={13} />
                      {entry.book.title} · Page {entry.page}
                    </button>

                    <div style={{ display: "flex", gap: 4 }}>
                      <button
                        className="btn btn-icon btn-ghost"
                        style={{ width: 28, height: 28 }}
                        onClick={() => startEdit(entry)}
                        title="Edit note"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        className="btn btn-icon btn-ghost"
                        style={{ width: 28, height: 28 }}
                        onClick={() => handleCopy(entry.id, copyPayload)}
                        title="Copy"
                      >
                        {copiedId === entry.id ? <Check size={13} /> : <Copy size={13} />}
                      </button>
                      <button
                        className="btn btn-icon btn-ghost"
                        style={{ width: 28, height: 28 }}
                        onClick={() => handleExportBook(entry.book)}
                        title="Export book notes (.md)"
                      >
                        <Download size={13} />
                      </button>
                      <button
                        className="btn btn-icon btn-ghost"
                        style={{ width: 28, height: 28 }}
                        onClick={() => handleDelete(entry.book.id, entry.id)}
                        title="Delete note"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <input
                        className="field-input"
                        placeholder="Excerpt (optional)"
                        value={editQuote}
                        onChange={(e) => setEditQuote(e.target.value)}
                      />
                      <textarea
                        className="field-textarea"
                        rows={3}
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        autoFocus
                      />
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <div style={{ display: "flex", gap: 6 }}>
                          {NOTE_COLORS.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setEditColor(c.id)}
                              style={{
                                width: 16,
                                height: 16,
                                borderRadius: "50%",
                                background: c.hex,
                                border: editColor === c.id ? "2px solid var(--text-primary)" : "none",
                                cursor: "pointer",
                              }}
                            />
                          ))}
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: "5px 10px", fontSize: "0.78rem" }}
                            onClick={() => setEditingKey(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: "5px 10px", fontSize: "0.78rem" }}
                            onClick={() => handleSaveEdit(entry.book.id, entry.id)}
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {entry.quote && (
                        <p
                          style={{
                            fontFamily: "var(--font-serif)",
                            fontStyle: "italic",
                            fontSize: "1.08rem",
                            lineHeight: 1.5,
                            color: "var(--text-primary)",
                            marginBottom: entry.text ? 6 : 0,
                          }}
                        >
                          “{entry.quote}”
                        </p>
                      )}
                      {entry.text && (
                        <p style={{ fontSize: "0.86rem", color: "var(--text-secondary)", lineHeight: 1.55, whiteSpace: "pre-wrap" }}>
                          {entry.text}
                        </p>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
