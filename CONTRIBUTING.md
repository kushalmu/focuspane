# Contributing to FocusPane

Thanks for wanting to make **FocusPane** even calmer, faster, and prettier!

## Development Setup

1. Clone the repository:
   ```powershell
   git clone https://github.com/kushalmu/focuspane.git
   cd focuspane
   ```
2. Run `Setup FocusPane.bat` (creates `.venv` and installs `requirements.txt`).
3. Edit files under `ui/` (pure HTML/CSS/JS — zero build step!) or `app.py`.
4. Launch with `Launch FocusPane.bat` or `.venv\Scripts\python.exe app.py`.

## Design Principles

- **100% Offline:** Never add external CDNs, remote fonts, analytics, or online API dependencies.
- **Stay Lightweight:** Avoid Electron or heavy packages; keep idle CPU near zero and pause animations when hidden.
- **No Clutter:** Keep the main study canvas minimal. Tuck customization and history into the slide-out drawer.

## Submitting Changes

1. Create a feature branch (`git checkout -b feat/your-feature`).
2. Test your changes across themes (Nothing, Bokeh, Liquid, Scenic) and Mini Window mode.
3. Open a pull request with a short description and screenshots if you changed the UI.
