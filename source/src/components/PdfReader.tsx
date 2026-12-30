import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  ArrowLeft,
  Bell,
  Bookmark as BookmarkIcon,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Contrast,
  Download,
  Edit3,
  FileText,
  Flame,
  Hourglass,
  Keyboard,
  Maximize2,
  Minimize2,
  PanelLeft,
  Quote,
  RotateCw,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { api } from "../api";
import type {
  AppSettings,
  AppTheme,
  Book,
  CozyColor,
  LibraryPayload,
  Note,
  ReaderLayout,
} from "../types";
import { AMBIENT_TRACKS, audioEngine, type AmbientTrack } from "../utils/ambientAudio";
import { COZY_PALETTES } from "./LibraryView";
import { PdfPageCanvas } from "./PdfPageCanvas";
import { ThemeClock } from "./ThemeClock";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface OutlineItem {
  title: string;
  pageNumber: number | null;
  level: number;
}

interface SearchHit {
  page: number;
  occurrenceOnPage: number;
  before: string;
  match: string;
  after: string;
}

interface PdfReaderProps {
  book: Book;
  initialPage?: number | null;
  settings: AppSettings;
  restSnoozeUntil: number;
  onTriggerRestGuard: (bookTitle: string, savedPage: number) => void;
  onLibraryUpdated: (payload: LibraryPayload) => void;
  onSwitchTheme: (theme: AppTheme) => void;
  onSwitchCozyColor: (color: CozyColor) => void;
  onToggleInvert: (inverted: boolean) => void;
  onOpenReminders: () => void;
  onOpenShortcuts: () => void;
  onClose: () => void;
  onNotify: (message: string, variant?: "gold" | "rose") => void;
}

const NOTE_COLORS = [
  { id: "blue", label: "Steel Blue", hex: "#3b82f6" },
  { id: "crimson", label: "Crimson", hex: "#942022" },
  { id: "rose", label: "Rose", hex: "#de6b8f" },
  { id: "sage", label: "Sage", hex: "#6ea884" },
];

export const PdfReader: React.FC<PdfReaderProps> = ({
  book,
  initialPage = null,
  settings,
  restSnoozeUntil,
  onTriggerRestGuard,
  onLibraryUpdated,
  onSwitchTheme,
  onSwitchCozyColor,
  onToggleInvert,
  onOpenReminders,
  onOpenShortcuts,
  onClose,
  onNotify,
}) => {
  const startPage = Math.max(1, initialPage || book.currentPage || 1);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [totalPages, setTotalPages] = useState<number>(book.totalPages || 0);
  const [currentPage, setCurrentPage] = useState<number>(startPage);
  const [pageInput, setPageInput] = useState<string>(String(startPage));

  const [zoom, setZoom] = useState<number>(book.zoom > 0.35 ? book.zoom : 1.1);
  const [rotation, setRotation] = useState<number>(0);
  const [basePageSize, setBasePageSize] = useState<{ w: number; h: number }>({ w: 612, h: 792 });
  const [pageDims, setPageDims] = useState<Record<number, { w: number; h: number }>>({});

  const [invertColors, setInvertColors] = useState<boolean>(
    Boolean(settings.invertPdfColors)
  );
  const [layout, setLayout] = useState<ReaderLayout>(
    (settings.defaultLayout as ReaderLayout) || "continuous"
  );

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<"toc" | "bookmarks" | "notes" | "search">("bookmarks");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [layoutPopover, setLayoutPopover] = useState(false);
  const [audioPopover, setAudioPopover] = useState(false);
  const [timerPopover, setTimerPopover] = useState(false);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(0);
  const [ambientTrack, setAmbientTrack] = useState<AmbientTrack>(audioEngine.getTrack());
  const [ambientVolume, setAmbientVolume] = useState<number>(audioEngine.getVolume());

  const [savedIndicator, setSavedIndicator] = useState<string>(`Saved · p.${Math.max(1, book.currentPage || 1)}`);
  const [jumpBackPage, setJumpBackPage] = useState<number | null>(null);

  // Outline / TOC
  const [outline, setOutline] = useState<OutlineItem[]>([]);

  // Bookmarks form
  const [bookmarkLabel, setBookmarkLabel] = useState("");

  // Notes form, inline editing & selected text capture
  const [noteText, setNoteText] = useState("");
  const [noteQuote, setNoteQuote] = useState("");
  const [noteColor, setNoteColor] = useState("blue");
  const [selectedQuote, setSelectedQuote] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState("");
  const [editNoteQuote, setEditNoteQuote] = useState("");
  const [editNoteColor, setEditNoteColor] = useState("blue");

  // In-book search (exact line highlighting & scroll-to-line)
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearchTerm, setActiveSearchTerm] = useState("");
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [activeHitIdx, setActiveHitIdx] = useState<number>(-1);
  const [searchScrollNonce, setSearchScrollNonce] = useState<number>(0);
  const [searching, setSearching] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const hasRestoredPositionRef = useRef(false);
  const isProgrammaticScrollRef = useRef(false);

  // Mutable tracking refs for reliable auto-saving on unmount & intervals
  const latestProgressRef = useRef({
    page: startPage,
    scrollRatio: initialPage ? 0 : book.scrollRatio || 0,
    totalPages: book.totalPages || 0,
    zoom: book.zoom > 0.35 ? book.zoom : 1.1,
    pendingSeconds: 0,
    pendingPagesTurned: 0,
  });

  const bookmarkedPagesSet = useMemo(
    () => new Set(book.bookmarks.map((b) => b.page)),
    [book.bookmarks]
  );

  const flushProgress = useCallback(
    async (silent = true) => {
      const p = latestProgressRef.current;
      const secs = p.pendingSeconds;
      const turns = p.pendingPagesTurned;
      p.pendingSeconds = 0;
      p.pendingPagesTurned = 0;

      try {
        const updated = await api.updateReadingProgress({
          bookId: book.id,
          currentPage: p.page,
          scrollRatio: p.scrollRatio,
          totalPages: p.totalPages || undefined,
          zoom: p.zoom,
          secondsDelta: secs,
          pagesTurnedDelta: turns,
        });
        onLibraryUpdated(updated);
        setSavedIndicator(`Saved · p.${p.page}`);
      } catch (err) {
        if (!silent) {
          onNotify(`Could not save progress: ${String(err)}`, "rose");
        }
      }
    },
    [book.id, onLibraryUpdated, onNotify]
  );

  // Load PDF bytes from Rust backend
  useEffect(() => {
    let active = true;
    let loadedDoc: pdfjsLib.PDFDocumentProxy | null = null;
    hasRestoredPositionRef.current = false;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const bytes = await api.readBookBytes(book.id);
        if (!active) return;

        const loadingTask = pdfjsLib.getDocument({ data: bytes });
        const doc = await loadingTask.promise;
        if (!active) {
          doc.destroy();
          return;
        }

        loadedDoc = doc;
        setPdfDoc(doc);
        setTotalPages(doc.numPages);
        latestProgressRef.current.totalPages = doc.numPages;

        const safeInitialPage = Math.min(Math.max(1, initialPage || book.currentPage || 1), doc.numPages);
        setCurrentPage(safeInitialPage);
        setPageInput(String(safeInitialPage));
        latestProgressRef.current.page = safeInitialPage;

        // Inspect page 1 dimensions for crisp initial placeholders & cover thumbnail
        const firstPage = await doc.getPage(1);
        const vp1 = firstPage.getViewport({ scale: 1 });
        setBasePageSize({ w: vp1.width, h: vp1.height });

        // Fit width nicely on first open if book has never had a custom zoom saved
        if (book.zoom === 1.0 && viewportRef.current) {
          const availW = Math.max(480, viewportRef.current.clientWidth - 96);
          const fitScale = Math.min(1.45, Math.max(0.85, availW / vp1.width));
          setZoom(Number(fitScale.toFixed(2)));
          latestProgressRef.current.zoom = Number(fitScale.toFixed(2));
        }

        // Generate & cache cover thumbnail if missing
        if (!book.coverDataUrl) {
          const thumbScale = 260 / vp1.width;
          const thumbVp = firstPage.getViewport({ scale: thumbScale });
          const off = document.createElement("canvas");
          off.width = Math.round(thumbVp.width);
          off.height = Math.round(thumbVp.height);
          const octx = off.getContext("2d");
          if (octx) {
            octx.fillStyle = "#ffffff";
            octx.fillRect(0, 0, off.width, off.height);
            await firstPage.render({ canvasContext: octx, viewport: thumbVp }).promise;
            const dataUrl = off.toDataURL("image/jpeg", 0.8);
            await api.saveBookCover(book.id, dataUrl, doc.numPages);
          }
        }

        // Parse PDF Table of Contents (Outline)
        try {
          const rawOutline = await doc.getOutline();
          if (rawOutline && rawOutline.length > 0 && active) {
            const flat: OutlineItem[] = [];
            const walk = async (
              items: typeof rawOutline,
              level: number
            ) => {
              for (const item of items) {
                let pageNumber: number | null = null;
                try {
                  const dest =
                    typeof item.dest === "string"
                      ? await doc.getDestination(item.dest)
                      : item.dest;
                  if (Array.isArray(dest) && dest[0]) {
                    const idx = await doc.getPageIndex(dest[0]);
                    pageNumber = idx + 1;
                  }
                } catch {
                  // skip unresolvable outline dest
                }
                flat.push({ title: item.title, pageNumber, level });
                if (item.items && item.items.length > 0 && flat.length < 250) {
                  await walk(item.items, level + 1);
                }
              }
            };
            await walk(rawOutline, 0);
            if (active) setOutline(flat);
          }
        } catch {
          // Outline optional
        }

        setLoading(false);

        if (safeInitialPage > 1) {
          onNotify(
            `Resumed at Page ${safeInitialPage} of ${doc.numPages}.`,
            "gold"
          );
        }
      } catch (err) {
        if (active) {
          setError(`Could not open PDF: ${String(err)}`);
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
      if (loadedDoc) {
        loadedDoc.destroy();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id]);

  // Restore exact page & scroll ratio once continuous layout mounts
  useEffect(() => {
    if (!pdfDoc || loading || hasRestoredPositionRef.current) return;
    if (layout !== "continuous") {
      hasRestoredPositionRef.current = true;
      return;
    }

    const timer = window.setTimeout(() => {
      const container = viewportRef.current;
      if (!container) return;
      const targetEl = container.querySelector(
        `[data-page-number="${currentPage}"]`
      ) as HTMLElement | null;
      if (targetEl) {
        isProgrammaticScrollRef.current = true;
        const offsetInsidePage = (book.scrollRatio || 0) * targetEl.offsetHeight;
        container.scrollTop = Math.max(0, targetEl.offsetTop - 20 + offsetInsidePage);
        window.setTimeout(() => {
          isProgrammaticScrollRef.current = false;
        }, 180);
      }
      hasRestoredPositionRef.current = true;
    }, 80);

    return () => window.clearTimeout(timer);
  }, [pdfDoc, loading, layout, currentPage, book.scrollRatio]);

  // Periodic reading-time tracker + auto-save heartbeat + optional rest guard
  useEffect(() => {
    const tick = window.setInterval(() => {
      latestProgressRef.current.pendingSeconds += 5;
    }, 5000);

    const autosave = window.setInterval(() => {
      flushProgress(true);
    }, 15000);

    // Optional configurable Late-Night Rest Guard
    let guardTriggered = false;
    const checkRestGuard = async () => {
      if (guardTriggered || settings.restGuardHour < 0) return;
      const hr = new Date().getHours();
      const target = settings.restGuardHour;
      const inWindow =
        target === 23 ? hr >= 23 || hr < 5 : hr >= target && hr < 5;
      if (inWindow && Date.now() > restSnoozeUntil) {
        guardTriggered = true;
        await flushProgress(true);
        if (isFullscreen) {
          try {
            await getCurrentWindow().setFullscreen(false);
          } catch {
            // ignore
          }
        }
        onTriggerRestGuard(book.title, latestProgressRef.current.page);
      }
    };
    checkRestGuard();
    const guardInterval = window.setInterval(checkRestGuard, 20000);

    const handleBeforeUnload = () => {
      flushProgress(true);
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.clearInterval(tick);
      window.clearInterval(autosave);
      window.clearInterval(guardInterval);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      flushProgress(true);
    };
  }, [
    flushProgress,
    settings.breakReminderMinutes,
    settings.restGuardHour,
    restSnoozeUntil,
    book.title,
    isFullscreen,
    onTriggerRestGuard,
    onNotify,
  ]);

  // Reading session countdown timer (15m / 25m / 45m)
  useEffect(() => {
    if (timerSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          audioEngine.playSoftChime("done");
          onNotify("Reading session timer finished — great job!", "rose");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerSecondsLeft > 0, onNotify]);

  // Debounced save on page or zoom change
  useEffect(() => {
    if (!pdfDoc) return;
    latestProgressRef.current.page = currentPage;
    latestProgressRef.current.zoom = zoom;
    setPageInput(String(currentPage));

    const t = window.setTimeout(() => {
      flushProgress(true);
    }, 450);
    return () => window.clearTimeout(t);
  }, [currentPage, zoom, pdfDoc, flushProgress]);

  const jumpToPage = useCallback(
    (target: number, recordJumpBack = false) => {
      if (!totalPages) return;
      const clamped = Math.min(Math.max(1, target), totalPages);
      if (recordJumpBack && Math.abs(clamped - currentPage) >= 2) {
        setJumpBackPage(currentPage);
      }
      if (clamped !== currentPage) {
        latestProgressRef.current.pendingPagesTurned += 1;
      }
      setCurrentPage(clamped);
      setPageInput(String(clamped));
      latestProgressRef.current.page = clamped;
      latestProgressRef.current.scrollRatio = 0;

      if (layout === "continuous" && viewportRef.current) {
        const el = viewportRef.current.querySelector(
          `[data-page-number="${clamped}"]`
        ) as HTMLElement | null;
        if (el) {
          isProgrammaticScrollRef.current = true;
          viewportRef.current.scrollTop = Math.max(0, el.offsetTop - 18);
          window.setTimeout(() => {
            isProgrammaticScrollRef.current = false;
          }, 160);
        }
      } else if (viewportRef.current) {
        viewportRef.current.scrollTop = 0;
      }
    },
    [currentPage, layout, totalPages]
  );

  // Track active page + exact scroll ratio while scrolling in continuous mode
  const handleViewportScroll = useCallback(() => {
    if (layout !== "continuous" || isProgrammaticScrollRef.current) return;
    const container = viewportRef.current;
    if (!container) return;

    const frames = container.querySelectorAll<HTMLElement>("[data-page-number]");
    const viewMid = container.scrollTop + container.clientHeight * 0.3;

    let detectedPage = currentPage;
    let detectedRatio = 0;

    for (let i = 0; i < frames.length; i++) {
      const el = frames[i];
      const top = el.offsetTop;
      const bottom = top + el.offsetHeight;
      if (viewMid >= top && viewMid <= bottom + 24) {
        detectedPage = Number(el.dataset.pageNumber);
        const inside = Math.max(0, container.scrollTop - top + 20);
        detectedRatio = Math.min(1, Math.max(0, inside / Math.max(1, el.offsetHeight)));
        break;
      }
    }

    latestProgressRef.current.scrollRatio = detectedRatio;
    if (detectedPage !== currentPage) {
      latestProgressRef.current.pendingPagesTurned += 1;
      setCurrentPage(detectedPage);
    }
  }, [layout, currentPage]);

  // Text selection quote detector
  const handleMouseUp = useCallback(() => {
    const sel = window.getSelection()?.toString().trim() || "";
    if (sel.length >= 6 && sel.length <= 600) {
      setSelectedQuote(sel);
    } else {
      setSelectedQuote("");
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = tag === "INPUT" || tag === "TEXTAREA";

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setSidebarOpen(true);
        setSidebarTab("search");
        return;
      }
      if (isTyping) return;

      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        const step = layout === "spread" ? 2 : 1;
        jumpToPage(currentPage + step);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        const step = layout === "spread" ? 2 : 1;
        jumpToPage(currentPage - step);
      } else if (e.key === "+" || e.key === "=") {
        setZoom((z) => Math.min(2.6, Number((z + 0.12).toFixed(2))));
      } else if (e.key === "-") {
        setZoom((z) => Math.max(0.55, Number((z - 0.12).toFixed(2))));
      } else if (e.key === "0") {
        handleFitWidth();
      } else if (e.key.toLowerCase() === "r") {
        setRotation((r) => (r + 90) % 360);
      } else if (e.key.toLowerCase() === "b") {
        handleToggleQuickBookmark();
      } else if (e.key.toLowerCase() === "i") {
        handleToggleInvertColors();
      } else if (e.key.toLowerCase() === "f") {
        toggleFullscreen();
      } else if (e.key === "Escape" && isFullscreen) {
        toggleFullscreen();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, layout, isFullscreen, invertColors, jumpToPage, book]);

  const handleToggleInvertColors = () => {
    const next = !invertColors;
    setInvertColors(next);
    onToggleInvert(next);
    onNotify(next ? "Inverted PDF colors (Black ↔ White)." : "Restored original PDF colors.", "gold");
  };

  const toggleFullscreen = async () => {
    try {
      const win = getCurrentWindow();
      const next = !isFullscreen;
      await win.setFullscreen(next);
      setIsFullscreen(next);
    } catch {
      // fallback if not in tauri
    }
  };

  const handleToggleQuickBookmark = async () => {
    const existing = book.bookmarks.find((b) => b.page === currentPage);
    if (existing) {
      const updated = await api.removeBookmark(book.id, existing.id);
      onLibraryUpdated(updated);
      onNotify(`Removed bookmark on Page ${currentPage}.`);
    } else {
      const updated = await api.addBookmark(book.id, currentPage, `Page ${currentPage}`);
      onLibraryUpdated(updated);
      onNotify(`Bookmarked Page ${currentPage}.`, "rose");
    }
  };

  const handleAddLabeledBookmark = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await api.addBookmark(
      book.id,
      currentPage,
      bookmarkLabel || `Page ${currentPage}`
    );
    onLibraryUpdated(updated);
    setBookmarkLabel("");
    onNotify(`Saved bookmark on Page ${currentPage}.`, "rose");
  };

    const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim() && !noteQuote.trim()) return;
    const updated = await api.addNote({
      bookId: book.id,
      page: currentPage,
      text: noteText,
      quote: noteQuote || null,
      color: noteColor,
    });
    onLibraryUpdated(updated);
    setNoteText("");
    setNoteQuote("");
    onNotify(`Saved note on page ${currentPage}.`);
  };

  const handleStartEditNote = (n: Note) => {
    setEditingNoteId(n.id);
    setEditNoteText(n.text);
    setEditNoteQuote(n.quote || "");
    setEditNoteColor(n.color || "blue");
  };

  const handleCommitEditNote = async (noteId: string) => {
    if (!editNoteText.trim() && !editNoteQuote.trim()) return;
    const updated = await api.updateNote({
      bookId: book.id,
      noteId,
      text: editNoteText,
      quote: editNoteQuote || null,
      color: editNoteColor,
    });
    onLibraryUpdated(updated);
    setEditingNoteId(null);
    onNotify("Updated note.");
  };

  const handleExportNotes = async () => {
    try {
      const dest = await api.pickExportPath(book.title);
      if (!dest) return;
      await api.exportNotesMarkdown(book.id, dest);
      onNotify("Exported reading journal to Markdown.", "gold");
    } catch (err) {
      onNotify(`Export failed: ${String(err)}`, "rose");
    }
  };

  const focusSearchHit = useCallback(
    (hit: SearchHit, idx: number) => {
      setActiveHitIdx(idx);
      jumpToPage(hit.page, true);
      setSearchScrollNonce((n) => n + 1);
    },
    [jumpToPage]
  );

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawQ = searchQuery.trim();
    if (!pdfDoc || !rawQ) {
      setActiveSearchTerm("");
      setSearchHits([]);
      setActiveHitIdx(-1);
      return;
    }
    setSearching(true);
    setActiveSearchTerm(rawQ);
    const q = rawQ.toLowerCase();
    const hits: SearchHit[] = [];

    try {
      for (let p = 1; p <= pdfDoc.numPages; p++) {
        const page = await pdfDoc.getPage(p);
        const content = await page.getTextContent();
        const fullText = content.items
          .map((it) => ("str" in it ? it.str : ""))
          .join(" ");
        const lower = fullText.toLowerCase();

        let fromIdx = 0;
        let occOnPage = 0;
        while (fromIdx < lower.length) {
          const found = lower.indexOf(q, fromIdx);
          if (found === -1) break;
          const start = Math.max(0, found - 34);
          const end = Math.min(fullText.length, found + rawQ.length + 46);
          hits.push({
            page: p,
            occurrenceOnPage: occOnPage,
            before: (start > 0 ? "…" : "") + fullText.slice(start, found),
            match: fullText.slice(found, found + rawQ.length),
            after: fullText.slice(found + rawQ.length, end) + (end < fullText.length ? "…" : ""),
          });
          occOnPage += 1;
          fromIdx = found + Math.max(1, rawQ.length);
          if (hits.length >= 120) break;
        }
        if (hits.length >= 120) break;
      }
      setSearchHits(hits);
      if (hits.length > 0) {
        focusSearchHit(hits[0], 0);
      } else {
        setActiveHitIdx(-1);
      }
    } finally {
      setSearching(false);
    }
  };

  const handleMeasurePage = useCallback((pageNum: number, w: number, h: number) => {
    setPageDims((prev) => {
      const cur = prev[pageNum];
      if (cur && cur.w === w && cur.h === h) return prev;
      return { ...prev, [pageNum]: { w, h } };
    });
  }, []);

  const handleBackToLibrary = async () => {
    if (isFullscreen) {
      try {
        await getCurrentWindow().setFullscreen(false);
      } catch {
        // ignore
      }
    }
    await flushProgress(true);
    onClose();
  };

  const handleAudioSelect = (track: AmbientTrack) => {
    audioEngine.setTrack(track);
    setAmbientTrack(track);
  };

  const handleFitWidth = () => {
    if (!viewportRef.current) return;
    const avail = Math.max(360, viewportRef.current.clientWidth - (layout === "spread" ? 110 : 88));
    const targetW = layout === "spread" ? avail / 2 : avail;
    const effectiveBaseW = rotation % 180 !== 0 ? basePageSize.h : basePageSize.w;
    const fit = Math.min(2.2, Math.max(0.55, targetW / effectiveBaseW));
    setZoom(Number(fit.toFixed(2)));
  };

  const progressPct = totalPages > 0 ? Math.round((currentPage / totalPages) * 100) : 0;
  const estW = (rotation % 180 !== 0 ? basePageSize.h : basePageSize.w) * zoom;
  const estH = (rotation % 180 !== 0 ? basePageSize.w : basePageSize.h) * zoom;

  const isCurrentBookmarked = bookmarkedPagesSet.has(currentPage);

  return (
    <div className="reader-shell">
      {/* Top Reader Toolbar */}
      <header className="reader-topbar">
        <div className="reader-top-left">
          <button
            className="btn btn-ghost"
            onClick={handleBackToLibrary}
            title="Save progress & return to library"
          >
            <ArrowLeft size={16} />
            Library
          </button>

          <button
            className={`btn btn-icon ${sidebarOpen ? "btn-rose" : "btn-ghost"}`}
            onClick={() => setSidebarOpen((v) => !v)}
            title="Contents, Bookmarks, Notes & Search"
          >
            <PanelLeft size={17} />
          </button>

          <div className="reader-divider" />

          <span className="reader-book-title" title={book.title}>
            {book.title}
          </span>

          <span className="saved-pill" title="Your exact page & scroll position are automatically saved">
            <Sparkles size={11} />
            {savedIndicator}
          </span>

          {jumpBackPage !== null && jumpBackPage !== currentPage && (
            <button
              className="jump-back-btn"
              onClick={() => {
                const target = jumpBackPage;
                setJumpBackPage(null);
                jumpToPage(target, false);
              }}
              title="Return to where you were before jumping"
            >
              ← Back to p.{jumpBackPage}
            </button>
          )}
        </div>

        {/* Page Navigation */}
        <div className="reader-top-center">
          <button
            className="btn btn-icon btn-ghost"
            onClick={() => jumpToPage(currentPage - (layout === "spread" ? 2 : 1))}
            disabled={currentPage <= 1}
            title="Previous page (Left arrow)"
          >
            <ChevronLeft size={17} />
          </button>

          <form
            className="page-jump-group"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseInt(pageInput, 10);
              if (!Number.isNaN(parsed)) {
                jumpToPage(parsed, true);
              }
            }}
          >
            <input
              className="page-jump-input"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              aria-label="Current page"
            />
            <span style={{ color: "var(--text-muted)" }}>/ {totalPages || "—"}</span>
          </form>

          <button
            className="btn btn-icon btn-ghost"
            onClick={() => jumpToPage(currentPage + (layout === "spread" ? 2 : 1))}
            disabled={
              totalPages > 0 &&
              (layout === "spread"
                ? currentPage + 1 >= totalPages
                : currentPage >= totalPages)
            }
            title="Next page (Right arrow)"
          >
            <ChevronRight size={17} />
          </button>
        </div>

        {/* Right Controls: Clock, Reading Timer, Zoom, Bookmark, Invert, Theme/Layout, Ambient Audio, Fullscreen */}
        <div className="reader-top-right">
          <ThemeClock theme={settings.theme} compact />

          {/* Cozy Reading Session Timer */}
          <div className="popover-wrap">
            <button
              className={`btn ${timerSecondsLeft > 0 ? "btn-rose" : "btn-icon btn-ghost"}`}
              style={timerSecondsLeft > 0 ? { padding: "5px 10px", fontSize: "0.76rem" } : undefined}
              onClick={() => {
                setTimerPopover((v) => !v);
                setLayoutPopover(false);
                setAudioPopover(false);
              }}
              title="cozy reading timer"
            >
              <Hourglass size={15} />
              {timerSecondsLeft > 0 && (
                <span>
                  {String(Math.floor(timerSecondsLeft / 60)).padStart(2, "0")}:
                  {String(timerSecondsLeft % 60).padStart(2, "0")}
                </span>
              )}
            </button>
            {timerPopover && (
              <div className="popover-panel" style={{ width: 210 }}>
                <div className="popover-heading">Reading Timer</div>
                <div className="option-grid">
                  {[
                    [15, "15 min"],
                    [25, "25 min"],
                    [45, "45 min"],
                    [0, "Stop"],
                  ].map(([mins, label]) => (
                    <button
                      key={String(mins)}
                      className={`option-chip ${
                        mins === 0 && timerSecondsLeft === 0 ? "active" : ""
                      }`}
                      onClick={() => {
                        setTimerSecondsLeft(Number(mins) * 60);
                        setTimerPopover(false);
                        if (Number(mins) > 0) {
                          onNotify(`Reading timer set for ${mins} minutes.`);
                        }
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="reader-divider" />

          <button
            className="btn btn-icon btn-ghost"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            title="Rotate pages 90° (R)"
          >
            <RotateCw size={15} />
          </button>

          <button
            className="btn btn-icon btn-ghost"
            onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.12).toFixed(2))))}
            title="Zoom out (-)"
          >
            <ZoomOut size={16} />
          </button>
          <button
            className="btn btn-ghost"
            style={{ padding: "5px 8px", fontSize: "0.78rem", minWidth: 50 }}
            onClick={handleFitWidth}
            title="Click to fit page width"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            className="btn btn-icon btn-ghost"
            onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.12).toFixed(2))))}
            title="Zoom in (+)"
          >
            <ZoomIn size={16} />
          </button>

          <div className="reader-divider" />

          <button
            className={`btn btn-icon ${isCurrentBookmarked ? "btn-rose" : "btn-ghost"}`}
            onClick={handleToggleQuickBookmark}
            title={isCurrentBookmarked ? "Remove page bookmark (B)" : "Bookmark this page (B)"}
          >
            {isCurrentBookmarked ? <BookmarkCheck size={17} /> : <BookmarkIcon size={17} />}
          </button>

          {/* One-Click Invert PDF Colors (Black <-> White) */}
          <button
            className={`btn ${invertColors ? "btn-primary" : "btn-ghost"}`}
            style={{ padding: "6px 11px", fontSize: "0.78rem" }}
            onClick={handleToggleInvertColors}
            title="Invert PDF colors: Black ↔ White (Shortcut: I)"
          >
            <Contrast size={15} />
            Invert
          </button>

          {/* Theme Dropdown & Page Layout Popover */}
          <div className="popover-wrap">
            <button
              className={`btn btn-icon ${layoutPopover ? "btn-rose" : "btn-ghost"}`}
              onClick={() => {
                setLayoutPopover((v) => !v);
                setAudioPopover(false);
                setTimerPopover(false);
              }}
              title="Theme & page layout"
            >
              <Columns2 size={17} />
            </button>
            {layoutPopover && (
              <div className="popover-panel">
                <div className="popover-heading">Theme</div>
                <select
                  className="field-input"
                  value={settings.theme}
                  onChange={(e) => onSwitchTheme(e.target.value as AppTheme)}
                >
                  <option value="carbon">Carbon</option>
                  <option value="gothic">Gothic</option>
                  <option value="cozy">Cozy</option>
                </select>

                {settings.theme === "cozy" && (
                  <div style={{ display: "flex", gap: 7, alignItems: "center", paddingTop: 2 }}>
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
                )}

                <div className="popover-heading" style={{ marginTop: 4 }}>
                  Layout
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <button
                    className={`option-chip ${layout === "continuous" ? "active" : ""}`}
                    onClick={() => setLayout("continuous")}
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <FileText size={14} /> Continuous Scroll
                  </button>
                  <button
                    className={`option-chip ${layout === "single" ? "active" : ""}`}
                    onClick={() => setLayout("single")}
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <BookOpen size={14} /> Single Page Focus
                  </button>
                  <button
                    className={`option-chip ${layout === "spread" ? "active" : ""}`}
                    onClick={() => setLayout("spread")}
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <Columns2 size={14} /> Two-Page Open Book
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Cozy Ambient Soundscape Popover */}
          <div className="popover-wrap">
            <button
              className={`btn btn-icon ${ambientTrack !== "off" ? "btn-rose" : "btn-ghost"}`}
              onClick={() => {
                setAudioPopover((v) => !v);
                setLayoutPopover(false);
              }}
              title="soft reading sounds"
            >
              {ambientTrack === "off" ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>
            {audioPopover && (
              <div className="popover-panel">
                <div className="popover-heading">soft reading sounds</div>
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
                    <Flame size={14} style={{ color: "var(--accent-bright)" }} />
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

          <button
            className="btn btn-icon btn-ghost"
            onClick={onOpenReminders}
            title="Reminders & regular breaks"
          >
            <Bell size={15} />
          </button>

          <button
            className="btn btn-icon btn-ghost"
            onClick={onOpenShortcuts}
            title="Keyboard shortcuts (?)"
          >
            <Keyboard size={16} />
          </button>

          <button
            className="btn btn-icon btn-ghost"
            onClick={toggleFullscreen}
            title="Toggle distraction-free fullscreen (F)"
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </header>

      {/* Main Reader Body */}
      <div className="reader-body">
        {sidebarOpen && (
          <aside className="reader-sidebar">
            <div className="sidebar-tabs">
              <button
                className={`sidebar-tab ${sidebarTab === "bookmarks" ? "active" : ""}`}
                onClick={() => setSidebarTab("bookmarks")}
              >
                <BookmarkIcon size={15} />
                Ribbons
              </button>
              <button
                className={`sidebar-tab ${sidebarTab === "notes" ? "active" : ""}`}
                onClick={() => setSidebarTab("notes")}
              >
                <StickyNote size={15} />
                Notes
              </button>
              <button
                className={`sidebar-tab ${sidebarTab === "toc" ? "active" : ""}`}
                onClick={() => setSidebarTab("toc")}
              >
                <BookOpen size={15} />
                Chapters
              </button>
              <button
                className={`sidebar-tab ${sidebarTab === "search" ? "active" : ""}`}
                onClick={() => setSidebarTab("search")}
              >
                <Search size={15} />
                Find
              </button>
            </div>

            <div className="sidebar-content">
              {/* BOOKMARKS TAB */}
              {sidebarTab === "bookmarks" && (
                <>
                  <form onSubmit={handleAddLabeledBookmark} style={{ display: "flex", gap: 6 }}>
                    <input
                      className="field-input"
                      placeholder={`Label for page ${currentPage}…`}
                      value={bookmarkLabel}
                      onChange={(e) => setBookmarkLabel(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary" style={{ padding: "8px 12px" }}>
                      Pin
                    </button>
                  </form>

                  {book.bookmarks.length === 0 ? (
                    <div className="sidebar-empty">
                      No bookmarks yet. Press <strong>B</strong> or pin a page above to save your
                      favorite spots.
                    </div>
                  ) : (
                    book.bookmarks.map((bm) => (
                      <div
                        key={bm.id}
                        className="sidebar-item"
                        onClick={() => jumpToPage(bm.page, true)}
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}
                      >
                        <div>
                          <div style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--gold-bright)" }}>
                            Page {bm.page}
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: 2 }}>
                            {bm.label}
                          </div>
                        </div>
                        <button
                          className="btn btn-icon btn-ghost"
                          onClick={async (e) => {
                            e.stopPropagation();
                            const updated = await api.removeBookmark(book.id, bm.id);
                            onLibraryUpdated(updated);
                          }}
                          title="Delete bookmark"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))
                  )}
                </>
              )}

              {/* MARGIN NOTES & QUOTES TAB */}
              {sidebarTab === "notes" && (
                <>
                  <form onSubmit={handleSaveNote} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {noteQuote && (
                      <div
                        style={{
                          padding: "8px 10px",
                          borderRadius: 8,
                          background: "var(--gold-dim)",
                          borderLeft: "3px solid var(--gold)",
                          fontSize: "0.78rem",
                          fontStyle: "italic",
                          color: "var(--text-primary)",
                        }}
                      >
                        “{noteQuote}”
                      </div>
                    )}
                    <textarea
                      className="field-textarea"
                      placeholder={`Write a margin note on Page ${currentPage}…`}
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      rows={3}
                    />
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        {NOTE_COLORS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setNoteColor(c.id)}
                            title={c.label}
                            style={{
                              width: 18,
                              height: 18,
                              borderRadius: "50%",
                              background: c.hex,
                              border: noteColor === c.id ? "2px solid #fff" : "1px solid rgba(255,255,255,0.2)",
                              cursor: "pointer",
                            }}
                          />
                        ))}
                      </div>
                      <button type="submit" className="btn btn-primary" style={{ padding: "6px 12px", fontSize: "0.8rem" }}>
                        Save Note
                      </button>
                    </div>
                  </form>

                  {(book.notes.length > 0 || book.bookmarks.length > 0) && (
                    <button className="btn" onClick={handleExportNotes} style={{ fontSize: "0.78rem" }}>
                      <Download size={14} /> Export Journal (.md)
                    </button>
                  )}

                  {book.notes.length === 0 ? (
                    <div className="sidebar-empty">
                      Highlight any sentence in the PDF to save a quote, or write a margin note
                      above.
                    </div>
                  ) : (
                    book.notes.map((n) => {
                      const col = NOTE_COLORS.find((c) => c.id === n.color)?.hex || "#3b82f6";
                      const isEditing = editingNoteId === n.id;
                      return (
                        <div
                          key={n.id}
                          className="sidebar-item"
                          onClick={() => {
                            if (!isEditing) jumpToPage(n.page, true);
                          }}
                          style={{ borderLeft: `3px solid ${col}` }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                            <span style={{ fontSize: "0.75rem", fontWeight: 600, color: col }}>
                              Page {n.page}
                            </span>
                            <div style={{ display: "flex", gap: 2 }}>
                              <button
                                className="btn btn-icon btn-ghost"
                                style={{ width: 24, height: 24 }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStartEditNote(n);
                                }}
                                title="Edit note"
                              >
                                <Edit3 size={12} />
                              </button>
                              <button
                                className="btn btn-icon btn-ghost"
                                style={{ width: 24, height: 24 }}
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  const updated = await api.deleteNote(book.id, n.id);
                                  onLibraryUpdated(updated);
                                }}
                                title="Delete note"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>

                          {isEditing ? (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}
                            >
                              <input
                                className="field-input"
                                style={{ fontSize: "0.78rem", padding: "6px 8px" }}
                                placeholder="Excerpt (optional)"
                                value={editNoteQuote}
                                onChange={(e) => setEditNoteQuote(e.target.value)}
                              />
                              <textarea
                                className="field-textarea"
                                style={{ fontSize: "0.8rem", minHeight: 58 }}
                                value={editNoteText}
                                onChange={(e) => setEditNoteText(e.target.value)}
                                autoFocus
                              />
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                <div style={{ display: "flex", gap: 5 }}>
                                  {NOTE_COLORS.map((c) => (
                                    <button
                                      key={c.id}
                                      type="button"
                                      onClick={() => setEditNoteColor(c.id)}
                                      style={{
                                        width: 14,
                                        height: 14,
                                        borderRadius: "50%",
                                        background: c.hex,
                                        border: editNoteColor === c.id ? "2px solid #fff" : "none",
                                        cursor: "pointer",
                                      }}
                                    />
                                  ))}
                                </div>
                                <div style={{ display: "flex", gap: 5 }}>
                                  <button
                                    type="button"
                                    className="btn"
                                    style={{ padding: "4px 8px", fontSize: "0.74rem" }}
                                    onClick={() => setEditingNoteId(null)}
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-primary"
                                    style={{ padding: "4px 8px", fontSize: "0.74rem" }}
                                    onClick={() => handleCommitEditNote(n.id)}
                                  >
                                    Save
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <>
                              {n.quote && (
                                <p
                                  style={{
                                    fontFamily: "var(--font-serif)",
                                    fontStyle: "italic",
                                    fontSize: "0.95rem",
                                    color: "var(--text-primary)",
                                    marginBottom: n.text ? 6 : 0,
                                  }}
                                >
                                  “{n.quote}”
                                </p>
                              )}
                              {n.text && (
                                <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.45, whiteSpace: "pre-wrap" }}>
                                  {n.text}
                                </p>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })
                  )}
                </>
              )}

              {/* TABLE OF CONTENTS TAB */}
              {sidebarTab === "toc" && (
                <>
                  {outline.length === 0 ? (
                    <div className="sidebar-empty">
                      This PDF does not include an embedded chapter outline. Use{" "}
                      <strong>Ribbons</strong> or the page slider below to navigate.
                    </div>
                  ) : (
                    outline.map((item, idx) => (
                      <div
                        key={idx}
                        className="sidebar-item"
                        style={{
                          paddingLeft: 12 + Math.min(item.level, 3) * 14,
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 8,
                        }}
                        onClick={() => {
                          if (item.pageNumber) jumpToPage(item.pageNumber, true);
                        }}
                      >
                        <span style={{ fontSize: "0.83rem", color: "var(--text-primary)" }}>
                          {item.title}
                        </span>
                        {item.pageNumber && (
                          <span style={{ fontSize: "0.76rem", color: "var(--gold)" }}>
                            {item.pageNumber}
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </>
              )}

              {/* SEARCH TAB (highlights exact matched line on page!) */}
              {sidebarTab === "search" && (
                <>
                  <form onSubmit={handleSearch} style={{ display: "flex", gap: 6 }}>
                    <input
                      className="field-input"
                      placeholder="find word or line..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      autoFocus
                    />
                    <button type="submit" className="btn btn-primary" style={{ padding: "8px 12px" }}>
                      {searching ? "..." : "go"}
                    </button>
                  </form>

                  {searchHits.length > 0 && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        fontSize: "0.75rem",
                        color: "var(--text-secondary)",
                        padding: "2px 2px 4px",
                      }}
                    >
                      <span>
                        match {activeHitIdx + 1} of {searchHits.length}
                      </span>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: "3px 7px", fontSize: "0.74rem" }}
                          onClick={() => {
                            const prev = (activeHitIdx - 1 + searchHits.length) % searchHits.length;
                            focusSearchHit(searchHits[prev], prev);
                          }}
                        >
                          ↑ prev
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: "3px 7px", fontSize: "0.74rem" }}
                          onClick={() => {
                            const next = (activeHitIdx + 1) % searchHits.length;
                            focusSearchHit(searchHits[next], next);
                          }}
                        >
                          ↓ next
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: "3px 7px", fontSize: "0.74rem" }}
                          onClick={() => {
                            setSearchQuery("");
                            setActiveSearchTerm("");
                            setSearchHits([]);
                            setActiveHitIdx(-1);
                          }}
                        >
                          clear
                        </button>
                      </div>
                    </div>
                  )}

                  {searchHits.length === 0 ? (
                    <div className="sidebar-empty">
                      {searching
                        ? "Searching pages…"
                        : activeSearchTerm
                        ? "No matches found in this PDF."
                        : "Search any word or exact line in this book."}
                    </div>
                  ) : (
                    searchHits.map((hit, idx) => (
                      <div
                        key={`${hit.page}-${hit.occurrenceOnPage}-${idx}`}
                        className={`sidebar-item ${idx === activeHitIdx ? "is-active-hit" : ""}`}
                        onClick={() => focusSearchHit(hit, idx)}
                      >
                        <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--accent-bright)", marginBottom: 3 }}>
                          page {hit.page}
                        </div>
                        <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.45 }}>
                          {hit.before}
                          <mark className="search-snippet-mark">{hit.match}</mark>
                          {hit.after}
                        </div>
                      </div>
                    ))
                  )}
                </>
              )}
            </div>
          </aside>
        )}

        {/* Main PDF Scroll Viewport */}
        <main
          ref={viewportRef}
          className="reader-viewport"
          onScroll={handleViewportScroll}
          onMouseUp={handleMouseUp}
          onClick={() => {
            if (layoutPopover) setLayoutPopover(false);
            if (audioPopover) setAudioPopover(false);
            if (timerPopover) setTimerPopover(false);
          }}
        >
          {loading && (
            <div style={{ margin: "auto", textAlign: "center", color: "var(--accent-bright)" }}>
              <BookOpen size={36} style={{ marginBottom: 12, opacity: 0.8 }} />
              <div style={{ fontFamily: "var(--font-serif)", fontSize: "1.45rem" }}>
                Opening book…
              </div>
            </div>
          )}

          {error && (
            <div style={{ margin: "auto", textAlign: "center", color: "var(--rose)", maxWidth: 420 }}>
              <p style={{ marginBottom: 14 }}>{error}</p>
              <button className="btn" onClick={handleBackToLibrary}>
                Back to Library
              </button>
            </div>
          )}

          {!loading && !error && pdfDoc && layout === "continuous" && (
            <div className="pages-stack">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                const shouldRender = Math.abs(pageNum - currentPage) <= 3;
                const dim = pageDims[pageNum];
                const activeHit = activeHitIdx >= 0 ? searchHits[activeHitIdx] : null;
                return (
                  <PdfPageCanvas
                    key={pageNum}
                    pdfDoc={pdfDoc}
                    pageNumber={pageNum}
                    scale={zoom}
                    rotation={rotation}
                    shouldRender={shouldRender}
                    estimatedWidth={dim ? dim.w : estW}
                    estimatedHeight={dim ? dim.h : estH}
                    invertColors={invertColors}
                    isBookmarked={bookmarkedPagesSet.has(pageNum)}
                    searchQuery={activeSearchTerm}
                    activeMatchIndexOnPage={
                      activeHit && activeHit.page === pageNum ? activeHit.occurrenceOnPage : null
                    }
                    searchScrollNonce={searchScrollNonce}
                    onMeasure={handleMeasurePage}
                  />
                );
              })}
            </div>
          )}

          {!loading && !error && pdfDoc && layout === "single" && (
            <div className="pages-stack">
              <PdfPageCanvas
                pdfDoc={pdfDoc}
                pageNumber={currentPage}
                scale={zoom}
                rotation={rotation}
                shouldRender={true}
                estimatedWidth={pageDims[currentPage]?.w || estW}
                estimatedHeight={pageDims[currentPage]?.h || estH}
                invertColors={invertColors}
                isBookmarked={bookmarkedPagesSet.has(currentPage)}
                searchQuery={activeSearchTerm}
                activeMatchIndexOnPage={
                  activeHitIdx >= 0 && searchHits[activeHitIdx]?.page === currentPage
                    ? searchHits[activeHitIdx].occurrenceOnPage
                    : null
                }
                searchScrollNonce={searchScrollNonce}
                onMeasure={handleMeasurePage}
              />
            </div>
          )}

          {!loading && !error && pdfDoc && layout === "spread" && (
            <div className="pages-spread">
              <PdfPageCanvas
                pdfDoc={pdfDoc}
                pageNumber={currentPage}
                scale={zoom}
                rotation={rotation}
                shouldRender={true}
                estimatedWidth={pageDims[currentPage]?.w || estW}
                estimatedHeight={pageDims[currentPage]?.h || estH}
                invertColors={invertColors}
                isBookmarked={bookmarkedPagesSet.has(currentPage)}
                searchQuery={activeSearchTerm}
                activeMatchIndexOnPage={
                  activeHitIdx >= 0 && searchHits[activeHitIdx]?.page === currentPage
                    ? searchHits[activeHitIdx].occurrenceOnPage
                    : null
                }
                searchScrollNonce={searchScrollNonce}
                onMeasure={handleMeasurePage}
              />
              {currentPage + 1 <= totalPages && (
                <PdfPageCanvas
                  pdfDoc={pdfDoc}
                  pageNumber={currentPage + 1}
                  scale={zoom}
                  rotation={rotation}
                  shouldRender={true}
                  estimatedWidth={pageDims[currentPage + 1]?.w || estW}
                  estimatedHeight={pageDims[currentPage + 1]?.h || estH}
                  invertColors={invertColors}
                  isBookmarked={bookmarkedPagesSet.has(currentPage + 1)}
                  searchQuery={activeSearchTerm}
                  activeMatchIndexOnPage={
                    activeHitIdx >= 0 && searchHits[activeHitIdx]?.page === currentPage + 1
                      ? searchHits[activeHitIdx].occurrenceOnPage
                      : null
                  }
                  searchScrollNonce={searchScrollNonce}
                  onMeasure={handleMeasurePage}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Floating Quote Capture Popup when text is selected */}
      {selectedQuote && (
        <div className="quote-popup">
          <Quote size={15} style={{ color: "var(--gold)" }} />
          <span
            style={{
              maxWidth: 260,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              fontSize: "0.82rem",
              fontStyle: "italic",
            }}
          >
            “{selectedQuote}”
          </span>
          <button
            className="btn btn-primary"
            style={{ padding: "5px 11px", fontSize: "0.78rem" }}
            onClick={() => {
              setNoteQuote(selectedQuote);
              setSelectedQuote("");
              setSidebarOpen(true);
              setSidebarTab("notes");
              window.getSelection()?.removeAllRanges();
            }}
          >
            Add Note
          </button>
          <button
            className="btn btn-ghost"
            style={{ padding: "4px 8px", fontSize: "0.75rem" }}
            onClick={() => setSelectedQuote("")}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Bottom Scrubber & Progress Bar */}
      <footer className="reader-bottombar">
        <span>
          Page <strong style={{ color: "var(--gold-bright)" }}>{currentPage}</strong> of{" "}
          {totalPages || "—"}
        </span>
        <input
          type="range"
          className="reader-scrubber"
          min={1}
          max={Math.max(1, totalPages)}
          value={currentPage}
          onChange={(e) => jumpToPage(Number(e.target.value), true)}
          aria-label="Page scrubber"
        />
        <span style={{ minWidth: 74, textAlign: "right", color: "var(--gold)" }}>
          {progressPct}% read
        </span>
      </footer>
    </div>
  );
};
