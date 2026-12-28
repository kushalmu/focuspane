"""
FocusPane — Lightweight Offline Desktop Study Timer
Uses Windows 11's built-in Edge WebView2 via pywebview (zero Electron bloat).
Supports:
  - Normal frameless rounded window, True Full-Screen, and crash-proof
    UI-thread-marshaled Always-on-Top Floating Mini Window
  - Win32 DWM rounded corners, dark frame, and native Form Opacity
  - Custom app icon embedded on window & executable
  - Global hotkeys (Ctrl+Alt+Space, Ctrl+Alt+M, Ctrl+Alt+F) via RegisterHotKey
  - Windows System Media Transport Controls (SMTC) via winrt
  - Local offline audio folder playback & custom wallpaper serving via
    strictly-whitelisted 127.0.0.1 loopback server (with HTTP Range support)
  - Offline JSON persistence for settings, theme, window bounds, and history
"""

from __future__ import annotations

import asyncio
import base64
import ctypes
from ctypes import wintypes
import http.server
import json
import mimetypes
from pathlib import Path
import re
import socketserver
import sys
import threading
import time
import urllib.parse
import webbrowser
import zipfile

import webview

# --- PyInstaller-aware paths ---
def _resource_root() -> Path:
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return Path(sys._MEIPASS)  # type: ignore[attr-defined]
    return Path(__file__).resolve().parent


def _data_root() -> Path:
    if getattr(sys, "frozen", False):
        # Store user data beside the executable (portable & easy to find)
        base = Path(sys.executable).resolve().parent / "data"
        try:
            base.mkdir(parents=True, exist_ok=True)
            probe = base / ".write_test"
            probe.write_text("ok", encoding="utf-8")
            probe.unlink(missing_ok=True)
            return base
        except Exception:
            fallback = Path.home() / "AppData" / "Local" / "FocusPane" / "data"
            fallback.mkdir(parents=True, exist_ok=True)
            return fallback
    d = Path(__file__).resolve().parent / "data"
    d.mkdir(parents=True, exist_ok=True)
    return d


RESOURCE_DIR = _resource_root()
UI_DIR = RESOURCE_DIR / "ui"
ASSETS_DIR = RESOURCE_DIR / "assets"
ICON_PATH = ASSETS_DIR / "focuspane.ico"
DATA_DIR = _data_root()
STATE_FILE = DATA_DIR / "state.json"
WEBVIEW_DATA_DIR = DATA_DIR / "webview"
WEBVIEW_DATA_DIR.mkdir(parents=True, exist_ok=True)

AUDIO_EXTS = {".mp3", ".wav", ".flac", ".ogg", ".m4a", ".aac", ".opus"}
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
VIDEO_EXTS = {".mp4", ".webm", ".mov"}

mimetypes.add_type("audio/flac", ".flac")
mimetypes.add_type("audio/ogg", ".ogg")
mimetypes.add_type("audio/mp4", ".m4a")
mimetypes.add_type("audio/aac", ".aac")
mimetypes.add_type("audio/opus", ".opus")
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("video/mp4", ".mp4")
mimetypes.add_type("video/webm", ".webm")
mimetypes.add_type("font/woff2", ".woff2")

# --- WinRT SMTC (optional graceful import) ---
SMTC_AVAILABLE = False
try:
    from winrt.windows.media.control import (
        GlobalSystemMediaTransportControlsSessionManager as MediaManager,
        GlobalSystemMediaTransportControlsSessionPlaybackStatus as PlaybackStatus,
    )
    SMTC_AVAILABLE = True
except Exception:
    SMTC_AVAILABLE = False

# --- WinForms Action helper for rock-solid UI-thread marshaling ---
_CLR_ACTION = None
_CLR_POINT = None
_CLR_SIZE = None
_CLR_SCREEN = None
_CLR_ICON = None
_CLR_WINDOW_STATE = None
_CLR_FORM_BORDER = None


def _ensure_winforms():
    global _CLR_ACTION, _CLR_POINT, _CLR_SIZE, _CLR_SCREEN, _CLR_ICON, _CLR_WINDOW_STATE, _CLR_FORM_BORDER
    if _CLR_ACTION is not None:
        return True
    try:
        import clr  # type: ignore
        clr.AddReference("System.Windows.Forms")
        clr.AddReference("System.Drawing")
        from System import Action  # type: ignore
        from System.Drawing import Icon, Point, Size  # type: ignore
        from System.Windows.Forms import FormBorderStyle, FormWindowState, Screen  # type: ignore
        _CLR_ACTION = Action
        _CLR_POINT = Point
        _CLR_SIZE = Size
        _CLR_SCREEN = Screen
        _CLR_ICON = Icon
        _CLR_WINDOW_STATE = FormWindowState
        _CLR_FORM_BORDER = FormBorderStyle
        return True
    except Exception:
        return False


# --- Win32 constants ---
WM_HOTKEY = 0x0312
MOD_ALT = 0x0001
MOD_CONTROL = 0x0002
MOD_NOREPEAT = 0x4000
VK_SPACE = 0x20
VK_M = 0x4D
VK_F = 0x46

DWMWA_WINDOW_CORNER_PREFERENCE = 33
DWMWCP_ROUND = 2
DWMWA_USE_IMMERSIVE_DARK_MODE = 20

user32 = ctypes.windll.user32 if sys.platform == "win32" else None
dwmapi = ctypes.windll.dwmapi if sys.platform == "win32" else None


def _default_state() -> dict:
    return {
        "settings": {
            "theme": "nothing",           # nothing | apple | pack:<id> | custom
            "scene": "midnight",          # apple palettes: midnight | aurora | amber | polar | velvet
            "wallpaperPackFolder": "",
            "customWallpaper": "",
            "customOverlay": "none",      # untouched by default
            "accent": "#ffffff",
            "fontStyle": "dot",           # matched to default Nothing OS LED dot-matrix
            "autoFont": True,
            "digitScale": 1.0,
            "motion": "full",             # full | reduced | still
            "cursorFx": True,
            "hoverReveal": True,
            "clock24h": False,
            "showSeconds": True,
            "focusMin": 25,
            "shortBreakMin": 5,
            "longBreakMin": 15,
            "roundsBeforeLong": 4,
            "autoStart": False,
            "autoAudio": False,           # STRICTLY opt-in (off by default!)
            "overtime": True,
            "flowMode": False,
            "chime": "bowl",
            "chimeVolume": 0.65,
            "miniOpacity": 0.94,
            "miniCorner": "bottom-right",
            "globalHotkeys": True,
            "musicTab": "ambient",
            "localFolder": "",
            "localVolume": 0.85,
            "ambient": {
                "rain": 0.0,
                "forest": 0.0,
                "brown": 0.0,
                "thunder": 0.0,
                "crickets": 0.0,
                "fire": 0.0,
                "ocean": 0.0,
                "cafe": 0.0,
                "wind": 0.0,
                "space": 0.0,
                "master": 0.6,
            },
        },
        "window": {
            "normal": {"width": 1160, "height": 720},
            "mini": {"x": None, "y": None},
        },
        "history": [],
    }


def _deep_merge(base: dict, incoming: dict) -> dict:
    out = dict(base)
    for k, v in incoming.items():
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = _deep_merge(out[k], v)
        else:
            out[k] = v
    return out


class LocalMediaHandler(http.server.BaseHTTPRequestHandler):
    """Serves strictly whitelisted local audio tracks and custom wallpaper from 127.0.0.1."""

    server_version = "FocusPaneMedia/1.1"

    def log_message(self, format, *args):
        return

    def _resolve(self, raw_path: str) -> Path | None:
        parsed = urllib.parse.urlparse(raw_path)
        if parsed.path.startswith("/track/"):
            try:
                idx = int(parsed.path.split("/track/", 1)[1].split("/", 1)[0])
            except ValueError:
                return None
            tracks = self.server.tracks  # type: ignore[attr-defined]
            if 0 <= idx < len(tracks) and tracks[idx].is_file():
                return tracks[idx]
            return None
        if parsed.path.startswith("/wallpaper"):
            wp = self.server.wallpaper  # type: ignore[attr-defined]
            if wp is not None and wp.is_file():
                return wp
            return None
        if parsed.path.startswith("/pack/"):
            pack_dir: Path | None = self.server.pack_dir  # type: ignore[attr-defined]
            if pack_dir is None or not pack_dir.is_dir():
                return None
            rel = urllib.parse.unquote(parsed.path[len("/pack/"):])
            try:
                base_resolved = pack_dir.resolve()
                target = (base_resolved / rel).resolve()
                target.relative_to(base_resolved)
                if target.is_file():
                    return target
            except Exception:
                return None
            return None
        return None

    def do_GET(self):
        path = self._resolve(self.path)
        if not path:
            self.send_error(404, "Not found")
            return

        file_size = path.stat().st_size
        ctype, _ = mimetypes.guess_type(str(path))
        if not ctype:
            ctype = "application/octet-stream"

        range_header = self.headers.get("Range")
        start, end = 0, file_size - 1
        status = 200

        if range_header:
            m = re.match(r"bytes=(\d*)-(\d*)", range_header.strip())
            if m:
                if m.group(1):
                    start = int(m.group(1))
                if m.group(2):
                    end = min(int(m.group(2)), file_size - 1)
                if start >= file_size or start > end:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{file_size}")
                    self.end_headers()
                    return
                status = 206

        length = end - start + 1
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(length))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store")
        if status == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
        self.end_headers()

        chunk_size = 64 * 1024
        try:
            with open(path, "rb") as f:
                f.seek(start)
                remaining = length
                while remaining > 0:
                    data = f.read(min(chunk_size, remaining))
                    if not data:
                        break
                    self.wfile.write(data)
                    remaining -= len(data)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass


class ThreadedMediaServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def __init__(self, server_address, handler_class):
        super().__init__(server_address, handler_class)
        self.tracks: list[Path] = []
        self.wallpaper: Path | None = None
        self.pack_dir: Path | None = None


class SMTCBridge:
    """Persistent asyncio loop on a daemon thread for fast WinRT SMTC queries."""

    def __init__(self):
        self._loop: asyncio.AbstractEventLoop | None = None
        self._thread: threading.Thread | None = None
        self._manager = None
        if SMTC_AVAILABLE:
            self._loop = asyncio.new_event_loop()
            self._thread = threading.Thread(target=self._run_loop, daemon=True)
            self._thread.start()

    def _run_loop(self):
        assert self._loop is not None
        asyncio.set_event_loop(self._loop)
        self._loop.run_forever()

    async def _ensure_manager(self):
        if self._manager is None:
            self._manager = await MediaManager.request_async()
        return self._manager

    async def _get_status_coro(self) -> dict:
        mgr = await self._ensure_manager()
        session = mgr.get_current_session()
        if session is None:
            return {"available": True, "hasSession": False, "playing": False, "title": "", "artist": "", "album": "", "app": ""}
        info = await session.try_get_media_properties_async()
        pb = session.get_playback_info()
        playing = False
        if pb is not None:
            playing = pb.playback_status == PlaybackStatus.PLAYING
        app_id = session.source_app_user_model_id or ""
        short_app = app_id.split("!")[0].split(".")[-1].replace("exe", "").strip(" _-").title()
        position = 0.0
        duration = 0.0
        try:
            tl = session.get_timeline_properties()
            if tl is not None:
                duration = max(0.0, tl.end_time.total_seconds() - tl.start_time.total_seconds())
                position = max(0.0, tl.position.total_seconds() - tl.start_time.total_seconds())
        except Exception:
            pass
        thumb_url = ""
        try:
            if info and info.thumbnail is not None:
                stream = await info.thumbnail.open_read_async()
                size = int(stream.size)
                if 0 < size <= 2_500_000:
                    from winrt.windows.storage.streams import DataReader  # type: ignore
                    reader = DataReader(stream)
                    await reader.load_async(size)
                    buf = bytearray(size)
                    reader.read_bytes(buf)
                    ctype = stream.content_type or "image/jpeg"
                    thumb_url = f"data:{ctype};base64,{base64.b64encode(bytes(buf)).decode('ascii')}"
                    try:
                        reader.close()
                        stream.close()
                    except Exception:
                        pass
        except Exception:
            thumb_url = ""
        return {
            "available": True,
            "hasSession": True,
            "playing": playing,
            "title": (info.title or "").strip() if info else "",
            "artist": (info.artist or "").strip() if info else "",
            "album": (info.album_title or "").strip() if info else "",
            "app": short_app or "Media",
            "position": round(position, 1),
            "duration": round(duration, 1),
            "thumbnail": thumb_url,
        }

    async def _control_coro(self, action: str) -> bool:
        mgr = await self._ensure_manager()
        session = mgr.get_current_session()
        if session is None:
            return False
        if action == "toggle":
            return bool(await session.try_toggle_play_pause_async())
        if action == "next":
            return bool(await session.try_skip_next_async())
        if action == "prev":
            return bool(await session.try_skip_previous_async())
        return False

    def _run(self, coro, timeout: float = 2.0):
        if not self._loop:
            return None
        fut = asyncio.run_coroutine_threadsafe(coro, self._loop)
        try:
            return fut.result(timeout=timeout)
        except Exception:
            return None

    def get_status(self) -> dict:
        if not SMTC_AVAILABLE:
            return {"available": False, "hasSession": False, "playing": False, "title": "", "artist": "", "album": "", "app": ""}
        res = self._run(self._get_status_coro())
        if res is None:
            return {"available": True, "hasSession": False, "playing": False, "title": "", "artist": "", "album": "", "app": ""}
        return res

    def control(self, action: str) -> bool:
        if not SMTC_AVAILABLE:
            return False
        return bool(self._run(self._control_coro(action)))


class FocusPaneAPI:
    """Thread-safe JS-accessible backend bridge exposed at window.pywebview.api."""

    def __init__(self, state: dict, media_server: ThreadedMediaServer, smtc: SMTCBridge):
        self._window: webview.Window | None = None
        self._form = None
        self._hwnd: int | None = None
        self._state = state
        self._lock = threading.Lock()
        self._media_server = media_server
        self._media_port = media_server.server_address[1]
        self._smtc = smtc

        self.is_mini = False
        self.is_fullscreen = False
        self.is_maximized = False
        self._normal_bounds: dict | None = None
        self._hotkey_thread: threading.Thread | None = None
        self._hotkey_tid: int | None = None
        self._hotkeys_enabled = bool(state.get("settings", {}).get("globalHotkeys", True))

        saved_folder = state.get("settings", {}).get("localFolder", "")
        if saved_folder and Path(saved_folder).is_dir():
            self._scan_folder(Path(saved_folder))

        saved_wp = state.get("settings", {}).get("customWallpaper", "")
        if saved_wp and Path(saved_wp).is_file():
            self._media_server.wallpaper = Path(saved_wp)

        self._pack_items: list[dict] = []
        self._discover_pack_dir()

    def attach_window(self, window: webview.Window):
        self._window = window

    def _run_on_ui(self, fn):
        """Marshal WinForms mutations onto the GUI thread (fixes cross-thread crash!)."""
        form = self._get_form()
        if form is not None and _ensure_winforms():
            try:
                if form.InvokeRequired:
                    form.Invoke(_CLR_ACTION(fn))
                else:
                    fn()
                return True
            except Exception:
                return False
        try:
            fn()
            return True
        except Exception:
            return False

    def _get_form(self):
        if self._form is not None:
            return self._form
        if self._window is None:
            return None
        try:
            native = getattr(self._window, "native", None)
            if native is not None and hasattr(native, "InvokeRequired"):
                self._form = native
                return self._form
        except Exception:
            pass
        return None

    def on_shown(self):
        self._find_and_style_hwnd()
        if self._hotkeys_enabled:
            self._start_hotkeys()

    def _find_and_style_hwnd(self):
        if sys.platform != "win32":
            return
        try:
            form = self._get_form()
            if form is not None and _ensure_winforms():
                def apply_style():
                    try:
                        if ICON_PATH.is_file() and _CLR_ICON is not None:
                            form.Icon = _CLR_ICON(str(ICON_PATH))
                    except Exception:
                        pass
                    try:
                        self._hwnd = int(form.Handle.ToInt64())
                    except Exception:
                        self._hwnd = None
                    if self._hwnd and dwmapi:
                        corner = ctypes.c_int(DWMWCP_ROUND)
                        dwmapi.DwmSetWindowAttribute(
                            wintypes.HWND(self._hwnd),
                            DWMWA_WINDOW_CORNER_PREFERENCE,
                            ctypes.byref(corner),
                            ctypes.sizeof(corner),
                        )
                        dark = ctypes.c_int(1)
                        dwmapi.DwmSetWindowAttribute(
                            wintypes.HWND(self._hwnd),
                            DWMWA_USE_IMMERSIVE_DARK_MODE,
                            ctypes.byref(dark),
                            ctypes.sizeof(dark),
                        )
                self._run_on_ui(apply_style)
        except Exception:
            pass

    def _set_form_opacity(self, opacity: float):
        """Use native WinForms Form.Opacity on the UI thread (safe with WebView2)."""
        op = max(0.45, min(1.0, float(opacity)))
        form = self._get_form()
        if form is None:
            return
        self._run_on_ui(lambda: setattr(form, "Opacity", op))

    def _get_work_area(self) -> tuple[int, int, int, int]:
        form = self._get_form()
        if form is not None and _ensure_winforms() and _CLR_SCREEN is not None:
            box = [0, 0, 1920, 1080]
            def read_wa():
                wa = _CLR_SCREEN.FromHandle(form.Handle).WorkingArea
                box[0], box[1], box[2], box[3] = int(wa.Left), int(wa.Top), int(wa.Right), int(wa.Bottom)
            if self._run_on_ui(read_wa):
                return box[0], box[1], box[2], box[3]
        if sys.platform == "win32" and user32:
            rect = wintypes.RECT()
            if user32.SystemParametersInfoW(0x0030, 0, ctypes.byref(rect), 0):
                return rect.left, rect.top, rect.right, rect.bottom
        return 0, 0, 1920, 1080

    # --- State & History ---
    _KNOWN_TITLES = {
        "0uchtgwbmy-misty-torii-gate-live-wallpaper": "Misty Torii Gate",
        "14820543_1920_1080_24fps": "Deep Starfield",
        "1654786457-1654786457-pc-winter-snow-forest-live-wallpaper-free": "Winter Snow Forest",
        "1769180461": "Forest Katana",
        "71122-537102350": "Midnight Ocean",
        "csemsriouc-porsche-911-gt3-rs-live-wallpaper": "Porsche 911 GT3 RS",
        "idzcgqv3mg-samurai-in-white-flowers-live-wallpaper": "Samurai Flowers",
        "pjhl9ouxar-bluespaceblackholelivewallpaper": "Blue Black Hole",
        "wm0kfpnfcg-peerless-katana-live-wallpaper": "Peerless Katana",
    }

    def _pretty_pack_title(self, raw: str) -> str:
        low = raw.lower()
        if low in self._KNOWN_TITLES:
            return self._KNOWN_TITLES[low]
        name = re.sub(r"^[A-Za-z0-9]{10}-", "", raw)
        name = re.sub(r"(-live-wallpaper-free|-interactive-live-wallpaper|-live-wallpaper|livewallpaper)$", "", name, flags=re.I)
        name = re.sub(r"^\d+-\d+-pc-", "", name, flags=re.I)
        name = name.replace("-", " ").replace("_", " ").strip()
        if not name or name.isdigit() or re.match(r"^\d[\d ]+$", name):
            return f"Clip {raw[:10]}"
        return name.title()

    def _discover_pack_dir(self):
        candidates = []
        custom_p = self._state.get("settings", {}).get("wallpaperPackFolder", "")
        if custom_p:
            candidates.append(Path(custom_p))
        candidates.append(DATA_DIR / "wallpapers-pack")
        if getattr(sys, "frozen", False):
            # Also check parent workspace data/ so portable exe reuses the single unpacked copy
            candidates.append(Path(sys.executable).resolve().parent.parent / "data" / "wallpapers-pack")
        candidates.append(Path(__file__).resolve().parent / "data" / "wallpapers-pack")
        for c in candidates:
            if c.is_dir():
                self._scan_pack_dir(c)
                if self._pack_items:
                    return

    def _scan_pack_dir(self, folder: Path):
        self._media_server.pack_dir = folder
        items: list[dict] = []
        thumbs_dir = folder / ".thumbs"
        try:
            for entry in sorted(folder.iterdir(), key=lambda p: p.name.lower()):
                if entry.name.startswith("."):
                    continue
                if entry.is_dir() and (entry / "index.html").is_file():
                    slug = entry.name
                    enc_slug = urllib.parse.quote(slug)
                    prev = f"http://127.0.0.1:{self._media_port}/pack/{enc_slug}/preview.png" \
                        if (entry / "preview.png").is_file() else ""
                    items.append({
                        "id": f"pack:{slug}",
                        "kind": "html",
                        "title": self._pretty_pack_title(slug),
                        "subtitle": "Interactive Live HTML",
                        "url": f"http://127.0.0.1:{self._media_port}/pack/{enc_slug}/index.html",
                        "previewUrl": prev,
                    })
                elif entry.is_file() and entry.suffix.lower() in VIDEO_EXTS:
                    enc = urllib.parse.quote(entry.name)
                    tfile = thumbs_dir / f"{entry.stem}.jpg"
                    prev = f"http://127.0.0.1:{self._media_port}/pack/.thumbs/{urllib.parse.quote(tfile.name)}" \
                        if tfile.is_file() else ""
                    items.append({
                        "id": f"pack:{entry.name}",
                        "kind": "video",
                        "title": self._pretty_pack_title(entry.stem),
                        "subtitle": "Live Video · Untouched",
                        "url": f"http://127.0.0.1:{self._media_port}/pack/{enc}",
                        "previewUrl": prev,
                    })
                elif entry.is_file() and entry.suffix.lower() in IMAGE_EXTS:
                    enc = urllib.parse.quote(entry.name)
                    url = f"http://127.0.0.1:{self._media_port}/pack/{enc}"
                    items.append({
                        "id": f"pack:{entry.name}",
                        "kind": "image",
                        "title": self._pretty_pack_title(entry.stem),
                        "subtitle": "Image · Untouched",
                        "url": url,
                        "previewUrl": url,
                    })
        except Exception:
            pass
        self._pack_items = items

    def import_wallpaper_pack(self) -> dict:
        if not self._window:
            return {"items": self._pack_items, "folder": ""}
        try:
            res = self._window.create_file_dialog(
                webview.OPEN_DIALOG,
                file_types=("Wallpaper Pack (*.zip)", "All files (*.*)"),
            )
        except Exception:
            res = None
        if not res:
            return {"items": self._pack_items, "folder": ""}
        chosen = Path(res[0] if isinstance(res, (list, tuple)) else str(res))
        if not chosen.is_file() or chosen.suffix.lower() != ".zip":
            return {"items": self._pack_items, "folder": ""}
        pack_dir = DATA_DIR / "wallpapers-pack"
        pack_dir.mkdir(parents=True, exist_ok=True)
        try:
            with zipfile.ZipFile(chosen, "r") as zf:
                for info in zf.infolist():
                    if info.is_dir():
                        continue
                    fname = Path(info.filename).name
                    if not fname:
                        continue
                    ext = Path(fname).suffix.lower()
                    if ext == ".zip":
                        slug = Path(fname).stem
                        sub = pack_dir / slug
                        sub.mkdir(parents=True, exist_ok=True)
                        tmpz = pack_dir / f".{slug}.tmp.zip"
                        with zf.open(info) as src, open(tmpz, "wb") as dst:
                            dst.write(src.read())
                        with zipfile.ZipFile(tmpz, "r") as inner:
                            inner.extractall(sub)
                        tmpz.unlink(missing_ok=True)
                    elif ext in VIDEO_EXTS or ext in IMAGE_EXTS:
                        with zf.open(info) as src, open(pack_dir / fname, "wb") as dst:
                            dst.write(src.read())
        except Exception:
            return {"items": self._pack_items, "folder": ""}
        self._scan_pack_dir(pack_dir)
        with self._lock:
            self._state["settings"]["wallpaperPackFolder"] = str(pack_dir)
            self._write_state()
        return {"items": self._pack_items, "folder": str(pack_dir)}

    def get_initial_state(self) -> dict:
        with self._lock:
            wp_url = f"http://127.0.0.1:{self._media_port}/wallpaper?v={int(time.time())}" \
                if self._media_server.wallpaper else ""
            return {
                "settings": self._state["settings"],
                "history": self._state["history"][-120:],
                "smtcAvailable": SMTC_AVAILABLE,
                "localTracks": self._serialize_tracks(),
                "customWallpaperUrl": wp_url,
                "wallpaperPack": self._pack_items,
                "isMini": self.is_mini,
                "isFullscreen": self.is_fullscreen,
            }

    def save_settings(self, partial: dict) -> bool:
        with self._lock:
            self._state["settings"] = _deep_merge(self._state["settings"], partial or {})
            hotkeys_flag = bool(self._state["settings"].get("globalHotkeys", True))
            self._write_state()
        if hotkeys_flag != self._hotkeys_enabled:
            self._hotkeys_enabled = hotkeys_flag
            if hotkeys_flag:
                self._start_hotkeys()
            else:
                self._stop_hotkeys()
        if self.is_mini and "miniOpacity" in (partial or {}):
            self._set_form_opacity(float(partial["miniOpacity"]))
        return True

    def log_session(self, entry: dict) -> list:
        with self._lock:
            clean = {
                "id": int(time.time() * 1000),
                "ts": time.strftime("%Y-%m-%dT%H:%M:%S"),
                "date": time.strftime("%Y-%m-%d"),
                "mode": str(entry.get("mode", "pomodoro")),
                "minutes": round(float(entry.get("minutes", 0)), 1),
                "completed": bool(entry.get("completed", True)),
            }
            self._state["history"].append(clean)
            self._state["history"] = self._state["history"][-300:]
            self._write_state()
            return self._state["history"][-120:]

    def clear_history(self) -> bool:
        with self._lock:
            self._state["history"] = []
            self._write_state()
        return True

    def _write_state(self):
        tmp = STATE_FILE.with_suffix(".tmp")
        tmp.write_text(json.dumps(self._state, indent=2), encoding="utf-8")
        tmp.replace(STATE_FILE)

    # --- Window Controls (All UI-thread safe!) ---
    def minimize_window(self):
        form = self._get_form()
        if form is not None and _ensure_winforms():
            self._run_on_ui(lambda: setattr(form, "WindowState", _CLR_WINDOW_STATE.Minimized))
        elif self._window:
            self._window.minimize()

    def toggle_maximize(self) -> bool:
        if self.is_mini:
            return self.is_maximized
        if self.is_fullscreen:
            self.set_fullscreen(False)
        form = self._get_form()
        if form is not None and _ensure_winforms():
            def flip():
                if form.WindowState == _CLR_WINDOW_STATE.Maximized:
                    form.WindowState = _CLR_WINDOW_STATE.Normal
                    self.is_maximized = False
                else:
                    form.WindowState = _CLR_WINDOW_STATE.Maximized
                    self.is_maximized = True
            self._run_on_ui(flip)
        return self.is_maximized

    def close_app(self):
        self._stop_hotkeys()
        if self.is_mini:
            form = self._get_form()
            if form is not None:
                pos = [None, None]
                def read_pos():
                    pos[0], pos[1] = int(form.Location.X), int(form.Location.Y)
                self._run_on_ui(read_pos)
                if pos[0] is not None:
                    with self._lock:
                        self._state["window"]["mini"] = {"x": pos[0], "y": pos[1]}
                        self._write_state()
        if self._window:
            try:
                self._window.destroy()
            except Exception:
                pass

    def set_fullscreen(self, enabled: bool) -> bool:
        if not self._window:
            return False
        enabled = bool(enabled)
        if enabled and self.is_mini:
            self.set_mini_mode(False)
        if enabled != self.is_fullscreen:
            form = self._get_form()
            if form is not None and _ensure_winforms():
                def apply_fs():
                    if enabled:
                        self._fs_bounds = (
                            int(form.Location.X), int(form.Location.Y),
                            int(form.Size.Width), int(form.Size.Height),
                            form.WindowState,
                        )
                        form.WindowState = _CLR_WINDOW_STATE.Normal
                        form.FormBorderStyle = _CLR_FORM_BORDER.None_ if hasattr(_CLR_FORM_BORDER, "None_") else getattr(_CLR_FORM_BORDER, "None")
                        scr = _CLR_SCREEN.FromHandle(form.Handle).Bounds
                        form.Location = _CLR_POINT(int(scr.Left), int(scr.Top))
                        form.Size = _CLR_SIZE(int(scr.Width), int(scr.Height))
                    else:
                        b = getattr(self, "_fs_bounds", None)
                        if b:
                            form.Location = _CLR_POINT(b[0], b[1])
                            form.Size = _CLR_SIZE(b[2], b[3])
                            form.WindowState = b[4]
                        else:
                            form.WindowState = _CLR_WINDOW_STATE.Normal
                            form.Size = _CLR_SIZE(1160, 720)
                self._run_on_ui(apply_fs)
                self.is_fullscreen = enabled
            else:
                try:
                    self._window.toggle_fullscreen()
                    self.is_fullscreen = enabled
                except Exception:
                    pass
        return self.is_fullscreen

    def toggle_fullscreen(self) -> bool:
        return self.set_fullscreen(not self.is_fullscreen)

    def _corner_coords(self, corner: str, w: int, h: int, pad: int = 24) -> tuple[int, int]:
        left, top, right, bottom = self._get_work_area()
        if corner == "top-left":
            return left + pad, top + pad
        if corner == "top-right":
            return right - w - pad, top + pad
        if corner == "bottom-left":
            return left + pad, bottom - h - pad
        return right - w - pad, bottom - h - pad

    def set_mini_mode(self, enabled: bool) -> dict:
        """Crash-proof mini window transition executed strictly on WinForms UI thread."""
        enabled = bool(enabled)
        if enabled == self.is_mini:
            return {"isMini": self.is_mini, "isFullscreen": self.is_fullscreen}

        form = self._get_form()
        if form is None or not _ensure_winforms():
            return {"isMini": self.is_mini, "isFullscreen": self.is_fullscreen}

        if enabled:
            if self.is_fullscreen:
                self.set_fullscreen(False)

            saved_mini = dict(self._state.get("window", {}).get("mini", {}))
            corner = str(self._state.get("settings", {}).get("miniCorner", "bottom-right"))
            mini_op = float(self._state.get("settings", {}).get("miniOpacity", 0.94))

            def enter_mini():
                if form.WindowState != _CLR_WINDOW_STATE.Normal:
                    form.WindowState = _CLR_WINDOW_STATE.Normal
                self._normal_bounds = {
                    "x": int(form.Location.X),
                    "y": int(form.Location.Y),
                    "width": max(640, int(form.Size.Width)),
                    "height": max(420, int(form.Size.Height)),
                }
                # DPI-safe sizing using WinForms device scaling ratio
                try:
                    dpi = float(form.DeviceDpi) / 96.0
                except Exception:
                    dpi = 1.0
                mw = int(round(326 * dpi))
                mh = int(round(122 * dpi))
                wa = _CLR_SCREEN.FromHandle(form.Handle).WorkingArea
                left, top, right, bottom = int(wa.Left), int(wa.Top), int(wa.Right), int(wa.Bottom)
                pad = int(round(24 * dpi))

                mx, my = saved_mini.get("x"), saved_mini.get("y")
                if mx is None or my is None or mx < left - 40 or my < top - 40 or mx > right - 80 or my > bottom - 40:
                    if corner == "top-left":
                        mx, my = left + pad, top + pad
                    elif corner == "top-right":
                        mx, my = right - mw - pad, top + pad
                    elif corner == "bottom-left":
                        mx, my = left + pad, bottom - mh - pad
                    else:
                        mx, my = right - mw - pad, bottom - mh - pad

                form.MinimumSize = _CLR_SIZE(int(round(280 * dpi)), int(round(104 * dpi)))
                form.TopMost = True
                form.Size = _CLR_SIZE(mw, mh)
                form.Location = _CLR_POINT(int(mx), int(my))
                form.Opacity = max(0.45, min(1.0, mini_op))

            ok = self._run_on_ui(enter_mini)
            if ok:
                self.is_mini = True
        else:
            pos = [None, None]
            def exit_mini():
                pos[0], pos[1] = int(form.Location.X), int(form.Location.Y)
                form.Opacity = 1.0
                form.TopMost = False
                b = self._normal_bounds or {"x": 120, "y": 80, "width": 1160, "height": 720}
                form.Size = _CLR_SIZE(int(b["width"]), int(b["height"]))
                form.Location = _CLR_POINT(int(b["x"]), int(b["y"]))

            ok = self._run_on_ui(exit_mini)
            if ok:
                self.is_mini = False
                if pos[0] is not None:
                    with self._lock:
                        self._state["window"]["mini"] = {"x": pos[0], "y": pos[1]}
                        self._write_state()

        return {"isMini": self.is_mini, "isFullscreen": self.is_fullscreen}

    def toggle_mini_mode(self) -> dict:
        return self.set_mini_mode(not self.is_mini)

    def set_mini_opacity(self, opacity: float) -> float:
        op = max(0.45, min(1.0, float(opacity)))
        with self._lock:
            self._state["settings"]["miniOpacity"] = op
            self._write_state()
        if self.is_mini:
            self._set_form_opacity(op)
        return op

    def snap_mini_corner(self, corner: str) -> bool:
        form = self._get_form()
        if form is None or not self.is_mini or not _ensure_winforms():
            return False
        saved = [0, 0]
        def snap():
            wa = _CLR_SCREEN.FromHandle(form.Handle).WorkingArea
            try:
                dpi = float(form.DeviceDpi) / 96.0
            except Exception:
                dpi = 1.0
            pad = int(round(24 * dpi))
            w, h = int(form.Size.Width), int(form.Size.Height)
            left, top, right, bottom = int(wa.Left), int(wa.Top), int(wa.Right), int(wa.Bottom)
            if corner == "top-left":
                mx, my = left + pad, top + pad
            elif corner == "top-right":
                mx, my = right - w - pad, top + pad
            elif corner == "bottom-left":
                mx, my = left + pad, bottom - h - pad
            else:
                mx, my = right - w - pad, bottom - h - pad
            form.Location = _CLR_POINT(mx, my)
            saved[0], saved[1] = mx, my
        if self._run_on_ui(snap):
            with self._lock:
                self._state["settings"]["miniCorner"] = corner
                self._state["window"]["mini"] = {"x": saved[0], "y": saved[1]}
                self._write_state()
            return True
        return False

    def open_url(self, url: str):
        if url.startswith(("https://", "http://")):
            webbrowser.open(url)

    # --- Custom Local Wallpaper ---
    def pick_wallpaper(self) -> dict:
        if not self._window:
            return {"url": "", "path": ""}
        try:
            res = self._window.create_file_dialog(
                webview.OPEN_DIALOG,
                file_types=("Image Files (*.jpg;*.jpeg;*.png;*.webp;*.bmp)", "All files (*.*)"),
            )
        except Exception:
            res = None
        if not res:
            return {"url": "", "path": ""}
        chosen = Path(res[0] if isinstance(res, (list, tuple)) else str(res))
        if not chosen.is_file() or chosen.suffix.lower() not in IMAGE_EXTS:
            return {"url": "", "path": ""}
        self._media_server.wallpaper = chosen
        with self._lock:
            self._state["settings"]["customWallpaper"] = str(chosen)
            self._state["settings"]["scene"] = "custom"
            self._write_state()
        return {
            "url": f"http://127.0.0.1:{self._media_port}/wallpaper?v={int(time.time() * 1000)}",
            "path": chosen.name,
        }

    # --- System Media Controls (SMTC) ---
    def media_status(self) -> dict:
        return self._smtc.get_status()

    def media_control(self, action: str) -> dict:
        ok = self._smtc.control(action)
        time.sleep(0.08)
        status = self._smtc.get_status()
        status["ok"] = ok
        return status

    # --- Local Music Folder ---
    def _scan_folder(self, folder: Path) -> list[Path]:
        found: list[Path] = []
        try:
            for item in sorted(folder.rglob("*"), key=lambda p: p.name.lower()):
                if item.is_file() and item.suffix.lower() in AUDIO_EXTS:
                    found.append(item)
                    if len(found) >= 500:
                        break
        except Exception:
            pass
        self._media_server.tracks = found
        return found

    def _serialize_tracks(self) -> list[dict]:
        items = []
        for idx, p in enumerate(self._media_server.tracks):
            items.append({
                "index": idx,
                "name": p.stem,
                "file": p.name,
                "ext": p.suffix.lower().lstrip("."),
                "url": f"http://127.0.0.1:{self._media_port}/track/{idx}",
            })
        return items

    def pick_music_folder(self) -> dict:
        if not self._window:
            return {"folder": "", "tracks": []}
        try:
            res = self._window.create_file_dialog(webview.FOLDER_DIALOG)
        except Exception:
            res = None
        if not res:
            return {"folder": self._state["settings"].get("localFolder", ""), "tracks": self._serialize_tracks()}
        folder_str = res[0] if isinstance(res, (list, tuple)) else str(res)
        folder = Path(folder_str)
        if not folder.is_dir():
            return {"folder": "", "tracks": []}
        self._scan_folder(folder)
        with self._lock:
            self._state["settings"]["localFolder"] = str(folder)
            self._write_state()
        return {"folder": str(folder), "tracks": self._serialize_tracks()}

    def list_local_tracks(self) -> dict:
        return {
            "folder": self._state["settings"].get("localFolder", ""),
            "tracks": self._serialize_tracks(),
        }

    # --- Global Hotkeys (Win32 RegisterHotKey) ---
    def _start_hotkeys(self):
        if sys.platform != "win32" or not user32:
            return
        if self._hotkey_thread and self._hotkey_thread.is_alive():
            return
        self._hotkey_thread = threading.Thread(target=self._hotkey_loop, daemon=True)
        self._hotkey_thread.start()

    def _stop_hotkeys(self):
        if sys.platform != "win32" or not user32 or not self._hotkey_tid:
            return
        try:
            user32.PostThreadMessageW(self._hotkey_tid, 0x0012, 0, 0)
        except Exception:
            pass
        self._hotkey_tid = None

    def _hotkey_loop(self):
        kernel32 = ctypes.windll.kernel32
        self._hotkey_tid = kernel32.GetCurrentThreadId()
        mods = MOD_CONTROL | MOD_ALT | MOD_NOREPEAT
        registered = []
        for hid, vk in ((1, VK_SPACE), (2, VK_M), (3, VK_F)):
            if user32.RegisterHotKey(None, hid, mods, vk):
                registered.append(hid)
        msg = wintypes.MSG()
        try:
            while user32.GetMessageW(ctypes.byref(msg), None, 0, 0) != 0:
                if msg.message == WM_HOTKEY and self._window:
                    hid = int(msg.wParam)
                    action = {1: "toggle", 2: "mini", 3: "fullscreen"}.get(hid)
                    if action:
                        def dispatch(act=action):
                            try:
                                self._window.evaluate_js(
                                    f"window.__focusPaneHotkey && window.__focusPaneHotkey('{act}');"
                                )
                            except Exception:
                                pass
                        threading.Thread(target=dispatch, daemon=True).start()
                user32.TranslateMessage(ctypes.byref(msg))
                user32.DispatchMessageW(ctypes.byref(msg))
        finally:
            for hid in registered:
                try:
                    user32.UnregisterHotKey(None, hid)
                except Exception:
                    pass
            self._hotkey_tid = None


def load_state() -> dict:
    base = _default_state()
    if STATE_FILE.is_file():
        try:
            loaded = json.loads(STATE_FILE.read_text(encoding="utf-8"))
            if isinstance(loaded, dict):
                return _deep_merge(base, loaded)
        except Exception:
            pass
    return base


def main():
    state = load_state()

    media_server = ThreadedMediaServer(("127.0.0.1", 0), LocalMediaHandler)
    threading.Thread(target=media_server.serve_forever, daemon=True).start()

    smtc = SMTCBridge()
    api = FocusPaneAPI(state, media_server, smtc)

    index_path = (UI_DIR / "index.html").resolve()
    nw = state.get("window", {}).get("normal", {})
    width = int(nw.get("width", 1160))
    height = int(nw.get("height", 720))

    window = webview.create_window(
        title="FocusPane",
        url=index_path.as_uri(),
        js_api=api,
        width=width,
        height=height,
        min_size=(280, 104),
        frameless=True,
        easy_drag=False,
        background_color="#07080c",
        text_select=False,
    )
    api.attach_window(window)
    window.events.shown += api.on_shown

    webview.settings["OPEN_DEVTOOLS_IN_DEBUG"] = False
    webview.settings["ALLOW_DOWNLOADS"] = False

    try:
        webview.start(
            gui="edgechromium",
            debug=False,
            private_mode=False,
            storage_path=str(WEBVIEW_DATA_DIR),
        )
    finally:
        api._stop_hotkeys()
        media_server.shutdown()


if __name__ == "__main__":
    main()
