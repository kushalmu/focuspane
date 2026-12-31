<div align="center">

<img src="assets/logo.png" alt="FocusPane Logo" width="84" />

# FocusPane

**A serene, 100% offline Pomodoro timer, desk clock, and stopwatch for Windows, Android, and iOS/iPadOS (PWA) — featuring Nothing OS Glyph mode, Apple StandBy themes, 18 bundled display fonts, a hover-expand Compact/Expanded Music Player, 10-channel procedural ambient mixer, 1px Spotlight Border Glow, and cinematic theme transitions.**

[![License: MIT](https://img.shields.io/badge/License-MIT-white.svg?style=flat-square)](LICENSE)
[![Platforms](https://img.shields.io/badge/Platforms-Windows%20%7C%20Android%20%7C%20iOS%20PWA-0078D4?style=flat-square)](#download--install)
[![Offline](https://img.shields.io/badge/Offline-100%25-22c55e?style=flat-square)](#whats-new-in-v610)
[![Latest Release](https://img.shields.io/github/v/release/kushalmu/focuspane?style=flat-square&color=f59e0b)](https://github.com/kushalmu/focuspane/releases/latest)

![FocusPane — Live Demo](assets/demo.gif)

</div>

---

## Download & Install

Grab the ready-to-run builds from the **[Latest Release (v6.1.0)](https://github.com/kushalmu/focuspane/releases/latest)**:

| Platform | File / Link | Notes |
| --- | --- | --- |
| **Windows 11 / 10** | **`FocusPane.exe`** | Single standalone file — double-click to launch (uses built-in Edge WebView2, no Electron) |
| **Windows (Portable)** | **`FocusPane-v6.1.0-windows-portable.zip`** | Fastest cold start (<1s) — unzip once & run `FocusPane.exe` |
| **Android (8.0+)** | **`FocusPane-v6.1.0-android.apk`** | Tiny **~0.6 MB** native Kotlin WebView shell — **no `INTERNET` permission**, 100% offline |
| **iOS / iPadOS / Web** | **[kushalmu.github.io/focuspane](https://kushalmu.github.io/focuspane)** | Installable **Offline PWA** — open in Safari → **Share → Add to Home Screen** |

> **Why a PWA on iOS?** Compiling and signing a native iOS `.ipa` requires macOS and Xcode. The GitHub Pages PWA caches all HTML, CSS, JavaScript, icons, and all 13 bundled `.woff2` fonts via a Service Worker for full offline fullscreen StandBy use on iPhone and iPad.

---

## Showcase

| **Studio Settings · Real Video Thumbnails** | **18 Real Bundled Display Fonts (100% Offline)** |
| :---: | :---: |
| ![Themes Studio](assets/themes-studio.jpg) | ![Typography Studio](assets/fonts-studio.jpg) |

| **Apple StandBy · Fearica Stencil** | **Expanded Music Player · StandBy Amber** |
| :---: | :---: |
| ![Apple StandBy Fearica](assets/apple-fearica.jpg) | ![Expanded Player](assets/expanded-player.jpg) |

> **Untouched Wallpaper Pack Support (Windows):** Click **Import .zip** inside **Settings → Themes** to load any pack of `.mp4` / `.webm` videos, images, or interactive HTML5 live wallpapers—streamed 1:1 verbatim via FocusPane's local `127.0.0.1` HTTP Range server with **zero edits, cropping, or color grading**. On Android and iOS, pick local images, videos, and audio directly from your device.

---

## What's New in v6.1.0
- **12 Built-in Live Animated Themes on Every Platform** — Shipped **6 new silky 60fps offline GPU/Canvas themes** (`Rainy Window`, `Misty Forest`, `Deep Cosmos`, `Crimson Dusk`, `Winter Snow`, `Warm Lo-Fi`) and surfaced all **5 Apple StandBy moods** (`Midnight`, `Aurora`, `Amber`, `Polar`, `Velvet`) alongside `Nothing OS` directly in the bottom thumbnail dock and Settings grid — no large video downloads needed on Android or iOS.
- **Full iOS & Android Smoothness Overhaul**:
  - Disabled hover-expand, idle-hide chrome, and `pointermove` spotlight reflow loops on touch devices for stutter-free 60–120Hz interaction.
  - Moved the **Nothing OS Glyph ring** inside `.stage` so it stays **dead-center** on every phone size (`360×740`, `375×667`, `390×844`, landscape StandBy, and desktop).
  - Made the mobile **Music Player Ambient Mixer** scrollable inside a bounded drawer with a tap-to-close dim backdrop (keeping the player sharp above the blur).
  - Upgraded mobile **Settings** to a clean **single-row 5-tab bar** with smooth rubber-band drag-to-dismiss (`touch-action: none`) and `overscroll-behavior: contain`.
  - Added `100dvh` viewport lock, `-webkit-tap-highlight-color: transparent`, explicit `user-select: text` on inputs, `ResizeObserver` + `document.fonts.ready` pill alignment, iOS `AudioContext` gesture unlock, Android `loadWithOverviewMode = false`, and Service Worker bump to `focuspane-v6.1.0`.

<details>
<summary>Previous highlights (v6.0.0 & v5.0.0)</summary>

- **Fixed Studio Settings Layout Overflow** — Strict `minmax(0, 1fr)` CSS grid containment and short wallpaper titles prevent clipping.
- **Real Video Frame Thumbnails & macOS-style Preview Dock** — Rounded thumbnail dock with hover magnification and floating Theme + Paired Font tooltip pill.
- **Curated Per-Theme Font Pairing** — Automatically pairs a matching display font per theme (toggleable in **Settings → Typography**).
- **Hover-Expand Music Player** — Smooth auto-expand on hover, Pin toggle, mouse-wheel volume, and active ambient channel badge.
- **Smart Default Framing** — Auto-raises timer digits into clear negative space on character/car wallpapers.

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
| In-window | `T` | Cycle theme (Nothing OS / Apple / Wallpaper Pack) |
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
