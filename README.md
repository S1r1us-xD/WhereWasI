# WhereWasI?

Fast, lightweight Windows PDF book reader built with Rust and Tauri v2. Saves your exact page and scroll position automatically so you never lose your place when closing a book.

## Repository Layout

- **`app/`** — Ready-to-run portable Windows app (no installer needed):
  - `WhereWasI.exe` — Standalone native executable (~3.9 MB)
  - `data/` — Portable storage folder (keeps all books, covers, notes, reminders, and progress self-contained)
  - `WhereWasI.lnk` — Shortcut to launch the app
  - `Put WhereWasI on Desktop.cmd` — Double-click once after downloading to add a working **WhereWasI** shortcut straight to your Desktop from any folder
- **`source/`** — Full Rust (Tauri v2) + React/TypeScript source code.

## Quick Start (Just Use the App)

1. Download or clone this repository.
2. Open the **`app/`** folder.
3. Double-click **`WhereWasI.exe`** to start reading (or double-click **`Put WhereWasI on Desktop.cmd`** to add a Desktop shortcut).

## Features

- **Exact Page & Scroll Resume**: Saves your current page, scroll offset, and zoom level atomically in Rust (`library.json`).
- **SHA-256 Duplicate Matching**: Re-importing or dropping the same PDF from another folder recognizes the file and opens at your last saved page instead of page 1.
- **Jump-Back History**: Jumping to a chapter, bookmark, or search result keeps a one-click `Back to p.X` button.
- **3 Built-In Themes** (switchable from the Theme dropdown):
  - **Carbon**: Deep teal, dark steel, angular display typography, tactical crosshair cursor, and digital chrono clock.
  - **Gothic**: Dark obsidian and crimson with blackletter headers, cathedral watch clock, and interactive crow/rose backdrop.
  - **Cozy**: Five pastel color palettes (Blush Pink, Lavender, Matcha, Peach, Sky) with cat-eared clock, paw cursor, and interactive cats.
- **Reader Tools**:
  - **Invert Colors (`I`)**: Flip black ↔ white for dark reading.
  - **Exact-Line Search (`Ctrl+F`)**: Highlights matched text directly on the page and scrolls straight to the line.
  - **Notes & Bookmarks**: Create, edit, search, copy, and export notes/excerpts across all books (Markdown export supported).
  - **Reminders & Regular Breaks**: Quick-access `Reminders` button next to `Notes` with custom reminders (repeating interval, one-time countdown, or daily time) and customizable regular breaks that pop up full-screen with snooze controls.
  - **Layouts & Rotation**: Continuous scroll, single page, two-page open book spread, and 90° page rotation (`R`).
  - **Custom Covers**: Upload a custom cover image for any book or reset to PDF page 1.
  - **Offline Background Audio**: Soft Rain, Warm Fire, Slow Waves, Soft Chords, Cat Purr, and Night Breeze synthesized locally with Web Audio API.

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

## Build From Source (Windows)

Requirements: Node.js 20+, Rust (`stable-x86_64-pc-windows-msvc`), Visual Studio 2022 C++ Build Tools, Edge WebView2.

```powershell
cd source
npm install
.\dev.cmd            # run in development
.\build-release.cmd  # build standalone src-tauri\target\release\wherewasi.exe
```

## License

MIT — see [LICENSE](./LICENSE).
