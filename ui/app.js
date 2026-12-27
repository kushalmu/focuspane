/* FocusPane — Drift-Free Timer Engine, Micro-Animations & Offline Controls */
(function () {
  const RING_CIRC = 2 * Math.PI * 160; // 1005.31
  const MINI_CIRC = 2 * Math.PI * 25;  // 157.08
  const THEMES = ["scenic", "nothing", "bokeh", "liquid"];
  const OPACITY_STEPS = [1.0, 0.88, 0.72, 0.56];

  const api = () => window.pywebview && window.pywebview.api;

  const state = {
    mode: "pomodoro",      // pomodoro | clock | stopwatch
    phase: "focus",        // focus | short | long | flow
    running: false,
    overtime: false,
    remainingMs: 25 * 60 * 1000,
    totalMs: 25 * 60 * 1000,
    elapsedMs: 0,          // used in Flow & Overtime
    lastTick: 0,
    round: 1,
    completedFocusCount: 0,
    sessionStartMs: null,

    swRunning: false,
    swElapsedMs: 0,
    swLastTick: 0,
    laps: [],

    isMini: false,
    isFullscreen: false,
    drawerOpen: false,
    musicOpen: false,
    musicTab: "ambient",
    localTracks: [],
    localIdx: -1,
    localShuffle: false,
    localPlaying: false,
    smtcPlaying: false,
    smtcTimer: null,
    fsIdleTimer: null,
    saveTimer: null,
    history: [],

    settings: {
      theme: "scenic",
      scene: "fog-drive",
      accent: "#ffffff",
      fontStyle: "auto",
      glassBlur: 18,
      glassOpacity: 0.16,
      motion: "full",
      clock24h: false,
      showSeconds: true,
      focusMin: 25,
      shortBreakMin: 5,
      longBreakMin: 15,
      roundsBeforeLong: 4,
      autoStart: false,
      overtime: true,
      flowMode: false,
      chime: "bowl",
      chimeVolume: 0.65,
      miniOpacity: 0.94,
      miniCorner: "bottom-right",
      globalHotkeys: true,
      musicTab: "ambient",
      localFolder: "",
      ambient: { rain: 0, forest: 0, brown: 0, thunder: 0, master: 0.6 },
    },
  };

  // --- DOM Helpers ---
  const $ = (id) => document.getElementById(id);
  const el = {
    body: document.body,
    canvas: $("bgCanvas"),
    modeDock: $("modeDock"),
    modeIndicator: $("modeIndicator"),
    pomoSubDock: $("pomoSubDock"),
    pomoSubIndicator: $("pomoSubIndicator"),
    pomoRingFill: $("pomoRingFill"),
    pomoRingDots: $("pomoRingDots"),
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
    musicPopover: $("musicPopover"),
    musicPillBtn: $("musicPillBtn"),
    musicPillLabel: $("musicPillLabel"),
    eqBars: $("eqBars"),
    drawer: $("drawer"),
    drawerBackdrop: $("drawerBackdrop"),
    toast: $("toast"),
    localAudio: $("localAudio"),
  };

  const sceneEngine = new window.SceneEngine(el.canvas);

  // Build radial dotted glyph ring for Nothing theme
  function buildRingDots() {
    const count = 60;
    const r = 160;
    let html = "";
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const x = 180 + Math.cos(ang) * r;
      const y = 180 + Math.sin(ang) * r;
      const big = i % 5 === 0 ? 2.8 : 1.7;
      html += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${big}" fill="rgba(255,255,255,0.22)" data-i="${i}" />`;
    }
    el.pomoRingDots.innerHTML = html;
  }

  function buildDayDots() {
    let html = "";
    for (let i = 0; i < 24; i++) html += `<span class="dp-dot"></span>`;
    el.dayProgressDots.innerHTML = html;
  }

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
    state.saveTimer = setTimeout(() => {
      api().save_settings(partial).catch(() => {});
    }, 180);
  }

  // --- Formatting ---
  function pad2(n) {
    return String(Math.floor(Math.abs(n))).padStart(2, "0");
  }
  function fmtMS(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const min = Math.floor((totalSec % 3600) / 60);
    const sec = totalSec % 60;
    if (hrs > 0) return `${hrs}:${pad2(min)}:${pad2(sec)}`;
    return `${pad2(min)}:${pad2(sec)}`;
  }
  function fmtMSFloor(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const min = Math.floor((totalSec % 3600) / 60);
    const sec = totalSec % 60;
    if (hrs > 0) return `${hrs}:${pad2(min)}:${pad2(sec)}`;
    return `${pad2(min)}:${pad2(sec)}`;
  }

  function setTimeNode(sansEl, dotEl, text) {
    if (sansEl.textContent !== text) sansEl.textContent = text;
    if (useDotFont()) window.DotMatrix.render(dotEl, text);
  }

  function useDotFont() {
    return state.settings.fontStyle === "dot" ||
      (state.settings.fontStyle === "auto" && state.settings.theme === "nothing");
  }

  // --- Spring Pill Indicators ---
  function moveIndicator(dock, indicator, activeBtn) {
    if (!dock || !indicator || !activeBtn) return;
    const dockRect = dock.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    if (btnRect.width === 0) return;
    const x = btnRect.left - dockRect.left - 4;
    indicator.style.width = `${btnRect.width}px`;
    indicator.style.transform = `translateX(${x}px)`;
  }

  function syncIndicators() {
    requestAnimationFrame(() => {
      const mBtn = el.modeDock.querySelector(".dock-btn.active");
      moveIndicator(el.modeDock, el.modeIndicator, mBtn);
      const sBtn = el.pomoSubDock.querySelector(".sub-btn.active");
      moveIndicator(el.pomoSubDock, el.pomoSubIndicator, sBtn);
    });
  }

  // --- Theme & Visual Application ---
  function applySettings() {
    const s = state.settings;
    THEMES.forEach((t) => el.body.classList.remove(`theme-${t}`));
    el.body.classList.add(`theme-${s.theme}`);

    ["fog-drive", "rainforest", "ocean", "dusk"].forEach((sc) => el.body.classList.remove(`scene-${sc}`));
    el.body.classList.add(`scene-${s.scene}`);

    ["auto", "dot", "sans", "mono"].forEach((f) => el.body.classList.remove(`font-${f}`));
    el.body.classList.add(`font-${s.fontStyle}`);

    ["full", "reduced", "still"].forEach((m) => el.body.classList.remove(`motion-${m}`));
    el.body.classList.add(`motion-${s.motion}`);

    const root = document.documentElement.style;
    root.setProperty("--accent", s.accent);
    root.setProperty("--glass-blur", `${s.glassBlur}px`);
    root.setProperty("--glass-bg", `rgba(255,255,255,${s.glassOpacity})`);

    sceneEngine.configure({
      mode: s.theme,
      scene: s.scene,
      motion: s.motion,
      accent: s.accent,
    });

    // Update UI selection states inside drawer & bottom bar
    document.querySelectorAll(".theme-card").forEach((b) =>
      b.classList.toggle("active", b.dataset.theme === s.theme));
    document.querySelectorAll(".sc-card, .scene-chip").forEach((b) =>
      b.classList.toggle("active", b.dataset.scene === s.scene));
    document.querySelectorAll(".swatch").forEach((b) =>
      b.classList.toggle("active", b.dataset.accent.toLowerCase() === s.accent.toLowerCase()));
    $("accentPicker").value = /^#[0-9a-f]{6}$/i.test(s.accent) ? s.accent : "#ffffff";

    document.querySelectorAll("#fontSeg button").forEach((b) =>
      b.classList.toggle("active", b.dataset.font === s.fontStyle));
    document.querySelectorAll("#motionSeg button").forEach((b) =>
      b.classList.toggle("active", b.dataset.motion === s.motion));
    document.querySelectorAll("#cornerSeg button").forEach((b) =>
      b.classList.toggle("active", b.dataset.corner === s.miniCorner));

    $("glassBlurRange").value = s.glassBlur;
    $("glassOpacityRange").value = s.glassOpacity;
    $("inFocus").value = s.focusMin;
    $("inShort").value = s.shortBreakMin;
    $("inLong").value = s.longBreakMin;
    $("inRounds").value = s.roundsBeforeLong;
    setSwitch("swOvertime", s.overtime);
    setSwitch("swAutoStart", s.autoStart);
    setSwitch("sw24h", s.clock24h);
    setSwitch("swSeconds", s.showSeconds);
    setSwitch("swHotkeys", s.globalHotkeys);
    $("chimeSelect").value = s.chime;
    $("chimeVolRange").value = s.chimeVolume;
    $("miniOpRange").value = s.miniOpacity;
    $("drawerSceneSection").style.display = s.theme === "scenic" ? "flex" : "none";

    // Ambient sliders
    document.querySelectorAll("[data-amb]").forEach((inp) => {
      const k = inp.dataset.amb;
      inp.value = s.ambient && typeof s.ambient[k] === "number" ? s.ambient[k] : (k === "master" ? 0.6 : 0);
    });

    renderRoundDots();
    renderPomodoro();
    renderClock();
    renderStopwatch();
    syncIndicators();
  }

  function setSwitch(id, on) {
    const sw = $(id);
    if (!sw) return;
    sw.classList.toggle("on", !!on);
    sw.setAttribute("aria-checked", on ? "true" : "false");
  }

  // --- Mode & Phase Logic ---
  function setMode(mode) {
    state.mode = mode;
    el.body.dataset.mode = mode;
    el.modeDock.querySelectorAll(".dock-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.mode === mode));
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    $(mode === "pomodoro" ? "viewPomodoro" : mode === "clock" ? "viewClock" : "viewStopwatch")
      .classList.add("active");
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
    el.pomoSubDock.querySelectorAll(".sub-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.phase === phase));
    el.pomoExtendBtn.hidden = phase === "flow";
    el.pomoFlowBreakBtn.hidden = phase !== "flow";

    if (resetTimer) {
      state.running = false;
      state.overtime = false;
      state.elapsedMs = 0;
      state.sessionStartMs = null;
      state.totalMs = phaseDurationMs(phase);
      state.remainingMs = state.totalMs;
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
    let text = "";
    let progress = 1;
    let badge = "Ready";

    if (state.phase === "flow") {
      text = fmtMSFloor(state.elapsedMs);
      progress = ((state.elapsedMs % 60000) / 60000);
      badge = state.running ? "In Flow" : state.elapsedMs > 0 ? "Flow Paused" : "Flowmodoro";
    } else if (state.overtime) {
      text = `+${fmtMSFloor(state.elapsedMs)}`;
      progress = 1;
      badge = "Overtime";
    } else {
      text = fmtMS(state.remainingMs);
      progress = state.totalMs > 0 ? Math.max(0, Math.min(1, state.remainingMs / state.totalMs)) : 0;
      if (state.running) {
        badge = state.phase === "focus" ? "Focusing" : state.phase === "short" ? "Short Break" : "Long Break";
      } else if (state.remainingMs < state.totalMs) {
        badge = "Paused";
      } else {
        badge = state.phase === "focus" ? `Round ${state.round}` : state.phase === "short" ? "Recharge" : "Long Rest";
      }
    }

    setTimeNode(el.pomoTimeSans, el.pomoTimeDot, text);
    el.pomoStatusBadge.textContent = badge;
    el.body.classList.toggle("is-overtime", state.overtime);

    // SVG ring update
    const dashOffset = RING_CIRC * (1 - progress);
    el.pomoRingFill.style.strokeDashoffset = `${dashOffset.toFixed(2)}`;

    // Update Nothing dotted ring highlights
    const activeDots = Math.round(progress * 60);
    const circles = el.pomoRingDots.children;
    for (let i = 0; i < circles.length; i++) {
      circles[i].setAttribute("fill", i < activeDots ? "#ffffff" : "rgba(255,255,255,0.16)");
    }

    if (state.mode === "pomodoro") updateMiniView(text, progress, badge);
  }

  function togglePomodoro() {
    if (state.running) {
      // Pausing
      state.running = false;
      el.body.classList.remove("timer-running");
      el.pomoStartLabel.textContent = "Resume";
      if (state.overtime) {
        logCompletedSession(state.phase, (state.totalMs + state.elapsedMs) / 60000);
        state.overtime = false;
        state.elapsedMs = 0;
      }
    } else {
      state.running = true;
      state.lastTick = performance.now();
      if (!state.sessionStartMs) state.sessionStartMs = Date.now();
      el.body.classList.add("timer-running");
      el.pomoStartLabel.textContent = "Pause";
    }
    renderPomodoro();
    updateMiniView();
  }

  function resetPomodoro() {
    if (state.phase === "flow" && state.elapsedMs >= 60000) {
      logCompletedSession("flow", state.elapsedMs / 60000);
    }
    setPhase(state.phase, true);
  }

  function extendPomodoro(minutes = 5) {
    if (state.phase === "flow") return;
    const addMs = minutes * 60 * 1000;
    if (state.overtime) {
      state.overtime = false;
      state.elapsedMs = 0;
      state.remainingMs = addMs;
      state.totalMs = Math.max(state.totalMs, addMs);
      el.body.classList.remove("is-overtime");
    } else {
      state.remainingMs += addMs;
      state.totalMs += addMs;
    }
    toast(`+${minutes} min added`);
    renderPomodoro();
  }

  function takeFlowBreak() {
    const mins = state.elapsedMs / 60000;
    if (mins >= 1) logCompletedSession("flow", mins);
    const breakMin = Math.max(1, Math.min(45, Math.round(mins / 5) || 5));
    state.running = false;
    state.phase = "short";
    el.pomoSubDock.querySelectorAll(".sub-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.phase === "short"));
    el.pomoExtendBtn.hidden = false;
    el.pomoFlowBreakBtn.hidden = true;
    state.overtime = false;
    state.elapsedMs = 0;
    state.totalMs = breakMin * 60 * 1000;
    state.remainingMs = state.totalMs;
    el.body.classList.remove("timer-running", "is-overtime");
    el.pomoStartLabel.textContent = "Start";
    syncIndicators();
    toast(`Earned ${breakMin}m Flow break`);
    renderPomodoro();
    if (state.settings.autoStart) togglePomodoro();
  }

  function onPhaseComplete() {
    window.FocusAudio.playChime(state.settings.chime, state.settings.chimeVolume);
    el.timerFrame.classList.remove("timer-complete-pulse");
    void el.timerFrame.offsetWidth;
    el.timerFrame.classList.add("timer-complete-pulse");

    if (state.phase === "focus") {
      state.completedFocusCount += 1;
      logCompletedSession("pomodoro", state.totalMs / 60000);
      if (state.settings.overtime && !state.settings.autoStart) {
        state.overtime = true;
        state.elapsedMs = 0;
        el.pomoStartLabel.textContent = "End";
        toast("Focus complete — counting overtime");
        renderPomodoro();
        return;
      }
      // Advance round -> short or long break
      const nextIsLong = state.round >= state.settings.roundsBeforeLong;
      state.round = nextIsLong ? 1 : state.round + 1;
      renderRoundDots();
      setPhase(nextIsLong ? "long" : "short", true);
      toast(nextIsLong ? "Long break earned" : "Short break time");
      if (state.settings.autoStart) togglePomodoro();
    } else {
      setPhase("focus", true);
      toast("Ready to focus");
      if (state.settings.autoStart) togglePomodoro();
    }
  }

  function logCompletedSession(mode, minutes) {
    if (minutes < 0.5) return;
    const entry = { mode, minutes: Math.round(minutes * 10) / 10, completed: true };
    if (api()) {
      api().log_session(entry).then((list) => {
        state.history = list || [];
        renderHistory();
      }).catch(() => {});
    } else {
      state.history.push({
        id: Date.now(),
        ts: new Date().toISOString(),
        date: new Date().toISOString().slice(0, 10),
        ...entry,
      });
      renderHistory();
    }
  }

  // --- Clock ---
  function renderClock() {
    const now = new Date();
    let h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    let ampm = "";
    if (!state.settings.clock24h) {
      ampm = h >= 12 ? "PM" : "AM";
      h = h % 12 || 12;
    }
    const text = state.settings.showSeconds
      ? `${pad2(h)}:${pad2(m)}:${pad2(s)}`
      : `${pad2(h)}:${pad2(m)}`;
    setTimeNode(el.clockTimeSans, el.clockTimeDot, text);
    el.clockAmpm.textContent = ampm;
    el.clockAmpm.style.display = ampm ? "inline" : "none";

    const dayStr = now.toLocaleDateString(undefined, {
      weekday: "long", month: "short", day: "numeric",
    }).toUpperCase();
    el.clockDate.textContent = dayStr;

    const pct = (now.getHours() * 60 + m) / 1440;
    const litCount = Math.round(pct * 24);
    const dots = el.dayProgressDots.children;
    for (let i = 0; i < dots.length; i++) dots[i].classList.toggle("lit", i < litCount);
    el.dayProgressLabel.textContent = `DAY ${Math.round(pct * 100)}%`;

    if (state.mode === "clock") updateMiniView(`${pad2(h)}:${pad2(m)}`, pct, ampm || "CLOCK");
  }

  // --- Stopwatch ---
  function toggleStopwatch() {
    if (state.swRunning) {
      state.swRunning = false;
      el.swStartLabel.textContent = "Resume";
      el.body.classList.remove("timer-running");
    } else {
      state.swRunning = true;
      state.swLastTick = performance.now();
      el.swStartLabel.textContent = "Pause";
      el.body.classList.add("timer-running");
    }
    updateMiniView();
  }

  function resetStopwatch() {
    state.swRunning = false;
    state.swElapsedMs = 0;
    state.laps = [];
    el.swStartLabel.textContent = "Start";
    el.lapsList.innerHTML = "";
    el.body.classList.remove("timer-running");
    renderStopwatch();
  }

  function addLap() {
    if (state.swElapsedMs < 50) return;
    state.laps.unshift(state.swElapsedMs);
    const idx = state.laps.length;
    const chip = document.createElement("span");
    chip.className = "lap-chip";
    chip.innerHTML = `<b>#${idx}</b>${fmtMSFloor(state.swElapsedMs)}.${pad2(Math.floor((state.swElapsedMs % 1000) / 10))}`;
    el.lapsList.prepend(chip);
  }

  function renderStopwatch() {
    const text = fmtMSFloor(state.swElapsedMs);
    const cs = pad2(Math.floor((state.swElapsedMs % 1000) / 10));
    setTimeNode(el.swTimeSans, el.swTimeDot, text);
    el.swMs.textContent = `.${cs}`;
    if (state.mode === "stopwatch") {
      updateMiniView(text, (state.swElapsedMs % 60000) / 60000, state.swRunning ? "RUNNING" : "STOPWATCH");
    }
  }

  // --- Mini Window Sync ---
  function updateMiniView(timeText, progress, label) {
    if (timeText !== undefined) el.miniTime.textContent = timeText;
    if (label !== undefined) el.miniLabel.textContent = label.toUpperCase();
    if (progress !== undefined) {
      el.miniRingFill.style.strokeDashoffset = `${(MINI_CIRC * (1 - Math.max(0, Math.min(1, progress)))).toFixed(2)}`;
    }
    const isPlaying = state.mode === "stopwatch" ? state.swRunning : state.running;
    el.miniPlayIcon.innerHTML = isPlaying
      ? '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>'
      : '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/>';
  }

  // --- Unified Drift-Free Clock Loop ---
  function tick() {
    const now = performance.now();
    if (state.running) {
      const dt = now - state.lastTick;
      state.lastTick = now;
      if (state.phase === "flow" || state.overtime) {
        state.elapsedMs += dt;
        renderPomodoro();
      } else {
        state.remainingMs -= dt;
        if (state.remainingMs <= 0) {
          state.remainingMs = 0;
          onPhaseComplete();
        } else {
          renderPomodoro();
        }
      }
    }
    if (state.swRunning) {
      const dt = now - state.swLastTick;
      state.swLastTick = now;
      state.swElapsedMs += dt;
      renderStopwatch();
    }
  }

  setInterval(tick, 100);
  setInterval(renderClock, 500);

  // --- Music Control: Ambient + SMTC + Local ---
  function syncEqIndicator() {
    const active = window.FocusAudio.isAnyAmbientPlaying() || state.localPlaying || state.smtcPlaying;
    el.eqBars.classList.toggle("playing", active);
    if (state.localPlaying && state.localTracks[state.localIdx]) {
      el.musicPillLabel.textContent = state.localTracks[state.localIdx].name;
    } else if (state.smtcPlaying && $("sysTitle").textContent && $("sysTitle").textContent !== "No active media") {
      el.musicPillLabel.textContent = $("sysTitle").textContent;
    } else if (window.FocusAudio.isAnyAmbientPlaying()) {
      el.musicPillLabel.textContent = "Ambient";
    } else {
      el.musicPillLabel.textContent = "Sound";
    }
  }

  function setMusicTab(tab) {
    state.musicTab = tab;
    document.querySelectorAll(".m-tab").forEach((b) =>
      b.classList.toggle("active", b.dataset.mtab === tab));
    document.querySelectorAll(".m-pane").forEach((p) =>
      p.classList.toggle("active", p.dataset.mpane === tab));
    if (tab === "system" && state.musicOpen) refreshSMTC();
    queueSave({ musicTab: tab });
  }

  async function refreshSMTC() {
    if (!api()) return;
    try {
      const st = await api().media_status();
      if (st && st.hasSession) {
        $("sysTitle").textContent = st.title || "Untitled Track";
        $("sysArtist").textContent = [st.artist, st.app].filter(Boolean).join(" · ") || "Active Media";
        state.smtcPlaying = !!st.playing;
      } else {
        $("sysTitle").textContent = "No active media";
        $("sysArtist").textContent = st && !st.available ? "Windows SMTC unavailable" : "Play Spotify, browser, or any app";
        state.smtcPlaying = false;
      }
      $("sysPlayIcon").innerHTML = state.smtcPlaying
        ? '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>'
        : '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/>';
      syncEqIndicator();
    } catch (_) {}
  }

  function renderLocalTracks() {
    const list = $("localList");
    list.innerHTML = "";
    state.localTracks.forEach((tr, i) => {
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
    el.localAudio.src = tr.url;
    el.localAudio.play().catch(() => {});
    $("localNowTitle").textContent = tr.name;
    renderLocalTracks();
  }

  // --- History Rendering ---
  function renderHistory() {
    const today = new Date().toISOString().slice(0, 10);
    const list = state.history || [];
    const todayItems = list.filter((e) => e.date === today);
    const todayMin = todayItems.reduce((acc, e) => acc + Number(e.minutes || 0), 0);
    $("statTodayCount").textContent = String(todayItems.length);
    $("statTodayMin").textContent = `${Math.round(todayMin)}m`;

    // 7-day bar chart SVG
    const days = [];
    for (let d = 6; d >= 0; d--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - d);
      const key = dt.toISOString().slice(0, 10);
      const lbl = dt.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 1);
      const mins = list.filter((e) => e.date === key).reduce((a, e) => a + Number(e.minutes || 0), 0);
      days.push({ lbl, mins });
    }
    const maxM = Math.max(30, ...days.map((d) => d.mins));
    let svg = "";
    days.forEach((d, i) => {
      const x = 14 + i * 38;
      const h = Math.max(4, (d.mins / maxM) * 46);
      const y = 54 - h;
      const fill = d.mins > 0 ? "var(--accent)" : "rgba(255,255,255,0.14)";
      svg += `<rect x="${x}" y="${y.toFixed(1)}" width="18" height="${h.toFixed(1)}" rx="6" fill="${fill}" opacity="${d.mins > 0 ? 0.92 : 1}"/>`;
      svg += `<text x="${x + 9}" y="70" text-anchor="middle" fill="rgba(255,255,255,0.5)" font-size="10" font-weight="600">${d.lbl}</text>`;
    });
    $("histChart").innerHTML = svg;

    // Recent sessions
    const hList = $("histList");
    hList.innerHTML = "";
    list.slice(-10).reverse().forEach((e) => {
      const row = document.createElement("div");
      row.className = "hist-item";
      const time = (e.ts || "").slice(11, 16) || "";
      row.innerHTML = `<span>${e.mode.toUpperCase()} · ${time}</span><strong>${Math.round(e.minutes)}m</strong>`;
      hList.appendChild(row);
    });
  }

  // --- Full-Screen Idle Auto-Hide ---
  function wakeUI() {
    el.body.classList.remove("fs-idle");
    clearTimeout(state.fsIdleTimer);
    if (state.isFullscreen && !state.drawerOpen && !state.musicOpen) {
      state.fsIdleTimer = setTimeout(() => el.body.classList.add("fs-idle"), 2800);
    }
  }
  ["pointermove", "pointerdown", "keydown"].forEach((ev) =>
    window.addEventListener(ev, wakeUI, { passive: true }));

  // --- Window Actions ---
  async function toggleMini() {
    if (!api()) {
      state.isMini = !state.isMini;
      el.body.classList.toggle("mini-mode", state.isMini);
      updateMiniView();
      return;
    }
    const res = await api().toggle_mini_mode();
    state.isMini = !!res.isMini;
    state.isFullscreen = !!res.isFullscreen;
    el.body.classList.toggle("mini-mode", state.isMini);
    if (state.isMini) closeDrawer();
    updateMiniView();
    if (!state.isMini) syncIndicators();
  }

  async function toggleFullscreen() {
    if (!api()) {
      state.isFullscreen = !state.isFullscreen;
      if (state.isFullscreen) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
      wakeUI();
      return;
    }
    const fs = await api().toggle_fullscreen();
    state.isFullscreen = !!fs;
    wakeUI();
    syncIndicators();
  }

  function openDrawer() {
    state.drawerOpen = true;
    el.drawerBackdrop.hidden = false;
    el.drawer.classList.add("open");
    el.drawer.setAttribute("aria-hidden", "false");
    renderHistory();
  }

  function closeDrawer() {
    state.drawerOpen = false;
    el.drawer.classList.remove("open");
    el.drawer.setAttribute("aria-hidden", "true");
    setTimeout(() => { if (!state.drawerOpen) el.drawerBackdrop.hidden = true; }, 220);
  }

  function cycleTheme() {
    const idx = THEMES.indexOf(state.settings.theme);
    const next = THEMES[(idx + 1) % THEMES.length];
    queueSave({ theme: next });
    applySettings();
    toast(`Theme: ${next.charAt(0).toUpperCase() + next.slice(1)}`);
  }

  // --- Global Hotkey Bridge (called from Python RegisterHotKey) ---
  window.__focusPaneHotkey = function (action) {
    if (action === "toggle") {
      if (state.mode === "stopwatch") toggleStopwatch();
      else if (state.mode === "pomodoro") togglePomodoro();
    } else if (action === "mini") {
      toggleMini();
    } else if (action === "fullscreen") {
      toggleFullscreen();
    }
  };

  // --- Event Binding ---
  function bindEvents() {
    el.modeDock.querySelectorAll(".dock-btn").forEach((b) =>
      b.addEventListener("click", () => setMode(b.dataset.mode)));

    el.pomoSubDock.querySelectorAll(".sub-btn").forEach((b) =>
      b.addEventListener("click", () => setPhase(b.dataset.phase, true)));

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
    $("btnSettings").addEventListener("click", openDrawer);
    $("btnCloseDrawer").addEventListener("click", closeDrawer);
    el.drawerBackdrop.addEventListener("click", closeDrawer);
    $("btnWinMin").addEventListener("click", () => api()?.minimize_window());
    $("btnWinClose").addEventListener("click", () => api()?.close_app());

    // Mini window controls
    $("miniPlayBtn").addEventListener("click", () => {
      if (state.mode === "stopwatch") toggleStopwatch();
      else if (state.mode === "pomodoro") togglePomodoro();
      else setMode("pomodoro");
    });
    $("miniResetBtn").addEventListener("click", () => {
      if (state.mode === "stopwatch") resetStopwatch();
      else resetPomodoro();
    });
    $("miniExpandBtn").addEventListener("click", toggleMini);
    $("miniOpacityBtn").addEventListener("click", () => {
      const cur = state.settings.miniOpacity;
      const idx = OPACITY_STEPS.findIndex((v) => Math.abs(v - cur) < 0.08);
      const next = OPACITY_STEPS[(idx + 1) % OPACITY_STEPS.length];
      state.settings.miniOpacity = next;
      $("miniOpRange").value = next;
      api()?.set_mini_opacity(next);
    });

    // Music popover
    el.musicPillBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.musicOpen = !state.musicOpen;
      el.musicPopover.hidden = !state.musicOpen;
      if (state.musicOpen && state.musicTab === "system") refreshSMTC();
    });
    document.addEventListener("click", (e) => {
      if (state.musicOpen && !e.target.closest(".music-wrap")) {
        state.musicOpen = false;
        el.musicPopover.hidden = true;
      }
    });
    document.querySelectorAll(".m-tab").forEach((b) =>
      b.addEventListener("click", () => setMusicTab(b.dataset.mtab)));

    // Ambient sliders
    document.querySelectorAll("[data-amb]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const k = inp.dataset.amb;
        const v = Number(inp.value);
        state.settings.ambient[k] = v;
        window.FocusAudio.setLevel(k, v);
        syncEqIndicator();
        queueSave({ ambient: { ...state.settings.ambient } });
      });
    });

    // SMTC controls
    $("sysPlay").addEventListener("click", () => api()?.media_control("toggle").then(() => refreshSMTC()));
    $("sysNext").addEventListener("click", () => api()?.media_control("next").then(() => refreshSMTC()));
    $("sysPrev").addEventListener("click", () => api()?.media_control("prev").then(() => refreshSMTC()));

    // Smart SMTC polling only when needed
    state.smtcTimer = setInterval(() => {
      if (!document.hidden && !state.isMini && (state.musicOpen || state.smtcPlaying)) {
        refreshSMTC();
      }
    }, 2800);

    // Local audio folder player
    $("btnPickFolder").addEventListener("click", async () => {
      if (!api()) return;
      const res = await api().pick_music_folder();
      if (res && res.tracks) {
        state.settings.localFolder = res.folder || "";
        state.localTracks = res.tracks;
        state.localIdx = res.tracks.length ? 0 : -1;
        renderLocalTracks();
        if (res.tracks.length) toast(`Loaded ${res.tracks.length} tracks`);
      }
    });
    $("locPlay").addEventListener("click", () => {
      if (!state.localTracks.length) {
        $("btnPickFolder").click();
        return;
      }
      if (state.localIdx < 0) playLocalIndex(0);
      else if (el.localAudio.paused) el.localAudio.play().catch(() => {});
      else el.localAudio.pause();
    });
    $("locNext").addEventListener("click", () => {
      if (!state.localTracks.length) return;
      const next = state.localShuffle
        ? Math.floor(Math.random() * state.localTracks.length)
        : state.localIdx + 1;
      playLocalIndex(next);
    });
    $("locPrev").addEventListener("click", () => playLocalIndex(state.localIdx - 1));
    $("locShuffle").addEventListener("click", (e) => {
      state.localShuffle = !state.localShuffle;
      e.currentTarget.classList.toggle("active", state.localShuffle);
    });
    $("localSeek").addEventListener("input", (e) => {
      if (el.localAudio.duration) {
        el.localAudio.currentTime = (Number(e.target.value) / 100) * el.localAudio.duration;
      }
    });
    el.localAudio.addEventListener("play", () => {
      state.localPlaying = true;
      $("locPlayIcon").innerHTML = '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>';
      syncEqIndicator();
    });
    el.localAudio.addEventListener("pause", () => {
      state.localPlaying = false;
      $("locPlayIcon").innerHTML = '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/>';
      syncEqIndicator();
    });
    el.localAudio.addEventListener("timeupdate", () => {
      if (el.localAudio.duration) {
        $("localSeek").value = (el.localAudio.currentTime / el.localAudio.duration) * 100;
      }
    });
    el.localAudio.addEventListener("ended", () => $("locNext").click());

    // Drawer Customization
    document.querySelectorAll(".theme-card").forEach((b) =>
      b.addEventListener("click", () => {
        queueSave({ theme: b.dataset.theme });
        applySettings();
      }));
    document.querySelectorAll(".sc-card, .scene-chip").forEach((b) =>
      b.addEventListener("click", () => {
        queueSave({ scene: b.dataset.scene });
        applySettings();
      }));
    document.querySelectorAll(".swatch").forEach((b) =>
      b.addEventListener("click", () => {
        queueSave({ accent: b.dataset.accent });
        applySettings();
      }));
    $("accentPicker").addEventListener("input", (e) => {
      queueSave({ accent: e.target.value });
      applySettings();
    });
    document.querySelectorAll("#fontSeg button").forEach((b) =>
      b.addEventListener("click", () => {
        queueSave({ fontStyle: b.dataset.font });
        applySettings();
      }));
    document.querySelectorAll("#motionSeg button").forEach((b) =>
      b.addEventListener("click", () => {
        queueSave({ motion: b.dataset.motion });
        applySettings();
      }));
    $("glassBlurRange").addEventListener("input", (e) => {
      queueSave({ glassBlur: Number(e.target.value) });
      applySettings();
    });
    $("glassOpacityRange").addEventListener("input", (e) => {
      queueSave({ glassOpacity: Number(e.target.value) });
      applySettings();
    });

    // Durations
    [
      ["inFocus", "focusMin", 1, 180],
      ["inShort", "shortBreakMin", 1, 60],
      ["inLong", "longBreakMin", 1, 90],
      ["inRounds", "roundsBeforeLong", 2, 12],
    ].forEach(([id, key, min, max]) => {
      $(id).addEventListener("change", (e) => {
        const val = Math.max(min, Math.min(max, Math.round(Number(e.target.value) || min)));
        e.target.value = val;
        queueSave({ [key]: val });
        if (!state.running && state.mode === "pomodoro") setPhase(state.phase, true);
        renderRoundDots();
      });
    });

    // Switches
    [
      ["swOvertime", "overtime"],
      ["swAutoStart", "autoStart"],
      ["sw24h", "clock24h"],
      ["swSeconds", "showSeconds"],
      ["swHotkeys", "globalHotkeys"],
    ].forEach(([id, key]) => {
      $(id).addEventListener("click", () => {
        const next = !state.settings[key];
        queueSave({ [key]: next });
        applySettings();
      });
    });

    $("chimeSelect").addEventListener("change", (e) => queueSave({ chime: e.target.value }));
    $("btnTestChime").addEventListener("click", () =>
      window.FocusAudio.playChime(state.settings.chime, state.settings.chimeVolume));
    $("chimeVolRange").addEventListener("input", (e) =>
      queueSave({ chimeVolume: Number(e.target.value) }));

    $("miniOpRange").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      state.settings.miniOpacity = v;
      api()?.set_mini_opacity(v);
    });
    document.querySelectorAll("#cornerSeg button").forEach((b) =>
      b.addEventListener("click", () => {
        queueSave({ miniCorner: b.dataset.corner });
        api()?.snap_mini_corner(b.dataset.corner);
        applySettings();
      }));

    $("btnClearHistory").addEventListener("click", () => {
      state.history = [];
      api()?.clear_history();
      renderHistory();
      toast("History cleared");
    });

    // In-window Keyboard Shortcuts
    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        if (state.mode === "stopwatch") toggleStopwatch();
        else if (state.mode === "pomodoro") togglePomodoro();
      } else if (e.key === "r" || e.key === "R") {
        if (state.mode === "stopwatch") resetStopwatch();
        else if (state.mode === "pomodoro") resetPomodoro();
      } else if (e.key === "l" || e.key === "L") {
        if (state.mode === "stopwatch") addLap();
      } else if (e.key === "m" || e.key === "M") {
        toggleMini();
      } else if (e.key === "f" || e.key === "F" || e.key === "F11") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === "t" || e.key === "T") {
        cycleTheme();
      } else if (e.key === "1") {
        setMode("pomodoro");
      } else if (e.key === "2") {
        setMode("clock");
      } else if (e.key === "3") {
        setMode("stopwatch");
      } else if (e.key === "Escape") {
        if (state.drawerOpen) closeDrawer();
        else if (state.musicOpen) { state.musicOpen = false; el.musicPopover.hidden = true; }
        else if (state.isFullscreen) toggleFullscreen();
      }
    });

    window.addEventListener("resize", syncIndicators);
  }

  // --- Bootstrap ---
  async function init() {
    buildRingDots();
    buildDayDots();
    bindEvents();

    if (api()) {
      try {
        const data = await api().get_initial_state();
        if (data && data.settings) {
          state.settings = Object.assign(state.settings, data.settings);
          state.history = data.history || [];
          state.localTracks = data.localTracks || [];
          state.musicTab = state.settings.musicTab || "ambient";
        }
      } catch (_) {}
    }

    state.totalMs = phaseDurationMs(state.phase);
    state.remainingMs = state.totalMs;

    // Optional URL hash override for preview/launch presets (e.g. #theme=nothing)
    if (location.hash.length > 1) {
      const hp = new URLSearchParams(location.hash.slice(1));
      if (hp.get("theme") && THEMES.includes(hp.get("theme"))) state.settings.theme = hp.get("theme");
      if (hp.get("scene")) state.settings.scene = hp.get("scene");
    }

    applySettings();
    setMusicTab(state.musicTab);
    renderLocalTracks();
    renderHistory();
    syncIndicators();

    // Gently re-sync indicator after initial layout paints
    setTimeout(syncIndicators, 120);
  }

  if (window.pywebview) {
    init();
  } else {
    window.addEventListener("pywebviewready", init, { once: true });
    // Fallback if opened directly in a browser for quick inspection
    setTimeout(() => { if (!window.pywebview) init(); }, 250);
  }
})();
