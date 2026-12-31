/* FocusPane v3.0 — Real Spring Physics (k=300, c=20), 1px Spotlight Borders,
 * Shared-Element Compact/Expanded Music Player, Untouched Wallpaper Pack,
 * Custom SVG Fonts & Full Micro-Animation Craft Suite
 */
(function () {
  const OPACITY_STEPS = [1.0, 0.88, 0.72, 0.56];
  const FONT_CLASSES = ["auto", "doto", "dot", "silkscreen", "pixelify", "pixel", "fearica", "orbitron", "editorial", "enegma", "defloria", "choed", "nugget", "oline", "fagor", "dotgothic", "seg", "bahnschrift", "mono", "light"];
  const APPLE_SCENES = ["midnight", "aurora", "amber", "polar", "velvet"];
  // Built-in ultra-compressed 9 real MP4 live wallpapers (6.36 MB total, 100% offline on Windows/Android/iOS!)
  const BUNDLED_WALLPAPERS = [
    { id: "pack:misty-torii",     kind: "video", title: "Misty Torii Gate",    subtitle: "Live Video", url: "wallpapers/misty-torii.mp4",     previewUrl: "wallpapers/misty-torii.jpg" },
    { id: "pack:deep-starfield",  kind: "video", title: "Deep Starfield",      subtitle: "Live Video", url: "wallpapers/deep-starfield.mp4",  previewUrl: "wallpapers/deep-starfield.jpg" },
    { id: "pack:winter-snow",     kind: "video", title: "Winter Snow Forest",  subtitle: "Live Video", url: "wallpapers/winter-snow.mp4",     previewUrl: "wallpapers/winter-snow.jpg" },
    { id: "pack:forest-katana",   kind: "video", title: "Forest Katana",       subtitle: "Live Video", url: "wallpapers/forest-katana.mp4",   previewUrl: "wallpapers/forest-katana.jpg" },
    { id: "pack:midnight-ocean",  kind: "video", title: "Midnight Ocean",      subtitle: "Live Video", url: "wallpapers/midnight-ocean.mp4",  previewUrl: "wallpapers/midnight-ocean.jpg" },
    { id: "pack:porsche-gt3-rs",  kind: "video", title: "Porsche 911 GT3 RS",  subtitle: "Live Video", url: "wallpapers/porsche-gt3-rs.mp4",  previewUrl: "wallpapers/porsche-gt3-rs.jpg" },
    { id: "pack:samurai-flowers", kind: "video", title: "Samurai Flowers",     subtitle: "Live Video", url: "wallpapers/samurai-flowers.mp4", previewUrl: "wallpapers/samurai-flowers.jpg" },
    { id: "pack:blue-blackhole",  kind: "video", title: "Blue Black Hole",     subtitle: "Live Video", url: "wallpapers/blue-blackhole.mp4",  previewUrl: "wallpapers/blue-blackhole.jpg" },
    { id: "pack:peerless-katana", kind: "video", title: "Peerless Katana",     subtitle: "Live Video", url: "wallpapers/peerless-katana.mp4", previewUrl: "wallpapers/peerless-katana.jpg" },
  ];
  const PRESET_LABELS = { "cosmic": "Cosmic Space", "ocean": "Ocean Waves", "cafe": "Cozy Café", "rainy-study": "Rainy Study", "night-drive": "Midnight Hum", "forest-calm": "Forest Calm", "cozy-fire": "Fireplace", "deep-brown": "Deep Brown", "silence": "Silence" };
  const THEME_AUDIO_MAP = { "nothing": "deep-brown", "apple": "deep-brown", "custom": "rainy-study" };
  const FONT_LABELS = {
    auto: "Outfit Light", doto: "Nothing Doto", dot: "Nothing LED", silkscreen: "Matrix Pixel",
    pixelify: "Pixelify", pixel: "Block Pixel", fearica: "Fearica", orbitron: "Orbitron",
    editorial: "Playfair", enegma: "Bodoni", defloria: "Instrument", choed: "Fraunces",
    nugget: "Anton Tall", oline: "Unbounded", fagor: "Space Grotesk", dotgothic: "DotGothic",
    seg: "7-Seg LCD", bahnschrift: "DIN Display", mono: "Coder Mono", light: "Ultra Light",
  };
  function matchedFontForTheme(themeId) {
    const k = String(themeId || "").toLowerCase();
    if (k === "nothing") return "dot";
    if (k === "apple") return "auto";
    if (k.includes("misty-torii")) return "defloria";
    if (k.includes("deep-starfield") || k.includes("14820543")) return "auto";
    if (k.includes("winter-snow")) return "light";
    if (k.includes("forest-katana") || k.includes("1769180461")) return "nugget";
    if (k.includes("midnight-ocean") || k.includes("71122")) return "editorial";
    if (k.includes("porsche")) return "orbitron";
    if (k.includes("samurai-flowers") || k.includes("samurai-in-white-flowers")) return "choed";
    if (k.includes("blue-blackhole") || k.includes("bluespace") || k.includes("blackhole")) return "fearica";
    if (k.includes("peerless-katana")) return "enegma";
    return "auto";
  }
  const PLAY_PATHS = {
    play:  ["M6 4 L12 8 L12 16 L6 20 Z", "M12 8 L20 12 L20 12 L12 16 Z"],
    pause: ["M6 4 L10.5 4 L10.5 20 L6 20 Z", "M13.5 4 L18 4 L18 20 L13.5 20 Z"],
  };
  const ICON_PLAY_MINI = '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/>';
  const ICON_PAUSE_MINI = '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>';
  const ICON_VOL = '<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>';
  const ICON_MUTE = '<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M23 9l-6 6M17 9l6 6"/>';

  const api = () => window.pywebview && window.pywebview.api;
  const native = () => window.FocusPaneNative || null;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = !!native() || /Android/i.test(navigator.userAgent);
  const isTouch = isIOS || isAndroid || !!window.matchMedia?.("(hover: none) and (pointer: coarse)").matches;
  const canHover = !isTouch && !!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
  const isMobile = isIOS || isAndroid || !!window.matchMedia?.("(max-width: 768px)").matches;
  const STORE_KEY = "focuspane_state_v6";
  let wakeLock = null;

  async function syncWakeLock(active) {
    if (native()?.setKeepScreenOn) { try { native().setKeepScreenOn(!!active); } catch (_) {} return; }
    if (!("wakeLock" in navigator)) return;
    try {
      if (active && !wakeLock) { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", () => { wakeLock = null; }); }
      else if (!active && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (_) {}
  }
  function haptic(ms = 12) {
    if (native()?.haptic) { try { native().haptic(ms); } catch (_) {} return; }
    try { navigator.vibrate?.(ms); } catch (_) {}
  }
  function loadLocalState() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || "null"); } catch (_) { return null; }
  }
  function saveLocalState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ settings: state.settings, history: state.history.slice(-120) })); } catch (_) {}
  }
  window.__focusPaneBack = () => {
    if (state.drawerOpen) { closeDrawer(); return true; }
    if (state.musicPanel !== "none") { closePlayerDrawer(); return true; }
    if (state.musicView === "expanded") { setPlayerView("compact"); return true; }
    return false;
  };
  const $ = (id) => document.getElementById(id);

  const state = {
    mode: "pomodoro",
    phase: "focus",
    running: false,
    overtime: false,
    remainingMs: 25 * 60 * 1000,
    totalMs: 25 * 60 * 1000,
    elapsedMs: 0,
    lastTick: 0,
    round: 1,
    sessionStartMs: null,

    swRunning: false,
    swElapsedMs: 0,
    swLastTick: 0,
    laps: [],

    isMini: false,
    isFullscreen: false,
    drawerOpen: false,
    settingsTab: "appearance",

    musicView: "compact",  // compact | expanded
    musicPanel: "none",    // none | ambient | system | local
    musicPinned: false,
    musicHoverIn: null,
    musicHoverOut: null,
    musicInteracting: false,
    musicTab: "ambient",
    activePreset: "",
    localTracks: [],
    localFilter: "",
    localIdx: -1,
    localPlaying: false,
    smtcPlaying: false,
    smtcTitle: "",
    smtcArtist: "",
    smtcAlbum: "",
    smtcPos: 0,
    smtcDur: 0,
    smtcThumb: "",
    ambientMuted: false,

    wallpaperPack: [],
    customWallpaperUrl: "",
    history: [],
    saveTimer: null,
    idleTimer: null,
    toasts: [],

    settings: {
      theme: "nothing",
      scene: "midnight",
      wallpaperPackFolder: "",
      customWallpaper: "",
      accent: "#ffffff",
      fontStyle: "dot",
      autoFont: true,
      digitScale: 1.0,
      timerOffsets: {},
      motion: "full",
      cursorFx: true,
      hoverReveal: true,
      clock24h: false,
      showSeconds: true,
      focusMin: 25,
      shortBreakMin: 5,
      longBreakMin: 15,
      roundsBeforeLong: 4,
      autoStart: false,
      autoAudio: false,
      overtime: true,
      chime: "bowl",
      chimeVolume: 0.65,
      miniOpacity: 0.94,
      miniCorner: "bottom-right",
      globalHotkeys: true,
      musicTab: "ambient",
      localFolder: "",
      localVolume: 0.85,
      ambient: { rain: 0, forest: 0, brown: 0, thunder: 0, crickets: 0, fire: 0, ocean: 0, cafe: 0, wind: 0, space: 0, master: 0.6 },
    },
  };

  const el = {
    body: document.body,
    bgVideo: $("bgVideo"),
    bgFrame: $("bgFrame"),
    bgImage: $("bgImage"),
    rippleLayer: $("rippleLayer"),
    canvas: $("bgCanvas"),
    modeDock: $("modeDock"),
    modeIndicator: $("modeIndicator"),
    pomoSubDock: $("pomoSubDock"),
    pomoSubIndicator: $("pomoSubIndicator"),
    pomoProgressFill: $("pomoProgressFill"),
    clockProgressFill: $("clockProgressFill"),
    swProgressFill: $("swProgressFill"),
    pomoStatusBadge: $("pomoStatusBadge"),
    pomoTimeSans: $("pomoTimeSans"),
    pomoTimeDot: $("pomoTimeDot"),
    pomoStartBtn: $("pomoStartBtn"),
    pomoStartLabel: $("pomoStartLabel"),
    pomoStartLabelClone: $("pomoStartLabelClone"),
    pomoExtendBtn: $("pomoExtendBtn"),
    pomoFlowBreakBtn: $("pomoFlowBreakBtn"),
    roundDots: $("roundDots"),
    clockDate: $("clockDate"),
    clockTimeSans: $("clockTimeSans"),
    clockTimeDot: $("clockTimeDot"),
    clockAmpm: $("clockAmpm"),
    dayProgressLabel: $("dayProgressLabel"),
    swTimeSans: $("swTimeSans"),
    swTimeDot: $("swTimeDot"),
    swMs: $("swMs"),
    swStartLabel: $("swStartLabel"),
    swStartLabelClone: $("swStartLabelClone"),
    lapsList: $("lapsList"),
    miniRingFill: $("miniRingFill"),
    miniLabel: $("miniLabel"),
    miniTime: $("miniTime"),
    miniPlayIcon: $("miniPlayIcon"),
    playerCard: $("playerCard"),
    pcBackdrop: $("pcBackdrop"),
    pcArtImg: $("pcArtImg"),
    pcArtFallback: $("pcArtFallback"),
    pcTitle: $("pcTitle"),
    pcSub: $("pcSub"),
    pcCurTime: $("pcCurTime"),
    pcRemTime: $("pcRemTime"),
    pcSeek: $("pcSeek"),
    pcMorphIcon: $("pcMorphIcon"),
    pcPinBtn: $("pcPinBtn"),
    pcAmbBadge: $("pcAmbBadge"),
    pcClosePanel: $("pcClosePanel"),
    pcTabInd: $("pcTabInd"),
    tdTooltip: $("tdTooltip"),
    eqBars: $("eqBars"),
    glyphProgress: $("glyphProgress"),
    glyphCode: $("glyphCode"),
    glyphState: $("glyphState"),
    glyphPct: $("glyphPct"),
    playerBackdrop: $("playerBackdrop"),
    drawer: $("drawer"),
    drawerBackdrop: $("drawerBackdrop"),
    smBody: $("smBody"),
    smScrollShade: $("smScrollShade"),
    smNavInd: $("smNavInd"),
    toastStack: $("toastStack"),
    themeVeil: $("themeVeil"),
    localAudio: $("localAudio"),
  };

  const sceneEngine = new window.SceneEngine(el.canvas);

  /* =============================================================
   * STACKED TOAST NOTIFICATIONS (edge slide + depth scaling!)
   * ============================================================= */
  function toast(msg) {
    const node = document.createElement("div");
    node.className = "toast-item";
    node.textContent = msg;
    el.toastStack.appendChild(node);
    state.toasts.unshift(node);
    if (state.toasts.length > 3) {
      const old = state.toasts.pop();
      old.classList.remove("in"); old.classList.add("out");
      setTimeout(() => old.remove(), 260);
    }
    const layout = () => state.toasts.forEach((n, i) => n.style.setProperty("--ti", String(i)));
    requestAnimationFrame(() => { layout(); node.classList.add("in"); });
    setTimeout(() => {
      const idx = state.toasts.indexOf(node);
      if (idx !== -1) state.toasts.splice(idx, 1);
      node.classList.remove("in"); node.classList.add("out");
      layout();
      setTimeout(() => node.remove(), 280);
    }, 2200);
  }

  function queueSave(partial) {
    Object.assign(state.settings, partial);
    saveLocalState();
    if (!api()) return;
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => api().save_settings(partial).catch(() => {}), 180);
  }

  function pad2(n) { return String(Math.floor(Math.abs(n))).padStart(2, "0"); }
  function fmtMS(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h > 0 ? `${h}:${pad2(m)}:${pad2(sec)}` : `${pad2(m)}:${pad2(sec)}`;
  }
  function fmtMSFloor(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h > 0 ? `${h}:${pad2(m)}:${pad2(sec)}` : `${pad2(m)}:${pad2(sec)}`;
  }
  function fmtSec(sec) { if (!isFinite(sec) || sec < 0) return "0:00"; return `${Math.floor(sec / 60)}:${pad2(sec % 60)}`; }

  function setBtnLabel(mainEl, cloneEl, text) {
    if (mainEl) mainEl.textContent = text;
    if (cloneEl) cloneEl.textContent = text;
  }

  /* =============================================================
   * REAL DAMPED SPRING MAGNETIC ENGINE (stiffness: 300, damping: 20)
   * + GLOBAL 1PX SPOTLIGHT BORDER TRACKING (Linear / Raycast / Apple)
   * ============================================================= */
  const springs = [];
  let springRaf = null;
  function stepSprings() {
    const dt = 1 / 60, k = 300, c = 20;
    let active = false;
    for (const s of springs) {
      const ax = -k * (s.x - s.tx) - c * s.vx;
      const ay = -k * (s.y - s.ty) - c * s.vy;
      s.vx += ax * dt; s.vy += ay * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (Math.abs(s.x - s.tx) < 0.04 && Math.abs(s.y - s.ty) < 0.04 && Math.abs(s.vx) < 0.08 && Math.abs(s.vy) < 0.08) {
        s.x = s.tx; s.y = s.ty; s.vx = 0; s.vy = 0;
      } else {
        active = true;
      }
      s.el.style.setProperty("--sp-x", `${s.x.toFixed(2)}px`);
      s.el.style.setProperty("--sp-y", `${s.y.toFixed(2)}px`);
      s.el.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0)`;
    }
    if (active) springRaf = requestAnimationFrame(stepSprings);
    else springRaf = null;
  }
  function kickSprings() { if (!springRaf) springRaf = requestAnimationFrame(stepSprings); }

  function initCursorAndSprings() {
    // Skip expensive hover spotlight & magnetic loops completely on touch devices!
    if (!canHover) return;
    // 1px Border Spotlight tracking across every .spot-card globally!
    window.addEventListener("pointermove", (e) => {
      if (!state.settings.cursorFx || state.settings.motion === "still") return;
      document.querySelectorAll(".spot-card").forEach((card) => {
        const r = card.getBoundingClientRect();
        if (r.width === 0) return;
        const near = e.clientX > r.left - 140 && e.clientX < r.right + 140 && e.clientY > r.top - 140 && e.clientY < r.bottom + 140;
        if (near) {
          card.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
          card.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
          card.style.setProperty("--spot-op", "1");
        } else {
          card.style.setProperty("--spot-op", "0");
        }
      });
    }, { passive: true });

    // Real spring magnetic pull (stiffness 300, damping 20)
    document.querySelectorAll(".magnetic").forEach((btn) => {
      const s = { el: btn, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
      springs.push(s);
      btn.addEventListener("pointermove", (e) => {
        if (!state.settings.cursorFx || state.settings.motion === "still") return;
        const r = btn.getBoundingClientRect();
        s.tx = Math.max(-10, Math.min(10, (e.clientX - (r.left + r.width * 0.5)) * 0.28));
        s.ty = Math.max(-7, Math.min(7, (e.clientY - (r.top + r.height * 0.5)) * 0.28));
        kickSprings();
      }, { passive: true });
      btn.addEventListener("pointerleave", () => {
        s.tx = 0; s.ty = 0; kickSprings();
      });
    });
  }

  /* =============================================================
   * INTERRUPTIBLE DRAG / FLICK SETTINGS DRAWER (Rubber-band edges!)
   * ============================================================= */
  function initInterruptibleDrawer() {
    const handle = $("smDragHandle");
    let dragging = false, startY = 0, lastY = 0, lastT = 0, vy = 0, curY = 0;
    handle.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      dragging = true; startY = lastY = e.clientY; lastT = performance.now(); vy = 0; curY = 0;
      el.drawer.classList.add("dragging");
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const now = performance.now();
      const raw = e.clientY - startY;
      // Rubber-band resistance when pulling upward past rest position
      curY = raw < 0 ? raw * 0.22 : raw;
      vy = (e.clientY - lastY) / Math.max(8, now - lastT);
      lastY = e.clientY; lastT = now;
      el.drawer.style.setProperty("--drag-y", `${curY.toFixed(1)}px`);
      el.drawer.style.opacity = String(Math.max(0.35, 1 - curY / 380));
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      el.drawer.classList.remove("dragging");
      el.drawer.style.opacity = "";
      if (curY > 110 || vy > 0.55) {
        closeDrawer();
      }
      el.drawer.style.setProperty("--drag-y", "0px");
    };
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);

    // Progressive Scroll Blur under floating header
    el.smBody.addEventListener("scroll", () => {
      el.smScrollShade.classList.toggle("on", el.smBody.scrollTop > 8);
    }, { passive: true });
  }

  /* =============================================================
   * APPLE STANDBY ODOMETER ROLL + CUSTOM SVG FONTS
   * ============================================================= */
  function renderRolling(container, text, dir = "down") {
    if (!container) return;
    const str = String(text);
    if (container._rdText === str) return;
    if (container.children.length !== str.length) {
      container.innerHTML = [...str].map((ch) => `<span class="rd-slot" data-ch="${ch}"><span class="rd-cur">${ch}</span></span>`).join("");
      container._rdText = str;
      return;
    }
    const cls = dir === "up" ? "roll-up" : "roll-down";
    for (let i = 0; i < str.length; i++) {
      const slot = container.children[i];
      const prev = slot.getAttribute("data-ch");
      if (prev !== str[i]) {
        slot.setAttribute("data-ch", str[i]);
        slot.classList.remove("roll-down", "roll-up");
        slot.innerHTML = `<span class="rd-old rd-out">${prev}</span><span class="rd-cur rd-in">${str[i]}</span>`;
        void slot.offsetWidth;
        slot.classList.add(cls);
      }
    }
    container._rdText = str;
  }

  function setTimeNode(sansEl, dotEl, text, dir = "down") {
    const f = state.settings.fontStyle;
    if (f === "dot") window.DotMatrix.render(dotEl, text);
    else if (f === "pixel") window.DotMatrix.renderPixel(dotEl, text);
    else if (f === "fearica") window.DotMatrix.renderFearica(dotEl, text);
    else if (f === "seg") window.DotMatrix.renderSeg(dotEl, text);
    else renderRolling(sansEl, text, dir);
  }

  function syncGlyph(progress, label, active) {
    if (el.glyphProgress) {
      const p = Math.max(0, Math.min(1, progress ?? 1));
      el.glyphProgress.style.strokeDashoffset = `${(100 * (1 - p)).toFixed(2)}`;
      if (el.glyphPct) el.glyphPct.textContent = `${Math.round(p * 100)}%`;
    }
    if (el.glyphState && label) el.glyphState.textContent = label.toUpperCase();
    if (el.glyphCode) el.glyphCode.textContent = state.mode === "pomodoro" ? `0${state.round}` : state.mode === "clock" ? "CLK" : "SW";
    sceneEngine.setTimerState({ active });
  }

  /* =============================================================
   * SLIDING PILL INDICATORS (Mode, Phase, Music Tabs, Settings Nav)
   * ============================================================= */
  function moveIndicator(dock, indicator, activeBtn, offsetLeft = 3) {
    if (!dock || !indicator || !activeBtn) return;
    const dr = dock.getBoundingClientRect(), br = activeBtn.getBoundingClientRect();
    if (br.width === 0) return;
    indicator.style.width = `${br.width}px`;
    indicator.style.transform = `translateX(${br.left - dr.left - offsetLeft}px)`;
  }
  function syncIndicators() {
    requestAnimationFrame(() => {
      moveIndicator(el.modeDock, el.modeIndicator, el.modeDock.querySelector(".dock-btn.active"), 3);
      moveIndicator(el.pomoSubDock, el.pomoSubIndicator, el.pomoSubDock.querySelector(".phase-btn.active"), 0);
      const navBtns = [...document.querySelectorAll(".sm-nav-btn")];
      const ai = Math.max(0, navBtns.findIndex((b) => b.classList.contains("active")));
      if (el.smNavInd) el.smNavInd.style.transform = `translateY(${ai * 39}px)`;
      const tabIdx = ["ambient", "system", "local"].indexOf(state.musicTab);
      if (el.pcTabInd && tabIdx >= 0) el.pcTabInd.style.transform = `translateX(${tabIdx * 100}%)`;
    });
  }

  /* =============================================================
   * UNTOUCHED USER WALLPAPER PACK RENDERER (zero edits!)
   * ============================================================= */
  function getPackItem(themeId) {
    return state.wallpaperPack.find((x) => x.id === themeId) || null;
  }

  function applyWallpaperMedia(theme) {
    const isPack = theme.startsWith("pack:");
    const isCustom = theme === "custom" && !!state.customWallpaperUrl;

    el.bgFrame.hidden = true; el.bgFrame.src = "about:blank";
    el.bgImage.hidden = true;

    if (isPack) {
      const item = getPackItem(theme);
      if (item && item.kind === "video") {
        const curAttr = el.bgVideo.getAttribute("src") || "";
        if (item.previewUrl) el.bgVideo.poster = item.previewUrl;
        if (curAttr !== item.url) {
          el.bgVideo.classList.remove("video-entering");
          el.bgVideo.src = item.url;
          void el.bgVideo.offsetWidth;
          el.bgVideo.classList.add("video-entering");
        }
        el.bgVideo.hidden = false;
        el.bgVideo.play().catch(() => {});
        return;
      } else if (item && item.kind === "html") {
        releaseVideo();
        if (el.bgFrame.src !== item.url) el.bgFrame.src = item.url;
        el.bgFrame.hidden = false;
        return;
      } else if (item && item.kind === "image") {
        releaseVideo();
        el.bgImage.src = item.url;
        el.bgImage.hidden = false;
        return;
      }
    }
    releaseVideo();
    if (isCustom) {
      el.bgImage.src = state.customWallpaperUrl;
      el.bgImage.hidden = false;
    }
  }
  function releaseVideo() {
    if (!el.bgVideo.hidden || el.bgVideo.hasAttribute("src")) {
      el.bgVideo.pause();
      el.bgVideo.hidden = true;
      // Immediately release hardware video decoder RAM when switching away from MP4!
      el.bgVideo.removeAttribute("src");
      el.bgVideo.removeAttribute("poster");
      try { el.bgVideo.load(); } catch (_) {}
    }
  }
  function beatTimer() {
    const wrap = state.mode === "pomodoro" ? el.pomoTimeSans?.parentElement : state.mode === "stopwatch" ? el.swTimeSans?.parentElement : null;
    if (!wrap || state.settings.motion === "still") return;
    wrap.classList.remove("timer-beat"); void wrap.offsetWidth; wrap.classList.add("timer-beat");
  }

  /* =============================================================
   * CINEMATIC THEME TRANSITION (Aperture Veil + Invisible Swap!)
   * ============================================================= */
  let _switchTimer = null;
  function transitionTheme(patch, afterToast) {
    // Auto-pair curated signature font for the selected theme (when autoFont is ON)
    if (patch.theme && state.settings.autoFont) {
      patch = Object.assign({}, patch, { fontStyle: matchedFontForTheme(patch.theme) });
    }
    if (state.settings.motion === "still" || !el.themeVeil) {
      queueSave(patch); applySettings(); maybeAutoAudio();
      if (afterToast) toast(afterToast);
      return;
    }
    clearTimeout(_switchTimer);
    el.themeVeil.classList.add("sweeping");
    el.body.classList.remove("theme-switching");
    void el.body.offsetWidth;
    el.body.classList.add("theme-switching");
    _switchTimer = setTimeout(() => {
      queueSave(patch);
      applySettings();
      maybeAutoAudio();
      if (afterToast) toast(afterToast);
      requestAnimationFrame(() => {
        setTimeout(() => {
          el.themeVeil.classList.remove("sweeping");
          setTimeout(() => el.body.classList.remove("theme-switching"), 420);
        }, 70);
      });
    }, 200);
  }

  function renderPackUI() {
    const grid = $("packGrid");
    const dots = $("themeDots");
    if (grid) {
      if (!state.wallpaperPack.length) {
        grid.innerHTML = `<div class="pack-empty">Tap <strong>+ Media</strong> to pick any local video or photo on your device.</div>`;
      } else {
        grid.innerHTML = state.wallpaperPack.map((item) => {
          const badge = item.kind === "video" ? "MP4" : item.kind === "html" ? "LIVE" : "IMG";
          const fLabel = FONT_LABELS[matchedFontForTheme(item.id)] || "Auto";
          const thumbHtml = item.previewUrl
            ? `<img class="tpc-thumb-img" src="${item.previewUrl}" alt="" loading="lazy" />`
            : `<span>▶</span>`;
          const active = state.settings.theme === item.id ? " active" : "";
          return `<button class="theme-pro-card spot-card tactile${active}" data-theme="${item.id}" title="${item.title} · ${fLabel}">
            <div class="tpc-art tpc-vid">${thumbHtml}<em class="tpc-badge">${badge}</em></div>
            <div class="tpc-info"><strong>${item.title}</strong><span>${fLabel} · Live Loop</span></div>
          </button>`;
        }).join("");
        grid.querySelectorAll("[data-theme]").forEach((btn) => btn.addEventListener("click", () => {
          transitionTheme({ theme: btn.dataset.theme });
        }));
      }
    }
    if (dots) {
      const items = [
        { id: "nothing", title: "Nothing OS",    font: FONT_LABELS[matchedFontForTheme("nothing")], cls: "td-nothing", prev: "" },
        { id: "apple",   title: "Apple StandBy", font: FONT_LABELS[matchedFontForTheme("apple")],   cls: "td-apple",   prev: "" },
        ...state.wallpaperPack.map((it) => ({
          id: it.id, title: it.title, font: FONT_LABELS[matchedFontForTheme(it.id)] || "Auto", cls: "td-pack", prev: it.previewUrl || "",
        })),
      ];
      dots.innerHTML = items.map((it) => {
        const st = it.prev ? `style="background-image:url('${it.prev}')"` : "";
        return `<button class="td-btn${state.settings.theme === it.id ? " active" : ""}" data-qtheme="${it.id}" data-title="${it.title}" data-font="${it.font}"><i class="${it.cls}" ${st}></i></button>`;
      }).join("");
      const btns = [...dots.querySelectorAll("[data-qtheme]")];
      btns.forEach((b, idx) => {
        if (canHover) {
          b.addEventListener("mouseenter", () => {
            btns.forEach((o, j) => o.classList.toggle("neighbor", Math.abs(j - idx) === 1));
            if (el.tdTooltip) {
              el.tdTooltip.innerHTML = `${b.dataset.title}<span>· ${b.dataset.font}</span>`;
              el.tdTooltip.classList.add("show");
            }
          });
        }
        b.addEventListener("click", () => {
          haptic(10);
          transitionTheme({ theme: b.dataset.qtheme }, b.dataset.title);
        });
      });
      if (canHover) {
        dots.addEventListener("mouseleave", () => {
          btns.forEach((o) => o.classList.remove("neighbor"));
          if (el.tdTooltip) el.tdTooltip.classList.remove("show");
        });
      }
    }
  }

  function allThemeIds() {
    return ["nothing", "apple", ...state.wallpaperPack.map((x) => x.id)];
  }

  function updateSettingsPreview() {
    const s = state.settings;
    const pv = $("smPreview"), tm = $("smpTime"), ln = $("smpLine");
    if (!pv || !tm || !ln) return;
    let label = "Nothing OS", sub = "Glyph Rings · ";
    if (s.theme === "nothing") {
      pv.style.background = "radial-gradient(circle, rgba(255,255,255,0.18) 1px, transparent 1.2px) 0 0/10px 10px, #050506";
      ln.style.background = "#d71921";
    } else if (s.theme === "apple") {
      const m = {
        midnight: "radial-gradient(circle at 22% 30%, #312e81, transparent 62%), radial-gradient(circle at 80% 72%, #1e3a8a, transparent 58%), #060912",
        aurora: "radial-gradient(circle at 22% 30%, #10b981, transparent 60%), radial-gradient(circle at 80% 72%, #4338ca, transparent 58%), #060d18",
        amber: "radial-gradient(circle at 22% 30%, #d97706, transparent 60%), radial-gradient(circle at 80% 72%, #7c2d12, transparent 58%), #140804",
        polar: "radial-gradient(circle at 22% 30%, #38bdf8, transparent 60%), radial-gradient(circle at 80% 72%, #1e3a8a, transparent 58%), #06101c",
        velvet: "radial-gradient(circle at 22% 30%, #8b5cf6, transparent 60%), radial-gradient(circle at 80% 72%, #431a80, transparent 58%), #0c0816",
      }[s.scene] || "radial-gradient(circle at 22% 30%, #312e81, transparent 62%), #060912";
      pv.style.background = m; ln.style.background = s.accent;
      label = `Apple StandBy · ${s.scene.toUpperCase()}`; sub = "Silky GPU mesh · ";
    } else if (s.theme.startsWith("pack:")) {
      const item = getPackItem(s.theme);
      label = item ? item.title : "Live Wallpaper"; sub = "Untouched original · ";
      pv.style.background = item && item.previewUrl ? `url('${item.previewUrl}') center/cover` : "linear-gradient(135deg,#18181b,#27272a)";
      ln.style.background = s.accent;
    } else if (s.theme === "custom") {
      label = "Custom Image"; sub = "Untouched original · ";
      pv.style.background = state.customWallpaperUrl ? `url('${state.customWallpaperUrl}') center/cover` : "#111";
      ln.style.background = s.accent;
    }
    $("smpLabel").textContent = label;
    $("smpSub").textContent = `${sub}${s.fontStyle.toUpperCase()} font`;
  }

  function applySettings() {
    const s = state.settings;
    el.body.classList.remove("theme-nothing", "theme-apple", "theme-pack", "theme-custom");
    if (s.theme === "nothing") el.body.classList.add("theme-nothing");
    else if (s.theme === "apple") el.body.classList.add("theme-apple");
    else if (s.theme.startsWith("pack:")) el.body.classList.add("theme-pack");
    else el.body.classList.add("theme-custom");

    APPLE_SCENES.forEach((sc) => el.body.classList.remove(`scene-${sc}`));
    el.body.classList.add(`scene-${s.scene || "midnight"}`);

    FONT_CLASSES.forEach((f) => el.body.classList.remove(`font-${f}`));
    el.body.classList.add(`font-${s.fontStyle}`);

    ["full", "reduced", "still"].forEach((m) => el.body.classList.remove(`motion-${m}`));
    el.body.classList.add(`motion-${s.motion}`);
    el.body.classList.toggle("cursor-fx-on", !!s.cursorFx);
    el.body.classList.toggle("hover-reveal-on", !!s.hoverReveal);
    if (!s.hoverReveal) el.body.classList.remove("chrome-idle");

    const isSamuraiFlowers = s.theme.toLowerCase().includes("samurai-flowers") || s.theme.toLowerCase().includes("samurai-in-white-flowers");
    const isPorsche = s.theme.toLowerCase().includes("porsche");
    el.body.classList.toggle("pack-samurai-flowers", isSamuraiFlowers);
    el.body.classList.toggle("pack-porsche", isPorsche);

    const offsets = s.timerOffsets || {};
    const defaultY = isSamuraiFlowers ? -17 : isPorsche ? -14 : 0;
    const curY = typeof offsets[s.theme] === "number" ? offsets[s.theme] : defaultY;
    document.documentElement.style.setProperty("--accent", s.accent);
    document.documentElement.style.setProperty("--digit-scale", String(s.digitScale || 1));
    document.documentElement.style.setProperty("--timer-y", `${curY}vh`);
    if ($("timerYRange")) $("timerYRange").value = String(curY);

    applyWallpaperMedia(s.theme);
    sceneEngine.configure({ theme: s.theme, scene: s.scene, motion: s.motion, cursorFx: !!s.cursorFx });

    document.querySelectorAll(".theme-pro-card").forEach((b) => b.classList.toggle("active", b.dataset.theme === s.theme));
    document.querySelectorAll(".td-btn").forEach((b) => b.classList.toggle("active", b.dataset.qtheme === s.theme));
    document.querySelectorAll(".v-pill").forEach((b) => b.classList.toggle("active", b.dataset.scene === s.scene));
    document.querySelectorAll(".fp-card").forEach((b) => b.classList.toggle("active", b.dataset.font === s.fontStyle));
    document.querySelectorAll(".swatch").forEach((b) => b.classList.toggle("active", b.dataset.accent.toLowerCase() === s.accent.toLowerCase()));
    $("accentPicker").value = /^#[0-9a-f]{6}$/i.test(s.accent) ? s.accent : "#ffffff";
    $("applePaletteBlock").hidden = s.theme !== "apple";
    $("digitScaleRange").value = s.digitScale || 1;
    document.querySelectorAll("#motionSeg button").forEach((b) => b.classList.toggle("active", b.dataset.motion === s.motion));
    document.querySelectorAll("#cornerSeg button").forEach((b) => b.classList.toggle("active", b.dataset.corner === s.miniCorner));

    setSwitch("swCursorFx", s.cursorFx);
    setSwitch("swHoverReveal", s.hoverReveal);
    setSwitch("swAutoFont", s.autoFont);
    setSwitch("swAutoAudio", s.autoAudio);
    setSwitch("swOvertime", s.overtime);
    setSwitch("swAutoStart", s.autoStart);
    setSwitch("sw24h", s.clock24h);
    setSwitch("swSeconds", s.showSeconds);
    setSwitch("swHotkeys", s.globalHotkeys);
    $("inFocus").value = s.focusMin; $("inShort").value = s.shortBreakMin; $("inLong").value = s.longBreakMin; $("inRounds").value = s.roundsBeforeLong;
    $("chimeSelect").value = s.chime; $("chimeVolRange").value = s.chimeVolume; $("miniOpRange").value = s.miniOpacity;
    el.localAudio.volume = s.localVolume ?? 0.85;
    document.querySelectorAll("[data-amb]").forEach((inp) => { inp.value = s.ambient?.[inp.dataset.amb] ?? (inp.dataset.amb === "master" ? 0.6 : 0); });

    renderPackUI();
    renderRoundDots();
    renderPomodoro();
    renderClock();
    renderStopwatch();
    updateSettingsPreview();
    syncIndicators();
  }

  function setSwitch(id, on) {
    const sw = $(id); if (!sw) return;
    sw.classList.toggle("on", !!on); sw.setAttribute("aria-checked", on ? "true" : "false");
  }

  /* =============================================================
   * MUSIC PLAYER (Compact ↔ Expanded Morph + SVG Play↔Pause Morph!)
   * ============================================================= */
  function setMorphPlay(isPlaying) {
    const p = isPlaying ? PLAY_PATHS.pause : PLAY_PATHS.play;
    const paths = el.pcMorphIcon.querySelectorAll("path");
    if (paths[0]) paths[0].setAttribute("d", p[0]);
    if (paths[1]) paths[1].setAttribute("d", p[1]);
    $("pcPlay").setAttribute("aria-pressed", isPlaying ? "true" : "false");
  }

  function setPlayerView(view) {
    state.musicView = view;
    el.playerCard.dataset.view = view;
  }
  function setPlayerPanel(panel) {
    state.musicPanel = state.musicPanel === panel ? "none" : panel;
    el.playerCard.dataset.panel = state.musicPanel;
    el.pcClosePanel.hidden = state.musicPanel === "none";
    if (el.playerBackdrop) el.playerBackdrop.hidden = !(isMobile && state.musicPanel !== "none");
    $("pcAmbientBtn").classList.toggle("active", state.musicPanel === "ambient");
    $("pcQueueBtn").classList.toggle("active", state.musicPanel === "local");
    if (state.musicPanel !== "none") setMusicTab(state.musicPanel);
  }
  function closePlayerDrawer() {
    state.musicPanel = "none";
    el.playerCard.dataset.panel = "none";
    el.pcClosePanel.hidden = true;
    if (el.playerBackdrop) el.playerBackdrop.hidden = true;
    $("pcAmbientBtn").classList.remove("active");
    $("pcQueueBtn").classList.remove("active");
    if (isMobile && !state.musicPinned) setPlayerView("compact");
  }

  function syncPlayerDisplay() {
    const ambOn = window.FocusAudio.isAnyAmbientPlaying();
    const activeCount = ["rain","forest","brown","thunder","crickets","fire","ocean","cafe","wind","space"].filter((k) => (state.settings.ambient?.[k] || 0) > 0.01).length;
    if (el.pcAmbBadge) {
      el.pcAmbBadge.hidden = activeCount === 0 || state.ambientMuted;
      el.pcAmbBadge.textContent = String(activeCount);
    }
    const anyOn = ambOn || state.localPlaying || state.smtcPlaying;
    el.eqBars.classList.toggle("playing", anyOn);
    $("pcMute").classList.toggle("muted", state.ambientMuted);
    $("pcMuteIcon").innerHTML = state.ambientMuted ? ICON_MUTE : ICON_VOL;

    let title = "Focus Sound", sub = "Ambient · Ready", playing = ambOn, art = "", cur = 0, dur = 0;
    if (state.musicTab === "local" && state.localTracks[state.localIdx]) {
      title = state.localTracks[state.localIdx].name;
      sub = state.localPlaying ? "Local Library · Playing" : "Local Library";
      playing = state.localPlaying;
      cur = el.localAudio.currentTime || 0;
      dur = el.localAudio.duration || 0;
    } else if (state.musicTab === "system" && state.smtcTitle) {
      title = state.smtcTitle;
      sub = [state.smtcArtist, state.smtcAlbum].filter(Boolean).join(" — ") || "System Media";
      playing = state.smtcPlaying;
      art = state.smtcThumb;
      cur = state.smtcPos;
      dur = state.smtcDur;
    } else if (ambOn) {
      title = PRESET_LABELS[state.activePreset] || "Custom Mix";
      sub = "FocusPane Ambient · Offline";
      playing = !state.ambientMuted;
    }

    el.pcTitle.textContent = title;
    el.pcSub.textContent = sub;
    setMorphPlay(playing);
    el.pcCurTime.textContent = fmtSec(cur);
    el.pcRemTime.textContent = dur > 0 ? `-${fmtSec(Math.max(0, dur - cur))}` : "-0:00";
    el.pcSeek.value = dur > 0 ? String(Math.min(100, (cur / dur) * 100)) : "0";

    if (art) {
      el.pcArtImg.src = art; el.pcArtImg.hidden = false; el.pcArtFallback.hidden = true;
      el.pcBackdrop.style.backgroundImage = `url('${art}')`;
    } else {
      el.pcArtImg.hidden = true; el.pcArtFallback.hidden = false;
      el.pcBackdrop.style.backgroundImage = "radial-gradient(circle at 30% 25%, rgba(215,25,33,0.45), transparent 60%), radial-gradient(circle at 75% 75%, rgba(67,56,202,0.42), transparent 65%)";
    }
  }

  function setMusicTab(tab) {
    const order = ["ambient", "system", "local"];
    const prevIdx = order.indexOf(state.musicTab);
    const nextIdx = order.indexOf(tab);
    const fromLeft = nextIdx < prevIdx;
    state.musicTab = tab;
    document.querySelectorAll(".m-tab").forEach((b) => b.classList.toggle("active", b.dataset.mtab === tab));
    document.querySelectorAll(".m-pane").forEach((p) => {
      const active = p.dataset.mpane === tab;
      p.classList.remove("from-left");
      p.classList.toggle("active", active);
      if (active && fromLeft) p.classList.add("from-left");
    });
    if (tab === "system") refreshSMTC(true);
    syncIndicators(); syncPlayerDisplay(); queueSave({ musicTab: tab });
  }

  async function refreshSMTC(withSkel = false) {
    if (!api()) return;
    if (withSkel) { $("sysSkel").hidden = false; $("sysReal").hidden = true; }
    try {
      const st = await api().media_status();
      if (st && st.hasSession) {
        $("sysAppBadge").textContent = (st.app || "MEDIA").toUpperCase();
        $("sysTitle").textContent = st.title || "Untitled Track";
        $("sysArtist").textContent = st.artist || "Active Media";
        state.smtcTitle = st.title || ""; state.smtcArtist = st.artist || ""; state.smtcAlbum = st.album || "";
        state.smtcPlaying = !!st.playing; state.smtcPos = Number(st.position || 0); state.smtcDur = Number(st.duration || 0);
        state.smtcThumb = st.thumbnail || "";
      } else {
        $("sysAppBadge").textContent = "SYSTEM MEDIA";
        $("sysTitle").textContent = "No active media";
        $("sysArtist").textContent = "Play Spotify, browser, or any app";
        state.smtcTitle = ""; state.smtcPlaying = false; state.smtcThumb = "";
      }
      syncPlayerDisplay();
    } catch (_) {}
    if (withSkel) setTimeout(() => { $("sysSkel").hidden = true; $("sysReal").hidden = false; }, 160);
  }

  function applyPreset(presetId, silentToast = false) {
    const applied = window.FocusAudio.applyPreset(presetId);
    if (!applied) return;
    state.activePreset = presetId === "silence" ? "" : presetId;
    state.ambientMuted = false; window.FocusAudio.setMuted(false);
    state.settings.ambient = applied;
    document.querySelectorAll("[data-amb]").forEach((inp) => { inp.value = applied[inp.dataset.amb] ?? 0; });
    document.querySelectorAll("[data-preset]").forEach((c) => c.classList.toggle("active", c.dataset.preset === presetId && presetId !== "silence"));
    queueSave({ ambient: applied }); syncPlayerDisplay();
    if (!silentToast && presetId !== "silence") toast(`Audio · ${PRESET_LABELS[presetId] || presetId}`);
  }
  function maybeAutoAudio() { if (state.settings.autoAudio) applyPreset(THEME_AUDIO_MAP[state.settings.theme] || "deep-brown", true); }

  function renderLocalTracks() {
    const list = $("localList"); list.innerHTML = "";
    const q = state.localFilter.trim().toLowerCase();
    state.localTracks.forEach((tr, i) => {
      if (q && !tr.name.toLowerCase().includes(q)) return;
      const b = document.createElement("button");
      b.className = "local-item" + (i === state.localIdx ? " active" : "");
      b.textContent = tr.name; b.addEventListener("click", () => playLocalIndex(i));
      list.appendChild(b);
    });
    $("localFolderLabel").textContent = state.settings.localFolder ? state.settings.localFolder.split(/[/\\]/).pop() : "No folder selected";
  }
  function playLocalIndex(idx) {
    if (!state.localTracks.length) return;
    state.localIdx = ((idx % state.localTracks.length) + state.localTracks.length) % state.localTracks.length;
    el.localAudio.src = state.localTracks[state.localIdx].url;
    el.localAudio.play().catch(() => {});
    renderLocalTracks(); syncPlayerDisplay();
  }

  /* =============================================================
   * TIMER / CLOCK / STOPWATCH
   * ============================================================= */
  function setMode(mode) {
    state.mode = mode; el.body.dataset.mode = mode;
    el.modeDock.querySelectorAll(".dock-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    $(mode === "pomodoro" ? "viewPomodoro" : mode === "clock" ? "viewClock" : "viewStopwatch").classList.add("active");
    syncIndicators(); updateMiniView();
  }
  function phaseDurationMs(phase) {
    if (phase === "short") return state.settings.shortBreakMin * 60 * 1000;
    if (phase === "long") return state.settings.longBreakMin * 60 * 1000;
    return state.settings.focusMin * 60 * 1000;
  }
  function setPhase(phase, resetTimer = true) {
    state.phase = phase;
    el.pomoSubDock.querySelectorAll(".phase-btn").forEach((b) => b.classList.toggle("active", b.dataset.phase === phase));
    el.pomoExtendBtn.hidden = phase === "flow"; el.pomoFlowBreakBtn.hidden = phase !== "flow";
    if (resetTimer) {
      state.running = false; state.overtime = false; state.elapsedMs = 0; state.sessionStartMs = null;
      state.totalMs = phaseDurationMs(phase); state.remainingMs = state.totalMs;
      el.body.classList.remove("timer-running", "is-overtime");
      setBtnLabel(el.pomoStartLabel, el.pomoStartLabelClone, "Start");
    }
    syncIndicators(); renderPomodoro();
  }
  function renderRoundDots() {
    const total = Math.max(2, Math.min(12, state.settings.roundsBeforeLong || 4));
    el.roundDots.innerHTML = Array.from({ length: total }, (_, k) => {
      const i = k + 1;
      return `<span class="round-dot${i < state.round ? " done" : i === state.round && state.phase === "focus" ? " current" : ""}"></span>`;
    }).join("");
  }
  function renderPomodoro() {
    let text = "", progress = 1, badge = "Ready";
    if (state.phase === "flow") { text = fmtMSFloor(state.elapsedMs); progress = (state.elapsedMs % 60000) / 60000; badge = state.running ? "In Flow" : state.elapsedMs > 0 ? "Paused" : "Flow"; }
    else if (state.overtime) { text = `+${fmtMSFloor(state.elapsedMs)}`; progress = 1; badge = "Overtime"; }
    else {
      text = fmtMS(state.remainingMs); progress = state.totalMs > 0 ? Math.max(0, Math.min(1, state.remainingMs / state.totalMs)) : 0;
      badge = state.running ? (state.phase === "focus" ? "Focusing" : state.phase === "short" ? "Short Break" : "Long Break") : (state.remainingMs < state.totalMs ? "Paused" : state.phase === "focus" ? `Round ${state.round}` : "Rest");
    }
    setTimeNode(el.pomoTimeSans, el.pomoTimeDot, text, (state.phase === "flow" || state.overtime) ? "up" : "down");
    el.pomoStatusBadge.textContent = badge; el.body.classList.toggle("is-overtime", state.overtime);
    el.pomoProgressFill.style.transform = `scaleX(${progress.toFixed(4)})`;
    if (state.mode === "pomodoro") { updateMiniView(text, progress, badge); syncGlyph(progress, badge, state.running); }
  }
  function togglePomodoro() {
    haptic(14); beatTimer();
    if (state.running) {
      state.running = false; el.body.classList.remove("timer-running"); setBtnLabel(el.pomoStartLabel, el.pomoStartLabelClone, "Resume");
      sceneEngine.pulse(0.6); syncWakeLock(false);
      if (state.overtime) { logCompletedSession(state.phase, (state.totalMs + state.elapsedMs) / 60000); state.overtime = false; state.elapsedMs = 0; }
    } else {
      state.running = true; state.lastTick = performance.now(); if (!state.sessionStartMs) state.sessionStartMs = Date.now();
      el.body.classList.add("timer-running"); setBtnLabel(el.pomoStartLabel, el.pomoStartLabelClone, "Pause");
      sceneEngine.pulse(1.0, true); syncWakeLock(true);
    }
    renderPomodoro(); updateMiniView();
  }
  function resetPomodoro() { beatTimer(); if (state.phase === "flow" && state.elapsedMs >= 60000) logCompletedSession("flow", state.elapsedMs / 60000); setPhase(state.phase, true); }
  function extendPomodoro(m = 5) {
    if (state.phase === "flow") return;
    beatTimer();
    if (state.overtime) { state.overtime = false; state.elapsedMs = 0; state.remainingMs = m * 60000; state.totalMs = Math.max(state.totalMs, m * 60000); }
    else { state.remainingMs += m * 60000; state.totalMs += m * 60000; }
    toast(`+${m}m added`); renderPomodoro();
  }
  function takeFlowBreak() {
    const mins = state.elapsedMs / 60000; if (mins >= 1) logCompletedSession("flow", mins);
    const bm = Math.max(1, Math.min(45, Math.round(mins / 5) || 5));
    state.running = false; state.phase = "short";
    el.pomoSubDock.querySelectorAll(".phase-btn").forEach((b) => b.classList.toggle("active", b.dataset.phase === "short"));
    el.pomoExtendBtn.hidden = false; el.pomoFlowBreakBtn.hidden = true;
    state.overtime = false; state.elapsedMs = 0; state.totalMs = bm * 60000; state.remainingMs = state.totalMs;
    el.body.classList.remove("timer-running", "is-overtime"); setBtnLabel(el.pomoStartLabel, el.pomoStartLabelClone, "Start");
    syncIndicators(); toast(`Earned ${bm}m break`); renderPomodoro();
    if (state.settings.autoStart) togglePomodoro();
  }
  function onPhaseComplete() {
    window.FocusAudio.playChime(state.settings.chime, state.settings.chimeVolume);
    sceneEngine.pulse(1.35, true); haptic(60);
    if (native()?.notifyComplete) { try { native().notifyComplete("FocusPane", state.phase === "focus" ? "Focus session complete!" : "Break finished — ready to focus."); } catch (_) {} }
    if (state.phase === "focus") {
      logCompletedSession("pomodoro", state.totalMs / 60000);
      if (state.settings.overtime && !state.settings.autoStart) { state.overtime = true; state.elapsedMs = 0; setBtnLabel(el.pomoStartLabel, el.pomoStartLabelClone, "End"); toast("Focus complete · overtime"); renderPomodoro(); return; }
      const nl = state.round >= state.settings.roundsBeforeLong;
      state.round = nl ? 1 : state.round + 1; renderRoundDots(); setPhase(nl ? "long" : "short", true);
      toast(nl ? "Long break earned" : "Short break time"); if (state.settings.autoStart) togglePomodoro();
    } else { setPhase("focus", true); toast("Ready to focus"); if (state.settings.autoStart) togglePomodoro(); }
  }
  function logCompletedSession(mode, minutes) {
    if (minutes < 0.5) return;
    const entry = { mode, minutes: Math.round(minutes * 10) / 10, completed: true };
    if (api()) api().log_session(entry).then((list) => { state.history = list || []; renderHistory(); }).catch(() => {});
    else { state.history.push({ id: Date.now(), ts: new Date().toISOString(), date: new Date().toISOString().slice(0, 10), ...entry }); saveLocalState(); renderHistory(); }
  }
  function renderClock() {
    const now = new Date(); let h = now.getHours(); const m = now.getMinutes(), s = now.getSeconds();
    let ampm = ""; if (!state.settings.clock24h) { ampm = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; }
    const text = state.settings.showSeconds ? `${pad2(h)}:${pad2(m)}:${pad2(s)}` : `${pad2(h)}:${pad2(m)}`;
    setTimeNode(el.clockTimeSans, el.clockTimeDot, text, "up");
    el.clockAmpm.textContent = ampm; el.clockAmpm.style.display = ampm ? "inline" : "none";
    el.clockDate.textContent = now.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" }).toUpperCase();
    const pct = (now.getHours() * 60 + m) / 1440;
    el.clockProgressFill.style.transform = `scaleX(${pct.toFixed(4)})`;
    el.dayProgressLabel.textContent = `DAY ${Math.round(pct * 100)}%`;
    if (state.mode === "clock") { updateMiniView(`${pad2(h)}:${pad2(m)}`, pct, ampm || "CLOCK"); syncGlyph(pct, ampm || "CLOCK", true); }
  }
  function toggleStopwatch() {
    if (state.swRunning) { state.swRunning = false; setBtnLabel(el.swStartLabel, el.swStartLabelClone, "Resume"); el.body.classList.remove("timer-running"); sceneEngine.pulse(0.6); }
    else { state.swRunning = true; state.swLastTick = performance.now(); setBtnLabel(el.swStartLabel, el.swStartLabelClone, "Pause"); el.body.classList.add("timer-running"); sceneEngine.pulse(1.0, true); }
    updateMiniView();
  }
  function resetStopwatch() { state.swRunning = false; state.swElapsedMs = 0; state.laps = []; setBtnLabel(el.swStartLabel, el.swStartLabelClone, "Start"); el.lapsList.innerHTML = ""; el.body.classList.remove("timer-running"); renderStopwatch(); }
  function addLap() {
    if (state.swElapsedMs < 50) return; state.laps.unshift(state.swElapsedMs); sceneEngine.pulse(0.55);
    const chip = document.createElement("span"); chip.className = "lap-chip";
    chip.innerHTML = `<b>#${state.laps.length}</b>${fmtMSFloor(state.swElapsedMs)}.${pad2(Math.floor((state.swElapsedMs % 1000) / 10))}`;
    el.lapsList.prepend(chip);
  }
  function renderStopwatch() {
    const text = fmtMSFloor(state.swElapsedMs), pct = (state.swElapsedMs % 60000) / 60000;
    setTimeNode(el.swTimeSans, el.swTimeDot, text, "up");
    el.swMs.textContent = `.${pad2(Math.floor((state.swElapsedMs % 1000) / 10))}`;
    el.swProgressFill.style.transform = `scaleX(${pct.toFixed(4)})`;
    if (state.mode === "stopwatch") { updateMiniView(text, pct, state.swRunning ? "RUNNING" : "STOPWATCH"); syncGlyph(pct, state.swRunning ? "RUNNING" : "STOPWATCH", state.swRunning); }
  }
  function updateMiniView(t, p, l) {
    if (t !== undefined) el.miniTime.textContent = t;
    if (l !== undefined) el.miniLabel.textContent = l.toUpperCase();
    if (p !== undefined) el.miniRingFill.style.strokeDashoffset = `${(100 * (1 - Math.max(0, Math.min(1, p)))).toFixed(2)}`;
    el.miniPlayIcon.innerHTML = (state.mode === "stopwatch" ? state.swRunning : state.running) ? ICON_PAUSE_MINI : ICON_PLAY_MINI;
  }

  let _lastTimerRaf = 0;
  function timerLoop(now) {
    requestAnimationFrame(timerLoop);
    if (document.hidden || (state.settings.motion === "still" && now - _lastTimerRaf < 200)) return;
    _lastTimerRaf = now;
    if (state.running) {
      const dt = Math.max(0, Math.min(now - state.lastTick, 250)); state.lastTick = now;
      if (state.phase === "flow" || state.overtime) { state.elapsedMs += dt; renderPomodoro(); }
      else { state.remainingMs -= dt; if (state.remainingMs <= 0) { state.remainingMs = 0; onPhaseComplete(); } else renderPomodoro(); }
    }
    if (state.swRunning) { const dt = Math.max(0, Math.min(now - state.swLastTick, 250)); state.swLastTick = now; state.swElapsedMs += dt; renderStopwatch(); }
  }
  requestAnimationFrame(timerLoop);
  setInterval(renderClock, 500);

  function renderHistory() {
    const today = new Date().toISOString().slice(0, 10), list = state.history || [];
    const ti = list.filter((e) => e.date === today);
    $("statTodayCount").textContent = String(ti.length);
    $("statTodayMin").textContent = `${Math.round(ti.reduce((a, e) => a + Number(e.minutes || 0), 0))}m`;
    const days = Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(); dt.setDate(dt.getDate() - (6 - i)); const key = dt.toISOString().slice(0, 10);
      return { lbl: dt.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 1), mins: list.filter((e) => e.date === key).reduce((a, e) => a + Number(e.minutes || 0), 0) };
    });
    const maxM = Math.max(30, ...days.map((d) => d.mins));
    $("histChart").innerHTML = days.map((d, i) => {
      const x = 14 + i * 38, h = Math.max(4, (d.mins / maxM) * 46), y = 54 - h;
      return `<rect x="${x}" y="${y.toFixed(1)}" width="18" height="${h.toFixed(1)}" rx="6" fill="${d.mins > 0 ? "#ffffff" : "rgba(255,255,255,0.14)"}"/><text x="${x + 9}" y="70" text-anchor="middle" fill="rgba(255,255,255,0.5)" font-size="10" font-weight="600">${d.lbl}</text>`;
    }).join("");
    const hList = $("histList"); hList.innerHTML = "";
    list.slice(-12).reverse().forEach((e) => {
      const row = document.createElement("div"); row.className = "hist-item";
      row.innerHTML = `<span>${e.mode.toUpperCase()} · ${(e.ts || "").slice(11, 16)}</span><strong>${Math.round(e.minutes)}m</strong>`;
      hList.appendChild(row);
    });
  }

  function wakeChrome() {
    el.body.classList.remove("chrome-idle"); clearTimeout(state.idleTimer);
    if (isMobile || isTouch) return; // Never hide controls on touch screens!
    if (state.settings.hoverReveal && !state.drawerOpen && state.musicPanel === "none" && !state.isMini) {
      state.idleTimer = setTimeout(() => el.body.classList.add("chrome-idle"), state.isFullscreen ? 2600 : 5600);
    }
  }
  ["pointermove", "pointerdown", "keydown"].forEach((ev) => window.addEventListener(ev, wakeChrome, { passive: true }));

  function setSettingsTab(tab) {
    state.settingsTab = tab;
    const titles = { appearance: "Themes", typography: "Typography", audio: "Audio & Chimes", timer: "Timer & Window", history: "Offline History" };
    $("smTitle").textContent = titles[tab] || "Settings";
    document.querySelectorAll(".sm-nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.stab === tab));
    document.querySelectorAll(".sm-pane").forEach((p) => p.classList.toggle("active", p.dataset.spane === tab));
    $("smPreviewWrap").style.display = (tab === "appearance" || tab === "typography") ? "flex" : "none";
    el.smBody.scrollTop = 0; el.smScrollShade.classList.remove("on");
    if (tab === "history") renderHistory();
    updateSettingsPreview(); syncIndicators();
  }
  function openDrawer(tab) { state.drawerOpen = true; el.body.classList.remove("chrome-idle"); el.drawerBackdrop.hidden = false; el.drawer.classList.add("open"); el.drawer.setAttribute("aria-hidden", "false"); setSettingsTab(tab || state.settingsTab); }
  function closeDrawer() { state.drawerOpen = false; el.drawer.classList.remove("open"); el.drawer.setAttribute("aria-hidden", "true"); setTimeout(() => { if (!state.drawerOpen) el.drawerBackdrop.hidden = true; }, 220); wakeChrome(); }

  async function toggleMini() {
    if (!api()) { state.isMini = !state.isMini; el.body.classList.toggle("mini-mode", state.isMini); updateMiniView(); return; }
    try {
      const res = await api().toggle_mini_mode();
      state.isMini = !!res.isMini; state.isFullscreen = !!res.isFullscreen;
      el.body.classList.toggle("mini-mode", state.isMini);
      if (state.isMini) closeDrawer();
      updateMiniView(); if (!state.isMini) syncIndicators();
    } catch (_) { toast("Mini window unavailable"); }
  }
  async function toggleFullscreen() {
    if (native()?.toggleFullscreen) { native().toggleFullscreen(); state.isFullscreen = !state.isFullscreen; wakeChrome(); return; }
    if (!api()) {
      try {
        if (!document.fullscreenElement) { await document.documentElement.requestFullscreen?.(); state.isFullscreen = true; }
        else { await document.exitFullscreen?.(); state.isFullscreen = false; }
      } catch (_) {}
      wakeChrome(); return;
    }
    state.isFullscreen = !!(await api().toggle_fullscreen()); wakeChrome(); syncIndicators();
  }
  function cycleTheme() {
    const ids = allThemeIds();
    const next = ids[(ids.indexOf(state.settings.theme) + 1) % ids.length];
    const pk = getPackItem(next);
    const label = next === "nothing" ? "Nothing OS" : next === "apple" ? "Apple StandBy" : (pk ? pk.title : "Theme");
    transitionTheme({ theme: next }, label);
  }

  window.__focusPaneHotkey = (action) => {
    if (action === "toggle") state.mode === "stopwatch" ? toggleStopwatch() : state.mode === "pomodoro" && togglePomodoro();
    else if (action === "mini") toggleMini();
    else if (action === "fullscreen") toggleFullscreen();
  };

  function bindEvents() {
    el.modeDock.querySelectorAll(".dock-btn").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
    el.pomoSubDock.querySelectorAll(".phase-btn").forEach((b) => b.addEventListener("click", () => setPhase(b.dataset.phase, true)));
    el.pomoStartBtn.addEventListener("click", togglePomodoro);
    el.pomoExtendBtn.addEventListener("click", () => extendPomodoro(5));
    el.pomoFlowBreakBtn.addEventListener("click", takeFlowBreak);
    $("pomoResetBtn").addEventListener("click", resetPomodoro);
    $("swStartBtn").addEventListener("click", toggleStopwatch);
    $("swLapBtn").addEventListener("click", addLap);
    $("swResetBtn").addEventListener("click", resetStopwatch);
    $("btnThemeQuick").addEventListener("click", cycleTheme);
    $("btnMini").addEventListener("click", toggleMini);
    $("btnFullscreen").addEventListener("click", toggleFullscreen);
    $("btnSettings").addEventListener("click", () => openDrawer());
    $("btnCloseDrawer").addEventListener("click", closeDrawer);
    el.drawerBackdrop.addEventListener("click", closeDrawer);
    $("btnWinMin").addEventListener("click", () => api()?.minimize_window());
    $("btnWinClose").addEventListener("click", () => api()?.close_app());
    document.querySelectorAll(".sm-nav-btn").forEach((b) => b.addEventListener("click", () => setSettingsTab(b.dataset.stab)));

    // Music player HOVER-EXPAND (desktop pointer only!) + pin + scroll-wheel volume + transport nudge!
    const player = el.playerCard;
    if (canHover) {
      player.addEventListener("mouseenter", () => {
        clearTimeout(state.musicHoverOut);
        if (state.musicView === "compact") {
          state.musicHoverIn = setTimeout(() => setPlayerView("expanded"), 120);
        }
      });
      player.addEventListener("mouseleave", () => {
        clearTimeout(state.musicHoverIn);
        if (state.musicPinned || state.musicPanel !== "none" || state.musicInteracting) return;
        state.musicHoverOut = setTimeout(() => setPlayerView("compact"), 320);
      });
    }
    if (el.playerBackdrop) el.playerBackdrop.addEventListener("click", closePlayerDrawer);
    player.addEventListener("pointerdown", () => { state.musicInteracting = true; });
    window.addEventListener("pointerup", () => { state.musicInteracting = false; }, { passive: true });
    if (canHover) {
      player.addEventListener("wheel", (e) => {
        if (e.target.closest(".local-list")) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.05 : -0.05;
        const cur = Number(state.settings.ambient?.master ?? 0.6);
        const next = Math.max(0, Math.min(1, Math.round((cur + delta) * 100) / 100));
        state.settings.ambient.master = next;
        window.FocusAudio.setLevel("master", next);
        el.localAudio.volume = next;
        document.querySelectorAll('[data-amb="master"]').forEach((i) => { i.value = next; });
        queueSave({ ambient: { ...state.settings.ambient } });
        toast(`Volume ${Math.round(next * 100)}%`);
      }, { passive: false });
    }

    $("pcPinBtn").addEventListener("click", () => {
      state.musicPinned = !state.musicPinned;
      $("pcPinBtn").classList.toggle("pinned", state.musicPinned);
      if (state.musicPinned) setPlayerView("expanded");
      toast(state.musicPinned ? "Player pinned" : "Player auto-collapses");
    });
    $("pcToggleExpand").addEventListener("click", () => {
      const next = state.musicView === "compact" ? "expanded" : "compact";
      setPlayerView(next);
      state.musicPinned = next === "expanded";
      $("pcPinBtn").classList.toggle("pinned", state.musicPinned);
    });
    $("pcClosePanel").addEventListener("click", closePlayerDrawer);
    $("pcMore").addEventListener("click", () => { setPlayerView("expanded"); setPlayerPanel(state.musicTab); });
    $("pcAmbientBtn").addEventListener("click", () => { setPlayerView("expanded"); setPlayerPanel("ambient"); });
    $("pcQueueBtn").addEventListener("click", () => { setPlayerView("expanded"); setPlayerPanel("local"); });
    $("pcPlay").addEventListener("click", () => {
      if (state.musicTab === "local") {
        if (!state.localTracks.length) $("btnPickFolder").click();
        else if (state.localIdx < 0) playLocalIndex(0);
        else el.localAudio.paused ? el.localAudio.play().catch(() => {}) : el.localAudio.pause();
      } else if (state.musicTab === "system") {
        api()?.media_control("toggle").then(() => refreshSMTC(false));
      } else {
        if (!window.FocusAudio.isAnyAmbientPlaying()) applyPreset("rainy-study");
        else { state.ambientMuted = !state.ambientMuted; window.FocusAudio.setMuted(state.ambientMuted); syncPlayerDisplay(); }
      }
    });
    const nudgeBtn = (btn, cls) => { btn.classList.remove(cls); void btn.offsetWidth; btn.classList.add(cls); };
    $("pcPrev").addEventListener("click", (e) => {
      nudgeBtn(e.currentTarget, "nudge-l");
      state.musicTab === "local" ? playLocalIndex(state.localIdx - 1) : api()?.media_control("prev").then(() => refreshSMTC(false));
    });
    $("pcNext").addEventListener("click", (e) => {
      nudgeBtn(e.currentTarget, "nudge-r");
      state.musicTab === "local" ? playLocalIndex(state.localIdx + 1) : api()?.media_control("next").then(() => refreshSMTC(false));
    });
    $("pcMute").addEventListener("click", () => {
      state.ambientMuted = !state.ambientMuted; window.FocusAudio.setMuted(state.ambientMuted); el.localAudio.muted = state.ambientMuted; syncPlayerDisplay();
    });
    el.pcSeek.addEventListener("input", (e) => {
      if (state.musicTab === "local" && el.localAudio.duration) el.localAudio.currentTime = (Number(e.target.value) / 100) * el.localAudio.duration;
    });
    document.querySelectorAll(".m-tab").forEach((b) => b.addEventListener("click", () => setMusicTab(b.dataset.mtab)));
    document.querySelectorAll("[data-preset]").forEach((btn) => btn.addEventListener("click", () => applyPreset(btn.dataset.preset, btn.dataset.preset === "silence")));
    document.querySelectorAll("[data-amb]").forEach((inp) => inp.addEventListener("input", () => {
      const k = inp.dataset.amb, v = Number(inp.value);
      state.settings.ambient[k] = v; window.FocusAudio.setLevel(k, v); state.activePreset = "";
      syncPlayerDisplay(); queueSave({ ambient: { ...state.settings.ambient } });
    }));
    $("sysRefresh").addEventListener("click", () => refreshSMTC(true));
    setInterval(() => { if (!document.hidden && !state.isMini && (state.musicTab === "system" || state.smtcPlaying)) refreshSMTC(false); }, 3200);

    $("btnPickFolder").addEventListener("click", async () => {
      if (api()) {
        const res = await api().pick_music_folder();
        if (res?.tracks) { state.settings.localFolder = res.folder || ""; state.localTracks = res.tracks; state.localIdx = res.tracks.length ? 0 : -1; renderLocalTracks(); if (res.tracks.length) toast(`Loaded ${res.tracks.length} tracks`); }
      } else {
        $("webAudioInput")?.click();
      }
    });
    $("webAudioInput")?.addEventListener("change", (e) => {
      const files = [...(e.target.files || [])];
      if (!files.length) return;
      state.localTracks = files.map((f, i) => ({ index: i, name: f.name.replace(/\.[^.]+$/, ""), file: f.name, url: URL.createObjectURL(f) }));
      state.settings.localFolder = "Device Audio"; state.localIdx = 0;
      renderLocalTracks(); toast(`Loaded ${files.length} track${files.length > 1 ? "s" : ""}`);
    });
    $("localSearch").addEventListener("input", (e) => { state.localFilter = e.target.value; renderLocalTracks(); });
    el.localAudio.addEventListener("play", () => { state.localPlaying = true; syncPlayerDisplay(); });
    el.localAudio.addEventListener("pause", () => { state.localPlaying = false; syncPlayerDisplay(); });
    el.localAudio.addEventListener("timeupdate", () => syncPlayerDisplay());
    el.localAudio.addEventListener("ended", () => playLocalIndex(state.localIdx + 1));

    // Mini controls
    $("miniPlayBtn").addEventListener("click", () => state.mode === "stopwatch" ? toggleStopwatch() : state.mode === "pomodoro" ? togglePomodoro() : setMode("pomodoro"));
    $("miniResetBtn").addEventListener("click", () => state.mode === "stopwatch" ? resetStopwatch() : resetPomodoro());
    $("miniExpandBtn").addEventListener("click", toggleMini);
    $("miniOpacityBtn").addEventListener("click", () => {
      const idx = OPACITY_STEPS.findIndex((v) => Math.abs(v - state.settings.miniOpacity) < 0.08);
      const next = OPACITY_STEPS[(idx + 1) % OPACITY_STEPS.length];
      state.settings.miniOpacity = next; $("miniOpRange").value = next; api()?.set_mini_opacity(next);
    });

    // Settings Controls
    document.querySelectorAll(".theme-builtin-grid .theme-pro-card").forEach((b) => b.addEventListener("click", () => {
      const patch = { theme: b.dataset.theme };
      if (b.dataset.scene) patch.scene = b.dataset.scene;
      haptic(10);
      transitionTheme(patch);
    }));
    document.querySelectorAll(".v-pill").forEach((b) => b.addEventListener("click", () => { transitionTheme({ scene: b.dataset.scene }); }));
    $("btnImportPack").addEventListener("click", async () => {
      if (!api()) return;
      toast("Importing wallpaper pack...");
      const res = await api().import_wallpaper_pack();
      if (res?.items?.length) { state.wallpaperPack = res.items; renderPackUI(); toast(`Imported ${res.items.length} wallpapers`); }
    });
    $("btnCustomWallpaper").addEventListener("click", async () => {
      if (api()) {
        const res = await api().pick_wallpaper();
        if (res?.url) { state.customWallpaperUrl = res.url; queueSave({ theme: "custom", customWallpaper: res.path }); applySettings(); }
      } else {
        $("webMediaInput")?.click();
      }
    });
    $("webMediaInput")?.addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const objUrl = URL.createObjectURL(f);
      if (f.type.startsWith("video/")) {
        const id = `pack:local-${Date.now()}`;
        state.wallpaperPack.push({ id, kind: "video", title: f.name.replace(/\.[^.]+$/, "").slice(0, 22), subtitle: "Local Video", url: objUrl, previewUrl: "" });
        transitionTheme({ theme: id });
      } else {
        state.customWallpaperUrl = objUrl;
        transitionTheme({ theme: "custom", customWallpaper: f.name });
      }
      toast("Wallpaper loaded");
    });
    document.querySelectorAll(".fp-card").forEach((b) => b.addEventListener("click", () => { queueSave({ fontStyle: b.dataset.font }); applySettings(); }));
    $("digitScaleRange").addEventListener("input", (e) => { queueSave({ digitScale: Number(e.target.value) }); applySettings(); });
    $("timerYRange").addEventListener("input", (e) => {
      const y = Number(e.target.value);
      const offsets = Object.assign({}, state.settings.timerOffsets || {}, { [state.settings.theme]: y });
      document.documentElement.style.setProperty("--timer-y", `${y}vh`);
      queueSave({ timerOffsets: offsets });
    });
    document.querySelectorAll(".swatch").forEach((b) => b.addEventListener("click", () => { queueSave({ accent: b.dataset.accent }); applySettings(); }));
    $("accentPicker").addEventListener("input", (e) => { queueSave({ accent: e.target.value }); applySettings(); });
    document.querySelectorAll("#motionSeg button").forEach((b) => b.addEventListener("click", () => { queueSave({ motion: b.dataset.motion }); applySettings(); }));

    // Gentle Error Shake on invalid timer numbers!
    [["inFocus", "focusMin", 1, 180], ["inShort", "shortBreakMin", 1, 60], ["inLong", "longBreakMin", 1, 90], ["inRounds", "roundsBeforeLong", 2, 12]]
      .forEach(([id, key, min, max]) => $(id).addEventListener("change", (e) => {
        const raw = Number(e.target.value);
        if (!isFinite(raw) || raw < min || raw > max) {
          e.target.classList.remove("is-error"); void e.target.offsetWidth; e.target.classList.add("is-error");
          setTimeout(() => e.target.classList.remove("is-error"), 440);
          toast(`Enter ${min}–${max}`);
          e.target.value = state.settings[key];
          return;
        }
        const val = Math.round(raw);
        e.target.value = val; queueSave({ [key]: val });
        if (!state.running && state.mode === "pomodoro") setPhase(state.phase, true); renderRoundDots();
      }));

    [["swCursorFx", "cursorFx"], ["swHoverReveal", "hoverReveal"], ["swAutoFont", "autoFont"], ["swAutoAudio", "autoAudio"], ["swOvertime", "overtime"], ["swAutoStart", "autoStart"], ["sw24h", "clock24h"], ["swSeconds", "showSeconds"], ["swHotkeys", "globalHotkeys"]]
      .forEach(([id, key]) => $(id).addEventListener("click", () => { queueSave({ [key]: !state.settings[key] }); applySettings(); }));

    $("chimeSelect").addEventListener("change", (e) => queueSave({ chime: e.target.value }));
    $("btnTestChime").addEventListener("click", () => window.FocusAudio.playChime(state.settings.chime, state.settings.chimeVolume));
    $("chimeVolRange").addEventListener("input", (e) => queueSave({ chimeVolume: Number(e.target.value) }));
    $("miniOpRange").addEventListener("input", (e) => { const v = Number(e.target.value); state.settings.miniOpacity = v; api()?.set_mini_opacity(v); });
    document.querySelectorAll("#cornerSeg button").forEach((b) => b.addEventListener("click", () => { queueSave({ miniCorner: b.dataset.corner }); api()?.snap_mini_corner(b.dataset.corner); applySettings(); }));
    $("btnClearHistory").addEventListener("click", () => { state.history = []; api()?.clear_history(); renderHistory(); toast("History cleared"); });

    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      if (e.code === "Space") { e.preventDefault(); state.mode === "stopwatch" ? toggleStopwatch() : state.mode === "pomodoro" && togglePomodoro(); }
      else if (e.key === "r" || e.key === "R") state.mode === "stopwatch" ? resetStopwatch() : state.mode === "pomodoro" && resetPomodoro();
      else if (e.key === "l" || e.key === "L") state.mode === "stopwatch" && addLap();
      else if (e.key === "m" || e.key === "M") toggleMini();
      else if (e.key === "f" || e.key === "F" || e.key === "F11") { e.preventDefault(); toggleFullscreen(); }
      else if (e.key === "s" || e.key === "S") openDrawer();
      else if (e.key === "t" || e.key === "T") cycleTheme();
      else if (e.key === "1") setMode("pomodoro"); else if (e.key === "2") setMode("clock"); else if (e.key === "3") setMode("stopwatch");
      else if (e.key === "Escape") {
        if (state.drawerOpen) closeDrawer();
        else if (state.musicPanel !== "none") { state.musicPanel = "none"; el.playerCard.dataset.panel = "none"; el.pcClosePanel.hidden = true; }
        else if (state.musicView === "expanded") setPlayerView("compact");
        else if (state.isFullscreen) toggleFullscreen();
      }
    });
    window.addEventListener("resize", syncIndicators, { passive: true });
    window.addEventListener("orientationchange", () => setTimeout(syncIndicators, 180), { passive: true });
    window.visualViewport?.addEventListener("resize", () => setTimeout(syncIndicators, 80), { passive: true });
    document.fonts?.ready.then(() => setTimeout(syncIndicators, 40));
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(syncIndicators);
      if (el.modeDock) ro.observe(el.modeDock);
      if (el.pomoSubDock) ro.observe(el.pomoSubDock);
    }
    // Pause live video in background to save battery & RAM; resume on foreground!
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { if (!el.bgVideo.hidden) el.bgVideo.pause(); }
      else if (!el.bgVideo.hidden && state.settings.theme.startsWith("pack:")) { el.bgVideo.play().catch(() => {}); }
    });
    // Zero-RAM DOM tap ripple over empty stage (works seamlessly on top of live MP4 wallpapers!)
    window.addEventListener("pointerdown", (e) => {
      if (state.settings.motion === "still" || !el.rippleLayer) return;
      if (!state.settings.theme.startsWith("pack:") && state.settings.theme !== "custom") return;
      if (e.target.closest("button, input, select, .settings-modal, .player-card, .mini-shell")) return;
      const r = document.createElement("span");
      r.className = "tap-ripple" + (state.settings.accent !== "#ffffff" ? " accent" : "");
      r.style.left = `${e.clientX}px`; r.style.top = `${e.clientY}px`;
      el.rippleLayer.appendChild(r);
      setTimeout(() => r.remove(), 720);
    }, { passive: true });
    // Unlock Web Audio Context on first user gesture for iOS Safari
    const unlockAudio = () => { try { window.FocusAudio.ensureContext?.(); } catch (_) {} };
    window.addEventListener("touchstart", unlockAudio, { once: true, passive: true });
    window.addEventListener("pointerdown", unlockAudio, { once: true, passive: true });
  }

  async function init() {
    if (isAndroid) el.body.classList.add("is-android", "is-mobile");
    else if (isIOS) el.body.classList.add("is-ios", "is-mobile");
    else if (!api() && !window.pywebview) el.body.classList.add("is-web");
    if (isMobile) el.body.classList.add("is-mobile");

    initCursorAndSprings();
    initInterruptibleDrawer();
    bindEvents();

    // Render live real SVG previews inside Typography Studio cards!
    document.querySelectorAll("[data-svgprev]").forEach((elPrev) => {
      const k = elPrev.dataset.svgprev;
      if (k === "dot") window.DotMatrix.render(elPrev, "25:00");
      else if (k === "pixel") window.DotMatrix.renderPixel(elPrev, "25:00");
      else if (k === "fearica") window.DotMatrix.renderFearica(elPrev, "25:00");
      else if (k === "seg") window.DotMatrix.renderSeg(elPrev, "25:00");
    });

    if (api()) {
      try {
        const data = await api().get_initial_state();
        if (data?.settings) {
          state.settings = Object.assign(state.settings, data.settings);
          state.history = data.history || [];
          state.localTracks = data.localTracks || [];
          state.wallpaperPack = data.wallpaperPack || [];
          state.musicTab = state.settings.musicTab || "ambient";
          state.customWallpaperUrl = data.customWallpaperUrl || "";
        }
      } catch (_) {}
    } else {
      const saved = loadLocalState();
      if (saved?.settings) state.settings = Object.assign(state.settings, saved.settings);
      if (saved?.history) state.history = saved.history;
      state.musicTab = state.settings.musicTab || "ambient";
    }

    // Always include all 9 built-in ultra-small live MP4 wallpapers on EVERY platform (Windows, Android, iOS/Web)!
    // On Windows desktop, if the user also has untouched high-res originals in data/wallpapers-pack/, keep them merged cleanly.
    const bundledIds = new Set(BUNDLED_WALLPAPERS.map((w) => w.id));
    if (!state.wallpaperPack || !state.wallpaperPack.length) {
      state.wallpaperPack = BUNDLED_WALLPAPERS.slice();
    } else if (!api()) {
      state.wallpaperPack = BUNDLED_WALLPAPERS.slice();
    } else {
      // Desktop Python returned untouched pack items — keep any extra custom zips, otherwise keep exact 9 with crisp titles
      const extras = state.wallpaperPack.filter((it) => {
        const key = it.id.toLowerCase();
        return !bundledIds.has(key) && !["misty-torii","14820543","winter-snow","1769180461","71122","porsche","samurai-in-white-flowers","bluespace","peerless-katana"].some((m) => key.includes(m));
      });
      state.wallpaperPack = [...state.wallpaperPack.filter((it) => !extras.includes(it)), ...extras];
    }

    // Migrate old themes cleanly to Nothing OS (original!)
    const valid = state.settings.theme === "nothing" || state.settings.theme === "apple" || state.settings.theme === "custom" || !!getPackItem(state.settings.theme);
    if (!valid) { state.settings.theme = "nothing"; state.settings.scene = "midnight"; }
    if (state.settings.theme === "apple" && !APPLE_SCENES.includes(state.settings.scene)) state.settings.scene = "midnight";

    state.totalMs = phaseDurationMs(state.phase);
    state.remainingMs = state.totalMs;

    if (location.hash.length > 1) {
      const hp = new URLSearchParams(location.hash.slice(1));
      if (hp.get("theme")) {
        state.settings.theme = hp.get("theme");
        if (!hp.get("font") && state.settings.autoFont) state.settings.fontStyle = matchedFontForTheme(state.settings.theme);
      }
      if (hp.get("scene")) state.settings.scene = hp.get("scene");
      if (hp.get("font")) state.settings.fontStyle = hp.get("font");
      if (hp.get("player")) setPlayerView(hp.get("player"));
      if (hp.get("settings")) openDrawer(hp.get("settings"));
    }

    applySettings();
    setMusicTab(state.musicTab);
    renderLocalTracks();
    renderHistory();
    syncPlayerDisplay();
    wakeChrome();
    setTimeout(syncIndicators, 120);
  }

  if (window.pywebview) init();
  else {
    window.addEventListener("pywebviewready", init, { once: true });
    setTimeout(() => { if (!window.pywebview) init(); }, 250);
  }
})();
