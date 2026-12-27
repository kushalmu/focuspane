<div align="center">

<img src="assets/logo.png" alt="FocusPane Logo" width="84" />

# FocusPane

**A lightweight, 100% offline Pomodoro timer, desk clock, and stopwatch for Windows â€” featuring Liquid Glass, Nothing dot-matrix minimalism, realistic & anime live animated worlds, cursor-reactive micro-animations, and an expanded built-in music deck.**

[![License: MIT](https://img.shields.io/badge/License-MIT-white.svg?style=flat-square)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%2011%20%2F%2010-0078D4?style=flat-square&logo=windows)](https://github.com/kushalmu/focuspane/releases)
[![Offline](https://img.shields.io/badge/Offline-100%25-22c55e?style=flat-square)](#why-focuspane)
[![Engine](https://img.shields.io/badge/Engine-WebView2%20(No%20Electron)-7c3aed?style=flat-square)](#why-focuspane)
[![Latest Release](https://img.shields.io/github/v/release/kushalmu/focuspane?style=flat-square&color=f59e0b)](https://github.com/kushalmu/focuspane/releases/latest)

![FocusPane â€” Rainy Coupe](assets/car-rain.jpg)

</div>

---

## Live Animated Worlds & Themes

Every scene pairs crisp widescreen artwork or minimalist shaders with **live 30 fps atmospheric overlays** (rain, drifting mist, volumetric sunbeams, falling petals, fireflies, pulsing taillights) and **smooth cursor-reactive parallax**:

| **Anime Drift Â· DIN Display Font** | **Rainy Konbini Â· Editorial Serif** |
| :---: | :---: |
| ![Anime Drift](assets/car-drift.jpg) | ![Rainy Konbini](assets/konbini-rain.jpg) |

| **Forest Stream Â· Ultra Light** | **Samurai Mist Â· 7-Segment LCD** |
| :---: | :---: |
| ![Forest Stream](assets/forest-stream.jpg) | ![Samurai Mist](assets/samurai-mist.jpg) |

| **Nothing Minimal Â· Dot-Matrix** | **Liquid Glass** |
| :---: | :---: |
| ![Nothing Minimal](assets/nothing-minimal.png) | ![Liquid Glass](assets/liquid-glass.png) |

| **Bokeh Glass** | **Ocean Sky** |
| :---: | :---: |
| ![Bokeh Glass](assets/bokeh-glass.png) | ![Ocean Sky](assets/ocean-sky.png) |

> **Bring Your Own Wallpaper:** Click **`+ Custom Image`** inside Customize to load any local JPG/PNG/WebP and layer live rain, mist, fireflies, or snow right on top!

---

## Download & Run (No Python Needed!)

Grab the ready-to-run Windows build from the **[Latest Release (v1.1.0)](https://github.com/kushalmu/focuspane/releases/latest)**:

| Download | Best For |
| --- | --- |
| **`FocusPane.exe`** | Easiest â€” single standalone file, just double-click to launch! |
| **`FocusPane-v1.1.0-windows-portable.zip`** | Fastest cold start (<1s) â€” unzip once and run `FocusPane.exe` |

### Requirements
- Windows 11 (or Windows 10 with [Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) â€” pre-installed on Windows 11)

### Run from Source *(Optional)*
```powershell
git clone https://github.com/kushalmu/focuspane.git
cd focuspane
.\Setup FocusPane.bat
```

---

## What's New in v1.1.0
- **Fixed Mini Window Crash** â€” All WinForms mutations (`TopMost`, `Size`, `Location`, `Opacity`) now marshal safely onto the UI thread with DPI-aware scaling & native `Form.Opacity`.
- **Custom FocusPane Logo & `.ico`** â€” Bundled in the taskbar, titlebar, Customize drawer, and `FocusPane.exe`.
- **5 Realistic & Anime Live Animated Wallpapers** â€” *Rainy Coupe*, *Anime Drift*, *Rainy Konbini*, *Forest Stream*, and *Samurai Mist*, plus **`+ Custom Image`** with selectable live FX overlays!
- **Cursor-Reactive Micro-Animations** â€” Magnetic buttons, dynamic glass spotlight glare (`--mx`/`--my`), subtle 3D tilt on Liquid Glass cards, smooth wallpaper parallax, and glass click ripples *(toggleable in Customize)*.
- **Expanded Music Deck** â€” Always-visible inline transport bar (`Prev` / `Play` / `Next` / `Mute` / `Sound Deck`), **6-channel procedural ambient mixer** (+ *Crickets* & *Fireplace*) with **one-click mood presets**, enhanced **Windows SMTC** track card, and **Local Library** with search, timestamps, volume, shuffle & 3-mode repeat.
- **9 Minimal & Trendy Offline Fonts** â€” *Auto*, *Dot Matrix*, *7-Segment LCD*, *DIN Display (`Bahnschrift`)*, *Geometric*, *Editorial Serif*, *Ultra Light*, *Soft Rounded*, *Coder Mono*, and *Clean Bold Sans* â€” plus a **Digit Size** slider.
- **Standalone `FocusPane.exe` & Portable `.zip` Releases** â€” zero Python install required!

---

## Keyboard Shortcuts

| Context | Shortcut | Action |
| --- | --- | --- |
| In-window | `Space` | Start / Pause |
| In-window | `R` | Reset current timer |
| In-window | `L` | Record stopwatch lap |
| In-window | `1` / `2` / `3` | Switch mode (Pomodoro / Clock / Stopwatch) |
| In-window | `T` | Cycle theme |
| In-window | `M` | Toggle floating mini window |
| In-window | `F` / `F11` | Toggle full-screen |
| In-window | `Esc` | Close drawer / popover / exit full-screen |
| Global *(toggleable)* | `Ctrl + Alt + Space` | Start / Pause from any app |
| Global *(toggleable)* | `Ctrl + Alt + M` | Toggle floating mini window |
| Global *(toggleable)* | `Ctrl + Alt + F` | Toggle full-screen |

---

## License

Released under the [MIT License](LICENSE). Contributions welcome â€” see [CONTRIBUTING.md](CONTRIBUTING.md).

