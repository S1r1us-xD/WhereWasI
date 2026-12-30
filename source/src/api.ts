import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import type { AppSettings, ImportResult, LibraryPayload } from "./types";

export const api = {
  getLibrary: () => invoke<LibraryPayload>("get_library"),

  takeLaunchFile: () => invoke<string | null>("take_launch_file"),

  importPdfFromPath: (path: string) =>
    invoke<ImportResult>("import_pdf_from_path", { path }),

  importPdfBytes: (fileName: string, bytes: Uint8Array) =>
    invoke<ImportResult>("import_pdf_bytes", {
      fileName,
      bytes: Array.from(bytes),
    }),

  readBookBytes: async (bookId: string): Promise<Uint8Array> => {
    const raw = await invoke<ArrayBuffer | number[]>("read_book_bytes", {
      bookId,
    });
    if (raw instanceof ArrayBuffer) {
      return new Uint8Array(raw);
    }
    return new Uint8Array(raw);
  },

  updateReadingProgress: (params: {
    bookId: string;
    currentPage: number;
    scrollRatio: number;
    totalPages?: number;
    zoom?: number;
    secondsDelta?: number;
    pagesTurnedDelta?: number;
  }) => invoke<LibraryPayload>("update_reading_progress", params),

  saveBookCover: (bookId: string, coverDataUrl: string, totalPages?: number) =>
    invoke<void>("save_book_cover", { bookId, coverDataUrl, totalPages }),

  updateBookMeta: (params: {
    bookId: string;
    title?: string;
    author?: string;
    shelf?: string;
    isFavorite?: boolean;
    coverDataUrl?: string;
    resetCover?: boolean;
  }) => invoke<LibraryPayload>("update_book_meta", params),

  deleteBook: (bookId: string) =>
    invoke<LibraryPayload>("delete_book", { bookId }),

  addBookmark: (bookId: string, page: number, label: string) =>
    invoke<LibraryPayload>("add_bookmark", { bookId, page, label }),

  removeBookmark: (bookId: string, bookmarkId: string) =>
    invoke<LibraryPayload>("remove_bookmark", { bookId, bookmarkId }),

  addNote: (params: {
    bookId: string;
    page: number;
    text: string;
    quote?: string | null;
    color: string;
  }) => invoke<LibraryPayload>("add_note", params),

  updateNote: (params: {
    bookId: string;
    noteId: string;
    text: string;
    quote?: string | null;
    color: string;
  }) => invoke<LibraryPayload>("update_note", params),

  deleteNote: (bookId: string, noteId: string) =>
    invoke<LibraryPayload>("delete_note", { bookId, noteId }),

  updateSettings: (settings: AppSettings) =>
    invoke<LibraryPayload>("update_settings", { settings }),

  exportNotesMarkdown: (bookId: string, destPath: string) =>
    invoke<void>("export_notes_markdown", { bookId, destPath }),

  pickPdfFiles: async (): Promise<string[]> => {
    const selected = await open({
      title: "Add PDF Books to WhereWasI?",
      multiple: true,
      filters: [{ name: "PDF Documents", extensions: ["pdf"] }],
    });
    if (!selected) return [];
    return Array.isArray(selected) ? selected : [selected];
  },

  pickExportPath: async (defaultTitle: string): Promise<string | null> => {
    const safeName = defaultTitle.replace(/[^a-z0-9\-_ ]/gi, "").trim() || "reading-notes";
    const dest = await save({
      title: "Export Reading Journal",
      defaultPath: `${safeName}-notes.md`,
      filters: [{ name: "Markdown", extensions: ["md"] }],
    });
    return dest;
  },
};

export function formatDuration(totalSeconds: number): string {
  if (totalSeconds < 60) {
    return totalSeconds === 0 ? "0 min" : "< 1 min";
  }
  const mins = Math.floor(totalSeconds / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export function formatRelativeTime(iso?: string | null): string {
  if (!iso) return "Not opened yet";
  const then = new Date(iso).getTime();
  const diffSec = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function getTimeGreeting(name?: string): string {
  const hr = new Date().getHours();
  const suffix = name && name.trim() ? `, ${name.trim()}` : "";
  if (hr < 5) return `Late night${suffix}.`;
  if (hr < 12) return `Good morning${suffix}.`;
  if (hr < 17) return `Good afternoon${suffix}.`;
  if (hr < 21) return `Good evening${suffix}.`;
  return `Good night${suffix}.`;
}
