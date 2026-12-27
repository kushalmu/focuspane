"""
FocusPane — Lightweight Offline Desktop Study Timer
Uses Windows 11's built-in Edge WebView2 via pywebview (zero Electron bloat).
Supports:
  - Normal, True Full-Screen, and Floating Always-on-Top Mini Window
  - Win32 DWM rounded corners & window opacity control
  - Global hotkeys (Ctrl+Alt+Space, Ctrl+Alt+M, Ctrl+Alt+F) via RegisterHotKey
  - Windows System Media Transport Controls (SMTC) via winrt
  - Local offline audio folder playback via loopback HTTP server (Range support)
  - Offline JSON persistence for settings, theme, window bounds, and history
"""

from __future__ import annotations

import asyncio
import ctypes
from ctypes import wintypes
import http.server
import json
import mimetypes
import os
from pathlib import Path
import re
import socketserver
import sys
import threading
import time
import urllib.parse
import webbrowser

import webview

# --- Paths ---
BASE_DIR = Path(__file__).resolve().parent
UI_DIR = BASE_DIR / "ui"
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
STATE_FILE = DATA_DIR / "state.json"
WEBVIEW_DATA_DIR = DATA_DIR / "webview"
WEBVIEW_DATA_DIR.mkdir(parents=True, exist_ok=True)

AUDIO_EXTS = {".mp3", ".wav", ".flac", ".ogg", ".m4a", ".aac", ".opus"}

# Ensure common audio MIME types are registered
mimetypes.add_type("audio/flac", ".flac")
mimetypes.add_type("audio/ogg", ".ogg")
mimetypes.add_type("audio/mp4", ".m4a")
mimetypes.add_type("audio/aac", ".aac")
mimetypes.add_type("audio/opus", ".opus")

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

# --- Win32 constants ---
WM_HOTKEY = 0x0312
MOD_ALT = 0x0001
MOD_CONTROL = 0x0002
MOD_NOREPEAT = 0x4000
VK_SPACE = 0x20
VK_M = 0x4D
VK_F = 0x46

GWL_EXSTYLE = -20
WS_EX_LAYERED = 0x00080000
LWA_ALPHA = 0x00000002

DWMWA_WINDOW_CORNER_PREFERENCE = 33
DWMWCP_ROUND = 2
DWMWA_USE_IMMERSIVE_DARK_MODE = 20

user32 = ctypes.windll.user32 if sys.platform == "win32" else None
dwmapi = ctypes.windll.dwmapi if sys.platform == "win32" else None


def _default_state() -> dict:
    return {
        "settings": {
            "theme": "scenic",            # nothing | bokeh | liquid | scenic
            "scene": "fog-drive",         # fog-drive | rainforest | ocean | dusk
            "accent": "#ffffff",
            "fontStyle": "auto",          # auto | dot | sans | mono
            "glassBlur": 18,              # 0..32 px
            "glassOpacity": 0.16,         # 0.06..0.45
            "motion": "full",             # full | reduced | still
            "clock24h": False,
            "showSeconds": True,
            "focusMin": 25,
            "shortBreakMin": 5,
            "longBreakMin": 15,
            "roundsBeforeLong": 4,
            "autoStart": False,
            "overtime": True,             # count up past 00:00
            "flowMode": False,            # flowmodoro break = focus/5
            "chime": "bowl",              # bowl | bell | tap | silent
            "chimeVolume": 0.65,
            "miniOpacity": 0.94,          # 0.45..1.0
            "miniCorner": "bottom-right", # top-left | top-right | bottom-left | bottom-right
            "globalHotkeys": True,
            "musicTab": "ambient",        # ambient | system | local
            "localFolder": "",
            "ambient": {
                "rain": 0.0,
                "forest": 0.0,
                "brown": 0.0,
                "thunder": 0.0,
                "master": 0.6,
            },
        },
        "window": {
            "normal": {"width": 1080, "height": 680},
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


class LocalAudioHandler(http.server.BaseHTTPRequestHandler):
    """Serves strictly whitelisted local audio files from loopback with Range support."""

    server_version = "FocusPaneAudio/1.0"

    def log_message(self, format, *args):
        return  # silent

    def _get_file_by_index(self, raw_path: str) -> Path | None:
        parsed = urllib.parse.urlparse(raw_path)
        if not parsed.path.startswith("/track/"):
            return None
        try:
            idx = int(parsed.path.split("/track/", 1)[1].split("/", 1)[0])
        except ValueError:
            return None
        tracks = self.server.tracks  # type: ignore[attr-defined]
        if 0 <= idx < len(tracks):
            p = tracks[idx]
            if p.is_file():
                return p
        return None

    def do_GET(self):
        path = self._get_file_by_index(self.path)
        if not path:
            self.send_error(404, "Track not found")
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


class ThreadedAudioServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def __init__(self, server_address, handler_class):
        super().__init__(server_address, handler_class)
        self.tracks: list[Path] = []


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
            return {"available": True, "hasSession": False, "playing": False, "title": "", "artist": "", "app": ""}
        info = await session.try_get_media_properties_async()
        pb = session.get_playback_info()
        playing = False
        if pb is not None:
            playing = pb.playback_status == PlaybackStatus.PLAYING
        app_id = session.source_app_user_model_id or ""
        short_app = app_id.split("!")[0].split(".")[-1].replace("exe", "").strip(" _-").title()
        return {
            "available": True,
            "hasSession": True,
            "playing": playing,
            "title": (info.title or "").strip() if info else "",
            "artist": (info.artist or "").strip() if info else "",
            "album": (info.album_title or "").strip() if info else "",
            "app": short_app or "Media",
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
            return {"available": False, "hasSession": False, "playing": False, "title": "", "artist": "", "app": ""}
        res = self._run(self._get_status_coro())
        if res is None:
            return {"available": True, "hasSession": False, "playing": False, "title": "", "artist": "", "app": ""}
        return res

    def control(self, action: str) -> bool:
        if not SMTC_AVAILABLE:
            return False
        return bool(self._run(self._control_coro(action)))


class FocusPaneAPI:
    """JS-accessible backend bridge exposed at window.pywebview.api."""

    def __init__(self, state: dict, audio_server: ThreadedAudioServer, smtc: SMTCBridge):
        self._window: webview.Window | None = None
        self._hwnd: int | None = None
        self._state = state
        self._lock = threading.Lock()
        self._audio_server = audio_server
        self._audio_port = audio_server.server_address[1]
        self._smtc = smtc

        self.is_mini = False
        self.is_fullscreen = False
        self.is_maximized = False
        self._normal_bounds: dict | None = None
        self._hotkey_thread: threading.Thread | None = None
        self._hotkey_tid: int | None = None
        self._hotkeys_enabled = bool(state.get("settings", {}).get("globalHotkeys", True))

        # Pre-load saved local music folder if present
        saved_folder = state.get("settings", {}).get("localFolder", "")
        if saved_folder and Path(saved_folder).is_dir():
            self._scan_folder(Path(saved_folder))

    def attach_window(self, window: webview.Window):
        self._window = window

    def on_shown(self):
        self._find_and_style_hwnd()
        if self._hotkeys_enabled:
            self._start_hotkeys()

    def _find_and_style_hwnd(self):
        if sys.platform != "win32" or not user32 or not self._window:
            return
        try:
            # Try grabbing native handle directly from pywebview form
            form = getattr(self._window, "native", None)
            if form is not None and hasattr(form, "Handle"):
                self._hwnd = int(form.Handle.ToInt64())
            if not self._hwnd:
                self._hwnd = user32.FindWindowW(None, "FocusPane")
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
        except Exception:
            pass

    def _apply_alpha(self, opacity: float):
        if sys.platform != "win32" or not user32:
            return
        if not self._hwnd:
            self._find_and_style_hwnd()
        if not self._hwnd:
            return
        try:
            opacity = max(0.35, min(1.0, float(opacity)))
            hwnd = wintypes.HWND(self._hwnd)
            ex_style = user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
            if opacity < 0.999:
                user32.SetWindowLongW(hwnd, GWL_EXSTYLE, ex_style | WS_EX_LAYERED)
                user32.SetLayeredWindowAttributes(hwnd, 0, int(round(opacity * 255)), LWA_ALPHA)
            else:
                if ex_style & WS_EX_LAYERED:
                    user32.SetLayeredWindowAttributes(hwnd, 0, 255, LWA_ALPHA)
                    user32.SetWindowLongW(hwnd, GWL_EXSTYLE, ex_style & ~WS_EX_LAYERED)
        except Exception:
            pass

    def _get_work_area(self) -> tuple[int, int, int, int]:
        if sys.platform == "win32" and user32:
            rect = wintypes.RECT()
            # SPI_GETWORKAREA = 0x0030
            if user32.SystemParametersInfoW(0x0030, 0, ctypes.byref(rect), 0):
                return rect.left, rect.top, rect.right, rect.bottom
        return 0, 0, 1920, 1080

    # --- State & History ---
    def get_initial_state(self) -> dict:
        with self._lock:
            return {
                "settings": self._state["settings"],
                "history": self._state["history"][-120:],
                "smtcAvailable": SMTC_AVAILABLE,
                "localTracks": self._serialize_tracks(),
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
            self._apply_alpha(float(partial["miniOpacity"]))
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
            # Keep last 300 sessions to stay super lean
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

    # --- Window Controls ---
    def minimize_window(self):
        if self._window:
            self._window.minimize()

    def toggle_maximize(self) -> bool:
        if not self._window or self.is_mini:
            return self.is_maximized
        if self.is_fullscreen:
            self.set_fullscreen(False)
        try:
            if self.is_maximized:
                self._window.restore()
                self.is_maximized = False
            else:
                self._window.maximize()
                self.is_maximized = True
        except Exception:
            pass
        return self.is_maximized

    def close_app(self):
        self._stop_hotkeys()
        if self.is_mini and self._window:
            try:
                with self._lock:
                    self._state["window"]["mini"] = {"x": self._window.x, "y": self._window.y}
                    self._write_state()
            except Exception:
                pass
        if self._window:
            self._window.destroy()

    def set_fullscreen(self, enabled: bool) -> bool:
        if not self._window:
            return False
        enabled = bool(enabled)
        if enabled and self.is_mini:
            self.set_mini_mode(False)
        if enabled != self.is_fullscreen:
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
        if not self._window:
            return {"isMini": False, "isFullscreen": False}
        enabled = bool(enabled)
        if enabled == self.is_mini:
            return {"isMini": self.is_mini, "isFullscreen": self.is_fullscreen}

        if enabled:
            if self.is_fullscreen:
                try:
                    self._window.toggle_fullscreen()
                    self.is_fullscreen = False
                except Exception:
                    pass
            if self.is_maximized:
                try:
                    self._window.restore()
                    self.is_maximized = False
                except Exception:
                    pass
            try:
                self._normal_bounds = {
                    "x": self._window.x,
                    "y": self._window.y,
                    "width": self._window.width,
                    "height": self._window.height,
                }
            except Exception:
                self._normal_bounds = {"x": 120, "y": 80, "width": 1080, "height": 680}

            mw, mh = 312, 118
            saved_mini = self._state.get("window", {}).get("mini", {})
            corner = self._state.get("settings", {}).get("miniCorner", "bottom-right")
            mx, my = saved_mini.get("x"), saved_mini.get("y")
            left, top, right, bottom = self._get_work_area()
            if mx is None or my is None or mx < left - 40 or my < top - 40 or mx > right - 60 or my > bottom - 40:
                mx, my = self._corner_coords(corner, mw, mh)

            self._window.on_top = True
            self._window.resize(mw, mh)
            self._window.move(int(mx), int(my))
            self._apply_alpha(float(self._state.get("settings", {}).get("miniOpacity", 0.94)))
            self.is_mini = True
        else:
            try:
                with self._lock:
                    self._state["window"]["mini"] = {"x": self._window.x, "y": self._window.y}
                    self._write_state()
            except Exception:
                pass
            self._apply_alpha(1.0)
            self._window.on_top = False
            b = self._normal_bounds or {"x": 120, "y": 80, "width": 1080, "height": 680}
            self._window.resize(int(b["width"]), int(b["height"]))
            self._window.move(int(b["x"]), int(b["y"]))
            self.is_mini = False

        return {"isMini": self.is_mini, "isFullscreen": self.is_fullscreen}

    def toggle_mini_mode(self) -> dict:
        return self.set_mini_mode(not self.is_mini)

    def set_mini_opacity(self, opacity: float) -> float:
        op = max(0.45, min(1.0, float(opacity)))
        with self._lock:
            self._state["settings"]["miniOpacity"] = op
            self._write_state()
        if self.is_mini:
            self._apply_alpha(op)
        return op

    def snap_mini_corner(self, corner: str) -> bool:
        if not self._window or not self.is_mini:
            return False
        mx, my = self._corner_coords(corner, self._window.width, self._window.height)
        self._window.move(int(mx), int(my))
        with self._lock:
            self._state["settings"]["miniCorner"] = corner
            self._state["window"]["mini"] = {"x": int(mx), "y": int(my)}
            self._write_state()
        return True

    def open_url(self, url: str):
        if url.startswith(("https://", "http://")):
            webbrowser.open(url)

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
        self._audio_server.tracks = found
        return found

    def _serialize_tracks(self) -> list[dict]:
        items = []
        for idx, p in enumerate(self._audio_server.tracks):
            items.append({
                "index": idx,
                "name": p.stem,
                "file": p.name,
                "ext": p.suffix.lower().lstrip("."),
                "url": f"http://127.0.0.1:{self._audio_port}/track/{idx}",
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
            user32.PostThreadMessageW(self._hotkey_tid, 0x0012, 0, 0)  # WM_QUIT
        except Exception:
            pass
        self._hotkey_tid = None

    def _hotkey_loop(self):
        kernel32 = ctypes.windll.kernel32
        self._hotkey_tid = kernel32.GetCurrentThreadId()
        mods = MOD_CONTROL | MOD_ALT | MOD_NOREPEAT
        # 1: Ctrl+Alt+Space (toggle timer), 2: Ctrl+Alt+M (mini), 3: Ctrl+Alt+F (fullscreen)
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
                        try:
                            self._window.evaluate_js(
                                f"window.__focusPaneHotkey && window.__focusPaneHotkey('{action}');"
                            )
                        except Exception:
                            pass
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

    # Bind local audio server to ephemeral loopback port strictly on 127.0.0.1
    audio_server = ThreadedAudioServer(("127.0.0.1", 0), LocalAudioHandler)
    threading.Thread(target=audio_server.serve_forever, daemon=True).start()

    smtc = SMTCBridge()
    api = FocusPaneAPI(state, audio_server, smtc)

    index_path = (UI_DIR / "index.html").resolve()
    nw = state.get("window", {}).get("normal", {})
    width = int(nw.get("width", 1080))
    height = int(nw.get("height", 680))

    window = webview.create_window(
        title="FocusPane",
        url=index_path.as_uri(),
        js_api=api,
        width=width,
        height=height,
        min_size=(290, 108),
        frameless=True,
        easy_drag=False,
        background_color="#07080c",
        text_select=False,
    )
    api.attach_window(window)
    window.events.shown += api.on_shown

    # Set WebView2 storage path so cache stays self-contained & offline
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
        audio_server.shutdown()


if __name__ == "__main__":
    main()
