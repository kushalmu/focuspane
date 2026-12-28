<div align="center">

<img src="assets/logo.png" alt="FocusPane Logo" width="84" />

# FocusPane

**A serene, 100% offline Pomodoro timer, desk clock, and stopwatch for Windows — featuring real video frame thumbnails, curated per-theme fonts, a macOS-style thumbnail preview dock, hover-expand Compact/Expanded Music Player, 10-channel procedural ambient mixer, 1px Spotlight Border Glow, and cinematic theme transitions.**

[![License: MIT](https://img.shields.io/badge/License-MIT-white.svg?style=flat-square)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%2011%20%2F%2010-0078D4?style=flat-square&logo=windows)](https://github.com/kushalmu/focuspane/releases)
[![Offline](https://img.shields.io/badge/Offline-100%25-22c55e?style=flat-square)](#whats-new-in-v500)
[![Engine](https://img.shields.io/badge/Engine-WebView2%20(No%20Electron)-7c3aed?style=flat-square)](#whats-new-in-v500)
[![Latest Release](https://img.shields.io/github/v/release/kushalmu/focuspane?style=flat-square&color=f59e0b)](https://github.com/kushalmu/focuspane/releases/latest)

![FocusPane — Nothing OS + Thumbnail Preview Dock](assets/nothing-led.jpg)

</div>

---

## Showcase

| **Studio Settings · Real Video Thumbnails** | **18 Real Bundled Display Fonts (100% Offline)** |
| :---: | :---: |
| ![Themes Studio](assets/themes-studio.jpg) | ![Typography Studio](assets/fonts-studio.jpg) |

| **Apple StandBy · Fearica Stencil** | **Expanded Music Player · StandBy Amber** |
| :---: | :---: |
| ![Apple StandBy Fearica](assets/apple-fearica.jpg) | ![Expanded Player](assets/expanded-player.jpg) |

> **Untouched Wallpaper Pack Support:** Click **Import .zip** inside **Settings → Themes** to load any pack of `.mp4` / `.webm` videos, images, or interactive HTML5 live wallpapers—streamed 1:1 verbatim via FocusPane's local `127.0.0.1` HTTP Range server with **zero edits, cropping, or color grading**.

---

## Download & Run (No Python Needed)

Grab the ready-to-run Windows build from the **[Latest Release (v5.0.0)](https://github.com/kushalmu/focuspane/releases/latest)**:

| Download | Best For |
| --- | --- |
| **`FocusPane.exe`** | Easiest — single standalone file, double-click to launch |
| **`FocusPane-v5.0.0-windows-portable.zip`** | Fastest cold start (<1s) — unzip once & run `FocusPane.exe` |

### Requirements
- Windows 11 (or Windows 10 with [Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) — pre-installed on Windows 11)

---

## What's New in v5.0.0
- **Fixed Studio Settings Layout Overflow** — Strict `minmax(0, 1fr)` CSS grid & `min-width: 0` containment plus clean short wallpaper titles prevent long filenames from clipping the modal header, close button, `+ Image` link, or card columns.
- **Real Video Frame Thumbnails & Bottom Preview Dock** — Upgraded the bottom theme selector into a **sleek rounded rectangular thumbnail dock** with **macOS Dock-style hover magnification** (hovered + adjacent neighbor lift) and a floating **Theme + Paired Font tooltip pill**. Original `.mp4` files stay 100% untouched.
- **Curated Per-Theme Signature Font Pairing** — Switching themes automatically pairs a matching display font (*Nothing OS → Nothing LED*, *Apple StandBy → Outfit Light*, *Samurai Flowers → Fraunces*, *Peerless Katana → Bodoni*, *Misty Torii Gate → Instrument Serif*, *Winter Snow Forest → Ultra Light*, *Porsche 911 GT3 RS → Orbitron*, *Blue Black Hole → Fearica Stencil*, *Midnight Ocean → Playfair Italic*, *Forest Katana → Anton Tall*), with an **Auto-pair curated font** toggle in **Settings → Typography**.
- **Enhanced Hover Animations Everywhere** — Smooth lift/bloom on Settings cards, thumbnail zoom on hover, rotating Settings gear & Reset arrow icons, subtle Prev/Next press nudges, and frosted shortcut pill contrast.
- **Hover-Expand Music Player & Better Interactions** — The **Compact Player** smoothly auto-expands on hover (`120ms` open intent / `320ms` close grace) with a **Pin** toggle so it locks open anytime, **mouse-wheel volume control**, **active ambient channel badge** on the EQ button, and safe hold while dragging sliders or searching local tracks.
- **Smart Default Framing** — Auto-raises the timer cleanly into clear negative space on *Samurai Flowers* (`-17vh`) and *Porsche 911 GT3 RS* (`-14vh`), still customizable per theme via **Vertical Position**.

---

## Keyboard Shortcuts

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

## License

Released under the [MIT License](LICENSE). Contributions welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
