/* FocusPane v1.2 — Squircle Progress, Hover Music Deck, Auto Audio & Studio Settings */
(function () {
  const THEMES = ["scenic", "nothing", "bokeh", "liquid"];
  const OPACITY_STEPS = [1.0, 0.88, 0.72, 0.56];
  const FONT_CLASSES = ["auto", "dot", "seg", "bahnschrift", "geometric", "serif", "light", "rounded", "mono", "sans"];

  // Curated theme & scene → soothing offline ambient audio pairing
  const SCENE_AUDIO_MAP = {
    "car-rain":      "rainy-study",
    "car-drift":     "night-drive",
    "fog-drive":     "night-drive",
    "konbini-rain":  "rainy-study",
    "forest-stream": "forest-calm",
    "rainforest":    "forest-calm",
    "samurai-mist":  "forest-calm",
    "ocean":         "deep-brown",
    "dusk":          "cozy-fire",
    "custom":        "rainy-study",
  };
  const THEME_AUDIO_MAP = {
    "nothing": "deep-brown",
    "bokeh":   "cozy-fire",
    "liquid":  "rainy-study",
  };
  const PRESET_LABELS = {
    "rainy-study": "Rainy Study",
    "night-drive": "Night Drive",
    "forest-calm": "Forest Calm",
    "cozy-fire":   "Fireplace",
    "deep-brown":  "Deep Brown",
    "silence":     "Silence",
  };
  const SCENE_LABELS = {
    "car-rain": "Rainy Coupe",
    "car-drift": "Anime Drift",
    "konbini-rain": "Rainy Konbini",
    "forest-stream": "Forest Stream",
    "samurai-mist": "Samurai Mist",
    "ocean": "Ocean Sky",
    "dusk": "Dusk Glow",
    "fog-drive": "Minimal Car",
    "rainforest": "Rainforest",
    "custom": "Custom Image",
  };
  const THEME_LABELS = {
    "scenic": "Live Scenes",
    "nothing": "Nothing Minimal",
    "bokeh": "Bokeh Glass",
    "liquid": "Liquid Glass",
  };

  const api = () => window.pywebview && window.pywebview.api;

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
    musicExpanded: false,
    musicPinned: false,
    musicHoverIn: null,
    musicHoverOut: null,
    musicTab: "ambient",
    activePreset: "",
    localTracks: [],
    localFilter: "",
    localIdx: -1,
    localShuffle: false,
    localRepeat: "off",
    localPlaying: false,
    smtcPlaying: false,
    ambientMuted: false,
    customWallpaperUrl: "",
    history: [],
    saveTimer: null,
    fsIdleTimer: null,

    settings: {
      theme: "scenic",
      scene: "car-rain",
      customWallpaper: "",
      customOverlay: "rain-mist",
      accent: "#ffffff",
      fontStyle: "auto",
      digitScale: 1.0,
      glassBlur: 18,
      glassOpacity: 0.14,
      motion: "full",
      cursorFx: true,
      clock24h: false,
      showSeconds: true,
      focusMin: 25,
      shortBreakMin: 5,
      longBreakMin: 15,
      roundsBeforeLong: 4,
      autoStart: false,
      autoAudio: true,
      overtime: true,
      flowMode: false,
      chime: "bowl",
      chimeVolume: 0.65,
      miniOpacity: 0.94,
      miniCorner: "bottom-right",
      globalHotkeys: true,
      musicTab: "ambient",
      localFolder: "",
      localVolume: 0.85,
      ambient: { rain: 0, forest: 0, brown: 0, thunder: 0, crickets: 0, fire: 0, master: 0.6 },
    },
  };

  const $ = (id) => document.getElementById(id);
  const el = {
    body: document.body,
    canvas: $("bgCanvas"),
    modeDock: $("modeDock"),
    modeIndicator: $("modeIndicator"),
    pomoSubDock: $("pomoSubDock"),
    pomoSubIndicator: $("pomoSubIndicator"),
    pomoSqFill: $("pomoSqFill"),
    clockSqFill: $("clockSqFill"),
    swSqFill: $("swSqFill"),
    pomoStatusBadge: $("pomoStatusBadge"),
    pomoTimeSans: $("pomoTimeSans"),
    pomoTimeDot: $("pomoTimeDot"),
    pomoStartBtn: $("pomoStartBtn"),
    pomoStartLabel: $("pomoStartLabel"),
    pomoExtendBtn: $("pomoExtendBtn"),
    pomoFlowBreakBtn: $("pomoFlowBreakBtn"),
    pomoResetBtn: $("pomoResetBtn"),
    roundDots: $("roundDots"),
    timerFrame: $("timerFrame"),
    clockDate: $("clockDate"),
    clockTimeSans: $("clockTimeSans"),
    clockTimeDot: $("clockTimeDot"),
    clockAmpm: $("clockAmpm"),
    dayProgressDots: $("dayProgressDots"),
    dayProgressLabel: $("dayProgressLabel"),
    swTimeSans: $("swTimeSans"),
    swTimeDot: $("swTimeDot"),
    swMs: $("swMs"),
    swStartLabel: $("swStartLabel"),
    lapsList: $("lapsList"),
    miniRingFill: $("miniRingFill"),
    miniLabel: $("miniLabel"),
    miniTime: $("miniTime"),
    miniPlayIcon: $("miniPlayIcon"),
    musicWrap: $("musicWrap"),
    musicPillBtn: $("musicPillBtn"),
    musicPillLabel: $("musicPillLabel"),
    eqBars: $("eqBars"),
    deckStatusDot: $("deckStatusDot"),
    deckHeading: $("deckHeading"),
    btnPinMusic: $("btnPinMusic"),
    drawer: $("drawer"),
    drawerBackdrop: $("drawerBackdrop"),
    toast: $("toast"),
    localAudio: $("localAudio"),
  };

  const sceneEngine = new window.SceneEngine(el.canvas);

  const ICON_PLAY = '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/>';
  const ICON_PAUSE = '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>';
  const ICON_VOL = '<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>';
  const ICON_MUTE = '<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M23 9l-6 6M17 9l6 6"/>';

  function buildDayDots() {
    el.dayProgressDots.innerHTML = '<span class="dp-dot"></span>'.repeat(24);
  }

  let toastTimer = null;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove("show"), 2000);
  }

  function queueSave(partial) {
    Object.assign(state.settings, partial);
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
  function fmtSec(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    return `${Math.floor(sec / 60)}:${pad2(sec % 60)}`;
  }

  function digitMode() {
    const f = state.settings.fontStyle;
    if (f === "seg") return "seg";
    if (f === "dot" || (f === "auto" && state.settings.theme === "nothing")) return "dot";
    return "text";
  }

  function setTimeNode(sansEl, dotEl, text) {
    if (sansEl.textContent !== text) sansEl.textContent = text;
    const dm = digitMode();
    if (dm === "dot") window.DotMatrix.render(dotEl, text);
    else if (dm === "seg") window.DotMatrix.renderSeg(dotEl, text);
  }

  // --- Auto-Preset Ambient Audio matched to Theme/Scene ---
  function applyPreset(presetId, silentToast = false) {
    const applied = window.FocusAudio.applyPreset(presetId);
    if (!applied) return;
    state.activePreset = presetId === "silence" ? "" : presetId;
    state.ambientMuted = false;
    window.FocusAudio.setMuted(false);
    state.settings.ambient = applied;
    document.querySelectorAll("[data-amb]").forEach((inp) => {
      inp.value = applied[inp.dataset.amb] ?? 0;
    });
    document.querySelectorAll("[data-preset]").forEach((c) =>
      c.classList.toggle("active", c.dataset.preset === presetId && presetId !== "silence"));
    queueSave({ ambient: applied });
    syncEqIndicator();
    updateSettingsPreview();
    if (!silentToast && presetId !== "silence") {
      toast(`Audio · ${PRESET_LABELS[presetId] || presetId}`);
    }
  }

  function maybeAutoAudio(contextLabel) {
    if (!state.settings.autoAudio) return;
    const preset = state.settings.theme === "scenic"
      ? (SCENE_AUDIO_MAP[state.settings.scene] || "rainy-study")
      : (THEME_AUDIO_MAP[state.settings.theme] || "deep-brown");
    applyPreset(preset, true);
    toast(`${contextLabel} · ${PRESET_LABELS[preset]} audio`);
  }

  // --- Cursor-Reactive Micro-Animations ---
  function initCursorEffects() {
    document.querySelectorAll(".glass-spot").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        if (!state.settings.cursorFx || state.settings.motion === "still") return;
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${((e.clientX - r.left) / Math.max(1, r.width)) * 100}%`);
        card.style.setProperty("--my", `${((e.clientY - r.top) / Math.max(1, r.height)) * 100}%`);
      }, { passive: true });
    });

    document.querySelectorAll(".magnetic").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        if (!state.settings.cursorFx || state.settings.motion === "still") return;
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width * 0.5)) * 0.22;
        const dy = (e.clientY - (r.top + r.height * 0.5)) * 0.22;
        btn.style.setProperty("--mag-x", `${Math.max(-9, Math.min(9, dx)).toFixed(1)}px`);
        btn.style.setProperty("--mag-y", `${Math.max(-6, Math.min(6, dy)).toFixed(1)}px`);
      }, { passive: true });
      btn.addEventListener("pointerleave", () => {
        btn.style.setProperty("--mag-x", "0px");
        btn.style.setProperty("--mag-y", "0px");
      });
    });

    window.addEventListener("pointermove", (e) => {
      if (!state.settings.cursorFx || state.settings.motion === "still" || state.isMini || state.drawerOpen) {
        el.timerFrame.style.setProperty("--tilt-x", "0deg");
        el.timerFrame.style.setProperty("--tilt-y", "0deg");
        return;
      }
      const nx = (e.clientX / Math.max(1, window.innerWidth)) - 0.5;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) - 0.5;
      const amp = state.settings.theme === "liquid" ? 7 : 3.5;
      el.timerFrame.style.setProperty("--tilt-x", `${(-ny * amp).toFixed(2)}deg`);
      el.timerFrame.style.setProperty("--tilt-y", `${(nx * amp).toFixed(2)}deg`);
    }, { passive: true });
  }

  // --- Hover-Expand Music Deck ---
  function setMusicExpanded(exp) {
    state.musicExpanded = !!exp;
    el.musicWrap.classList.toggle("expanded", state.musicExpanded);
    $("musicPopover").setAttribute("aria-hidden", state.musicExpanded ? "false" : "true");
    if (state.musicExpanded && state.musicTab === "system") refreshSMTC();
  }

  function initHoverMusic() {
    el.musicWrap.addEventListener("mouseenter", () => {
      clearTimeout(state.musicHoverOut);
      state.musicHoverIn = setTimeout(() => setMusicExpanded(true), 80);
    });
    el.musicWrap.addEventListener("mouseleave", () => {
      clearTimeout(state.musicHoverIn);
      if (state.musicPinned) return;
      state.musicHoverOut = setTimeout(() => setMusicExpanded(false), 300);
    });
    el.btnPinMusic.addEventListener("click", (e) => {
      e.stopPropagation();
      state.musicPinned = !state.musicPinned;
      el.btnPinMusic.classList.toggle("pinned", state.musicPinned);
      toast(state.musicPinned ? "Sound Deck pinned open" : "Auto-collapse on leave");
    });
    el.musicPillBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.musicPinned = !state.musicPinned;
      el.btnPinMusic.classList.toggle("pinned", state.musicPinned);
      setMusicExpanded(state.musicPinned || !state.musicExpanded);
    });
  }

  // --- Spring Pill Indicators ---
  function moveIndicator(dock, indicator, activeBtn) {
    if (!dock || !indicator || !activeBtn) return;
    const dr = dock.getBoundingClientRect(), br = activeBtn.getBoundingClientRect();
    if (br.width === 0) return;
    indicator.style.width = `${br.width}px`;
    indicator.style.transform = `translateX(${br.left - dr.left - 4}px)`;
  }
  function syncIndicators() {
    requestAnimationFrame(() => {
      moveIndicator(el.modeDock, el.modeIndicator, el.modeDock.querySelector(".dock-btn.active"));
      moveIndicator(el.pomoSubDock, el.pomoSubIndicator, el.pomoSubDock.querySelector(".sub-btn.active"));
    });
  }

  // --- Live Settings Preview Updater ---
  function updateSettingsPreview() {
    const s = state.settings;
    const pv = $("smPreview");
    const sq = $("smpSquircle");
    const tm = $("smpTime");
    if (!pv || !sq || !tm) return;

    if (s.theme === "nothing") {
      pv.style.backgroundImage = "radial-gradient(rgba(255,255,255,0.16) 1px, #000 1.2px)";
      pv.style.backgroundSize = "8px 8px";
      sq.style.borderStyle = "dashed";
      sq.style.background = "#000";
    } else if (s.theme === "bokeh") {
      pv.style.backgroundImage = "radial-gradient(circle at 22% 40%, #ff47a3, transparent 58%), radial-gradient(circle at 78% 60%, #ff974d, transparent 55%), linear-gradient(135deg,#2d1058,#1a0a36)";
      pv.style.backgroundSize = "cover";
      sq.style.borderStyle = "solid";
      sq.style.background = "rgba(255,255,255,0.14)";
    } else if (s.theme === "liquid") {
      pv.style.backgroundImage = "linear-gradient(135deg, #21124f, #6a44b5)";
      pv.style.backgroundSize = "cover";
      sq.style.borderStyle = "solid";
      sq.style.background = "rgba(255,255,255,0.16)";
    } else {
      const wpMap = {
        "car-rain": "url('wallpapers/car-rain.jpg')",
        "car-drift": "url('wallpapers/car-drift.jpg')",
        "konbini-rain": "url('wallpapers/konbini-rain.jpg')",
        "forest-stream": "url('wallpapers/forest-stream.jpg')",
        "samurai-mist": "url('wallpapers/samurai-mist.jpg')",
        "ocean": "linear-gradient(180deg, #5a94b6 0%, #9abcc1 72%, #0c3d5b 73%)",
        "dusk": "linear-gradient(180deg, #1b1742, #7a4566, #d48470)",
        "fog-drive": "linear-gradient(180deg, #0b1420, #24384e 70%, #ff4d5a)",
        "custom": state.customWallpaperUrl ? `url('${state.customWallpaperUrl}')` : "url('wallpapers/car-rain.jpg')",
      };
      pv.style.backgroundImage = wpMap[s.scene] || wpMap["car-rain"];
      pv.style.backgroundSize = "cover";
      sq.style.borderStyle = "solid";
      sq.style.background = "rgba(8,10,16,0.34)";
    }

    sq.style.borderColor = s.accent;
    const fontMap = {
      auto: s.theme === "nothing" ? "'Cascadia Mono', monospace" : "'Segoe UI Variable Display', sans-serif",
      dot: "'Cascadia Mono', monospace",
      seg: "'Cascadia Mono', monospace",
      bahnschrift: "'Bahnschrift', sans-serif",
      geometric: "'Century Gothic', sans-serif",
      serif: "'Georgia', serif",
      light: "'Segoe UI Light', sans-serif",
      rounded: "'Trebuchet MS', sans-serif",
      mono: "'Cascadia Mono', monospace",
      sans: "'Segoe UI Variable Display', sans-serif",
    };
    tm.style.fontFamily = fontMap[s.fontStyle] || fontMap.sans;
    tm.style.fontStyle = s.fontStyle === "serif" ? "italic" : "normal";
    tm.style.fontWeight = s.fontStyle === "light" ? "200" : s.fontStyle === "serif" ? "400" : "700";

    const sceneName = s.theme === "scenic" ? ` · ${SCENE_LABELS[s.scene] || s.scene}` : "";
    $("smpLabel").textContent = `${THEME_LABELS[s.theme] || s.theme}${sceneName}`;
    const audioName = state.activePreset ? (PRESET_LABELS[state.activePreset] || state.activePreset) : "Audio muted";
    $("smpSub").textContent = `${audioName} · ${s.fontStyle.toUpperCase()} digits`;
  }

  // --- Settings Tab Switcher ---
  function setSettingsTab(tab) {
    state.settingsTab = tab;
    const titles = {
      appearance: "Appearance",
      atmosphere: "Atmosphere",
      typography: "Typography",
      audio: "Audio & Chimes",
      timer: "Timer & Window",
      history: "Offline History",
    };
    $("smTitle").textContent = titles[tab] || "Settings";
    document.querySelectorAll(".sm-nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.stab === tab));
    document.querySelectorAll(".sm-pane").forEach((p) => p.classList.toggle("active", p.dataset.spane === tab));
    $("smPreviewWrap").style.display = (tab === "appearance" || tab === "atmosphere" || tab === "typography") ? "flex" : "none";
    if (tab === "history") renderHistory();
    updateSettingsPreview();
  }

  // --- Apply Settings ---
  function applySettings() {
    const s = state.settings;
    THEMES.forEach((t) => el.body.classList.remove(`theme-${t}`));
    el.body.classList.add(`theme-${s.theme}`);

    ["car-rain","car-drift","konbini-rain","forest-stream","samurai-mist","fog-drive","rainforest","ocean","dusk","custom"]
      .forEach((sc) => el.body.classList.remove(`scene-${sc}`));
    el.body.classList.add(`scene-${s.scene}`);

    FONT_CLASSES.forEach((f) => el.body.classList.remove(`font-${f}`));
    el.body.classList.add(`font-${s.fontStyle}`);

    ["full","reduced","still"].forEach((m) => el.body.classList.remove(`motion-${m}`));
    el.body.classList.add(`motion-${s.motion}`);

    el.body.classList.toggle("cursor-fx-on", !!s.cursorFx);

    const root = document.documentElement.style;
    root.setProperty("--accent", s.accent);
    root.setProperty("--digit-scale", String(s.digitScale || 1));
    root.setProperty("--glass-blur", `${s.glassBlur}px`);
    root.setProperty("--glass-bg", `rgba(12,15,24,${s.glassOpacity})`);

    sceneEngine.configure({
      mode: s.theme, scene: s.scene, motion: s.motion,
      cursorFx: !!s.cursorFx, accent: s.accent,
      customWallpaperUrl: state.customWallpaperUrl,
      customOverlay: s.customOverlay,
    });

    document.querySelectorAll(".theme-pro-card").forEach((b) => b.classList.toggle("active", b.dataset.theme === s.theme));
    document.querySelectorAll(".wp-pro-card, .scene-chip").forEach((b) => b.classList.toggle("active", b.dataset.scene === s.scene));
    document.querySelectorAll(".fp-card").forEach((b) => b.classList.toggle("active", b.dataset.font === s.fontStyle));
    document.querySelectorAll(".swatch").forEach((b) => b.classList.toggle("active", b.dataset.accent.toLowerCase() === s.accent.toLowerCase()));
    $("accentPicker").value = /^#[0-9a-f]{6}$/i.test(s.accent) ? s.accent : "#ffffff";

    $("digitScaleRange").value = s.digitScale || 1;
    $("customOverlayRow").hidden = s.scene !== "custom";
    $("customOverlaySelect").value = s.customOverlay || "rain-mist";
    document.querySelectorAll("#motionSeg button").forEach((b) => b.classList.toggle("active", b.dataset.motion === s.motion));
    document.querySelectorAll("#cornerSeg button").forEach((b) => b.classList.toggle("active", b.dataset.corner === s.miniCorner));

    $("glassBlurRange").value = s.glassBlur;
    $("glassOpacityRange").value = s.glassOpacity;
    $("inFocus").value = s.focusMin;
    $("inShort").value = s.shortBreakMin;
    $("inLong").value = s.longBreakMin;
    $("inRounds").value = s.roundsBeforeLong;
    setSwitch("swCursorFx", s.cursorFx);
    setSwitch("swAutoAudio", s.autoAudio);
    setSwitch("swOvertime", s.overtime);
    setSwitch("swAutoStart", s.autoStart);
    setSwitch("sw24h", s.clock24h);
    setSwitch("swSeconds", s.showSeconds);
    setSwitch("swHotkeys", s.globalHotkeys);
    $("chimeSelect").value = s.chime;
    $("chimeVolRange").value = s.chimeVolume;
    $("miniOpRange").value = s.miniOpacity;
    $("localVol").value = s.localVolume ?? 0.85;
    el.localAudio.volume = s.localVolume ?? 0.85;

    document.querySelectorAll("[data-amb]").forEach((inp) => {
      const k = inp.dataset.amb;
      inp.value = s.ambient && typeof s.ambient[k] === "number" ? s.ambient[k] : (k === "master" ? 0.6 : 0);
    });

    renderRoundDots();
    renderPomodoro();
    renderClock();
    renderStopwatch();
    updateSettingsPreview();
    syncIndicators();
  }

  function setSwitch(id, on) {
    const sw = $(id);
    if (!sw) return;
    sw.classList.toggle("on", !!on);
    sw.setAttribute("aria-checked", on ? "true" : "false");
  }

  // --- Modes & Timer ---
  function setMode(mode) {
    state.mode = mode;
    el.body.dataset.mode = mode;
    el.modeDock.querySelectorAll(".dock-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    $(mode === "pomodoro" ? "viewPomodoro" : mode === "clock" ? "viewClock" : "viewStopwatch").classList.add("active");
    syncIndicators();
    updateMiniView();
  }

  function phaseDurationMs(phase) {
    if (phase === "short") return state.settings.shortBreakMin * 60 * 1000;
    if (phase === "long") return state.settings.longBreakMin * 60 * 1000;
    return state.settings.focusMin * 60 * 1000;
  }

  function setPhase(phase, resetTimer = true) {
    state.phase = phase;
    el.pomoSubDock.querySelectorAll(".sub-btn").forEach((b) => b.classList.toggle("active", b.dataset.phase === phase));
    el.pomoExtendBtn.hidden = phase === "flow";
    el.pomoFlowBreakBtn.hidden = phase !== "flow";
    if (resetTimer) {
      state.running = false; state.overtime = false;
      state.elapsedMs = 0; state.sessionStartMs = null;
      state.totalMs = phaseDurationMs(phase); state.remainingMs = state.totalMs;
      el.body.classList.remove("timer-running", "is-overtime");
      el.pomoStartLabel.textContent = "Start";
    }
    syncIndicators();
    renderPomodoro();
  }

  function renderRoundDots() {
    const total = Math.max(2, Math.min(12, state.settings.roundsBeforeLong || 4));
    let html = "";
    for (let i = 1; i <= total; i++) {
      let cls = "round-dot";
      if (i < state.round) cls += " done";
      else if (i === state.round && state.phase === "focus") cls += " current";
      html += `<span class="${cls}"></span>`;
    }
    el.roundDots.innerHTML = html;
  }

  function renderPomodoro() {
    let text = "", progress = 1, badge = "Ready";
    if (state.phase === "flow") {
      text = fmtMSFloor(state.elapsedMs);
      progress = (state.elapsedMs % 60000) / 60000;
      badge = state.running ? "In Flow" : state.elapsedMs > 0 ? "Flow Paused" : "Flowmodoro";
    } else if (state.overtime) {
      text = `+${fmtMSFloor(state.elapsedMs)}`;
      progress = 1; badge = "Overtime";
    } else {
      text = fmtMS(state.remainingMs);
      progress = state.totalMs > 0 ? Math.max(0, Math.min(1, state.remainingMs / state.totalMs)) : 0;
      badge = state.running
        ? (state.phase === "focus" ? "Focusing" : state.phase === "short" ? "Short Break" : "Long Break")
        : (state.remainingMs < state.totalMs ? "Paused" : (state.phase === "focus" ? `Round ${state.round}` : state.phase === "short" ? "Recharge" : "Long Rest"));
    }

    setTimeNode(el.pomoTimeSans, el.pomoTimeDot, text);
    el.pomoStatusBadge.textContent = badge;
    el.body.classList.toggle("is-overtime", state.overtime);
    el.pomoSqFill.style.strokeDashoffset = `${(100 * (1 - progress)).toFixed(2)}`;
    if (state.mode === "pomodoro") updateMiniView(text, progress, badge);
  }

  function togglePomodoro() {
    if (state.running) {
      state.running = false; el.body.classList.remove("timer-running");
      el.pomoStartLabel.textContent = "Resume";
      if (state.overtime) {
        logCompletedSession(state.phase, (state.totalMs + state.elapsedMs) / 60000);
        state.overtime = false; state.elapsedMs = 0;
      }
    } else {
      state.running = true; state.lastTick = performance.now();
      if (!state.sessionStartMs) state.sessionStartMs = Date.now();
      el.body.classList.add("timer-running"); el.pomoStartLabel.textContent = "Pause";
    }
    renderPomodoro(); updateMiniView();
  }
  function resetPomodoro() {
    if (state.phase === "flow" && state.elapsedMs >= 60000) logCompletedSession("flow", state.elapsedMs / 60000);
    setPhase(state.phase, true);
  }
  function extendPomodoro(minutes = 5) {
    if (state.phase === "flow") return;
    const addMs = minutes * 60 * 1000;
    if (state.overtime) { state.overtime = false; state.elapsedMs = 0; state.remainingMs = addMs; state.totalMs = Math.max(state.totalMs, addMs); el.body.classList.remove("is-overtime"); }
    else { state.remainingMs += addMs; state.totalMs += addMs; }
    toast(`+${minutes} min added`); renderPomodoro();
  }
  function takeFlowBreak() {
    const mins = state.elapsedMs / 60000;
    if (mins >= 1) logCompletedSession("flow", mins);
    const breakMin = Math.max(1, Math.min(45, Math.round(mins / 5) || 5));
    state.running = false; state.phase = "short";
    el.pomoSubDock.querySelectorAll(".sub-btn").forEach((b) => b.classList.toggle("active", b.dataset.phase === "short"));
    el.pomoExtendBtn.hidden = false; el.pomoFlowBreakBtn.hidden = true;
    state.overtime = false; state.elapsedMs = 0;
    state.totalMs = breakMin * 60 * 1000; state.remainingMs = state.totalMs;
    el.body.classList.remove("timer-running", "is-overtime");
    el.pomoStartLabel.textContent = "Start"; syncIndicators();
    toast(`Earned ${breakMin}m Flow break`); renderPomodoro();
    if (state.settings.autoStart) togglePomodoro();
  }
  function onPhaseComplete() {
    window.FocusAudio.playChime(state.settings.chime, state.settings.chimeVolume);
    el.timerFrame.classList.remove("timer-complete-pulse"); void el.timerFrame.offsetWidth;
    el.timerFrame.classList.add("timer-complete-pulse");
    if (state.phase === "focus") {
      logCompletedSession("pomodoro", state.totalMs / 60000);
      if (state.settings.overtime && !state.settings.autoStart) {
        state.overtime = true; state.elapsedMs = 0; el.pomoStartLabel.textContent = "End";
        toast("Focus complete — counting overtime"); renderPomodoro(); return;
      }
      const nextIsLong = state.round >= state.settings.roundsBeforeLong;
      state.round = nextIsLong ? 1 : state.round + 1;
      renderRoundDots(); setPhase(nextIsLong ? "long" : "short", true);
      toast(nextIsLong ? "Long break earned" : "Short break time");
      if (state.settings.autoStart) togglePomodoro();
    } else {
      setPhase("focus", true); toast("Ready to focus");
      if (state.settings.autoStart) togglePomodoro();
    }
  }
  function logCompletedSession(mode, minutes) {
    if (minutes < 0.5) return;
    const entry = { mode, minutes: Math.round(minutes * 10) / 10, completed: true };
    if (api()) api().log_session(entry).then((list) => { state.history = list || []; renderHistory(); }).catch(() => {});
    else { state.history.push({ id: Date.now(), ts: new Date().toISOString(), date: new Date().toISOString().slice(0, 10), ...entry }); renderHistory(); }
  }

  function renderClock() {
    const now = new Date();
    let h = now.getHours(); const m = now.getMinutes(), s = now.getSeconds();
    let ampm = "";
    if (!state.settings.clock24h) { ampm = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; }
    const text = state.settings.showSeconds ? `${pad2(h)}:${pad2(m)}:${pad2(s)}` : `${pad2(h)}:${pad2(m)}`;
    setTimeNode(el.clockTimeSans, el.clockTimeDot, text);
    el.clockAmpm.textContent = ampm; el.clockAmpm.style.display = ampm ? "inline" : "none";
    el.clockDate.textContent = now.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" }).toUpperCase();
    const pct = (now.getHours() * 60 + m) / 1440;
    if (el.clockSqFill) el.clockSqFill.style.strokeDashoffset = `${(100 * (1 - pct)).toFixed(2)}`;
    const lit = Math.round(pct * 24);
    for (let i = 0; i < el.dayProgressDots.children.length; i++) el.dayProgressDots.children[i].classList.toggle("lit", i < lit);
    el.dayProgressLabel.textContent = `DAY ${Math.round(pct * 100)}%`;
    if (state.mode === "clock") updateMiniView(`${pad2(h)}:${pad2(m)}`, pct, ampm || "CLOCK");
  }

  function toggleStopwatch() {
    if (state.swRunning) { state.swRunning = false; el.swStartLabel.textContent = "Resume"; el.body.classList.remove("timer-running"); }
    else { state.swRunning = true; state.swLastTick = performance.now(); el.swStartLabel.textContent = "Pause"; el.body.classList.add("timer-running"); }
    updateMiniView();
  }
  function resetStopwatch() {
    state.swRunning = false; state.swElapsedMs = 0; state.laps = [];
    el.swStartLabel.textContent = "Start"; el.lapsList.innerHTML = "";
    el.body.classList.remove("timer-running"); renderStopwatch();
  }
  function addLap() {
    if (state.swElapsedMs < 50) return;
    state.laps.unshift(state.swElapsedMs);
    const chip = document.createElement("span"); chip.className = "lap-chip";
    chip.innerHTML = `<b>#${state.laps.length}</b>${fmtMSFloor(state.swElapsedMs)}.${pad2(Math.floor((state.swElapsedMs % 1000) / 10))}`;
    el.lapsList.prepend(chip);
  }
  function renderStopwatch() {
    const text = fmtMSFloor(state.swElapsedMs);
    const pct = (state.swElapsedMs % 60000) / 60000;
    setTimeNode(el.swTimeSans, el.swTimeDot, text);
    el.swMs.textContent = `.${pad2(Math.floor((state.swElapsedMs % 1000) / 10))}`;
    if (el.swSqFill) el.swSqFill.style.strokeDashoffset = `${(100 * (1 - pct)).toFixed(2)}`;
    if (state.mode === "stopwatch") updateMiniView(text, pct, state.swRunning ? "RUNNING" : "STOPWATCH");
  }

  function updateMiniView(timeText, progress, label) {
    if (timeText !== undefined) el.miniTime.textContent = timeText;
    if (label !== undefined) el.miniLabel.textContent = label.toUpperCase();
    if (progress !== undefined) el.miniRingFill.style.strokeDashoffset = `${(100 * (1 - Math.max(0, Math.min(1, progress)))).toFixed(2)}`;
    el.miniPlayIcon.innerHTML = (state.mode === "stopwatch" ? state.swRunning : state.running) ? ICON_PAUSE : ICON_PLAY;
  }

  setInterval(() => {
    const now = performance.now();
    if (state.running) {
      const dt = now - state.lastTick; state.lastTick = now;
      if (state.phase === "flow" || state.overtime) { state.elapsedMs += dt; renderPomodoro(); }
      else {
        state.remainingMs -= dt;
        if (state.remainingMs <= 0) { state.remainingMs = 0; onPhaseComplete(); }
        else renderPomodoro();
      }
    }
    if (state.swRunning) {
      const dt = now - state.swLastTick; state.swLastTick = now;
      state.swElapsedMs += dt; renderStopwatch();
    }
  }, 100);
  setInterval(renderClock, 500);

  // --- Music Deck Sync ---
  function syncEqIndicator() {
    const ambOn = window.FocusAudio.isAnyAmbientPlaying();
    const anyOn = ambOn || state.localPlaying || state.smtcPlaying;
    el.eqBars.classList.toggle("playing", anyOn);
    el.deckStatusDot.classList.toggle("on", anyOn);

    let barPlaying = state.musicTab === "local" ? state.localPlaying : state.musicTab === "system" ? state.smtcPlaying : ambOn;
    $("mbPlayIcon").innerHTML = barPlaying ? ICON_PAUSE : ICON_PLAY;
    $("mbMuteIcon").innerHTML = state.ambientMuted ? ICON_MUTE : ICON_VOL;
    $("mbMute").classList.toggle("muted", state.ambientMuted);

    let lbl = "Sound Deck";
    if (state.localPlaying && state.localTracks[state.localIdx]) lbl = state.localTracks[state.localIdx].name;
    else if (state.smtcPlaying && $("sysTitle").textContent && $("sysTitle").textContent !== "No active media") lbl = $("sysTitle").textContent;
    else if (ambOn) lbl = PRESET_LABELS[state.activePreset] || "Ambient Mix";
    el.musicPillLabel.textContent = lbl;
    el.deckHeading.textContent = anyOn ? lbl : "Sound Deck";
  }

  function setMusicTab(tab) {
    state.musicTab = tab;
    document.querySelectorAll(".m-tab").forEach((b) => b.classList.toggle("active", b.dataset.mtab === tab));
    document.querySelectorAll(".m-pane").forEach((p) => p.classList.toggle("active", p.dataset.mpane === tab));
    if (tab === "system") refreshSMTC();
    syncEqIndicator();
    queueSave({ musicTab: tab });
  }

  async function refreshSMTC() {
    if (!api()) return;
    try {
      const st = await api().media_status();
      if (st && st.hasSession) {
        $("sysAppBadge").textContent = (st.app || "MEDIA").toUpperCase();
        $("sysTitle").textContent = st.title || "Untitled Track";
        $("sysArtist").textContent = st.artist || "Active Media";
        $("sysAlbum").textContent = st.album || "";
        state.smtcPlaying = !!st.playing;
      } else {
        $("sysAppBadge").textContent = "SYSTEM MEDIA";
        $("sysTitle").textContent = "No active media";
        $("sysArtist").textContent = st && !st.available ? "Windows SMTC unavailable" : "Play Spotify, browser, or any app";
        $("sysAlbum").textContent = "";
        state.smtcPlaying = false;
      }
      $("sysPlayIcon").innerHTML = state.smtcPlaying ? ICON_PAUSE : ICON_PLAY;
      syncEqIndicator();
    } catch (_) {}
  }

  function renderLocalTracks() {
    const list = $("localList"); list.innerHTML = "";
    const q = state.localFilter.trim().toLowerCase();
    state.localTracks.forEach((tr, i) => {
      if (q && !tr.name.toLowerCase().includes(q)) return;
      const b = document.createElement("button");
      b.className = "local-item" + (i === state.localIdx ? " active" : "");
      b.textContent = tr.name;
      b.addEventListener("click", () => playLocalIndex(i));
      list.appendChild(b);
    });
    const folder = state.settings.localFolder;
    $("localFolderLabel").textContent = folder ? folder.split(/[/\\]/).pop() : "No folder selected";
  }

  function playLocalIndex(idx) {
    if (!state.localTracks.length) return;
    state.localIdx = ((idx % state.localTracks.length) + state.localTracks.length) % state.localTracks.length;
    const tr = state.localTracks[state.localIdx];
    el.localAudio.src = tr.url; el.localAudio.play().catch(() => {});
    $("localNowTitle").textContent = tr.name; renderLocalTracks();
  }
  function localNext() {
    if (!state.localTracks.length) return;
    if (state.localRepeat === "one") { el.localAudio.currentTime = 0; el.localAudio.play().catch(() => {}); return; }
    if (state.localShuffle) { playLocalIndex(Math.floor(Math.random() * state.localTracks.length)); return; }
    if (state.localIdx + 1 >= state.localTracks.length && state.localRepeat === "off") return;
    playLocalIndex(state.localIdx + 1);
  }

  function renderHistory() {
    const today = new Date().toISOString().slice(0, 10);
    const list = state.history || [];
    const todayItems = list.filter((e) => e.date === today);
    $("statTodayCount").textContent = String(todayItems.length);
    $("statTodayMin").textContent = `${Math.round(todayItems.reduce((a, e) => a + Number(e.minutes || 0), 0))}m`;
    const days = [];
    for (let d = 6; d >= 0; d--) {
      const dt = new Date(); dt.setDate(dt.getDate() - d);
      const key = dt.toISOString().slice(0, 10);
      days.push({ lbl: dt.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 1), mins: list.filter((e) => e.date === key).reduce((a, e) => a + Number(e.minutes || 0), 0) });
    }
    const maxM = Math.max(30, ...days.map((d) => d.mins));
    $("histChart").innerHTML = days.map((d, i) => {
      const x = 14 + i * 38, h = Math.max(4, (d.mins / maxM) * 46), y = 54 - h;
      return `<rect x="${x}" y="${y.toFixed(1)}" width="18" height="${h.toFixed(1)}" rx="6" fill="${d.mins > 0 ? "var(--accent)" : "rgba(255,255,255,0.14)"}"/><text x="${x + 9}" y="70" text-anchor="middle" fill="rgba(255,255,255,0.5)" font-size="10" font-weight="600">${d.lbl}</text>`;
    }).join("");
    const hList = $("histList"); hList.innerHTML = "";
    list.slice(-12).reverse().forEach((e) => {
      const row = document.createElement("div"); row.className = "hist-item";
      row.innerHTML = `<span>${e.mode.toUpperCase()} · ${(e.ts || "").slice(11, 16)}</span><strong>${Math.round(e.minutes)}m</strong>`;
      hList.appendChild(row);
    });
  }

  function wakeUI() {
    el.body.classList.remove("fs-idle"); clearTimeout(state.fsIdleTimer);
    if (state.isFullscreen && !state.drawerOpen && !state.musicExpanded) {
      state.fsIdleTimer = setTimeout(() => el.body.classList.add("fs-idle"), 2800);
    }
  }
  ["pointermove","pointerdown","keydown"].forEach((ev) => window.addEventListener(ev, wakeUI, { passive: true }));

  async function toggleMini() {
    if (!api()) { state.isMini = !state.isMini; el.body.classList.toggle("mini-mode", state.isMini); updateMiniView(); return; }
    try {
      const res = await api().toggle_mini_mode();
      state.isMini = !!res.isMini; state.isFullscreen = !!res.isFullscreen;
      el.body.classList.toggle("mini-mode", state.isMini);
      if (state.isMini) closeDrawer();
      updateMiniView();
      if (!state.isMini) syncIndicators();
    } catch (_) { toast("Mini window unavailable"); }
  }
  async function toggleFullscreen() {
    if (!api()) {
      state.isFullscreen = !state.isFullscreen;
      if (state.isFullscreen) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
      wakeUI(); return;
    }
    state.isFullscreen = !!(await api().toggle_fullscreen()); wakeUI(); syncIndicators();
  }

  function openDrawer(tab) {
    state.drawerOpen = true;
    el.drawerBackdrop.hidden = false;
    el.drawer.classList.add("open");
    el.drawer.setAttribute("aria-hidden", "false");
    setSettingsTab(tab || state.settingsTab);
  }
  function closeDrawer() {
    state.drawerOpen = false;
    el.drawer.classList.remove("open");
    el.drawer.setAttribute("aria-hidden", "true");
    setTimeout(() => { if (!state.drawerOpen) el.drawerBackdrop.hidden = true; }, 220);
  }

  function cycleTheme() {
    const next = THEMES[(THEMES.indexOf(state.settings.theme) + 1) % THEMES.length];
    queueSave({ theme: next });
    applySettings();
    maybeAutoAudio(THEME_LABELS[next] || next);
  }

  window.__focusPaneHotkey = function (action) {
    if (action === "toggle") { if (state.mode === "stopwatch") toggleStopwatch(); else if (state.mode === "pomodoro") togglePomodoro(); }
    else if (action === "mini") toggleMini();
    else if (action === "fullscreen") toggleFullscreen();
  };

  function bindEvents() {
    el.modeDock.querySelectorAll(".dock-btn").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
    el.pomoSubDock.querySelectorAll(".sub-btn").forEach((b) => b.addEventListener("click", () => setPhase(b.dataset.phase, true)));
    el.pomoStartBtn.addEventListener("click", togglePomodoro);
    el.pomoExtendBtn.addEventListener("click", () => extendPomodoro(5));
    el.pomoFlowBreakBtn.addEventListener("click", takeFlowBreak);
    el.pomoResetBtn.addEventListener("click", resetPomodoro);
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

    // Mini window controls
    $("miniPlayBtn").addEventListener("click", () => {
      if (state.mode === "stopwatch") toggleStopwatch();
      else if (state.mode === "pomodoro") togglePomodoro();
      else setMode("pomodoro");
    });
    $("miniResetBtn").addEventListener("click", () => state.mode === "stopwatch" ? resetStopwatch() : resetPomodoro());
    $("miniExpandBtn").addEventListener("click", toggleMini);
    $("miniOpacityBtn").addEventListener("click", () => {
      const idx = OPACITY_STEPS.findIndex((v) => Math.abs(v - state.settings.miniOpacity) < 0.08);
      const next = OPACITY_STEPS[(idx + 1) % OPACITY_STEPS.length];
      state.settings.miniOpacity = next; $("miniOpRange").value = next;
      api()?.set_mini_opacity(next);
    });

    // Music bar controls
    $("mbPlay").addEventListener("click", () => {
      if (state.musicTab === "local") $("locPlay").click();
      else if (state.musicTab === "system") $("sysPlay").click();
      else {
        if (!window.FocusAudio.isAnyAmbientPlaying()) {
          const p = state.settings.theme === "scenic" ? (SCENE_AUDIO_MAP[state.settings.scene] || "rainy-study") : (THEME_AUDIO_MAP[state.settings.theme] || "deep-brown");
          applyPreset(p);
        } else {
          state.ambientMuted = !state.ambientMuted;
          window.FocusAudio.setMuted(state.ambientMuted);
          syncEqIndicator();
        }
      }
    });
    $("mbPrev").addEventListener("click", () => state.musicTab === "local" ? $("locPrev").click() : $("sysPrev").click());
    $("mbNext").addEventListener("click", () => state.musicTab === "local" ? $("locNext").click() : $("sysNext").click());
    $("mbMute").addEventListener("click", () => {
      state.ambientMuted = !state.ambientMuted;
      window.FocusAudio.setMuted(state.ambientMuted);
      el.localAudio.muted = state.ambientMuted;
      syncEqIndicator();
    });
    document.querySelectorAll(".m-tab").forEach((b) => b.addEventListener("click", () => setMusicTab(b.dataset.mtab)));

    // Presets (both in hover deck and Settings Audio tab)
    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => applyPreset(btn.dataset.preset, btn.dataset.preset === "silence"));
    });
    document.querySelectorAll("[data-amb]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const k = inp.dataset.amb, v = Number(inp.value);
        state.settings.ambient[k] = v;
        window.FocusAudio.setLevel(k, v);
        state.activePreset = "";
        syncEqIndicator();
        queueSave({ ambient: { ...state.settings.ambient } });
      });
    });

    // SMTC
    $("sysPlay").addEventListener("click", () => api()?.media_control("toggle").then(refreshSMTC));
    $("sysNext").addEventListener("click", () => api()?.media_control("next").then(refreshSMTC));
    $("sysPrev").addEventListener("click", () => api()?.media_control("prev").then(refreshSMTC));
    $("sysRefresh").addEventListener("click", refreshSMTC);
    setInterval(() => { if (!document.hidden && !state.isMini && (state.musicExpanded || state.smtcPlaying)) refreshSMTC(); }, 2800);

    // Local Library
    $("btnPickFolder").addEventListener("click", async () => {
      if (!api()) return;
      const res = await api().pick_music_folder();
      if (res && res.tracks) {
        state.settings.localFolder = res.folder || "";
        state.localTracks = res.tracks; state.localIdx = res.tracks.length ? 0 : -1;
        renderLocalTracks();
        if (res.tracks.length) toast(`Loaded ${res.tracks.length} tracks`);
      }
    });
    $("localSearch").addEventListener("input", (e) => { state.localFilter = e.target.value; renderLocalTracks(); });
    $("locPlay").addEventListener("click", () => {
      if (!state.localTracks.length) { $("btnPickFolder").click(); return; }
      if (state.localIdx < 0) playLocalIndex(0);
      else if (el.localAudio.paused) el.localAudio.play().catch(() => {});
      else el.localAudio.pause();
    });
    $("locNext").addEventListener("click", localNext);
    $("locPrev").addEventListener("click", () => playLocalIndex(state.localIdx - 1));
    $("locShuffle").addEventListener("click", (e) => { state.localShuffle = !state.localShuffle; e.currentTarget.classList.toggle("active", state.localShuffle); });
    $("locRepeat").addEventListener("click", (e) => {
      const order = ["off", "all", "one"];
      state.localRepeat = order[(order.indexOf(state.localRepeat) + 1) % order.length];
      e.currentTarget.classList.toggle("active", state.localRepeat !== "off");
      toast(`Repeat: ${state.localRepeat}`);
    });
    $("localVol").addEventListener("input", (e) => { const v = Number(e.target.value); el.localAudio.volume = v; queueSave({ localVolume: v }); });
    $("localSeek").addEventListener("input", (e) => { if (el.localAudio.duration) el.localAudio.currentTime = (Number(e.target.value) / 100) * el.localAudio.duration; });
    el.localAudio.addEventListener("play", () => { state.localPlaying = true; $("locPlayIcon").innerHTML = ICON_PAUSE; syncEqIndicator(); });
    el.localAudio.addEventListener("pause", () => { state.localPlaying = false; $("locPlayIcon").innerHTML = ICON_PLAY; syncEqIndicator(); });
    el.localAudio.addEventListener("timeupdate", () => {
      $("locCurTime").textContent = fmtSec(el.localAudio.currentTime);
      $("locDurTime").textContent = fmtSec(el.localAudio.duration);
      if (el.localAudio.duration) $("localSeek").value = (el.localAudio.currentTime / el.localAudio.duration) * 100;
    });
    el.localAudio.addEventListener("ended", localNext);

    // Theme & Scene selection with Auto-Matched Audio!
    document.querySelectorAll(".theme-pro-card").forEach((b) => b.addEventListener("click", () => {
      const t = b.dataset.theme;
      queueSave({ theme: t }); applySettings();
      maybeAutoAudio(THEME_LABELS[t] || t);
    }));
    document.querySelectorAll(".wp-pro-card, .scene-chip").forEach((b) => b.addEventListener("click", () => {
      const sc = b.dataset.scene;
      queueSave({ theme: "scenic", scene: sc }); applySettings();
      maybeAutoAudio(SCENE_LABELS[sc] || sc);
    }));
    $("btnCustomWallpaper").addEventListener("click", async () => {
      if (!api()) return;
      const res = await api().pick_wallpaper();
      if (res && res.url) {
        state.customWallpaperUrl = res.url;
        queueSave({ theme: "scenic", scene: "custom", customWallpaper: res.path });
        applySettings(); maybeAutoAudio("Custom Scene");
      }
    });
    $("customOverlaySelect").addEventListener("change", (e) => { queueSave({ customOverlay: e.target.value }); applySettings(); });

    // Font Preview Cards & Digit Size
    document.querySelectorAll(".fp-card").forEach((b) => b.addEventListener("click", () => {
      queueSave({ fontStyle: b.dataset.font }); applySettings();
    }));
    $("digitScaleRange").addEventListener("input", (e) => { queueSave({ digitScale: Number(e.target.value) }); applySettings(); });

    document.querySelectorAll(".swatch").forEach((b) => b.addEventListener("click", () => { queueSave({ accent: b.dataset.accent }); applySettings(); }));
    $("accentPicker").addEventListener("input", (e) => { queueSave({ accent: e.target.value }); applySettings(); });
    document.querySelectorAll("#motionSeg button").forEach((b) => b.addEventListener("click", () => { queueSave({ motion: b.dataset.motion }); applySettings(); }));
    $("glassBlurRange").addEventListener("input", (e) => { queueSave({ glassBlur: Number(e.target.value) }); applySettings(); });
    $("glassOpacityRange").addEventListener("input", (e) => { queueSave({ glassOpacity: Number(e.target.value) }); applySettings(); });

    [["inFocus","focusMin",1,180],["inShort","shortBreakMin",1,60],["inLong","longBreakMin",1,90],["inRounds","roundsBeforeLong",2,12]]
      .forEach(([id, key, min, max]) => $(id).addEventListener("change", (e) => {
        const val = Math.max(min, Math.min(max, Math.round(Number(e.target.value) || min)));
        e.target.value = val; queueSave({ [key]: val });
        if (!state.running && state.mode === "pomodoro") setPhase(state.phase, true);
        renderRoundDots();
      }));

    [["swCursorFx","cursorFx"],["swAutoAudio","autoAudio"],["swOvertime","overtime"],["swAutoStart","autoStart"],["sw24h","clock24h"],["swSeconds","showSeconds"],["swHotkeys","globalHotkeys"]]
      .forEach(([id, key]) => $(id).addEventListener("click", () => { queueSave({ [key]: !state.settings[key] }); applySettings(); }));

    $("chimeSelect").addEventListener("change", (e) => queueSave({ chime: e.target.value }));
    $("btnTestChime").addEventListener("click", () => window.FocusAudio.playChime(state.settings.chime, state.settings.chimeVolume));
    $("chimeVolRange").addEventListener("input", (e) => queueSave({ chimeVolume: Number(e.target.value) }));
    $("miniOpRange").addEventListener("input", (e) => { const v = Number(e.target.value); state.settings.miniOpacity = v; api()?.set_mini_opacity(v); });
    document.querySelectorAll("#cornerSeg button").forEach((b) => b.addEventListener("click", () => {
      queueSave({ miniCorner: b.dataset.corner }); api()?.snap_mini_corner(b.dataset.corner); applySettings();
    }));
    $("btnClearHistory").addEventListener("click", () => { state.history = []; api()?.clear_history(); renderHistory(); toast("History cleared"); });

    // Keyboard shortcuts
    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      if (e.code === "Space") { e.preventDefault(); state.mode === "stopwatch" ? toggleStopwatch() : state.mode === "pomodoro" && togglePomodoro(); }
      else if (e.key === "r" || e.key === "R") state.mode === "stopwatch" ? resetStopwatch() : state.mode === "pomodoro" && resetPomodoro();
      else if (e.key === "l" || e.key === "L") state.mode === "stopwatch" && addLap();
      else if (e.key === "m" || e.key === "M") toggleMini();
      else if (e.key === "f" || e.key === "F" || e.key === "F11") { e.preventDefault(); toggleFullscreen(); }
      else if (e.key === "s" || e.key === "S") openDrawer();
      else if (e.key === "t" || e.key === "T") cycleTheme();
      else if (e.key === "1") setMode("pomodoro");
      else if (e.key === "2") setMode("clock");
      else if (e.key === "3") setMode("stopwatch");
      else if (e.key === "Escape") {
        if (state.drawerOpen) closeDrawer();
        else if (state.musicExpanded) { state.musicPinned = false; el.btnPinMusic.classList.remove("pinned"); setMusicExpanded(false); }
        else if (state.isFullscreen) toggleFullscreen();
      }
    });
    window.addEventListener("resize", syncIndicators);
  }

  async function init() {
    buildDayDots();
    initCursorEffects();
    initHoverMusic();
    bindEvents();

    if (api()) {
      try {
        const data = await api().get_initial_state();
        if (data && data.settings) {
          state.settings = Object.assign(state.settings, data.settings);
          state.history = data.history || [];
          state.localTracks = data.localTracks || [];
          state.musicTab = state.settings.musicTab || "ambient";
          state.customWallpaperUrl = data.customWallpaperUrl || "";
        }
      } catch (_) {}
    }

    state.totalMs = phaseDurationMs(state.phase);
    state.remainingMs = state.totalMs;

    if (location.hash.length > 1) {
      const hp = new URLSearchParams(location.hash.slice(1));
      if (hp.get("theme") && THEMES.includes(hp.get("theme"))) state.settings.theme = hp.get("theme");
      if (hp.get("scene")) state.settings.scene = hp.get("scene");
      if (hp.get("font")) state.settings.fontStyle = hp.get("font");
      if (hp.get("settings")) openDrawer(hp.get("settings"));
      if (hp.get("music") === "open") setMusicExpanded(true);
    }

    applySettings();
    setMusicTab(state.musicTab);
    renderLocalTracks();
    renderHistory();
    setTimeout(syncIndicators, 120);
  }

  if (window.pywebview) init();
  else {
    window.addEventListener("pywebviewready", init, { once: true });
    setTimeout(() => { if (!window.pywebview) init(); }, 250);
  }
})();
