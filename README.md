<div align="center">
  <img src="build/icon.png" alt="Local Notch" width="96" />
  <h1>Local Notch</h1>
  <p>A free, offline-first Windows teleprompter, document reader, and screen recorder that stays invisible in screen shares and recordings.</p>

  <p>
    <img src="https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011-0078D4?style=flat-square&logo=windows" alt="Windows 10/11" />
    <img src="https://img.shields.io/badge/Electron-45.5-47848F?style=flat-square&logo=electron" alt="Electron" />
    <img src="https://img.shields.io/badge/Screen%20Share-Hidden-10B981?style=flat-square" alt="Screen Share Hidden" />
    <img src="https://img.shields.io/badge/Price-100%25%20Free%20%26%20Local-8B5CF6?style=flat-square" alt="Free and Local" />
  </p>
</div>

---

## Download & Install (Windows)

Download the Windows installer directly from this repository (stored via Git LFS):

- **Installer:** [`release/Local Notch Setup 1.0.0.exe`](https://github.com/yashh1975/Local-Notch/raw/main/release/Local%20Notch%20Setup%201.0.0.exe) (`260 MB`)

### Installation Steps
1. Download **`Local Notch Setup 1.0.0.exe`** using the link above.
2. Double-click the `.exe` to install **Local Notch** (no admin rights required; creates **Start Menu** and **Desktop** shortcuts).
3. Launch **Local Notch** from your Start Menu or Desktop.

> **Cloning the repo?** Make sure [Git LFS](https://git-lfs.com/) is installed so the `.exe` downloads properly:
> ```bash
> git lfs install
> git clone https://github.com/yashh1975/Local-Notch.git
> ```

---

## Key Features

- **Invisible in Screen Shares & Recordings:** Uses Windows `WDA_EXCLUDEFROMCAPTURE` (`setContentProtection(true)`) so Zoom, Google Meet, Microsoft Teams, Discord, OBS, and Snipping Tool cannot capture the teleprompter window.
- **Notch-Style Floating Overlay:** Launches top-center near your webcam, stays always on top, can be dragged anywhere on screen, or snapped back with the **Pin** button.
- **0%–100% Transparency:** Smooth opacity slider down to `0%` full transparency over your calls or slides.
- **Manual & Auto-Scroll Teleprompter:** Play/Pause (`Ctrl+Shift+Space`), smooth WPM speed & font-size sliders (`−`/`+` steppers and mouse wheel), restart, and click-any-word jumping.
- **Document Importer:** Import scripts from `.pdf`, `.doc`, `.docx`, `.txt`, and `.md` files via file picker or drag-and-drop.
- **Local Screen Recorder & Offline Whisper Transcript:** Capture any screen or window with microphone audio to `.webm`, then transcribe locally using Whisper.
- **System Tray Control:** Click the tray icon near the Windows clock to show/hide, snap to top-center, or quit.

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + Shift + H` | Show / Hide window |
| `Ctrl + Shift + Tab` | Toggle Hide from Windows Taskbar & `Alt + Tab` |
| `Ctrl + Shift + M` or `Alt + Shift + M` | Toggle Click-Through mode |
| `Ctrl + Shift + Space` | Play / Pause auto-scroll |

---

## Build From Source

```bash
npm install
npm run dev        # Run in development mode
npm run typecheck  # Type-check main and renderer
npm run dist:win   # Build Windows NSIS installer in release/
```

## Project Structure

```text
├── build/               # App icon (.png, .ico)
├── electron/            # Main process, preload, document parsers, local storage
├── release/             # Windows installer (Local Notch Setup 1.0.0.exe)
└── src/                 # React UI, smooth controls, Whisper worker, recorder
```
