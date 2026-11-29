# Local Notch

A free, local-only Windows desktop teleprompter with screen-share exclusion, document importing, and local screen recording.

## Features
- **Hidden in Screen Shares & Recordings:** Uses Windows `WDA_EXCLUDEFROMCAPTURE` (`setContentProtection(true)`) so Zoom, Google Meet, Microsoft Teams, Discord, OBS, and Snipping Tool cannot capture the window.
- **Movable & Always-on-Top:** Launches top-center by default, can be dragged anywhere on screen, or snapped back with the Pin button.
- **Transparent `0%`–`100%` Glass:** Smooth opacity slider down to `0%` full transparency.
- **Manual & Auto-Scroll Teleprompter:** Play/Pause (`Ctrl+Shift+Space`), adjustable WPM speed, font size, restart, and click-any-word jumping.
- **Document Importer:** Supports `.pdf`, `.doc`, `.docx`, `.txt`, and `.md` files via file picker or drag-and-drop.
- **Local Screen Recorder & Offline Whisper Transcript:** Record screen/window + mic to `.webm` and transcribe locally with Whisper.

## Shortcuts
- `Ctrl+Shift+H` — Show / Hide window (also available via the System Tray icon)
- `Ctrl+Shift+Tab` — Toggle Hide from Windows Taskbar / Alt+Tab
- `Ctrl+Shift+M` or `Alt+Shift+M` — Toggle Click-Through mode
- `Ctrl+Shift+Space` — Play / Pause auto-scroll

## Install
Download and run `release/Local Notch Setup 1.0.0.exe` on Windows 10/11.

## Development
```bash
npm install
npm run dev
npm run dist:win
```
