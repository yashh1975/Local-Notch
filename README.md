# Local Notch — Invisible Windows Teleprompter, Document Reader & Screen Recorder

### The complete, offline-first Windows desktop teleprompter that stays hidden in screen shares, online meetings, and recordings.

<p align="center">
  <img src="build/icon.png" alt="Local Notch" width="88" />
</p>

<p align="center">
  <a href="https://github.com/yashh1975/Local-Notch/raw/main/release/Local%20Notch%20Setup%201.0.0.exe"><img src="https://img.shields.io/badge/Release-v1.0.0-8B5CF6.svg?style=for-the-badge&logo=windows" alt="Latest Release v1.0.0" /></a>
  <a href="https://github.com/yashh1975/Local-Notch"><img src="https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-0078D6.svg?style=for-the-badge&logo=windows11" alt="Platform" /></a>
  <img src="https://img.shields.io/badge/Screen%20Share-WDA__EXCLUDEFROMCAPTURE-10B981.svg?style=for-the-badge" alt="Screen Share Hidden" />
  <img src="https://img.shields.io/badge/Documents-PDF%20%7C%20DOC%20%7C%20DOCX%20%7C%20TXT-blue.svg?style=for-the-badge" alt="Documents" />
  <img src="https://img.shields.io/badge/100%25-Free%20%26%20Offline-brightgreen.svg?style=for-the-badge" alt="Free and Offline" />
</p>

---

**Floating top-center teleprompter, 0%–100% transparent overlay, PDF/DOC/DOCX/TXT script importing, local screen + mic recording, and offline Whisper transcription — 100% free, on your own Windows PC.**

**Works offline. No cloud leaks. No tracking. No ads. No subscription fees. Zero accounts required.**

<p align="center">
  <a href="https://github.com/yashh1975/Local-Notch/raw/main/release/Local%20Notch%20Setup%201.0.0.exe">
    <img src="https://img.shields.io/badge/%E2%AC%87%20WINDOWS%20SETUP%20(.EXE)-248%20MB-blue?style=for-the-badge&logo=windows" alt="Download for Windows" />
  </a>
  &nbsp;&nbsp;
  <a href="#what-it-does">
    <img src="https://img.shields.io/badge/%F0%9F%93%8B%20SEE%20WHAT%20IT%20DOES-black?style=for-the-badge" alt="What It Does" />
  </a>
  &nbsp;&nbsp;
  <a href="#frequently-asked-questions-faq">
    <img src="https://img.shields.io/badge/%E2%9D%93%20FAQ%20%26%20SHORTCUTS-orange?style=for-the-badge" alt="FAQ" />
  </a>
</p>

> **Quick Download (v1.0.0)**: [Local Notch Setup 1.0.0.exe](https://github.com/yashh1975/Local-Notch/raw/main/release/Local%20Notch%20Setup%201.0.0.exe) · Self-contained Windows installer · Desktop & Start Menu shortcuts · Zero dependencies.

---

## What It Does

* **Invisible Floating Teleprompter**:
  * Uses Windows `WDA_EXCLUDEFROMCAPTURE` (`setContentProtection(true)`) so **Zoom, Google Meet, Microsoft Teams, Discord, OBS, and Snipping Tool** cannot capture or record the teleprompter window.
  * Launches **top-center** near your webcam by default, stays **always on top** (`screen-saver` level), and can be **dragged anywhere** or snapped back with the **Pin** button.
  * Smooth **0%–100% Glass Opacity** slider—set to `0%` for a completely transparent overlay behind crisp white text.
  * **Manual & Auto-Scroll Controls**: Play/Pause (`Ctrl+Shift+Space`), smooth **Font Size** (`14–48px`) and **Speed** (`60–280 wpm`) sliders with `−`/`+` steppers and mouse-wheel support, restart, and click-any-word jumping.

* **Document & Script Library (PDF, DOC, DOCX, TXT, MD)**:
  * Import scripts directly from **`.pdf`**, **`.doc`**, **`.docx`**, **`.txt`**, and **`.md`** files via file picker or drag-and-drop.
  * Edit, organize, and switch scripts locally with automatic word count and speaking-time estimates, persisted in `%APPDATA%\notch-local\scripts.json`.

* **Local Screen Recorder & Offline Whisper Transcript**:
  * Enumerates your Windows screens and application windows (`desktopCapturer`) and records screen + microphone audio locally to `.webm`.
  * Includes one-click **Whisper Transcript** running locally via `@huggingface/transformers` (`Xenova/whisper-tiny.en`) to transcribe saved recordings offline.

* **Stealth Window & Tray Controls**:
  * **Hide from Taskbar & Alt+Tab**: Toggle instantly with `Ctrl+Shift+Tab`.
  * **Click-Through Mode**: Pass mouse clicks straight through to apps behind the teleprompter (`Ctrl+Shift+M` or `Alt+Shift+M`).
  * **System Tray Icon**: Click the **Local Notch** tray icon near the Windows clock anytime to Show/Hide, Snap to Top Center, or Quit.

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + Shift + H` | Show / Hide teleprompter window |
| `Ctrl + Shift + Tab` | Toggle Hide from Windows Taskbar & `Alt + Tab` |
| `Ctrl + Shift + M` or `Alt + Shift + M` | Toggle Click-Through mode |
| `Ctrl + Shift + Space` | Play / Pause auto-scroll |

---

## Frequently Asked Questions (FAQ)

<details>
<summary><strong>How do I install and run Local Notch on another Windows PC?</strong></summary>

<br>

1. Download [`Local Notch Setup 1.0.0.exe`](https://github.com/yashh1975/Local-Notch/raw/main/release/Local%20Notch%20Setup%201.0.0.exe).
2. Double-click the installer—no administrator privileges are required.
3. Launch **Local Notch** from your **Windows Start Menu** or **Desktop** shortcut.
</details>

<details>
<summary><strong>Can Zoom, Google Meet, Microsoft Teams, or OBS see the teleprompter?</strong></summary>

<br>

**No.** When **Hidden in Share** is active (enabled by default), **Local Notch** sets `WDA_EXCLUDEFROMCAPTURE` on the window handle, making it invisible in screen shares and screen recordings on Windows 10 (2004+) and Windows 11.
</details>

<details>
<summary><strong>I clicked hide/minimize and can't see the window—how do I bring it back?</strong></summary>

<br>

Press **`Ctrl + Shift + H`** or click the **Local Notch** waveform icon in the **Windows System Tray** (bottom-right near the clock).
</details>

<details>
<summary><strong>Does Local Notch require an internet connection?</strong></summary>

<br>

**No.** The teleprompter, PDF/DOC/DOCX/TXT importer, and screen recorder work 100% offline. If you use **Whisper Transcript** in the Recorder tab for the first time, it caches the Whisper model locally for offline reuse afterward.
</details>

---

## Technology Stack & Architecture

* **Desktop Framework**: Electron 45 (Context Isolation, `WDA_EXCLUDEFROMCAPTURE`, Global Shortcuts, System Tray, `desktopCapturer`)
* **Frontend**: React 19, TypeScript, Vite 8, Lucide Icons
* **Document Parsers**: `pdf-parse` (`.pdf`), `word-extractor` & `mammoth` (`.doc`, `.docx`), Node `fs` (`.txt`, `.md`)
* **Offline AI Transcription**: `@huggingface/transformers` (`Xenova/whisper-tiny.en` in a dedicated Web Worker)
* **Packaging**: `electron-builder` with custom multi-resolution `.ico` and NSIS Windows installer

---

## Local Development

### Prerequisites:
* Windows 10 / 11
* Node.js v20+
* Git + [Git LFS](https://git-lfs.com/) (to pull the `.exe` installer)

### Setup & Run:
```bash
# Clone the repository
git lfs install
git clone https://github.com/yashh1975/Local-Notch.git
cd Local-Notch

# Install dependencies
npm install

# Run Vite + Electron in development mode
npm run dev

# Type-check main and renderer
npm run typecheck

# Package standalone Windows installer (.exe)
npm run dist:win
```

The compiled setup installer is output to:  
`release/Local Notch Setup 1.0.0.exe`

---

## Author & Credits

* **Developer**: **Yashwanth Kumar** ([@yashh1975](https://github.com/yashh1975))
* **GitHub Repository**: [https://github.com/yashh1975/Local-Notch](https://github.com/yashh1975/Local-Notch)
