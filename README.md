# WhereWasI?

Fast, lightweight Windows PDF book reader built with Rust and Tauri v2. Saves your exact page and scroll position automatically so you don't lose your place when closing a book.

## Features

- **Exact Page & Scroll Resume**: Saves your current page, scroll offset, and zoom level atomically in Rust (`library.json`).
- **SHA-256 Duplicate Matching**: Re-importing or dropping the same PDF from another folder recognizes the file and opens at your last saved page instead of page 1.
- **Jump-Back History**: Jumping to a chapter, bookmark, or search result keeps a one-click `Back to p.X` button.
- **3 Built-In Themes** (switchable from the Theme dropdown):
  - **Carbon**: Electric blue and deep black with full geometric hexagon/cube lattice patterns, sharp layout, tactical cursor, and digital chrono clock.
  - **Gothic**: Dark obsidian and crimson with blackletter headers, cathedral watch clock, and interactive crow/rose backdrop.
  - **Cozy**: Five pastel color palettes (Blush Pink, Lavender, Matcha, Peach, Sky) with cat-eared clock, paw cursor, and interactive cats.
- **Reader Tools**:
  - **Invert Colors (`I`)**: Flip black ↔ white for dark reading.
  - **Exact-Line Search (`Ctrl+F`)**: Highlights matched text directly on the page and scrolls straight to the line.
  - **Notes & Bookmarks**: Take, edit, search, copy, and export notes/excerpts across all books (Markdown export supported).
  - **Layouts & Rotation**: Continuous scroll, single page, two-page open book spread, and 90° page rotation (`R`).
  - **Custom Covers**: Upload a custom cover image for any book or reset to PDF page 1.
  - **Offline Background Audio**: Soft Rain, Warm Fire, Slow Waves, Soft Chords, Cat Purr, and Night Breeze synthesized locally with Web Audio API.
  - **Reminders & Regular Breaks**: Quick-access `Reminders` button next to `Notes` with custom reminders (repeating interval, one-time countdown, or daily time) and customizable regular breaks that pop up full-screen with snooze controls.
- **Portable Mode**: Put an empty `portable.txt` file or a `data/` folder next to `WhereWasI.exe` to keep all books, covers, notes, and settings inside `./data/`.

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
npm install
.\dev.cmd            # run in development
.\build-release.cmd  # build standalone src-tauri\target\release\WhereWasI.exe
```

## License

MIT — see [LICENSE](./LICENSE).
