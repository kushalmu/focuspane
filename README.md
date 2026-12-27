<div align="center">

<img src="assets/logo.png" alt="FocusPane Logo" width="84" />

# FocusPane

**A serene, 100% offline Pomodoro timer, desk clock, and stopwatch for Windows — featuring 18 real bundled display fonts, a 10-channel procedural ambient mixer, cinematic aperture theme transitions, Luxury Dark 1px Spotlight Border Glow, real damped spring physics, a Compact/Expanded Music Player, and untouched MP4 live wallpaper packs.**

[![License: MIT](https://img.shields.io/badge/License-MIT-white.svg?style=flat-square)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%2011%20%2F%2010-0078D4?style=flat-square&logo=windows)](https://github.com/kushalmu/focuspane/releases)
[![Offline](https://img.shields.io/badge/Offline-100%25-22c55e?style=flat-square)](#whats-new-in-v400)
[![Engine](https://img.shields.io/badge/Engine-WebView2%20(No%20Electron)-7c3aed?style=flat-square)](#whats-new-in-v400)
[![Latest Release](https://img.shields.io/github/v/release/kushalmu/focuspane?style=flat-square&color=f59e0b)](https://github.com/kushalmu/focuspane/releases/latest)

![FocusPane — Nothing OS + Matrix Pixel + Compact Player](assets/nothing-pixel.jpg)

</div>

---

## Showcase

| **Apple StandBy · Fearica Stencil** | **Expanded Music Player · StandBy Amber** |
| :---: | :---: |
| ![Apple StandBy Fearica](assets/apple-fearica.jpg) | ![Expanded Player](assets/expanded-player.jpg) |

| **18 Real Bundled Display Fonts (100% Offline)** | **Studio Settings & Wallpaper Pack Import** |
| :---: | :---: |
| ![Typography Studio](assets/fonts-studio.jpg) | ![Themes Studio](assets/themes-studio.jpg) |

> **Untouched Wallpaper Pack Support:** Click **Import .zip** inside **Settings → Themes** to load any pack of `.mp4` / `.webm` videos, images, or interactive HTML5 live wallpapers—streamed 1:1 verbatim via FocusPane's local `127.0.0.1` HTTP Range server with **zero edits, cropping, or color grading**.

---

## Download & Run (No Python Needed)

Grab the ready-to-run Windows build from the **[Latest Release (v4.0.0)](https://github.com/kushalmu/focuspane/releases/latest)**:

| Download | Best For |
| --- | --- |
| **`FocusPane.exe`** | Easiest — single standalone file, double-click to launch |
| **`FocusPane-v4.0.0-windows-portable.zip`** | Fastest cold start (<1s) — unzip once & run `FocusPane.exe` |

### Requirements
- Windows 11 (or Windows 10 with [Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) — pre-installed on Windows 11)

---

## What's New in v4.0.0
- **18 Real Bundled Offline Display Fonts** — Embedded **13 real open-source `.woff2` fonts** directly in `ui/fonts/` (~115 KB total, zero internet needed): `Doto` *(Nothing-style dot matrix)*, `Silkscreen`, `Pixelify Sans`, `Orbitron`, `Outfit`, `Playfair Display`, `Bodoni Moda`, `Instrument Serif`, `Fraunces`, `Anton`, `Unbounded`, `Space Grotesk`, and `DotGothic16`, plus **4 live custom SVG numeral renderers** (*Nothing LED*, *Block Pixel*, *Fearica Stencil*, *7-Seg LCD*) and `DIN Display`. Every Studio card now renders its **real font / live SVG preview**.
- **10-Channel Procedural Ambient Mixer & 9 Mood Presets** — Added **Ocean Waves** *(dual-LFO surf)*, **Cozy Café** *(modulated room murmur)*, **Wind** *(sweeping mountain gusts)*, and **Space** *(deep detuned cosmic drone)* alongside Rain, Forest, Brown, Thunder, Crickets, and Fire. Silky `setTargetAtTime` volume crossfades when switching presets or muting.
- **Seamless Sound Box Transitions** — Compact 2-column 10-channel mixer grid, smooth drawer height/scale morph, **directional sliding cross-fade** between **Ambient ↔ System ↔ Local** tabs, and real Windows SMTC album art + timeline seek bar.
- **Cinematic Aperture Theme Transitions** — Soft radial blur dissolve veil (`#themeVeil`) swaps underlying live wallpapers, **Nothing OS**, and **Apple StandBy** invisibly at peak opacity with a smooth digit settle—zero black flashes or harsh cuts.
- **Per-Theme Vertical Position Slider** — Position the timer higher or lower per wallpaper (`-28vh` to `+18vh`, saved per theme in `settings.timerOffsets`). Auto-raises *Samurai In White Flowers* above the silhouette, plus a frosted readability pill on the bottom-right shortcut hint.
- **Preserved v3 Craft** — Linear/Raycast-style `1px` cursor border spotlight, real damped spring magnetics (`stiffness: 300`, `damping: 20`), interruptible drag/flick Settings drawer, progressive scroll blur, SVG Play ↔ Pause morphing, shimmer skeletons, gentle `±4px` error shake, and stacked toast notifications.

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
