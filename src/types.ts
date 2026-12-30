export interface Bookmark {
  id: string;
  page: number;
  label: string;
  createdAt: string;
}

export interface Note {
  id: string;
  page: number;
  text: string;
  quote?: string | null;
  color: string;
  createdAt: string;
}

export interface Book {
  id: string;
  hash: string;
  title: string;
  author?: string | null;
  fileName: string;
  storedPath: string;
  fileSize: number;
  totalPages: number;
  currentPage: number;
  scrollRatio: number;
  zoom: number;
  coverDataUrl?: string | null;
  bookmarks: Bookmark[];
  notes: Note[];
  isFavorite: boolean;
  shelf: "reading" | "want" | "finished" | string;
  readingSeconds: number;
  addedAt: string;
  lastReadAt?: string | null;
}

export type AppTheme = "carbon" | "gothic" | "cozy";
export type CozyColor = "pink" | "lavender" | "matcha" | "peach" | "sky";
export type ReaderLayout = "continuous" | "single" | "spread";

export type ReminderKind = "interval" | "time" | "once";

export interface Reminder {
  id: string;
  title: string;
  message: string;
  kind: ReminderKind;
  intervalMinutes: number;
  timeHhmm?: string | null;
  triggerAtMs?: number | null;
  enabled: boolean;
}

export interface AppSettings {
  readerName: string;
  theme: AppTheme;
  cozyColor: CozyColor;
  invertPdfColors: boolean;
  defaultLayout: ReaderLayout | string;
  autoResumeOnLaunch: boolean;
  showSplashOnLaunch: boolean;
  showAmbientBackdrop: boolean;
  showRemindersBar: boolean;
  breakReminderMinutes: number;
  breakDurationSeconds: number;
  breakMessage: string;
  restGuardHour: number; // -1 = off, or hour (23, 0, 1, 2)
  reminders: Reminder[];
}

export interface ReadingStats {
  streakDays: number;
  todaySeconds: number;
  totalSeconds: number;
  totalBooks: number;
  finishedBooks: number;
  totalBookmarks: number;
  totalNotes: number;
}

export interface LibraryPayload {
  books: Book[];
  settings: AppSettings;
  stats: ReadingStats;
}

export interface ImportResult {
  book: Book;
  alreadyExisted: boolean;
}
