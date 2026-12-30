# WhereWasI?

Fast, lightweight Windows PDF book reader built with Rust and Tauri. Saves your exact page and scroll position automatically so you don't lose your place when closing a book.

## Folders

- **`app/`** — Ready-to-run portable Windows app:
  - `WhereWasI.exe` — Standalone executable
  - `data/` — Portable storage folder for books, covers, notes, reminders, and progress
  - `WhereWasI.lnk` — App shortcut
  - `Put WhereWasI on Desktop.cmd` — Double-click once to put a working **WhereWasI** shortcut on your Desktop
- **`source/`** — Source code (for reference).

## How to Use

1. Download this repository.
2. Open the **`app/`** folder.
3. Double-click **`WhereWasI.exe`** to open the app (or run **`Put WhereWasI on Desktop.cmd`** to add a Desktop shortcut).

## Features

- **Exact Page & Scroll Resume**: Auto-saves your current page, scroll position, and zoom level.
- **Duplicate Recognition (SHA-256)**: Re-importing the same PDF from another folder opens right at your last saved page.
- **Jump-Back History**: Jumping to a chapter, bookmark, or search hit keeps a one-click `Back to p.X` button.
- **3 Themes** (via the Theme dropdown):
  - **Carbon** — Deep teal, dark steel, angular display typography, crosshair cursor, and digital clock.
  - **Gothic** — Dark obsidian and crimson with blackletter headers, cathedral watch clock, and interactive crow/rose backdrop.
  - **Cozy** — Five pastel color palettes with cat-eared clock, paw cursor, and interactive cats.
- **Reader Tools**:
  - **Invert Colors (`I`)** — Flip black ↔ white for dark reading.
  - **Exact-Line Search (`Ctrl+F`)** — Highlights matched text directly on the page and scrolls straight to it.
  - **Notes & Bookmarks** — Create, edit, search, copy, and export notes/excerpts to Markdown.
  - **Reminders & Regular Breaks** — Custom reminders and regular breaks with full-screen pop-up alerts and snooze.
  - **Layouts & Rotation** — Continuous scroll, single page, two-page spread, and 90° page rotation (`R`).
  - **Custom Covers** — Upload a custom cover image for any book or reset to page 1.
  - **Offline Background Audio** — Soft Rain, Warm Fire, Slow Waves, Soft Chords, Cat Purr, and Night Breeze.

## Keyboard Shortcuts

| Keys | Action |
| :--- | :--- |
| `←` / `→` or `PageUp` / `PageDown` | Previous / next page |
| `Ctrl + F` | Search inside PDF |
| `B` | Toggle bookmark on current page |
| `I` | Invert PDF colors (black ↔ white) |
| `+` / `-` | Zoom in / out |
| `0` | Fit width |
| `R` | Rotate 90° clockwise |
| `F` | Toggle fullscreen |
| `?` | Shortcuts guide |
