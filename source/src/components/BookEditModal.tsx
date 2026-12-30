import React, { useRef, useState } from "react";
import { BookOpen, ImagePlus, RotateCcw, X } from "lucide-react";
import type { Book } from "../types";

interface BookEditModalProps {
  book: Book;
  onSave: (updates: {
    title: string;
    author: string;
    shelf: string;
    coverDataUrl?: string;
    resetCover?: boolean;
  }) => Promise<void>;
  onClose: () => void;
}

function resizeImageToCover(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const maxW = 420;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable"));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const BookEditModal: React.FC<BookEditModalProps> = ({
  book,
  onSave,
  onClose,
}) => {
  const [title, setTitle] = useState(book.title);
  const [author, setAuthor] = useState(book.author || "");
  const [shelf, setShelf] = useState(book.shelf || "reading");
  const [previewCover, setPreviewCover] = useState<string | null>(book.coverDataUrl || null);
  const [newCoverUrl, setNewCoverUrl] = useState<string | undefined>(undefined);
  const [resetCover, setResetCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const resized = await resizeImageToCover(file);
      setPreviewCover(resized);
      setNewCoverUrl(resized);
      setResetCover(false);
    } catch {
      // ignore invalid image
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        title,
        author,
        shelf,
        coverDataUrl: newCoverUrl,
        resetCover,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 490 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <BookOpen size={20} style={{ color: "var(--accent-bright)" }} />
            Edit Book Details
          </h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label">Cover Image</label>
            <div className="cover-edit-row">
              <div className="cover-edit-preview">
                {previewCover ? (
                  <img src={previewCover} alt={title} />
                ) : (
                  <BookOpen size={26} style={{ color: "var(--text-muted)" }} />
                )}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
                <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.45 }}>
                  Upload a custom cover image, or leave it blank to automatically use page 1 of the
                  PDF.
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    style={{ display: "none" }}
                  />
                  <button
                    type="button"
                    className="btn btn-rose"
                    style={{ padding: "7px 12px", fontSize: "0.78rem" }}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <ImagePlus size={14} />
                    Choose Cover
                  </button>
                  {previewCover && (
                    <button
                      type="button"
                      className="btn"
                      style={{ padding: "7px 12px", fontSize: "0.78rem" }}
                      onClick={() => {
                        setPreviewCover(null);
                        setNewCoverUrl(undefined);
                        setResetCover(true);
                      }}
                      title="Reset to default PDF page 1"
                    >
                      <RotateCcw size={13} />
                      Reset to Page 1
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Book Title</label>
            <input
              className="field-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="field-group">
            <label className="field-label">Author (optional)</label>
            <input
              className="field-input"
              placeholder="Author name"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label">Bookshelf</label>
            <select
              className="field-input"
              value={shelf}
              onChange={(e) => setShelf(e.target.value)}
            >
              <option value="reading">Currently Reading</option>
              <option value="want">Want to Read</option>
              <option value="finished">Finished</option>
            </select>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
