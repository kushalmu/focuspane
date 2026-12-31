<div align="center">

<img src="assets/logo.png" alt="FocusPane Logo" width="84" />

# FocusPane

**A serene, 100% offline Pomodoro timer, desk clock, and stopwatch for Windows, Android, and iOS/iPadOS (PWA) — featuring Nothing OS Glyph mode, Apple StandBy moods, all 9 live MP4 wallpapers bundled offline (6.36 MB total), 18 bundled display fonts, a hover-expand Compact/Expanded Music Player, 10-channel procedural ambient mixer, 1px Spotlight Border Glow, and cinematic transitions.**

[![License: MIT](https://img.shields.io/badge/License-MIT-white.svg?style=flat-square)](LICENSE)
[![Platforms](https://img.shields.io/badge/Platforms-Windows%20%7C%20Android%20%7C%20iOS%20PWA-0078D4?style=flat-square)](#download--install)
[![Offline](https://img.shields.io/badge/Offline-100%25-22c55e?style=flat-square)](#whats-new-in-v700)
[![Latest Release](https://img.shields.io/github/v/release/kushalmu/focuspane?style=flat-square&color=f59e0b)](https://github.com/kushalmu/focuspane/releases/latest)

![FocusPane — Live Demo](assets/demo.gif)

</div>

---

## Download & Install

Grab the ready-to-run builds from the **[Latest Release (v7.0.0)](https://github.com/kushalmu/focuspane/releases/latest)**:

| Platform | File / Link | Notes |
| --- | --- | --- |
| **Windows 11 / 10** | **`FocusPane.exe`** | Single standalone file — includes all 9 offline MP4 live wallpapers |
| **Windows (Portable)** | **`FocusPane-v7.0.0-windows-portable.zip`** | Fastest cold start (<1s) — unzip once & run `FocusPane.exe` |
| **Android (8.0+)** | **`FocusPane-v7.0.0-android.apk`** | **6.97 MB** native Kotlin WebView shell — **zero `INTERNET` permission**, all 9 live MP4 wallpapers offline |
| **iOS / iPadOS / Web** | **[kushalmu.github.io/focuspane](https://kushalmu.github.io/focuspane)** | Installable **Offline PWA** — open in Safari → **Share → Add to Home Screen** |

> **Why a PWA on iOS?** Compiling and signing a native iOS `.ipa` requires macOS and Xcode. The GitHub Pages PWA caches the app shell, icons, all 13 bundled `.woff2` fonts, and all 9 poster thumbnails via a Service Worker, while streaming the lightweight MP4 loops natively with Range support.

---

## Included Themes (Exact 2 + 9 Set)

- **Standard Themes (2):** `Nothing OS` (Glyph ring & LED dot-wave) · `Apple StandBy` (5 silk GPU moods: Midnight, Aurora, Amber, Polar, Velvet)
- **Live Wallpapers (9 · Offline MP4 · 6.36 MB total):** `Misty Torii Gate` · `Deep Starfield` · `Winter Snow Forest` · `Forest Katana` · `Midnight Ocean` · `Porsche 911 GT3 RS` · `Samurai Flowers` · `Blue Black Hole` · `Peerless Katana`

---

## Showcase

| **Studio Settings · Real Video Thumbnails** | **18 Real Bundled Display Fonts (100% Offline)** |
| :---: | :---: |
| ![Themes Studio](assets/themes-studio.jpg) | ![Typography Studio](assets/fonts-studio.jpg) |

| **Apple StandBy · Fearica Stencil** | **Expanded Music Player · StandBy Amber** |
| :---: | :---: |
| ![Apple StandBy Fearica](assets/apple-fearica.jpg) | ![Expanded Player](assets/expanded-player.jpg) |

---

## What's New in v7.0.0
- **All 9 Real Live MP4 Wallpapers on Every Platform (584.4 MB → 6.36 MB)** — Compressed all 9 desktop wallpapers with hardware H.264 (`24fps`, `960px`, no audio, `+faststart`) alongside `Nothing OS` and `Apple StandBy`. Removed all extra procedural themes.
- **Zero-RAM Mmap Streaming & Instant Decoder Cleanup** — Android APK stores MP4s uncompressed (`noCompress`) and serves native **HTTP `206 Partial Content` Range requests** via `assets.openFd()` for seamless looping. iOS/Web Service Worker passes MP4 Range requests natively so Safari streams cleanly. Switching away calls `pause()`, `removeAttribute('src')`, `load()` to free video decoder RAM immediately.
- **Richer Micro-Animations & Transitions** — Subtle Ken-Burns settle on wallpaper switches, zero-RAM DOM tap-ripple rings even over live MP4s, tactile timer beat pop on Start/Pause/Reset/`+5m`, breathing luminous progress sheen, staggered spring card entrances, and glowing active theme dock thumbnails.

<details>
<summary>Previous highlights (v6.1.0 & v5.0.0)</summary>

- Full iOS & Android smoothness overhaul: disabled hover-expand / idle-hide / spotlight reflow loops on touch, centered Nothing OS Glyph ring inside `.stage`, scrollable bounded mobile Music Player drawer with backdrop tap-to-close, single-row 5-tab Settings nav, `100dvh` safe-area lock, `ResizeObserver` + `document.fonts.ready` indicator sync, iOS `AudioContext` unlock.
- Curated per-theme display font pairing, hover-expand Music Player, real video frame thumbnails, and smart default vertical framing for Samurai Flowers and Porsche 911 GT3 RS.

</details>

---

## Keyboard Shortcuts (Desktop)

| Context | Shortcut | Action |
| --- | --- | --- |
| In-window | `Space` | Start / Pause |
| In-window | `R` | Reset current timer |
| In-window | `L` | Record stopwatch lap |
| In-window | `1` / `2` / `3` | Switch mode (Pomodoro / Clock / Stopwatch) |
| In-window | `S` | Open Studio Settings |
| In-window | `T` | Cycle theme (Nothing OS / Apple / 9 Live Wallpapers) |
| In-window | `M` | Toggle floating mini window |
| In-window | `F` / `F11` | Toggle full-screen |
| In-window | `Esc` | Close modal / music panel / exit full-screen |
| Global *(toggleable)* | `Ctrl + Alt + Space` | Start / Pause from any app |
| Global *(toggleable)* | `Ctrl + Alt + M` | Toggle floating mini window |
| Global *(toggleable)* | `Ctrl + Alt + F` | Toggle full-screen |

---

## Building From Source

- **Windows:** Python 3.12 + `pywebview` (`pip install -r requirements.txt` then run `python FocusPane.pyw`, or package with PyInstaller).
- **Android:** `cd android && ./gradlew assembleRelease` (JDK 17+ and Android SDK 36; outputs a release APK directly from shared `../ui`).
- **PWA:** Static files in `ui/` — deployed directly by `.github/workflows/pages.yml` on push to `main`.

## License

Released under the [MIT License](LICENSE). Contributions welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
