<div align="center">

<img src="assets/logo.png" alt="FocusPane Logo" width="84" />

# FocusPane

**A serene, 100% offline Pomodoro timer, desk clock, and stopwatch for Windows — pairing Luxury Dark 1px Spotlight Border Glow, real damped spring physics, Apple StandBy odometer digits, Nothing OS Glyph mode, a Compact/Expanded Music Player, and 1:1 untouched live wallpaper pack support.**

[![License: MIT](https://img.shields.io/badge/License-MIT-white.svg?style=flat-square)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%2011%20%2F%2010-0078D4?style=flat-square&logo=windows)](https://github.com/kushalmu/focuspane/releases)
[![Offline](https://img.shields.io/badge/Offline-100%25-22c55e?style=flat-square)](#whats-new-in-v300)
[![Engine](https://img.shields.io/badge/Engine-WebView2%20(No%20Electron)-7c3aed?style=flat-square)](#whats-new-in-v300)
[![Latest Release](https://img.shields.io/github/v/release/kushalmu/focuspane?style=flat-square&color=f59e0b)](https://github.com/kushalmu/focuspane/releases/latest)

![FocusPane — Nothing OS + Matrix Pixel + Compact Player](assets/nothing-pixel.jpg)

</div>

---

## Showcase

| **Apple StandBy · Fearica Stencil** | **Expanded Music Player · StandBy Amber** |
| :---: | :---: |
| ![Apple StandBy Fearica](assets/apple-fearica.jpg) | ![Expanded Player](assets/expanded-player.jpg) |

| **Creative Display Fonts (12 Offline)** | **Studio Settings & Wallpaper Pack Import** |
| :---: | :---: |
| ![Typography Studio](assets/fonts-studio.jpg) | ![Themes Studio](assets/themes-studio.jpg) |

> **Untouched Wallpaper Pack Support:** Click **Import .zip** inside **Settings → Themes** to load any pack of `.mp4` / `.webm` videos, images, or interactive HTML5 live wallpapers—streamed 1:1 verbatim via FocusPane's local `127.0.0.1` HTTP Range server with **zero edits, cropping, or color grading**.

---

## Download & Run (No Python Needed)

Grab the ready-to-run Windows build from the **[Latest Release (v3.0.0)](https://github.com/kushalmu/focuspane/releases/latest)**:

| Download | Best For |
| --- | --- |
| **`FocusPane.exe`** | Easiest — single standalone file, double-click to launch |
| **`FocusPane-v3.0.0-windows-portable.zip`** | Fastest cold start (<1s) — unzip once & run `FocusPane.exe` |

### Requirements
- Windows 11 (or Windows 10 with [Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) — pre-installed on Windows 11)

---

## What's New in v3.0.0
- **Spotlight & 1px Border Glow (Linear / Raycast / Apple)** — Real cursor-tracked radial light across ultra-thin `1px` borders on cards, docks, music player, settings modal, and controls.
- **Real Damped Spring Magnetic Physics** — Semi-implicit Euler spring integrator (`stiffness: 300`, `damping: 20`) gives magnetic buttons weighty pull and snappy return.
- **Redesigned Music Player (Compact ↔ Expanded Shared Morph)** — Sleek **Compact Player** with square cover art (real Windows SMTC thumbnail extraction!), seek bar & timestamps (`1:35` / `-2:23`), morphing smoothly into an **Expanded View** with inline **Ambient**, **System Media**, and **Local Library** drawers.
- **Only Original `Nothing OS` + `Apple StandBy` + Your Untouched Pack** — Removed all other built-in themes. Built-in themes are strictly **Nothing OS** (reactive OLED dot-matrix wave + Glyph rings) and **Apple StandBy** (5 silky GPU mesh moods), plus instant support for untouched `.mp4` / interactive HTML5 live wallpaper packs via **`Import .zip`**.
- **12 Creative Offline Display Fonts** — Added custom offline SVG numeral renderers for **Nothing Dot**, **Matrix Pixel**, **Fearica Stencil**, and **7-Seg LCD**, alongside **Apple StandBy**, **Modern Aesthetic**, **Enegma Hairline**, **Nugget Tall**, **Oline Heavy**, **DIN Display**, **Coder Mono**, and **Ultra Light**.
- **Full Micro-Animation Craft Suite** — Tactile press (`scale 0.96`), sliding pill tabs (Mode, Phase, Music Tabs, Settings Nav), spring toggle switches with thumb stretch, masked label slide on buttons, **SVG Play ↔ Pause path morphing**, progressive scroll blur under floating modal headers, **interruptible drag/flick Settings drawer** with rubber-band resistance, low-contrast shimmer skeletons, gentle `±4px` error shake on invalid inputs, and **stacked toast notifications**.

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
