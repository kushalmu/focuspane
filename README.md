<div align="center">

# FocusPane

**A lightweight, 100% offline Pomodoro timer, desk clock, and stopwatch for Windows — designed with Liquid Glass, Nothing dot-matrix minimalism, and soothing animated atmospheres.**

[![License: MIT](https://img.shields.io/badge/License-MIT-white.svg?style=flat-square)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%2011%20%2F%2010-0078D4?style=flat-square&logo=windows)](https://github.com/kushalmu/focuspane/releases)
[![Offline](https://img.shields.io/badge/Offline-100%25-22c55e?style=flat-square)](#why-focuspane)
[![Engine](https://img.shields.io/badge/Engine-WebView2%20(No%20Electron)-7c3aed?style=flat-square)](#why-focuspane)
[![Latest Release](https://img.shields.io/github/v/release/kushalmu/focuspane?style=flat-square&color=f59e0b)](https://github.com/kushalmu/focuspane/releases/latest)

![FocusPane — Fog Drive](assets/fog-drive.png)

</div>

---

## Themes

Four distinct, customizable visual themes built completely offline with zero external fonts or image downloads:

| **Scenic Calm · Rainforest** | **Scenic Calm · Ocean Sky** |
| :---: | :---: |
| ![Rainforest](assets/rainforest.png) | ![Ocean Sky](assets/ocean-sky.png) |

| **Nothing Minimal (Dot-Matrix)** | **Bokeh Glass** |
| :---: | :---: |
| ![Nothing Minimal](assets/nothing-minimal.png) | ![Bokeh Glass](assets/bokeh-glass.png) |

| **Liquid Glass** | **Scenic Calm · Dusk Glow** |
| :---: | :---: |
| ![Liquid Glass](assets/liquid-glass.png) | ![Dusk Glow](assets/dusk-glow.png) |

> Plus **Fog Drive** (shown above) — drifting alpine mist behind a sleek coupe silhouette with subtle headlight beams and taillight mist reflections.

---

## Why FocusPane?

Most desktop study timers either eat 200–350 MB of RAM as Electron wrappers, lock basic themes behind subscriptions, or break your flow with rigid alarms. **FocusPane** was built to fix those exact frustrations:

- **Lightweight & No Electron** — Runs on Windows' built-in Edge WebView2 (~95 MB total private commit measured at launch vs. 200–350+ MB for Electron) and pauses canvas loops when hidden so idle CPU stays near zero.
- **100% Offline, Free & Private** — Zero accounts, zero ads, zero paywalls, zero external network calls, zero telemetry. Everything is stored locally in `data/state.json`.
- **Flow-Friendly Timing** — Optional **Overtime count-up** (`+MM:SS` past zero), one-click **+5m extend**, and **Flowmodoro** mode (work freely, earn a proportional `focus ÷ 5` break).
- **Rich Micro-Animations** — Spring-morphing pill indicators, per-dot LED numeral flips, breathing focus rings, smooth theme cross-fades, and Full / Low / Still motion settings.

---

## Features

- **3 Timer Modes**
  - **Pomodoro:** Focus, Short Break, Long Break, and **Flow** mode with customizable durations, rounds, and optional auto-start.
  - **Clock:** Minimal desk clock with 12h/24h toggle, optional seconds, date, and a 24-dot day-progress indicator.
  - **Stopwatch:** Smooth centiseconds with sleek lap chips.
- **3 Window Modes**
  - **Normal:** Frameless window with native Win32 rounded corners.
  - **True Full-Screen:** Distraction-free canvas that auto-hides chrome on idle.
  - **Floating Mini Window:** Always-on-top compact pill with corner snapping (`TL` / `TR` / `BL` / `BR`), opacity cycling, and hover controls.
- **Built-in Music Pill (3 Offline Sources)**
  - **Ambient:** Procedural Web Audio soundscapes — *Rain*, *Forest Wind*, *Brown Noise*, and *Soft Thunder* (0 MB of MP3 files).
  - **System:** Live Windows Media Controls (SMTC) showing track info & Play/Pause/Prev/Next for Spotify, browsers, and local players.
  - **Local:** Pick any folder of `.mp3`, `.wav`, `.flac`, `.ogg`, `.m4a`, `.aac`, or `.opus` files for offline playback with seek & shuffle.
- **Gentle Synthesized Chimes:** Singing Bowl, Warm Bell, Soft Tap, or Silent Pulse.
- **Deep Customization:** Theme switcher, Scenic atmosphere chips, accent swatches + custom color picker, Digits style (`Auto` / `Dot` / `Sans` / `Mono`), Glass blur & tint sliders, Motion level (`Full` / `Low` / `Still`).
- **Offline Study History:** Today's session count, total focused minutes, 7-day bar chart, and recent session log.

---

## Quick Start (Windows)

### Option 1 — Download the Release (Recommended)
1. Download **`FocusPane-v1.0.0-windows.zip`** from the [Latest Release](https://github.com/kushalmu/focuspane/releases/latest).
2. Extract the zip to a folder of your choice.
3. Run **`Setup FocusPane.bat`** once *(requires Python 3.10+ on PATH; installs `pywebview` and Windows media bindings into an isolated `.venv` folder)*.
4. Double-click **`Launch FocusPane.vbs`** anytime to launch silently and completely offline.

### Option 2 — Clone from Source
```powershell
git clone https://github.com/kushalmu/focuspane.git
cd focuspane
.\Setup FocusPane.bat
```

### Requirements
- Windows 11 (or Windows 10 with [Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) — pre-installed on Windows 11)
- Python 3.10+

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

## Project Structure

```text
focuspane/
├── app.py                   # Thin WebView2 shell, Win32 hotkeys, SMTC & loopback audio server
├── FocusPane.pyw            # Windowless Python entry point
├── Setup FocusPane.bat      # One-click first-time setup
├── Launch FocusPane.vbs     # Silent launcher (no console window)
├── Launch FocusPane.bat     # Standard launcher
├── requirements.txt         # Minimal Python deps (pywebview + winrt media controls)
├── assets/                  # Theme screenshots
└── ui/
    ├── index.html           # App shell, mini window, music popover & customization drawer
    ├── styles.css           # 4 themes, Liquid Glass surfaces & spring micro-animations
    ├── app.js               # Drift-free timer engine, Flowmodoro, history & shortcuts
    ├── scenes.js            # Low-CPU Canvas2D atmospheric & bokeh/liquid renderers
    ├── dotmatrix.js         # Offline 5x7 SVG dot-matrix numeral renderer
    └── audio.js             # Procedural Web Audio ambient engine & synthesized chimes
```

---

## Contributing & License

Pull requests and theme ideas are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md).

Released under the [MIT License](LICENSE).
