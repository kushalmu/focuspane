<div align="center">

<img src="assets/logo.png" alt="FocusPane Logo" width="84" />

# FocusPane

**A serene, 100% offline Pomodoro timer, desk clock, and stopwatch for Windows — pairing Apple StandBy-style 60 FPS odometer digits with a creative Nothing OS Glyph dot-matrix mode and expressive live wallpapers.**

[![License: MIT](https://img.shields.io/badge/License-MIT-white.svg?style=flat-square)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%2011%20%2F%2010-0078D4?style=flat-square&logo=windows)](https://github.com/kushalmu/focuspane/releases)
[![Offline](https://img.shields.io/badge/Offline-100%25-22c55e?style=flat-square)](#whats-new-in-v210)
[![Engine](https://img.shields.io/badge/Engine-WebView2%20(No%20Electron)-7c3aed?style=flat-square)](#whats-new-in-v210)
[![Latest Release](https://img.shields.io/github/v/release/kushalmu/focuspane?style=flat-square&color=f59e0b)](https://github.com/kushalmu/focuspane/releases/latest)

![FocusPane — Nothing OS Glyph](assets/nothing-glyph.jpg)

</div>

---

## Live Themes & Wallpapers

| **Dark Samurai · Embers, Rain & Maple Leaves** | **Rainforest · Waterfall, Sunbeams & Mist** |
| :---: | :---: |
| ![Dark Samurai](assets/dark-samurai.jpg) | ![Rainforest](assets/rainforest.jpg) |

| **Rainy Window · Stick-Slip Glass Droplets** | **Aura · GPU-Composited Midnight Aurora** |
| :---: | :---: |
| ![Rainy Window](assets/rainy-window.jpg) | ![Aura Aurora](assets/aura-aurora.jpg) |

| **Mt. Fuji Dusk · Parallax Sakura & Mist** | **Studio Settings & Live Preview** |
| :---: | :---: |
| ![Mt. Fuji Dusk](assets/fuji-dusk.jpg) | ![Studio Settings](assets/settings-studio.jpg) |

> **Plus:** **Cozy Library** (breathing lamp glow & tea steam), **Zen Minimal** (*Warm Paper Light*, *Matte Graphite*, *Pure OLED*), and **`+ Custom Image`** with live rain, sakura petals, golden motes, snow, or crimson ember overlays.

---

## Download & Run (No Python Needed)

Grab the ready-to-run Windows build from the **[Latest Release (v2.1.0)](https://github.com/kushalmu/focuspane/releases/latest)**:

| Download | Best For |
| --- | --- |
| **`FocusPane.exe`** | Easiest — single standalone file, double-click to launch |
| **`FocusPane-v2.1.0-windows-portable.zip`** | Fastest cold start (<1s) — unzip once & run `FocusPane.exe` |

### Requirements
- Windows 11 (or Windows 10 with [Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) — pre-installed on Windows 11)

---

## What's New in v2.1.0
- **Apple StandBy 60 FPS Motion Language** — Lifted the old 30 FPS cap to native **60 FPS** with **dual-slot odometer rolling digits** (zero `filter: blur()`, masked top/bottom edge fade, smooth directional roll), `rAF`-synced progress line with traveling sheen, cross-fade theme dissolves, and separated easing curves.
- **Creative Nothing OS Glyph Theme** — Pitch-black OLED canvas with a **kinetic dot-matrix wave field** responding to your cursor, timer breathing, and Start/Pause shockwaves (`#D71921` Nothing Red pulse), framed by **segmented Glyph light arcs** and live telemetry readouts.
- **New Live Wallpaper: Rainforest Dawn** — Lush misty canopy with animated waterfall shimmer, rising spray puffs, breathing morning sunbeams, soft rain streaks, and glowing emerald spores.
- **New Live Wallpaper: Dark Samurai** — Moody anime-style ronin overlooking a misty pine valley with drifting fog ribbons, wind-blown rain streaks, glowing crimson embers, tumbling maple leaves, and crescent moon halo.
- **Upgraded Expressive Scenes** — Stick-slip gravity raindrops with tapered wet trails and cursor glass-wipe haze on **Rainy Window**; valley mist ribbon and two-depth bokeh sakura petals on **Mt. Fuji Dusk**; GPU-composited mesh blobs on **Aura Gradients**.
- **Smooth Sprite-Based Rendering** — Pre-baked offscreen particle sprites (zero per-frame gradient allocations), GPU-composited Aura layer, DPR capped at `1.25`, and lighter frosted blurs for silky 60 FPS motion (plus `Low` / `Still` modes in Settings for ultra-low footprint).
- **Everything You Loved Kept Intact** — Open Zen Canvas, two-column **Studio Settings (`S`)**, crash-proof **Floating Mini Window (`M`)**, hover-expand **Sound Deck**, and strictly **opt-in auto-audio** (defaults to OFF).

---

## Keyboard Shortcuts

| Context | Shortcut | Action |
| --- | --- | --- |
| In-window | `Space` | Start / Pause |
| In-window | `R` | Reset current timer |
| In-window | `L` | Record stopwatch lap |
| In-window | `1` / `2` / `3` | Switch mode (Pomodoro / Clock / Stopwatch) |
| In-window | `S` | Open Studio Settings |
| In-window | `T` | Cycle theme |
| In-window | `M` | Toggle floating mini window |
| In-window | `F` / `F11` | Toggle full-screen |
| In-window | `Esc` | Close modal / popover / exit full-screen |
| Global *(toggleable)* | `Ctrl + Alt + Space` | Start / Pause from any app |
| Global *(toggleable)* | `Ctrl + Alt + M` | Toggle floating mini window |
| Global *(toggleable)* | `Ctrl + Alt + F` | Toggle full-screen |

---

## License

Released under the [MIT License](LICENSE). Contributions welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
