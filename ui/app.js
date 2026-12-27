/* FocusPane v2.1 — Apple StandBy × Nothing OS, 60fps Live Scenes & Opt-In Audio */
(function () {
  const THEMES = ["aura", "nothing", "rainy-window", "rainforest", "dark-samurai", "fuji-dusk", "cozy-library", "zen"];
  const OPACITY_STEPS = [1.0, 0.88, 0.72, 0.56];
  const FONT_CLASSES = ["auto", "dot", "seg", "bahnschrift", "geometric", "serif", "light", "rounded", "mono", "sans"];

  // Strictly opt-in theme → ambient sound mapping (only fires when user enables autoAudio!)
  const THEME_AUDIO_MAP = {
    "aura":         "deep-brown",
    "nothing":      "deep-brown",
    "rainy-window": "rainy-study",
    "rainforest":   "forest-calm",
    "dark-samurai": "night-drive",
    "fuji-dusk":    "forest-calm",
    "cozy-library": "cozy-fire",
    "zen":          "deep-brown",
    "custom":       "rainy-study",
  };
  const THEME_LABELS = {
    "aura": "Aura Gradients",
    "nothing": "Nothing OS",
    "rainy-window": "Rainy Window",
    "rainforest": "Rainforest",
    "dark-samurai": "Dark Samurai",
    "fuji-dusk": "Mt. Fuji Dusk",
    "cozy-library": "Cozy Library",
    "zen": "Zen Minimal",
    "custom": "Custom Image",
  };
  const SCENE_LABELS = {
    "aurora": "Midnight Aurora",
    "matcha": "Matcha Sage",
    "peach": "Peach Dusk",
    "nordic": "Nordic Mist",
    "velvet": "Violet Velvet",
    "zen-paper": "Paper Light",
    "zen-graphite": "Matte Graphite",
    "zen-oled": "Pure OLED",
  };
  const PRESET_LABELS = {
    "rainy-study": "Rainy Study",
    "night-drive": "Midnight Hum",
    "forest-calm": "Forest Calm",
    "cozy-fire": "Fireplace",
    "deep-brown": "Deep Brown",
    "silence": "Silence",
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
    idleTimer: null,

    settings: {
      theme: "aura",
      scene: "aurora",
      customWallpaper: "",
      customOverlay: "rain-glass",
      accent: "#ffffff",
      fontStyle: "auto",
      digitScale: 1.0,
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
      autoAudio: false, // STRICTLY OFF by default — opt-in only!
      overtime: true,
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
    pomoProgressFill: $("pomoProgressFill"),
    clockProgressFill: $("clockProgressFill"),
    swProgressFill: $("swProgressFill"),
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
    glyphProgress: $("glyphProgress"),
    glyphCode: $("glyphCode"),
    glyphState: $("glyphState"),
    glyphPct: $("glyphPct"),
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

  let toastTimer = null;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove("show"), 1900);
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
  function fmtSec(sec) { return !isFinite(sec) || sec < 0 ? "0:00" : `${Math.floor(sec / 60)}:${pad2(sec % 60)}`; }

  /* Apple StandBy Dual-Slot Odometer Digit Renderer (zero blur, buttery 60fps!) */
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
    sceneEngine.setTimerState({ progress, active });
  }

  // --- Opt-in Ambient Audio Presets ---
  function applyPreset(presetId, silentToast = false) {
    const applied = window.FocusAudio.applyPreset(presetId);
    if (!applied) return;
    state.activePreset = presetId === "silence" ? "" : presetId;
    state.ambientMuted = false;
    window.FocusAudio.setMuted(false);
    state.settings.ambient = applied;
    document.querySelectorAll("[data-amb]").forEach((inp) => { inp.value = applied[inp.dataset.amb] ?? 0; });
    document.querySelectorAll("[data-preset]").forEach((c) => c.classList.toggle("active", c.dataset.preset === presetId && presetId !== "silence"));
    queueSave({ ambient: applied });
    syncEqIndicator();
    updateSettingsPreview();
    if (!silentToast && presetId !== "silence") toast(`Audio · ${PRESET_LABELS[presetId] || presetId}`);
  }

  function maybeAutoAudio() {
    if (!state.settings.autoAudio) return; // Strictly opt-in!
    const preset = THEME_AUDIO_MAP[state.settings.theme] || "deep-brown";
    applyPreset(preset, true);
  }

  // --- Enhanced Cursor Micro-Animations ---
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
        const dx = (e.clientX - (r.left + r.width * 0.5)) * 0.28;
        const dy = (e.clientY - (r.top + r.height * 0.5)) * 0.28;
        btn.style.setProperty("--mag-x", `${Math.max(-11, Math.min(11, dx)).toFixed(1)}px`);
        btn.style.setProperty("--mag-y", `${Math.max(-7, Math.min(7, dy)).toFixed(1)}px`);
      }, { passive: true });
      btn.addEventListener("pointerleave", () => {
        btn.style.setProperty("--mag-x", "0px");
        btn.style.setProperty("--mag-y", "0px");
      });
    });
  }

  // --- Hover-Expand Sound Deck ---
  function setMusicExpanded(exp) {
    state.musicExpanded = !!exp;
    el.musicWrap.classList.toggle("expanded", state.musicExpanded);
    $("musicPopover").setAttribute("aria-hidden", state.musicExpanded ? "false" : "true");
    if (state.musicExpanded && state.musicTab === "system") refreshSMTC();
  }
  function initHoverMusic() {
    el.musicWrap.addEventListener("mouseenter", () => {
      clearTimeout(state.musicHoverOut);
      state.musicHoverIn = setTimeout(() => setMusicExpanded(true), 70);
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
    });
    el.musicPillBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.musicPinned = !state.musicPinned;
      el.btnPinMusic.classList.toggle("pinned", state.musicPinned);
      setMusicExpanded(state.musicPinned || !state.musicExpanded);
    });
  }

  // --- Spring Pill / Underline Indicators ---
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
    });
  }

  // --- Live Settings Preview ---
  function updateSettingsPreview() {
    const s = state.settings;
    const pv = $("smPreview"), tm = $("smpTime"), ln = $("smpLine");
    if (!pv || !tm || !ln) return;

    const bgMap = {
      aura: {
        aurora: "radial-gradient(circle at 22% 30%, #10b981, transparent 60%), radial-gradient(circle at 80% 72%, #4338ca, transparent 58%), #060d18",
        matcha: "radial-gradient(circle at 22% 30%, #6e946c, transparent 60%), radial-gradient(circle at 80% 72%, #9a9f7a, transparent 58%), #101712",
        peach:  "radial-gradient(circle at 22% 30%, #ea7458, transparent 60%), radial-gradient(circle at 80% 72%, #be5276, transparent 58%), #160d14",
        nordic: "radial-gradient(circle at 22% 30%, #6488a8, transparent 60%), radial-gradient(circle at 80% 72%, #3a526e, transparent 58%), #0d131a",
        velvet: "radial-gradient(circle at 22% 30%, #8b5cf6, transparent 60%), radial-gradient(circle at 80% 72%, #431a80, transparent 58%), #0c0816",
      }[s.scene] || "radial-gradient(circle at 22% 30%, #10b981, transparent 60%), radial-gradient(circle at 80% 72%, #4338ca, transparent 58%), #060d18",
      "nothing": "radial-gradient(circle, rgba(255,255,255,0.18) 1px, transparent 1.2px) 0 0/10px 10px, #050506",
      "rainy-window": "url('wallpapers/rainy-window.jpg') center/cover",
      "rainforest": "url('wallpapers/rainforest.jpg') center/cover",
      "dark-samurai": "url('wallpapers/dark-samurai.jpg') center/cover",
      "cozy-library": "url('wallpapers/cozy-library.jpg') center/cover",
      "fuji-dusk": "linear-gradient(180deg, #161d40, #a86b7a 72%, #262240 73%)",
      "zen": s.scene === "zen-paper" ? "#f2eee6" : s.scene === "zen-oled" ? "#000000" : "#181b21",
      "custom": state.customWallpaperUrl ? `url('${state.customWallpaperUrl}') center/cover` : "#0c0f16",
    };
    pv.style.background = bgMap[s.theme] || bgMap.aura;
    const isLight = s.theme === "zen" && s.scene === "zen-paper";
    tm.style.color = isLight ? "#1d1c1a" : "#ffffff";
    ln.style.background = s.theme === "nothing" ? "#d71921" : (isLight ? "#1d1c1a" : s.accent);

    const sub = (s.theme === "aura" || s.theme === "zen") && SCENE_LABELS[s.scene] ? ` · ${SCENE_LABELS[s.scene]}` : "";
    $("smpLabel").textContent = `${THEME_LABELS[s.theme] || s.theme}${sub}`;
    $("smpSub").textContent = `Open Zen Canvas · ${s.fontStyle.toUpperCase()} font`;
  }

  function setSettingsTab(tab) {
    state.settingsTab = tab;
    const titles = { appearance: "Themes", typography: "Typography", audio: "Audio & Chimes", timer: "Timer & Window", history: "Offline History" };
    $("smTitle").textContent = titles[tab] || "Settings";
    document.querySelectorAll(".sm-nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.stab === tab));
    document.querySelectorAll(".sm-pane").forEach((p) => p.classList.toggle("active", p.dataset.spane === tab));
    $("smPreviewWrap").style.display = (tab === "appearance" || tab === "typography") ? "flex" : "none";
    if (tab === "history") renderHistory();
    updateSettingsPreview();
  }

  function applySettings() {
    const s = state.settings;
    [...THEMES, "custom"].forEach((t) => el.body.classList.remove(`theme-${t}`));
    el.body.classList.add(`theme-${s.theme}`);

    ["aurora","matcha","peach","nordic","velvet","zen-paper","zen-graphite","zen-oled","custom"]
      .forEach((sc) => el.body.classList.remove(`scene-${sc}`));
    el.body.classList.add(`scene-${s.scene}`);

    FONT_CLASSES.forEach((f) => el.body.classList.remove(`font-${f}`));
    el.body.classList.add(`font-${s.fontStyle}`);

    ["full","reduced","still"].forEach((m) => el.body.classList.remove(`motion-${m}`));
    el.body.classList.add(`motion-${s.motion}`);

    el.body.classList.toggle("cursor-fx-on", !!s.cursorFx);
    el.body.classList.toggle("hover-reveal-on", !!s.hoverReveal);
    if (!s.hoverReveal) el.body.classList.remove("chrome-idle");

    const root = document.documentElement.style;
    root.setProperty("--accent", s.accent);
    root.setProperty("--digit-scale", String(s.digitScale || 1));

    sceneEngine.configure({
      theme: s.theme, scene: s.scene, motion: s.motion,
      cursorFx: !!s.cursorFx, accent: s.accent,
      customWallpaperUrl: state.customWallpaperUrl,
      customOverlay: s.customOverlay,
    });

    document.querySelectorAll(".theme-pro-card").forEach((b) => b.classList.toggle("active", b.dataset.theme === s.theme));
    document.querySelectorAll(".td-btn").forEach((b) => b.classList.toggle("active", b.dataset.qtheme === s.theme));
    document.querySelectorAll(".v-pill").forEach((b) => b.classList.toggle("active", b.dataset.scene === s.scene));
    document.querySelectorAll(".fp-card").forEach((b) => b.classList.toggle("active", b.dataset.font === s.fontStyle));
    document.querySelectorAll(".swatch").forEach((b) => b.classList.toggle("active", b.dataset.accent.toLowerCase() === s.accent.toLowerCase()));
    $("accentPicker").value = /^#[0-9a-f]{6}$/i.test(s.accent) ? s.accent : "#ffffff";

    $("auraPaletteBlock").hidden = s.theme !== "aura";
    $("zenSurfaceBlock").hidden = s.theme !== "zen";
    $("customOverlayRow").hidden = s.theme !== "custom";
    $("customOverlaySelect").value = s.customOverlay || "rain-glass";
    $("digitScaleRange").value = s.digitScale || 1;
    document.querySelectorAll("#motionSeg button").forEach((b) => b.classList.toggle("active", b.dataset.motion === s.motion));
    document.querySelectorAll("#cornerSeg button").forEach((b) => b.classList.toggle("active", b.dataset.corner === s.miniCorner));

    setSwitch("swCursorFx", s.cursorFx);
    setSwitch("swHoverReveal", s.hoverReveal);
    setSwitch("swAutoAudio", s.autoAudio);
    setSwitch("swOvertime", s.overtime);
    setSwitch("swAutoStart", s.autoStart);
    setSwitch("sw24h", s.clock24h);
    setSwitch("swSeconds", s.showSeconds);
    setSwitch("swHotkeys", s.globalHotkeys);
    $("inFocus").value = s.focusMin;
    $("inShort").value = s.shortBreakMin;
    $("inLong").value = s.longBreakMin;
    $("inRounds").value = s.roundsBeforeLong;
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
    el.pomoSubDock.querySelectorAll(".phase-btn").forEach((b) => b.classList.toggle("active", b.dataset.phase === phase));
    el.pomoExtendBtn.hidden = phase === "flow";
    el.pomoFlowBreakBtn.hidden = phase !== "flow";
    if (resetTimer) {
      state.running = false; state.overtime = false;
      state.elapsedMs = 0; state.sessionStartMs = null;
      state.totalMs = phaseDurationMs(phase); state.remainingMs = state.totalMs;
      el.body.classList.remove("timer-running", "is-overtime");
      el.pomoStartLabel.textContent = "Start";
    }
    syncIndicators(); renderPomodoro();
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
      text = `+${fmtMSFloor(state.elapsedMs)}`; progress = 1; badge = "Overtime";
    } else {
      text = fmtMS(state.remainingMs);
      progress = state.totalMs > 0 ? Math.max(0, Math.min(1, state.remainingMs / state.totalMs)) : 0;
      badge = state.running
        ? (state.phase === "focus" ? "Focusing" : state.phase === "short" ? "Short Break" : "Long Break")
        : (state.remainingMs < state.totalMs ? "Paused" : (state.phase === "focus" ? `Round ${state.round}` : state.phase === "short" ? "Recharge" : "Long Rest"));
    }
    const dir = (state.phase === "flow" || state.overtime) ? "up" : "down";
    setTimeNode(el.pomoTimeSans, el.pomoTimeDot, text, dir);
    el.pomoStatusBadge.textContent = badge;
    el.body.classList.toggle("is-overtime", state.overtime);
    el.pomoProgressFill.style.transform = `scaleX(${progress.toFixed(4)})`;
    if (state.mode === "pomodoro") {
      updateMiniView(text, progress, badge);
      syncGlyph(progress, badge, state.running);
    }
  }

  function togglePomodoro() {
    if (state.running) {
      state.running = false; el.body.classList.remove("timer-running");
      el.pomoStartLabel.textContent = "Resume";
      sceneEngine.pulse(0.6, false);
      if (state.overtime) { logCompletedSession(state.phase, (state.totalMs + state.elapsedMs) / 60000); state.overtime = false; state.elapsedMs = 0; }
    } else {
      state.running = true; state.lastTick = performance.now();
      if (!state.sessionStartMs) state.sessionStartMs = Date.now();
      el.body.classList.add("timer-running"); el.pomoStartLabel.textContent = "Pause";
      sceneEngine.pulse(1.0, state.settings.theme === "nothing");
    }
    renderPomodoro(); updateMiniView();
  }
  function resetPomodoro() {
    if (state.phase === "flow" && state.elapsedMs >= 60000) logCompletedSession("flow", state.elapsedMs / 60000);
    setPhase(state.phase, true);
  }
  function extendPomodoro(m = 5) {
    if (state.phase === "flow") return;
    const addMs = m * 60 * 1000;
    if (state.overtime) { state.overtime = false; state.elapsedMs = 0; state.remainingMs = addMs; state.totalMs = Math.max(state.totalMs, addMs); el.body.classList.remove("is-overtime"); }
    else { state.remainingMs += addMs; state.totalMs += addMs; }
    toast(`+${m}m added`); renderPomodoro();
  }
  function takeFlowBreak() {
    const mins = state.elapsedMs / 60000;
    if (mins >= 1) logCompletedSession("flow", mins);
    const bm = Math.max(1, Math.min(45, Math.round(mins / 5) || 5));
    state.running = false; state.phase = "short";
    el.pomoSubDock.querySelectorAll(".phase-btn").forEach((b) => b.classList.toggle("active", b.dataset.phase === "short"));
    el.pomoExtendBtn.hidden = false; el.pomoFlowBreakBtn.hidden = true;
    state.overtime = false; state.elapsedMs = 0; state.totalMs = bm * 60000; state.remainingMs = state.totalMs;
    el.body.classList.remove("timer-running", "is-overtime"); el.pomoStartLabel.textContent = "Start";
    syncIndicators(); toast(`Earned ${bm}m break`); renderPomodoro();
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
    setTimeNode(el.clockTimeSans, el.clockTimeDot, text, "up");
    el.clockAmpm.textContent = ampm; el.clockAmpm.style.display = ampm ? "inline" : "none";
    el.clockDate.textContent = now.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" }).toUpperCase();
    const pct = (now.getHours() * 60 + m) / 1440;
    el.clockProgressFill.style.transform = `scaleX(${pct.toFixed(4)})`;
    el.dayProgressLabel.textContent = `DAY ${Math.round(pct * 100)}%`;
    if (state.mode === "clock") {
      updateMiniView(`${pad2(h)}:${pad2(m)}`, pct, ampm || "CLOCK");
      syncGlyph(pct, ampm || "CLOCK", true);
    }
  }

  function toggleStopwatch() {
    if (state.swRunning) { state.swRunning = false; el.swStartLabel.textContent = "Resume"; el.body.classList.remove("timer-running"); sceneEngine.pulse(0.6); }
    else { state.swRunning = true; state.swLastTick = performance.now(); el.swStartLabel.textContent = "Pause"; el.body.classList.add("timer-running"); sceneEngine.pulse(1.0, state.settings.theme === "nothing"); }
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
    sceneEngine.pulse(0.55);
    const chip = document.createElement("span"); chip.className = "lap-chip";
    chip.innerHTML = `<b>#${state.laps.length}</b>${fmtMSFloor(state.swElapsedMs)}.${pad2(Math.floor((state.swElapsedMs % 1000) / 10))}`;
    el.lapsList.prepend(chip);
  }
  function renderStopwatch() {
    const text = fmtMSFloor(state.swElapsedMs);
    const pct = (state.swElapsedMs % 60000) / 60000;
    setTimeNode(el.swTimeSans, el.swTimeDot, text, "up");
    el.swMs.textContent = `.${pad2(Math.floor((state.swElapsedMs % 1000) / 10))}`;
    el.swProgressFill.style.transform = `scaleX(${pct.toFixed(4)})`;
    if (state.mode === "stopwatch") {
      updateMiniView(text, pct, state.swRunning ? "RUNNING" : "STOPWATCH");
      syncGlyph(pct, state.swRunning ? "RUNNING" : "STOPWATCH", state.swRunning);
    }
  }

  function updateMiniView(timeText, progress, label) {
    if (timeText !== undefined) el.miniTime.textContent = timeText;
    if (label !== undefined) el.miniLabel.textContent = label.toUpperCase();
    if (progress !== undefined) el.miniRingFill.style.strokeDashoffset = `${(100 * (1 - Math.max(0, Math.min(1, progress)))).toFixed(2)}`;
    el.miniPlayIcon.innerHTML = (state.mode === "stopwatch" ? state.swRunning : state.running) ? ICON_PAUSE : ICON_PLAY;
  }

  /* Smooth rAF-synced timer loop (60fps silk progress line & Glyph ring!) */
  let _lastTimerRaf = 0;
  function timerLoop(now) {
    requestAnimationFrame(timerLoop);
    if (document.hidden || state.settings.motion === "still" && (now - _lastTimerRaf) < 200) return;
    _lastTimerRaf = now;
    if (state.running) {
      const dt = Math.max(0, Math.min(now - state.lastTick, 250));
      state.lastTick = now;
      if (state.phase === "flow" || state.overtime) { state.elapsedMs += dt; renderPomodoro(); }
      else {
        state.remainingMs -= dt;
        if (state.remainingMs <= 0) { state.remainingMs = 0; sceneEngine.pulse(1.3, true); onPhaseComplete(); }
        else renderPomodoro();
      }
    }
    if (state.swRunning) {
      const dt = Math.max(0, Math.min(now - state.swLastTick, 250));
      state.swLastTick = now;
      state.swElapsedMs += dt; renderStopwatch();
    }
  }
  requestAnimationFrame(timerLoop);
  setInterval(renderClock, 500);

  // --- Music Deck Sync ---
  function syncEqIndicator() {
    const ambOn = window.FocusAudio.isAnyAmbientPlaying();
    const anyOn = ambOn || state.localPlaying || state.smtcPlaying;
    el.eqBars.classList.toggle("playing", anyOn);
    el.deckStatusDot.classList.toggle("on", anyOn);
    const barPlaying = state.musicTab === "local" ? state.localPlaying : state.musicTab === "system" ? state.smtcPlaying : ambOn;
    $("mbPlayIcon").innerHTML = barPlaying ? ICON_PAUSE : ICON_PLAY;
    $("mbMuteIcon").innerHTML = state.ambientMuted ? ICON_MUTE : ICON_VOL;
    $("mbMute").classList.toggle("muted", state.ambientMuted);
    let lbl = "Sound";
    if (state.localPlaying && state.localTracks[state.localIdx]) lbl = state.localTracks[state.localIdx].name;
    else if (state.smtcPlaying && $("sysTitle").textContent && $("sysTitle").textContent !== "No active media") lbl = $("sysTitle").textContent;
    else if (ambOn) lbl = PRESET_LABELS[state.activePreset] || "Ambient";
    el.musicPillLabel.textContent = lbl;
    el.deckHeading.textContent = anyOn ? lbl : "Sound Deck";
  }

  function setMusicTab(tab) {
    state.musicTab = tab;
    document.querySelectorAll(".m-tab").forEach((b) => b.classList.toggle("active", b.dataset.mtab === tab));
    document.querySelectorAll(".m-pane").forEach((p) => p.classList.toggle("active", p.dataset.mpane === tab));
    if (tab === "system") refreshSMTC();
    syncEqIndicator(); queueSave({ musicTab: tab });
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
        $("sysAlbum").textContent = ""; state.smtcPlaying = false;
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
    $("localNowTitle").textContent = state.localTracks[state.localIdx].name;
    renderLocalTracks();
  }
  function localNext() {
    if (!state.localTracks.length) return;
    if (state.localRepeat === "one") { el.localAudio.currentTime = 0; el.localAudio.play().catch(() => {}); return; }
    if (state.localShuffle) { playLocalIndex(Math.floor(Math.random() * state.localTracks.length)); return; }
    if (state.localIdx + 1 >= state.localTracks.length && state.localRepeat === "off") return;
    playLocalIndex(state.localIdx + 1);
  }

  function renderHistory() {
    const today = new Date().toISOString().slice(0, 10), list = state.history || [];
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
      return `<rect x="${x}" y="${y.toFixed(1)}" width="18" height="${h.toFixed(1)}" rx="6" fill="${d.mins > 0 ? "#ffffff" : "rgba(255,255,255,0.14)"}"/><text x="${x + 9}" y="70" text-anchor="middle" fill="rgba(255,255,255,0.5)" font-size="10" font-weight="600">${d.lbl}</text>`;
    }).join("");
    const hList = $("histList"); hList.innerHTML = "";
    list.slice(-12).reverse().forEach((e) => {
      const row = document.createElement("div"); row.className = "hist-item";
      row.innerHTML = `<span>${e.mode.toUpperCase()} · ${(e.ts || "").slice(11, 16)}</span><strong>${Math.round(e.minutes)}m</strong>`;
      hList.appendChild(row);
    });
  }

  // --- Hover-Reveal Chrome (Calm Zen Auto-Hide!) ---
  function wakeChrome() {
    el.body.classList.remove("chrome-idle");
    clearTimeout(state.idleTimer);
    if (state.settings.hoverReveal && !state.drawerOpen && !state.musicExpanded && !state.isMini) {
      state.idleTimer = setTimeout(() => el.body.classList.add("chrome-idle"), state.isFullscreen ? 2600 : 5200);
    }
  }
  ["pointermove","pointerdown","keydown"].forEach((ev) => window.addEventListener(ev, wakeChrome, { passive: true }));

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
      wakeChrome(); return;
    }
    state.isFullscreen = !!(await api().toggle_fullscreen()); wakeChrome(); syncIndicators();
  }
  function openDrawer(tab) {
    state.drawerOpen = true; el.body.classList.remove("chrome-idle");
    el.drawerBackdrop.hidden = false; el.drawer.classList.add("open"); el.drawer.setAttribute("aria-hidden", "false");
    setSettingsTab(tab || state.settingsTab);
  }
  function closeDrawer() {
    state.drawerOpen = false; el.drawer.classList.remove("open"); el.drawer.setAttribute("aria-hidden", "true");
    setTimeout(() => { if (!state.drawerOpen) el.drawerBackdrop.hidden = true; }, 220);
    wakeChrome();
  }
  function cycleTheme() {
    const next = THEMES[(THEMES.indexOf(state.settings.theme) + 1) % THEMES.length];
    queueSave({ theme: next });
    if (next === "aura" && !["aurora","matcha","peach","nordic","velvet"].includes(state.settings.scene)) queueSave({ scene: "aurora" });
    if (next === "zen" && !["zen-paper","zen-graphite","zen-oled"].includes(state.settings.scene)) queueSave({ scene: "zen-graphite" });
    applySettings(); maybeAutoAudio();
    toast(THEME_LABELS[next]);
  }

  window.__focusPaneHotkey = (action) => {
    if (action === "toggle") { if (state.mode === "stopwatch") toggleStopwatch(); else if (state.mode === "pomodoro") togglePomodoro(); }
    else if (action === "mini") toggleMini();
    else if (action === "fullscreen") toggleFullscreen();
  };

  function bindEvents() {
    el.modeDock.querySelectorAll(".dock-btn").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
    el.pomoSubDock.querySelectorAll(".phase-btn").forEach((b) => b.addEventListener("click", () => setPhase(b.dataset.phase, true)));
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

    // Quick bottom theme dots
    document.querySelectorAll(".td-btn").forEach((b) => b.addEventListener("click", () => {
      const t = b.dataset.qtheme;
      const patch = { theme: t };
      if (t === "aura" && !["aurora","matcha","peach","nordic","velvet"].includes(state.settings.scene)) patch.scene = "aurora";
      if (t === "zen" && !["zen-paper","zen-graphite","zen-oled"].includes(state.settings.scene)) patch.scene = "zen-graphite";
      queueSave(patch); applySettings(); maybeAutoAudio();
    }));

    // Mini window controls
    $("miniPlayBtn").addEventListener("click", () => {
      if (state.mode === "stopwatch") toggleStopwatch(); else if (state.mode === "pomodoro") togglePomodoro(); else setMode("pomodoro");
    });
    $("miniResetBtn").addEventListener("click", () => state.mode === "stopwatch" ? resetStopwatch() : resetPomodoro());
    $("miniExpandBtn").addEventListener("click", toggleMini);
    $("miniOpacityBtn").addEventListener("click", () => {
      const idx = OPACITY_STEPS.findIndex((v) => Math.abs(v - state.settings.miniOpacity) < 0.08);
      const next = OPACITY_STEPS[(idx + 1) % OPACITY_STEPS.length];
      state.settings.miniOpacity = next; $("miniOpRange").value = next; api()?.set_mini_opacity(next);
    });

    // Music bar
    $("mbPlay").addEventListener("click", () => {
      if (state.musicTab === "local") $("locPlay").click();
      else if (state.musicTab === "system") $("sysPlay").click();
      else {
        if (!window.FocusAudio.isAnyAmbientPlaying()) applyPreset(THEME_AUDIO_MAP[state.settings.theme] || "rainy-study");
        else { state.ambientMuted = !state.ambientMuted; window.FocusAudio.setMuted(state.ambientMuted); syncEqIndicator(); }
      }
    });
    $("mbPrev").addEventListener("click", () => state.musicTab === "local" ? $("locPrev").click() : $("sysPrev").click());
    $("mbNext").addEventListener("click", () => state.musicTab === "local" ? $("locNext").click() : $("sysNext").click());
    $("mbMute").addEventListener("click", () => {
      state.ambientMuted = !state.ambientMuted;
      window.FocusAudio.setMuted(state.ambientMuted); el.localAudio.muted = state.ambientMuted; syncEqIndicator();
    });
    document.querySelectorAll(".m-tab").forEach((b) => b.addEventListener("click", () => setMusicTab(b.dataset.mtab)));
    document.querySelectorAll("[data-preset]").forEach((btn) => btn.addEventListener("click", () => applyPreset(btn.dataset.preset, btn.dataset.preset === "silence")));
    document.querySelectorAll("[data-amb]").forEach((inp) => inp.addEventListener("input", () => {
      const k = inp.dataset.amb, v = Number(inp.value);
      state.settings.ambient[k] = v; window.FocusAudio.setLevel(k, v);
      state.activePreset = ""; syncEqIndicator(); queueSave({ ambient: { ...state.settings.ambient } });
    }));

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
        state.settings.localFolder = res.folder || ""; state.localTracks = res.tracks; state.localIdx = res.tracks.length ? 0 : -1;
        renderLocalTracks(); if (res.tracks.length) toast(`Loaded ${res.tracks.length} tracks`);
      }
    });
    $("localSearch").addEventListener("input", (e) => { state.localFilter = e.target.value; renderLocalTracks(); });
    $("locPlay").addEventListener("click", () => {
      if (!state.localTracks.length) { $("btnPickFolder").click(); return; }
      if (state.localIdx < 0) playLocalIndex(0); else if (el.localAudio.paused) el.localAudio.play().catch(() => {}); else el.localAudio.pause();
    });
    $("locNext").addEventListener("click", localNext);
    $("locPrev").addEventListener("click", () => playLocalIndex(state.localIdx - 1));
    $("locShuffle").addEventListener("click", (e) => { state.localShuffle = !state.localShuffle; e.currentTarget.classList.toggle("active", state.localShuffle); });
    $("locRepeat").addEventListener("click", (e) => {
      const order = ["off", "all", "one"];
      state.localRepeat = order[(order.indexOf(state.localRepeat) + 1) % order.length];
      e.currentTarget.classList.toggle("active", state.localRepeat !== "off"); toast(`Repeat: ${state.localRepeat}`);
    });
    $("localVol").addEventListener("input", (e) => { const v = Number(e.target.value); el.localAudio.volume = v; queueSave({ localVolume: v }); });
    $("localSeek").addEventListener("input", (e) => { if (el.localAudio.duration) el.localAudio.currentTime = (Number(e.target.value) / 100) * el.localAudio.duration; });
    el.localAudio.addEventListener("play", () => { state.localPlaying = true; $("locPlayIcon").innerHTML = ICON_PAUSE; syncEqIndicator(); });
    el.localAudio.addEventListener("pause", () => { state.localPlaying = false; $("locPlayIcon").innerHTML = ICON_PLAY; syncEqIndicator(); });
    el.localAudio.addEventListener("timeupdate", () => {
      $("locCurTime").textContent = fmtSec(el.localAudio.currentTime); $("locDurTime").textContent = fmtSec(el.localAudio.duration);
      if (el.localAudio.duration) $("localSeek").value = (el.localAudio.currentTime / el.localAudio.duration) * 100;
    });
    el.localAudio.addEventListener("ended", localNext);

    // Settings Controls
    document.querySelectorAll(".theme-pro-card").forEach((b) => b.addEventListener("click", () => {
      const t = b.dataset.theme;
      const patch = { theme: t };
      if (t === "aura" && !["aurora","matcha","peach","nordic","velvet"].includes(state.settings.scene)) patch.scene = "aurora";
      if (t === "zen" && !["zen-paper","zen-graphite","zen-oled"].includes(state.settings.scene)) patch.scene = "zen-graphite";
      queueSave(patch); applySettings(); maybeAutoAudio();
    }));
    document.querySelectorAll(".v-pill").forEach((b) => b.addEventListener("click", () => { queueSave({ scene: b.dataset.scene }); applySettings(); }));
    $("btnCustomWallpaper").addEventListener("click", async () => {
      if (!api()) return;
      const res = await api().pick_wallpaper();
      if (res && res.url) { state.customWallpaperUrl = res.url; queueSave({ theme: "custom", scene: "custom", customWallpaper: res.path }); applySettings(); maybeAutoAudio(); }
    });
    $("customOverlaySelect").addEventListener("change", (e) => { queueSave({ customOverlay: e.target.value }); applySettings(); });
    document.querySelectorAll(".fp-card").forEach((b) => b.addEventListener("click", () => { queueSave({ fontStyle: b.dataset.font }); applySettings(); }));
    $("digitScaleRange").addEventListener("input", (e) => { queueSave({ digitScale: Number(e.target.value) }); applySettings(); });
    document.querySelectorAll(".swatch").forEach((b) => b.addEventListener("click", () => { queueSave({ accent: b.dataset.accent }); applySettings(); }));
    $("accentPicker").addEventListener("input", (e) => { queueSave({ accent: e.target.value }); applySettings(); });
    document.querySelectorAll("#motionSeg button").forEach((b) => b.addEventListener("click", () => { queueSave({ motion: b.dataset.motion }); applySettings(); }));

    [["inFocus","focusMin",1,180],["inShort","shortBreakMin",1,60],["inLong","longBreakMin",1,90],["inRounds","roundsBeforeLong",2,12]]
      .forEach(([id, key, min, max]) => $(id).addEventListener("change", (e) => {
        const val = Math.max(min, Math.min(max, Math.round(Number(e.target.value) || min)));
        e.target.value = val; queueSave({ [key]: val });
        if (!state.running && state.mode === "pomodoro") setPhase(state.phase, true); renderRoundDots();
      }));

    [["swCursorFx","cursorFx"],["swHoverReveal","hoverReveal"],["swAutoAudio","autoAudio"],["swOvertime","overtime"],["swAutoStart","autoStart"],["sw24h","clock24h"],["swSeconds","showSeconds"],["swHotkeys","globalHotkeys"]]
      .forEach(([id, key]) => $(id).addEventListener("click", () => { queueSave({ [key]: !state.settings[key] }); applySettings(); }));

    $("chimeSelect").addEventListener("change", (e) => queueSave({ chime: e.target.value }));
    $("btnTestChime").addEventListener("click", () => window.FocusAudio.playChime(state.settings.chime, state.settings.chimeVolume));
    $("chimeVolRange").addEventListener("input", (e) => queueSave({ chimeVolume: Number(e.target.value) }));
    $("miniOpRange").addEventListener("input", (e) => { const v = Number(e.target.value); state.settings.miniOpacity = v; api()?.set_mini_opacity(v); });
    document.querySelectorAll("#cornerSeg button").forEach((b) => b.addEventListener("click", () => {
      queueSave({ miniCorner: b.dataset.corner }); api()?.snap_mini_corner(b.dataset.corner); applySettings();
    }));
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
        else if (state.musicExpanded) { state.musicPinned = false; el.btnPinMusic.classList.remove("pinned"); setMusicExpanded(false); }
        else if (state.isFullscreen) toggleFullscreen();
      }
    });
    window.addEventListener("resize", syncIndicators);
  }

  async function init() {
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

    // Migrate old removed car/v1 theme names cleanly to Aura
    if (!THEMES.includes(state.settings.theme) && state.settings.theme !== "custom") {
      state.settings.theme = "aura";
      state.settings.scene = "aurora";
    }

    state.totalMs = phaseDurationMs(state.phase);
    state.remainingMs = state.totalMs;

    if (location.hash.length > 1) {
      const hp = new URLSearchParams(location.hash.slice(1));
      if (hp.get("theme")) state.settings.theme = hp.get("theme");
      if (hp.get("scene")) state.settings.scene = hp.get("scene");
      if (hp.get("font")) state.settings.fontStyle = hp.get("font");
      if (hp.get("settings")) openDrawer(hp.get("settings"));
    }

    applySettings();
    setMusicTab(state.musicTab);
    renderLocalTracks();
    renderHistory();
    wakeChrome();
    setTimeout(syncIndicators, 120);
  }

  if (window.pywebview) init();
  else {
    window.addEventListener("pywebviewready", init, { once: true });
    setTimeout(() => { if (!window.pywebview) init(); }, 250);
  }
})();
