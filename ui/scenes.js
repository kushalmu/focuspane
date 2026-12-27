/* FocusPane v2.1 — Apple StandBy × Nothing OS 60 FPS Atmospheric Engine
 * Zero cars. Silky native 60 FPS. Pre-baked sprite bank (zero per-frame gradient spam).
 * Cross-fade theme dissolves. Kinetic shockwave pulses on clicks & timer events.
 * Themes:
 *   - nothing:      Creative Nothing OS OLED reactive dot-matrix wave + Glyph light rings
 *   - aura:         GPU-composited CSS mesh layer + subtle canvas bloom & ripples
 *   - rainy-window: Expressive stick-slip sliding drops, merging trails & cursor haze wipe
 *   - rainforest:   Refreshing misty waterfall shimmer, dawn sunbeams, soft rain & spores
 *   - dark-samurai: Anime ronin twilight, valley mist ribbons, wind rain, embers & maple leaves
 *   - fuji-dusk:    Expressive Mt. Fuji twilight, valley mist & two-depth parallax sakura
 *   - cozy-library: Breathing brass lamp, pre-baked tea steam ribbons & depth dust motes
 *   - zen:          Warm Paper Light, Matte Graphite, Pure OLED reactive dot ripple
 *   - custom:       Local user wallpaper + selectable expressive live FX
 */
(function () {
  function makeRadialSprite(size, stops) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    const r = size * 0.5;
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    for (const [off, col] of stops) grad.addColorStop(off, col);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function makeLeafSprite(w, h, color) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.translate(w * 0.5, h * 0.5);
    g.fillStyle = color;
    // Delicate stylized maple / sakura silhouette
    g.beginPath();
    g.moveTo(0, -h * 0.42);
    g.quadraticCurveTo(w * 0.22, -h * 0.14, w * 0.42, -h * 0.08);
    g.quadraticCurveTo(w * 0.22, h * 0.12, w * 0.24, h * 0.36);
    g.quadraticCurveTo(0, h * 0.18, 0, h * 0.38);
    g.quadraticCurveTo(0, h * 0.18, -w * 0.24, h * 0.36);
    g.quadraticCurveTo(-w * 0.22, h * 0.12, -w * 0.42, -h * 0.08);
    g.quadraticCurveTo(-w * 0.22, -h * 0.14, 0, -h * 0.42);
    g.fill();
    return c;
  }

  class SceneEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: true });
      this.theme = "aura";
      this.scene = "aurora";
      this.customWallpaperUrl = "";
      this.customOverlay = "rain-glass";
      this.motion = "full";
      this.cursorFx = true;
      this.accent = "#ffffff";
      this.progress = 1;
      this.running = false;
      this.timerActive = false;

      this.raf = null;
      this.lastFrame = 0;
      this.t = 0;
      this.w = 1160;
      this.h = 720;
      this.dpr = 1;

      this.targetPX = 0.5;
      this.targetPY = 0.5;
      this.px = 0.5;
      this.py = 0.5;
      this.pvx = 0;
      this.pvy = 0;

      // Cross-fade dissolve buffer (smooth ~520ms theme transitions)
      this.fadeCanvas = document.createElement("canvas");
      this.fadeCtx = this.fadeCanvas.getContext("2d");
      this.fadeAlpha = 0;
      this.vignetteCache = {};

      // Pre-baked sprites (zero per-frame gradient allocations!)
      this.sprites = {
        steam: makeRadialSprite(64, [[0, "rgba(255,246,232,0.16)"], [0.55, "rgba(255,240,218,0.05)"], [1, "rgba(255,240,218,0)"]]),
        warmMote: makeRadialSprite(32, [[0, "rgba(255,222,158,0.95)"], [0.35, "rgba(255,196,112,0.38)"], [1, "rgba(255,196,112,0)"]]),
        emeraldSpore: makeRadialSprite(32, [[0, "rgba(192,255,212,0.95)"], [0.35, "rgba(110,231,183,0.34)"], [1, "rgba(110,231,183,0)"]]),
        crimsonEmber: makeRadialSprite(32, [[0, "rgba(255,160,92,1)"], [0.32, "rgba(215,25,33,0.68)"], [1, "rgba(215,25,33,0)"]]),
        mist: makeRadialSprite(128, [[0, "rgba(220,232,242,0.14)"], [0.5, "rgba(200,216,230,0.05)"], [1, "rgba(200,216,230,0)"]]),
        lampWarm: makeRadialSprite(256, [[0, "rgba(255,198,116,0.52)"], [0.42, "rgba(245,154,72,0.18)"], [1, "rgba(245,154,72,0)"]]),
        moonHalo: makeRadialSprite(256, [[0, "rgba(235,212,218,0.28)"], [0.45, "rgba(190,120,136,0.08)"], [1, "rgba(190,120,136,0)"]]),
        bloomDark: makeRadialSprite(256, [[0, "rgba(255,255,255,0.13)"], [0.48, "rgba(255,255,255,0.035)"], [1, "rgba(255,255,255,0)"]]),
        bloomLight: makeRadialSprite(256, [[0, "rgba(255,255,255,0.44)"], [0.5, "rgba(255,255,255,0.14)"], [1, "rgba(255,255,255,0)"]]),
        mapleRed: makeLeafSprite(28, 28, "rgba(215,44,54,0.92)"),
        mapleDark: makeLeafSprite(24, 24, "rgba(148,26,38,0.82)"),
        sakuraBokeh: makeRadialSprite(40, [[0, "rgba(255,206,222,0.68)"], [0.5, "rgba(255,186,208,0.22)"], [1, "rgba(255,186,208,0)"]]),
      };

      this.images = {};
      this.ripples = [];
      this.pulses = [];
      this.glassDrops = [];
      this.staticBeads = [];
      this.motes = [];
      this.petals = [];
      this.leaves = [];
      this.steam = [];
      this.snow = [];
      this.stars = [];
      this.streaks = [];
      this.mistBands = [];
      this.embers = [];
      this.spray = [];

      this._initPools();
      this._bindEvents();
    }

    _initPools() {
      // Expressive stick-slip raindrops on glass
      for (let i = 0; i < 34; i++) {
        const big = i < 12;
        this.glassDrops.push({
          x: Math.random(), y: Math.random(),
          r: big ? 2.6 + Math.random() * 2.2 : 1.1 + Math.random() * 1.4,
          spd: big ? 0.045 + Math.random() * 0.095 : 0.015 + Math.random() * 0.04,
          curSpd: 0.02,
          wobble: Math.random() * Math.PI * 2,
          trail: [],
          stall: Math.random() < 0.3 ? 0.5 + Math.random() * 2.0 : 0,
        });
      }
      // Dual-depth condensation beads
      for (let i = 0; i < 140; i++) {
        this.staticBeads.push({
          x: Math.random(), y: Math.random(),
          r: 0.55 + Math.random() * 1.85,
          a: 0.12 + Math.random() * 0.34,
          vx: 0,
        });
      }
      // Depth-layered golden dust motes / forest spores
      for (let i = 0; i < 42; i++) {
        const depth = 0.4 + Math.random() * 0.9;
        this.motes.push({
          x: Math.random(), y: Math.random(),
          r: (1.0 + Math.random() * 2.1) * depth,
          vx: (Math.random() - 0.5) * 0.011 * depth,
          vy: (-0.004 - Math.random() * 0.011) * depth,
          depth,
          phase: Math.random() * Math.PI * 2,
        });
      }
      // Tea steam wisps (Cozy Library)
      for (let i = 0; i < 16; i++) {
        this.steam.push({
          age: Math.random(),
          ox: (Math.random() - 0.5) * 0.016,
          r: 12 + Math.random() * 16,
          phase: Math.random() * Math.PI * 2,
        });
      }
      // Waterfall mist spray puffs (Rainforest)
      for (let i = 0; i < 14; i++) {
        this.spray.push({
          age: Math.random(),
          x: 0.655 + Math.random() * 0.055,
          r: 24 + Math.random() * 34,
          vx: (Math.random() - 0.4) * 0.025,
          phase: Math.random() * Math.PI * 2,
        });
      }
      // Two-depth sakura petals (Mt. Fuji Dusk)
      for (let i = 0; i < 38; i++) {
        const fore = i < 9;
        this.petals.push({
          x: Math.random(), y: Math.random(),
          rx: fore ? 4.8 + Math.random() * 4.2 : 2.1 + Math.random() * 2.4,
          ry: fore ? 2.6 + Math.random() * 2.2 : 1.2 + Math.random() * 1.4,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * (fore ? 1.8 : 2.5),
          vx: fore ? 0.048 + Math.random() * 0.042 : 0.018 + Math.random() * 0.022,
          vy: fore ? 0.036 + Math.random() * 0.03 : 0.014 + Math.random() * 0.02,
          a: fore ? 0.48 + Math.random() * 0.3 : 0.34 + Math.random() * 0.4,
          fore,
        });
      }
      // Crimson maple leaves (Dark Samurai)
      for (let i = 0; i < 16; i++) {
        const depth = 0.55 + Math.random() * 0.75;
        this.leaves.push({
          x: Math.random(), y: Math.random(),
          size: 10 + depth * 12,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 2.2,
          vx: (-0.048 - Math.random() * 0.055) * depth,
          vy: (0.014 + Math.random() * 0.028) * depth,
          sway: Math.random() * Math.PI * 2,
          dark: i % 3 === 0,
          depth,
          a: 0.48 + depth * 0.3,
        });
      }
      // Glowing embers / ash (Dark Samurai)
      for (let i = 0; i < 32; i++) {
        this.embers.push({
          x: Math.random(), y: Math.random(),
          r: 1.4 + Math.random() * 2.8,
          vx: -0.02 - Math.random() * 0.045,
          vy: -0.02 - Math.random() * 0.038,
          phase: Math.random() * Math.PI * 2,
        });
      }
      // Wind-blown slanted rain streaks (Rainforest / Dark Samurai)
      for (let i = 0; i < 64; i++) {
        this.streaks.push({
          x: Math.random(), y: Math.random(),
          len: 16 + Math.random() * 26,
          spd: 0.55 + Math.random() * 0.55,
          a: 0.06 + Math.random() * 0.14,
        });
      }
      // Drifting mist ribbons
      for (let i = 0; i < 7; i++) {
        this.mistBands.push({
          x: Math.random() * 1.4 - 0.2,
          y: 0.56 + (i / 7) * 0.32,
          w: 0.32 + Math.random() * 0.28,
          h: 0.14 + Math.random() * 0.14,
          spd: 0.008 + Math.random() * 0.014,
          a: 0.25 + Math.random() * 0.35,
        });
      }
      // Soft snow
      for (let i = 0; i < 70; i++) {
        this.snow.push({
          x: Math.random(), y: Math.random(),
          r: 0.9 + Math.random() * 2.3,
          spd: 0.04 + Math.random() * 0.08,
          phase: Math.random() * Math.PI * 2,
          a: 0.24 + Math.random() * 0.48,
        });
      }
      // Twinkling twilight stars
      for (let i = 0; i < 62; i++) {
        this.stars.push({
          x: Math.random(), y: Math.random() * 0.48,
          r: 0.55 + Math.random() * 1.25,
          phase: Math.random() * Math.PI * 2,
          spd: 0.65 + Math.random() * 1.6,
        });
      }
    }

    _bindEvents() {
      const resize = () => {
        // Cap DPR at 1.25 — razor sharp while cutting WebView2 GPU process memory!
        this.dpr = Math.min(window.devicePixelRatio || 1, 1.25);
        this.w = Math.max(1, window.innerWidth);
        this.h = Math.max(1, window.innerHeight);
        this.canvas.width = Math.round(this.w * this.dpr);
        this.canvas.height = Math.round(this.h * this.dpr);
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.vignetteCache = {};
        this.drawFrame(0);
      };
      window.addEventListener("resize", resize);
      window.addEventListener("pointermove", (e) => {
        const nx = e.clientX / Math.max(1, this.w);
        const ny = e.clientY / Math.max(1, this.h);
        this.pvx += (nx - this.targetPX) * 0.35;
        this.pvy += (ny - this.targetPY) * 0.35;
        this.targetPX = nx;
        this.targetPY = ny;
      }, { passive: true });
      window.addEventListener("pointerdown", (e) => {
        if (!this.cursorFx || this.motion === "still") return;
        if (e.target.closest("button, input, select, .settings-modal, .music-popover, .music-bar, .mini-shell")) return;
        this.ripples.push({ x: e.clientX, y: e.clientY, r: 4, a: 0.42, red: this.theme === "nothing" });
        if (this.ripples.length > 7) this.ripples.shift();
        if (this.theme === "nothing" || this.scene === "zen-oled") {
          this.pulses.push({ x: e.clientX, y: e.clientY, r: 8, maxR: Math.max(this.w, this.h) * 0.72, a: 0.9, spd: 560, red: this.theme === "nothing" });
        }
      }, { passive: true });
      resize();
    }

    _getImage(src) {
      if (!src) return null;
      let entry = this.images[src];
      if (!entry) {
        const img = new Image();
        entry = { img, loaded: false };
        img.onload = () => { entry.loaded = true; this.drawFrame(0); };
        img.src = src;
        this.images[src] = entry;
      }
      return entry.loaded ? entry.img : null;
    }

    _getVignette(innerA, outerA) {
      const key = `${innerA}_${outerA}_${this.w}_${this.h}`;
      if (this.vignetteCache[key]) return this.vignetteCache[key];
      const off = document.createElement("canvas");
      off.width = Math.max(1, Math.round(this.w * 0.5));
      off.height = Math.max(1, Math.round(this.h * 0.5));
      const g = off.getContext("2d");
      const cw = off.width, ch = off.height;
      const vg = g.createRadialGradient(cw * 0.5, ch * 0.46, Math.min(cw, ch) * 0.16, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.76);
      vg.addColorStop(0, `rgba(4,6,12,${innerA})`);
      vg.addColorStop(1, `rgba(4,6,12,${outerA})`);
      g.fillStyle = vg;
      g.fillRect(0, 0, cw, ch);
      this.vignetteCache[key] = off;
      return off;
    }

    _captureFadeSnapshot() {
      if (this.motion === "still" || this.w < 10) return;
      const fw = Math.max(1, Math.min(640, Math.round(this.w * 0.5)));
      const fh = Math.max(1, Math.round(fw * (this.h / this.w)));
      this.fadeCanvas.width = fw;
      this.fadeCanvas.height = fh;
      try {
        this.fadeCtx.clearRect(0, 0, fw, fh);
        this.fadeCtx.drawImage(this.canvas, 0, 0, fw, fh);
        this.fadeAlpha = 1;
      } catch (_) {
        this.fadeAlpha = 0;
      }
    }

    pulse(strength = 1, red = false) {
      if (this.motion === "still") return;
      this.pulses.push({
        x: this.w * 0.5, y: this.h * 0.5,
        r: 20, maxR: Math.max(this.w, this.h) * 0.65,
        a: Math.min(1, 0.72 * strength), spd: 520,
        red: red || this.theme === "nothing",
      });
      if (this.pulses.length > 5) this.pulses.shift();
    }

    setTimerState({ progress, active }) {
      if (typeof progress === "number") this.progress = progress;
      if (typeof active === "boolean") this.timerActive = active;
    }

    configure({ theme, scene, motion, cursorFx, accent, customWallpaperUrl, customOverlay }) {
      const changed = (theme && theme !== this.theme) || (scene && scene !== this.scene);
      if (changed) this._captureFadeSnapshot();

      if (theme) this.theme = theme;
      if (scene) this.scene = scene;
      if (motion) this.motion = motion;
      if (typeof cursorFx === "boolean") this.cursorFx = cursorFx;
      if (accent) this.accent = accent;
      if (typeof customWallpaperUrl === "string") this.customWallpaperUrl = customWallpaperUrl;
      if (customOverlay) this.customOverlay = customOverlay;

      if (this.theme === "rainy-window") this._getImage("wallpapers/rainy-window.jpg");
      else if (this.theme === "cozy-library") this._getImage("wallpapers/cozy-library.jpg");
      else if (this.theme === "rainforest") this._getImage("wallpapers/rainforest.jpg");
      else if (this.theme === "dark-samurai") this._getImage("wallpapers/dark-samurai.jpg");
      else if (this.theme === "custom" && this.customWallpaperUrl) this._getImage(this.customWallpaperUrl);

      this.drawFrame(0);
      if (this.motion === "still") this.stop();
      else this.start();
    }

    start() {
      if (this.running || this.motion === "still") return;
      this.running = true;
      this.lastFrame = performance.now();
      const tick = (now) => {
        if (!this.running) return;
        this.raf = requestAnimationFrame(tick);
        if (document.hidden) return;
        // Native 60 FPS on Full, 30 FPS on Reduced!
        const interval = this.motion === "reduced" ? 33 : 15;
        const dt = now - this.lastFrame;
        if (dt < interval) return;
        this.lastFrame = now;
        const cdt = (Math.min(dt, 60) / 1000) * (this.motion === "reduced" ? 0.55 : 1);
        this.t += cdt;

        const lerp = this.cursorFx ? 0.11 : 0.03;
        this.px += ((this.cursorFx ? this.targetPX : 0.5) - this.px) * lerp;
        this.py += ((this.cursorFx ? this.targetPY : 0.5) - this.py) * lerp;
        this.pvx *= 0.9; this.pvy *= 0.9;

        this.drawFrame(cdt);
      };
      this.raf = requestAnimationFrame(tick);
    }

    stop() {
      this.running = false;
      if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
    }

    drawFrame(dt) {
      const ctx = this.ctx, w = this.w, h = this.h;
      ctx.clearRect(0, 0, w, h);

      if (this.theme === "aura") {
        // GPU-composited #auraLayer handles the silky mesh blobs underneath!
        ctx.drawImage(this._getVignette(0.04, 0.34), 0, 0, w, h);
      } else if (this.theme === "nothing") {
        this._drawNothingOS(ctx, w, h, dt);
      } else if (this.theme === "rainy-window") {
        this._drawRainyWindow(ctx, w, h, dt);
      } else if (this.theme === "rainforest") {
        this._drawRainforest(ctx, w, h, dt);
      } else if (this.theme === "dark-samurai") {
        this._drawDarkSamurai(ctx, w, h, dt);
      } else if (this.theme === "cozy-library") {
        this._drawCozyLibrary(ctx, w, h, dt);
      } else if (this.theme === "fuji-dusk") {
        this._drawFujiDusk(ctx, w, h, dt);
      } else if (this.theme === "zen") {
        this._drawZen(ctx, w, h, dt);
      } else if (this.theme === "custom" && this.customWallpaperUrl) {
        this._drawCustom(ctx, w, h, dt);
      } else {
        ctx.drawImage(this._getVignette(0.04, 0.34), 0, 0, w, h);
      }

      // Cross-fade dissolve overlay from previous scene
      if (this.fadeAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = this.fadeAlpha * this.fadeAlpha;
        ctx.drawImage(this.fadeCanvas, 0, 0, w, h);
        ctx.restore();
        this.fadeAlpha = Math.max(0, this.fadeAlpha - Math.max(dt, 0.016) * 2.1);
      }

      this._drawCursorBloom(ctx, w, h);
      this._drawRipples(ctx, dt);
    }

    /* 1. NOTHING OS — Creative OLED kinetic dot-matrix field + shockwave pulses */
    _drawNothingOS(ctx, w, h, dt) {
      ctx.fillStyle = "#050506";
      ctx.fillRect(0, 0, w, h);

      // Update wave pulses
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        p.r += Math.max(dt, 0.016) * p.spd;
        p.a *= Math.pow(0.24, Math.max(dt, 0.016));
        if (p.r > p.maxR || p.a < 0.02) this.pulses.splice(i, 1);
      }

      // Subtle architectural crosshairs near screen center
      const cx = w * 0.5, cy = h * 0.5;
      ctx.strokeStyle = "rgba(255,255,255,0.045)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 260, cy); ctx.lineTo(cx - 230, cy);
      ctx.moveTo(cx + 230, cy); ctx.lineTo(cx + 260, cy);
      ctx.stroke();

      // Kinetic dot-matrix wave field (reacts smoothly to cursor, timer breathing & click pulses!)
      const step = 30;
      const px = this.px * w, py = this.py * h;
      const breath = this.timerActive ? (0.5 + 0.5 * Math.sin(this.t * 3.1)) : 0;

      for (let y = step * 0.5; y < h; y += step) {
        for (let x = step * 0.5; x < w; x += step) {
          let r = 0.85;
          let alpha = 0.085;
          let isRed = false;

          // Ambient radial ripple breathing gently from center when running
          const dc = Math.hypot(x - cx, y - cy);
          if (this.timerActive) {
            const wave = Math.sin(dc * 0.022 - this.t * 3.2);
            if (wave > 0.65) { r += (wave - 0.65) * 1.4; alpha += (wave - 0.65) * 0.25; }
          }

          // Cursor magnetic lens bulge
          if (this.cursorFx) {
            const dp = Math.hypot(x - px, y - py);
            if (dp < 165) {
              const f = 1 - dp / 165;
              const fe = f * f;
              r += fe * 2.1;
              alpha += fe * 0.55;
            }
          }

          // Shockwave click/tick pulses (signature Nothing Red leading edge!)
          for (let i = 0; i < this.pulses.length; i++) {
            const p = this.pulses[i];
            const dist = Math.abs(Math.hypot(x - p.x, y - p.y) - p.r);
            if (dist < 42) {
              const pf = (1 - dist / 42) * p.a;
              r += pf * 2.4;
              alpha += pf * 0.85;
              if (pf > 0.36 && p.red) isRed = true;
            }
          }

          // Faint active-ring halo along Glyph circle
          if (Math.abs(dc - Math.min(w, h) * 0.38) < 18) {
            alpha += 0.07 + breath * 0.06;
          }

          ctx.fillStyle = isRed
            ? `rgba(215, 25, 33, ${Math.min(1, alpha + 0.15).toFixed(3)})`
            : `rgba(255, 255, 255, ${Math.min(0.95, alpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    /* 2. RAINY WINDOW — expressive stick-slip drops, merging streaks & glass feel */
    _drawRainyWindow(ctx, w, h, dt) {
      this._drawCoverImage(ctx, w, h, "wallpapers/rainy-window.jpg", 1.045, 22);
      ctx.drawImage(this._getVignette(0.20, 0.42), 0, 0, w, h);

      // Soft warm/cool glass bokeh pulse shimmer
      const bp = 0.08 + Math.sin(this.t * 1.1) * 0.04;
      ctx.globalAlpha = bp;
      ctx.drawImage(this.sprites.lampWarm, w * 0.04, h * 0.25, w * 0.42, w * 0.42);
      ctx.globalAlpha = 1;

      // Condensation beads (faintly cleared near cursor like wiping glass!)
      const cpx = this.px * w, cpy = this.py * h;
      ctx.fillStyle = "rgba(225,240,255,0.34)";
      for (const b of this.staticBeads) {
        const bx = b.x * w, by = b.y * h;
        let alpha = b.a;
        if (this.cursorFx) {
          const d = Math.hypot(bx - cpx, by - cpy);
          if (d < 110) alpha *= 0.22 + (d / 110) * 0.78;
        }
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Expressive sliding liquid raindrops with stick-slip physics & tapered wet trails
      for (const d of this.glassDrops) {
        if (d.stall > 0) {
          d.stall -= dt;
          d.curSpd *= 0.9;
        } else {
          // Stick-slip gravity acceleration burst
          const prevX = d.x, prevY = d.y;
          d.curSpd += (d.spd - d.curSpd) * Math.min(1, dt * 6);
          if (Math.random() < 0.008) d.curSpd *= 1.65; // sudden slip burst!
          d.y += d.curSpd * dt;
          d.x += Math.sin(d.y * 28 + d.wobble) * 0.0036 * dt * 22;
          d.trail.push({ x: prevX, y: prevY });
          if (d.trail.length > 34) d.trail.shift();
          if (Math.random() < 0.005) d.stall = 0.35 + Math.random() * 1.1;
          if (d.y > 1.07) {
            d.y = -0.04; d.x = Math.random(); d.trail = [];
            d.curSpd = d.spd * 0.5;
          }
        }
        // Tapered wet trail
        const tl = d.trail.length;
        if (tl > 2) {
          ctx.lineCap = "round";
          for (let i = 1; i < tl; i++) {
            const f = i / tl;
            ctx.strokeStyle = `rgba(218,236,252,${(f * 0.2).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.6, d.r * 0.85 * f);
            ctx.beginPath();
            ctx.moveTo(d.trail[i - 1].x * w, d.trail[i - 1].y * h);
            ctx.lineTo(d.trail[i].x * w, d.trail[i].y * h);
            ctx.stroke();
          }
        }
        const dx = d.x * w, dy = d.y * h;
        // Shadow under bead
        ctx.fillStyle = "rgba(0,0,0,0.44)";
        ctx.beginPath(); ctx.ellipse(dx, dy + 1.4, d.r, d.r * 1.25, 0, 0, Math.PI * 2); ctx.fill();
        // Translucent drop body
        ctx.fillStyle = "rgba(215,235,255,0.42)";
        ctx.beginPath(); ctx.ellipse(dx, dy, d.r * 0.9, d.r * 1.15, 0, 0, Math.PI * 2); ctx.fill();
        // Crisp lower meniscus catchlight
        ctx.fillStyle = "rgba(255,255,255,0.88)";
        ctx.beginPath(); ctx.arc(dx - d.r * 0.2, dy + d.r * 0.4, d.r * 0.34, 0, Math.PI * 2); ctx.fill();
      }
    }

    /* 3. RAINFOREST — refreshing waterfall shimmer, dawn sunbeams, soft rain & spores */
    _drawRainforest(ctx, w, h, dt) {
      this._drawCoverImage(ctx, w, h, "wallpapers/rainforest.jpg", 1.05, 20);
      ctx.drawImage(this._getVignette(0.24, 0.42), 0, 0, w, h);

      // Breathing golden-cool dawn sunbeams from upper-left
      const rayPulse = 0.08 + Math.sin(this.t * 0.45) * 0.032;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < 3; i++) {
        const ang = 0.48 + i * 0.14 + Math.sin(this.t * 0.28 + i) * 0.015;
        ctx.save();
        ctx.translate(w * (0.04 + i * 0.05), -h * 0.08);
        ctx.rotate(ang);
        ctx.fillStyle = `rgba(222, 246, 206, ${(rayPulse * (1 - i * 0.2)).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(-26, 0); ctx.lineTo(26 + i * 14, 0);
        ctx.lineTo(130 + i * 40, h * 1.15); ctx.lineTo(-90, h * 1.15);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Animated cascading shimmer over the waterfall (x ~0.68, y 0.48..0.82)
      ctx.save();
      for (let i = 0; i < 8; i++) {
        const prog = ((this.t * (0.7 + i * 0.09) + i * 0.19) % 1);
        const fx = w * (0.658 + (i / 8) * 0.044) + (this.px - 0.5) * -10;
        const fy = h * (0.48 + prog * 0.34);
        const a = Math.sin(prog * Math.PI) * 0.22;
        ctx.fillStyle = `rgba(220,248,242,${a.toFixed(3)})`;
        ctx.fillRect(fx, fy, 2.2, 22 + i * 2);
      }
      ctx.restore();

      // Rising cool mist spray off waterfall base
      for (const s of this.spray) {
        s.age += dt * 0.22;
        if (s.age > 1) s.age = 0;
        const sx = w * (s.x + s.vx * s.age + Math.sin(this.t * 0.6 + s.phase) * 0.014);
        const sy = h * (0.85 - s.age * 0.14);
        const r = s.r * (0.7 + s.age * 1.3);
        ctx.globalAlpha = Math.sin(s.age * Math.PI) * 0.42;
        ctx.drawImage(this.sprites.mist, sx - r, sy - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;

      // Delicate drifting mist rain streaks
      ctx.strokeStyle = "rgba(216,244,232,0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 38; i++) {
        const st = this.streaks[i];
        st.y += st.spd * 0.72 * dt;
        st.x -= st.spd * 0.12 * dt;
        if (st.y > 1.08 || st.x < -0.05) { st.y = -0.05; st.x = Math.random() * 1.12; }
        const rx = st.x * w, ry = st.y * h;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + st.len * 0.85);
      }
      ctx.stroke();

      // Floating glowing emerald spores / forest fireflies
      this._drawSpriteMotes(ctx, w, h, dt, this.sprites.emeraldSpore, 1);
    }

    /* 4. DARK SAMURAI — anime ronin twilight, valley mist, wind rain, embers & maple leaves */
    _drawDarkSamurai(ctx, w, h, dt) {
      this._drawCoverImage(ctx, w, h, "wallpapers/dark-samurai.jpg", 1.05, 24);
      ctx.drawImage(this._getVignette(0.14, 0.36), 0, 0, w, h);

      // Subtle breathing crescent moon atmosphere halo (x ~0.305, y ~0.50)
      const mp = 0.24 + Math.sin(this.t * 0.7) * 0.08;
      ctx.globalAlpha = mp;
      const ms = Math.min(w, h) * 0.42;
      ctx.drawImage(this.sprites.moonHalo, w * 0.305 - ms * 0.5, h * 0.50 - ms * 0.5, ms, ms);
      ctx.globalAlpha = 1;

      // Drifting layered twilight valley mist ribbons
      for (const m of this.mistBands) {
        m.x -= m.spd * dt;
        if (m.x < -m.w - 0.1) m.x = 1.05;
        ctx.globalAlpha = m.a * 0.55;
        ctx.drawImage(this.sprites.mist, m.x * w, m.y * h, m.w * w, m.h * h);
      }
      ctx.globalAlpha = 1;

      // Diagonal wind-blown katana-mist rain streaks
      ctx.lineWidth = 1.1;
      for (const st of this.streaks) {
        st.y += st.spd * dt;
        st.x -= st.spd * 0.42 * dt;
        if (st.y > 1.06 || st.x < -0.06) { st.y = -0.06; st.x = Math.random() * 1.25; }
        ctx.strokeStyle = `rgba(210,222,240,${(st.a * 0.85).toFixed(3)})`;
        ctx.beginPath();
        const rx = st.x * w, ry = st.y * h;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - st.len * 0.52, ry + st.len);
        ctx.stroke();
      }

      // Glowing crimson embers drifting from the right cliff across the valley
      for (const e of this.embers) {
        e.x += e.vx * dt;
        e.y += (e.vy + Math.sin(this.t * 2.1 + e.phase) * 0.012) * dt;
        if (e.x < -0.04 || e.y < -0.04) {
          e.x = 0.58 + Math.random() * 0.48;
          e.y = 0.65 + Math.random() * 0.4;
        }
        const ex = e.x * w + (this.px - 0.5) * -18;
        const ey = e.y * h + (this.py - 0.5) * -12;
        const a = 0.42 + 0.52 * Math.pow(0.5 + 0.5 * Math.sin(this.t * 3.5 + e.phase), 2);
        const s = e.r * 5.2;
        ctx.globalAlpha = a;
        ctx.drawImage(this.sprites.crimsonEmber, ex - s * 0.5, ey - s * 0.5, s, s);
      }
      ctx.globalAlpha = 1;

      // Sweeping crimson autumn maple leaves
      for (const lf of this.leaves) {
        lf.x += lf.vx * dt;
        lf.y += (lf.vy + Math.sin(this.t * 1.8 + lf.sway) * 0.016) * dt;
        lf.rot += lf.vrot * dt;
        if (lf.x < -0.06 || lf.y > 1.06) {
          lf.x = 0.85 + Math.random() * 0.25;
          lf.y = -0.05 + Math.random() * 0.72;
        }
        ctx.save();
        ctx.globalAlpha = lf.a;
        ctx.translate(lf.x * w + (this.px - 0.5) * -22 * lf.depth, lf.y * h + (this.py - 0.5) * -14 * lf.depth);
        ctx.rotate(lf.rot);
        ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(this.t * 2.2 + lf.sway)));
        const sp = lf.dark ? this.sprites.mapleDark : this.sprites.mapleRed;
        ctx.drawImage(sp, -lf.size * 0.5, -lf.size * 0.5, lf.size, lf.size);
        ctx.restore();
      }
    }

    /* 5. COZY LIBRARY — warm breathing brass lamp, pre-baked tea steam & depth dust motes */
    _drawCozyLibrary(ctx, w, h, dt) {
      this._drawCoverImage(ctx, w, h, "wallpapers/cozy-library.jpg", 1.04, 16);
      ctx.drawImage(this._getVignette(0.24, 0.42), 0, 0, w, h);

      // Breathing warm lamp glow
      const pulse = 0.28 + Math.sin(this.t * 0.9) * 0.06;
      ctx.globalAlpha = pulse;
      const lw = w * 0.62;
      ctx.drawImage(this.sprites.lampWarm, w * 0.23 - lw * 0.5, h * 0.52 - lw * 0.5, lw, lw);
      ctx.globalAlpha = 1;

      // Smooth curling steam wisps from mug
      for (const s of this.steam) {
        s.age += dt * 0.24;
        if (s.age > 1) s.age = 0;
        const sx = w * (0.30 + s.ox + Math.sin(this.t * 1.5 + s.phase + s.age * 3.4) * 0.015);
        const sy = h * (0.69 - s.age * 0.21);
        const r = s.r * (0.65 + s.age * 1.45);
        ctx.globalAlpha = Math.sin(s.age * Math.PI) * 0.85;
        ctx.drawImage(this.sprites.steam, sx - r, sy - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;

      this._drawSpriteMotes(ctx, w, h, dt, this.sprites.warmMote, 1);
    }

    /* 6. MT. FUJI DUSK — expressive fine-art twilight, mist ribbon & two-depth sakura */
    _drawFujiDusk(ctx, w, h, dt) {
      const hor = h * 0.78;
      const sky = ctx.createLinearGradient(0, 0, 0, hor);
      sky.addColorStop(0, "#0a1024");
      sky.addColorStop(0.42, "#1c2248");
      sky.addColorStop(0.74, "#4c3b64");
      sky.addColorStop(0.92, "#9a5f72");
      sky.addColorStop(1, "#d99280");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, hor + 2);

      // Twinkling stars
      for (const s of this.stars) {
        const a = (0.18 + 0.62 * Math.abs(Math.sin(this.t * s.spd + s.phase))) * (1 - s.y / 0.52);
        if (a <= 0.02) continue;
        ctx.fillStyle = `rgba(255,248,240,${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2); ctx.fill();
      }

      // Horizon dusk glow
      ctx.globalAlpha = 0.65;
      const gs = Math.min(w, h) * 0.85;
      ctx.drawImage(this.sprites.moonHalo, w * 0.5 - gs * 0.5, hor - gs * 0.5, gs, gs);
      ctx.globalAlpha = 1;

      const fx = w * 0.5 + (this.px - 0.5) * -14;
      const fujiW = Math.min(w * 0.54, 590);
      const fujiH = Math.min(h * 0.22, 165);

      const drawFuji = (signY, alpha) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = signY > 0 ? "#181830" : "#121226";
        ctx.beginPath();
        ctx.moveTo(fx - fujiW * 0.55, hor);
        ctx.quadraticCurveTo(fx - fujiW * 0.19, hor - signY * fujiH * 0.28, fx - fujiW * 0.065, hor - signY * fujiH);
        ctx.lineTo(fx + fujiW * 0.065, hor - signY * fujiH);
        ctx.quadraticCurveTo(fx + fujiW * 0.19, hor - signY * fujiH * 0.28, fx + fujiW * 0.55, hor);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = signY > 0 ? "rgba(232,208,224,0.48)" : "rgba(220,190,214,0.18)";
        ctx.beginPath();
        ctx.moveTo(fx - fujiW * 0.065, hor - signY * fujiH);
        ctx.lineTo(fx + fujiW * 0.065, hor - signY * fujiH);
        ctx.lineTo(fx + fujiW * 0.145, hor - signY * fujiH * 0.64);
        ctx.lineTo(fx + fujiW * 0.06, hor - signY * fujiH * 0.72);
        ctx.lineTo(fx, hor - signY * fujiH * 0.62);
        ctx.lineTo(fx - fujiW * 0.065, hor - signY * fujiH * 0.72);
        ctx.lineTo(fx - fujiW * 0.145, hor - signY * fujiH * 0.64);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      drawFuji(1, 1);

      // Drifting mist ribbon gliding across base of Mt. Fuji
      for (let i = 0; i < 3; i++) {
        const m = this.mistBands[i];
        m.x += m.spd * 0.7 * dt;
        if (m.x > 1.15) m.x = -m.w;
        ctx.globalAlpha = 0.28;
        ctx.drawImage(this.sprites.mist, m.x * w, hor - h * 0.09, m.w * w, h * 0.12);
      }
      ctx.globalAlpha = 1;

      // Still Lake Kawaguchiko reflection
      const lake = ctx.createLinearGradient(0, hor, 0, h);
      lake.addColorStop(0, "#75526e");
      lake.addColorStop(0.32, "#2f2a4c");
      lake.addColorStop(1, "#0b0e1c");
      ctx.fillStyle = lake;
      ctx.fillRect(0, hor, w, h - hor);

      drawFuji(-0.72, 0.44);

      // Expressive shimmering water ripples
      ctx.fillStyle = "rgba(255,218,200,0.18)";
      for (let i = 0; i < 20; i++) {
        const y = hor + 5 + (i / 20) * (h - hor - 12);
        const sw = 30 + Math.sin(this.t * 1.1 + i * 1.9) * 20 + i * 4.5;
        const x = fx + Math.sin(this.t * 0.32 + i * 0.9) * 125;
        ctx.fillRect(x - sw * 0.5, y, sw, 1.4);
      }

      // Two-depth parallax sakura petals (bokeh foreground + sharp distant!)
      this._drawPetalsOnly(ctx, w, h, dt);
    }

    /* 7. ZEN MINIMAL — Warm Paper Light, Matte Graphite, Pure OLED wave */
    _drawZen(ctx, w, h, dt) {
      if (this.scene === "zen-paper") {
        ctx.fillStyle = "#f2eee6";
        ctx.fillRect(0, 0, w, h);
      } else if (this.scene === "zen-oled") {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, w, h);
        for (let i = this.pulses.length - 1; i >= 0; i--) {
          const p = this.pulses[i];
          p.r += Math.max(dt, 0.016) * p.spd;
          p.a *= Math.pow(0.26, Math.max(dt, 0.016));
          if (p.r > p.maxR || p.a < 0.02) this.pulses.splice(i, 1);
        }
        const px = this.px * w, py = this.py * h;
        const step = 36;
        for (let y = step; y < h; y += step) {
          for (let x = step; x < w; x += step) {
            let r = 0.85, a = 0.04;
            if (this.cursorFx) {
              const d = Math.hypot(x - px, y - py);
              if (d < 155) { const f = 1 - d / 155; r += f * f * 1.7; a += f * 0.25; }
            }
            for (const p of this.pulses) {
              const d = Math.abs(Math.hypot(x - p.x, y - p.y) - p.r);
              if (d < 36) { const f = (1 - d / 36) * p.a; r += f * 1.8; a += f * 0.35; }
            }
            ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, "#14161a"); g.addColorStop(1, "#1c1f26");
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }
    }

    /* 8. CUSTOM USER WALLPAPER + LIVE FX */
    _drawCustom(ctx, w, h, dt) {
      this._drawCoverImage(ctx, w, h, this.customWallpaperUrl, 1.045, 18);
      ctx.drawImage(this._getVignette(0.22, 0.36), 0, 0, w, h);
      const ov = this.customOverlay || "rain-glass";
      if (ov === "rain-glass") this._drawRainyOverlay(ctx, w, h, dt);
      else if (ov === "petals") this._drawPetalsOnly(ctx, w, h, dt);
      else if (ov === "motes") this._drawSpriteMotes(ctx, w, h, dt, this.sprites.warmMote, 1);
      else if (ov === "snow") this._drawSnow(ctx, w, h, dt);
      else if (ov === "embers") {
        for (const e of this.embers) {
          e.x += e.vx * dt; e.y += e.vy * dt;
          if (e.x < -0.04 || e.y < -0.04) { e.x = 0.4 + Math.random() * 0.65; e.y = 1.04; }
          const s = e.r * 5;
          ctx.drawImage(this.sprites.crimsonEmber, e.x * w - s * 0.5, e.y * h - s * 0.5, s, s);
        }
      }
    }

    _drawRainyOverlay(ctx, w, h, dt) {
      for (const d of this.glassDrops) {
        if (d.stall > 0) d.stall -= dt;
        else { d.y += d.spd * dt; if (d.y > 1.08) { d.y = -0.04; d.x = Math.random(); } }
        ctx.fillStyle = "rgba(235,244,255,0.58)";
        ctx.beginPath(); ctx.ellipse(d.x * w, d.y * h, d.r * 0.85, d.r * 1.1, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    _drawPetalsOnly(ctx, w, h, dt) {
      for (const p of this.petals) {
        p.x += p.vx * dt;
        p.y += (p.vy + Math.sin(this.t * 1.3 + p.rot) * 0.008) * dt;
        p.rot += p.vrot * dt;
        if (p.x > 1.08) p.x = -0.06;
        if (p.y > 1.08) { p.y = -0.06; p.x = Math.random(); }
        const px = p.x * w + (this.px - 0.5) * (p.fore ? -28 : -8);
        const py = p.y * h + (this.py - 0.5) * (p.fore ? -18 : -5);
        if (p.fore) {
          ctx.globalAlpha = p.a;
          const s = p.rx * 3.8;
          ctx.drawImage(this.sprites.sakuraBokeh, px - s * 0.5, py - s * 0.5, s, s);
        } else {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.a;
          ctx.fillStyle = "#ffccd9";
          ctx.beginPath(); ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    }

    _drawCoverImage(ctx, w, h, src, scale, maxPan) {
      const img = this._getImage(src);
      ctx.fillStyle = "#080b12";
      ctx.fillRect(0, 0, w, h);
      if (!img) return;
      const breathe = this.motion === "still" ? scale : scale + 0.014 + Math.sin(this.t * 0.22) * 0.012;
      const ia = img.naturalWidth / Math.max(1, img.naturalHeight);
      const va = w / Math.max(1, h);
      const dw = va > ia ? w * breathe : h * breathe * ia;
      const dh = va > ia ? (w * breathe) / ia : h * breathe;
      const ox = (this.px - 0.5) * -Math.min(maxPan, (dw - w) * 0.5);
      const oy = (this.py - 0.5) * -Math.min(maxPan * 0.7, (dh - h) * 0.5);
      ctx.drawImage(img, (w - dw) * 0.5 + ox, (h - dh) * 0.5 + oy, dw, dh);
    }

    _drawSpriteMotes(ctx, w, h, dt, sprite, alphaMul) {
      for (const m of this.motes) {
        m.x += m.vx * dt; m.y += m.vy * dt;
        if (m.y < -0.04) { m.y = 1.04; m.x = Math.random(); }
        if (m.x < -0.04) m.x = 1.04; if (m.x > 1.04) m.x = -0.04;
        const glow = (0.22 + 0.68 * Math.pow(0.5 + 0.5 * Math.sin(this.t * 1.6 + m.phase), 2)) * alphaMul;
        const mx = m.x * w + (this.px - 0.5) * -14 * m.depth;
        const my = m.y * h + (this.py - 0.5) * -10 * m.depth;
        const s = m.r * 5.2;
        ctx.globalAlpha = glow;
        ctx.drawImage(sprite, mx - s * 0.5, my - s * 0.5, s, s);
      }
      ctx.globalAlpha = 1;
    }

    _drawSnow(ctx, w, h, dt) {
      for (const s of this.snow) {
        s.y += s.spd * dt;
        s.x += Math.sin(this.t * 0.8 + s.phase) * 0.015 * dt;
        if (s.y > 1.05) { s.y = -0.04; s.x = Math.random(); }
        ctx.fillStyle = `rgba(242,248,255,${s.a})`;
        ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2); ctx.fill();
      }
    }

    _drawCursorBloom(ctx, w, h) {
      if (!this.cursorFx || this.motion === "still" || this.theme === "nothing") return;
      const lightPaper = this.theme === "zen" && this.scene === "zen-paper";
      const sp = lightPaper ? this.sprites.bloomLight : this.sprites.bloomDark;
      const rad = Math.min(w, h) * 0.56;
      ctx.drawImage(sp, this.px * w - rad * 0.5, this.py * h - rad * 0.5, rad, rad);
    }

    _drawRipples(ctx, dt) {
      if (!this.ripples.length) return;
      const lightPaper = this.theme === "zen" && this.scene === "zen-paper";
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += Math.max(dt, 0.016) * 240;
        rp.a -= Math.max(dt, 0.016) * 0.72;
        if (rp.a <= 0.01) { this.ripples.splice(i, 1); continue; }
        ctx.strokeStyle = rp.red
          ? `rgba(215,25,33,${rp.a.toFixed(3)})`
          : lightPaper
            ? `rgba(28,28,26,${rp.a.toFixed(3)})`
            : `rgba(255,255,255,${rp.a.toFixed(3)})`;
        ctx.lineWidth = rp.red ? 1.6 : 1.25;
        ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  window.SceneEngine = SceneEngine;
})();
