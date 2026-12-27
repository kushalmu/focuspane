/* FocusPane v2.0 — Calm, Research-Backed Atmospheric Canvas Engine
 * Zero cars. Zero clutter. Pure soothing ambience:
 *   - aura:         5 silky breathing mesh-gradient palettes (Aurora, Matcha, Peach, Nordic, Velvet)
 *   - rainy-window: photorealistic night window + realistic sliding raindrops w/ wet trails
 *   - cozy-library: moody reading nook + curling tea steam + breathing lamp + golden dust motes
 *   - fuji-dusk:    serene Mt. Fuji twilight mirrored in lake + drifting sakura petals
 *   - zen:          Warm Paper Light, Matte Graphite, Pure OLED Minimal
 *   - custom:       user-uploaded local wallpaper + selectable live FX overlay
 * Plus smooth cursor-follow ambient light bloom & subtle click ripples!
 */
(function () {
  const AURA_PALETTES = {
    aurora: { base: "#060d18", orbs: [[16,185,129,0.34],[14,116,144,0.38],[67,56,202,0.34],[56,189,248,0.22]] },
    matcha: { base: "#101712", orbs: [[110,148,108,0.36],[172,194,148,0.22],[52,88,68,0.40],[214,210,180,0.16]] },
    peach:  { base: "#160d14", orbs: [[234,116,88,0.34],[190,82,118,0.32],[245,178,128,0.24],[98,52,118,0.36]] },
    nordic: { base: "#0d131a", orbs: [[100,136,168,0.30],[162,188,208,0.22],[58,82,110,0.36],[198,214,228,0.14]] },
    velvet: { base: "#0c0816", orbs: [[139,92,246,0.34],[99,102,241,0.32],[192,132,252,0.22],[67,26,128,0.38]] },
  };

  class SceneEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.theme = "aura";
      this.scene = "aurora";
      this.customWallpaperUrl = "";
      this.customOverlay = "rain-glass";
      this.motion = "full";
      this.cursorFx = true;
      this.accent = "#ffffff";
      this.raf = null;
      this.lastFrame = 0;
      this.t = 0;
      this.w = 1160;
      this.h = 720;
      this.dpr = 1;
      this.running = false;

      this.targetPX = 0.5;
      this.targetPY = 0.5;
      this.px = 0.5;
      this.py = 0.5;

      this.images = {};
      this.ripples = [];
      this.glassDrops = [];
      this.staticBeads = [];
      this.motes = [];
      this.petals = [];
      this.steam = [];
      this.snow = [];
      this.stars = [];
      this.auraOrbs = [];

      this._initPools();
      this._bindEvents();
    }

    _initPools() {
      // Realistic sliding raindrops on glass
      for (let i = 0; i < 24; i++) {
        this.glassDrops.push({
          x: Math.random(), y: Math.random(),
          r: 1.8 + Math.random() * 2.8,
          spd: 0.025 + Math.random() * 0.085,
          wobble: Math.random() * Math.PI * 2,
          trail: [],
          stall: Math.random() < 0.35 ? 1 + Math.random() * 3 : 0,
        });
      }
      // Stationary tiny condensation beads on glass
      for (let i = 0; i < 110; i++) {
        this.staticBeads.push({
          x: Math.random(), y: Math.random(),
          r: 0.6 + Math.random() * 1.9,
          a: 0.14 + Math.random() * 0.32,
        });
      }
      // Floating golden dust motes / lamp pollen
      for (let i = 0; i < 36; i++) {
        this.motes.push({
          x: Math.random(), y: Math.random(),
          r: 0.9 + Math.random() * 2.1,
          vx: (Math.random() - 0.5) * 0.008,
          vy: -0.003 - Math.random() * 0.009,
          phase: Math.random() * Math.PI * 2,
        });
      }
      // Rising curling tea steam wisps for Cozy Library
      for (let i = 0; i < 14; i++) {
        this.steam.push({
          age: Math.random(),
          ox: (Math.random() - 0.5) * 0.018,
          r: 8 + Math.random() * 14,
          phase: Math.random() * Math.PI * 2,
        });
      }
      // Drifting sakura petals for Mt. Fuji Dusk
      for (let i = 0; i < 26; i++) {
        this.petals.push({
          x: Math.random(), y: Math.random(),
          rx: 2.6 + Math.random() * 3.0,
          ry: 1.4 + Math.random() * 1.8,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 2.1,
          vx: 0.018 + Math.random() * 0.025,
          vy: 0.015 + Math.random() * 0.024,
          a: 0.38 + Math.random() * 0.42,
        });
      }
      // Soft falling snow
      for (let i = 0; i < 65; i++) {
        this.snow.push({
          x: Math.random(), y: Math.random(),
          r: 1.0 + Math.random() * 2.3,
          spd: 0.035 + Math.random() * 0.075,
          phase: Math.random() * Math.PI * 2,
          a: 0.25 + Math.random() * 0.48,
        });
      }
      // Dusk stars
      for (let i = 0; i < 55; i++) {
        this.stars.push({
          x: Math.random(), y: Math.random() * 0.46,
          r: 0.5 + Math.random() * 1.25,
          phase: Math.random() * Math.PI * 2,
          spd: 0.7 + Math.random() * 1.4,
        });
      }
      // 4 organic drifting mesh gradient orbs
      for (let i = 0; i < 4; i++) {
        this.auraOrbs.push({
          bx: 0.22 + (i % 2) * 0.56,
          by: 0.26 + Math.floor(i / 2) * 0.48,
          rx: 0.14 + Math.random() * 0.08,
          ry: 0.12 + Math.random() * 0.08,
          sx: 0.18 + i * 0.05,
          sy: 0.14 + i * 0.04,
          ph: i * 1.7,
          size: 0.58 + (i % 2) * 0.16,
        });
      }
    }

    _bindEvents() {
      const resize = () => {
        this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        this.w = Math.max(1, window.innerWidth);
        this.h = Math.max(1, window.innerHeight);
        this.canvas.width = Math.round(this.w * this.dpr);
        this.canvas.height = Math.round(this.h * this.dpr);
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.drawFrame(0);
      };
      window.addEventListener("resize", resize);
      window.addEventListener("pointermove", (e) => {
        this.targetPX = e.clientX / Math.max(1, this.w);
        this.targetPY = e.clientY / Math.max(1, this.h);
      }, { passive: true });
      window.addEventListener("pointerdown", (e) => {
        if (!this.cursorFx || this.motion === "still") return;
        if (e.target.closest("button, input, select, .settings-modal, .music-popover, .music-bar, .mini-shell")) return;
        this.ripples.push({ x: e.clientX, y: e.clientY, r: 4, a: 0.34 });
        if (this.ripples.length > 6) this.ripples.shift();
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

    configure({ theme, scene, motion, cursorFx, accent, customWallpaperUrl, customOverlay }) {
      if (theme) this.theme = theme;
      if (scene) this.scene = scene;
      if (motion) this.motion = motion;
      if (typeof cursorFx === "boolean") this.cursorFx = cursorFx;
      if (accent) this.accent = accent;
      if (typeof customWallpaperUrl === "string") this.customWallpaperUrl = customWallpaperUrl;
      if (customOverlay) this.customOverlay = customOverlay;

      if (this.theme === "rainy-window") this._getImage("wallpapers/rainy-window.jpg");
      else if (this.theme === "cozy-library") this._getImage("wallpapers/cozy-library.jpg");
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
        const interval = this.motion === "reduced" ? 66 : 32;
        const dt = now - this.lastFrame;
        if (dt < interval) return;
        this.lastFrame = now;
        const cdt = (Math.min(dt, 100) / 1000) * (this.motion === "reduced" ? 0.5 : 1);
        this.t += cdt;

        const lerp = this.cursorFx ? 0.08 : 0.02;
        this.px += ((this.cursorFx ? this.targetPX : 0.5) - this.px) * lerp;
        this.py += ((this.cursorFx ? this.targetPY : 0.5) - this.py) * lerp;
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
      if (this.theme === "aura") {
        this._drawAura(ctx, w, h);
      } else if (this.theme === "rainy-window") {
        this._drawRainyWindow(ctx, w, h, dt);
      } else if (this.theme === "cozy-library") {
        this._drawCozyLibrary(ctx, w, h, dt);
      } else if (this.theme === "fuji-dusk") {
        this._drawFujiDusk(ctx, w, h, dt);
      } else if (this.theme === "zen") {
        this._drawZen(ctx, w, h);
      } else if (this.theme === "custom" && this.customWallpaperUrl) {
        this._drawCustom(ctx, w, h, dt);
      } else {
        this._drawAura(ctx, w, h);
      }

      this._drawCursorBloom(ctx, w, h);
      this._drawRipples(ctx, dt);
    }

    /* 1. AURA GRADIENTS — silky breathing northern-lights mesh */
    _drawAura(ctx, w, h) {
      const pal = AURA_PALETTES[this.scene] || AURA_PALETTES.aurora;
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, w, h);

      const maxD = Math.max(w, h);
      for (let i = 0; i < this.auraOrbs.length; i++) {
        const o = this.auraOrbs[i];
        const [r, g, b, a] = pal.orbs[i];
        const ox = (o.bx + Math.sin(this.t * o.sx + o.ph) * o.rx + (this.px - 0.5) * (0.05 + i * 0.015)) * w;
        const oy = (o.by + Math.cos(this.t * o.sy + o.ph) * o.ry + (this.py - 0.5) * (0.04 + i * 0.012)) * h;
        const rad = maxD * o.size * (0.94 + Math.sin(this.t * 0.35 + o.ph) * 0.06);
        const gr = ctx.createRadialGradient(ox, oy, rad * 0.05, ox, oy, rad);
        gr.addColorStop(0, `rgba(${r},${g},${b},${a})`);
        gr.addColorStop(0.55, `rgba(${r},${g},${b},${(a * 0.42).toFixed(3)})`);
        gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, w, h);
      }
      this._drawVignette(ctx, w, h, 0.08, 0.38);
    }

    /* 2. RAINY WINDOW — realistic sliding droplets & curving trails on dark glass */
    _drawRainyWindow(ctx, w, h, dt) {
      this._drawCoverImage(ctx, w, h, "wallpapers/rainy-window.jpg", 1.05, 18);
      this._drawVignette(ctx, w, h, 0.24, 0.42);

      // Subtle stationary condensation beads
      ctx.fillStyle = "rgba(225,240,255,0.28)";
      for (const b of this.staticBeads) {
        ctx.globalAlpha = b.a;
        ctx.beginPath();
        ctx.arc(b.x * w, b.y * h, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Sliding liquid droplets with wet refraction trails
      for (const d of this.glassDrops) {
        if (d.stall > 0) {
          d.stall -= dt;
        } else {
          const prevX = d.x, prevY = d.y;
          d.y += d.spd * dt;
          d.x += Math.sin(d.y * 26 + d.wobble) * 0.004 * dt * 20;
          d.trail.push({ x: prevX, y: prevY });
          if (d.trail.length > 26) d.trail.shift();
          if (Math.random() < 0.006) d.stall = 0.4 + Math.random() * 1.4;
          if (d.y > 1.08) {
            d.y = -0.05;
            d.x = Math.random();
            d.trail = [];
            d.spd = 0.025 + Math.random() * 0.085;
          }
        }
        if (d.trail.length > 1) {
          ctx.strokeStyle = "rgba(210, 232, 250, 0.14)";
          ctx.lineWidth = d.r * 0.72;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(d.trail[0].x * w, d.trail[0].y * h);
          for (let i = 1; i < d.trail.length; i++) ctx.lineTo(d.trail[i].x * w, d.trail[i].y * h);
          ctx.stroke();
        }
        const dx = d.x * w, dy = d.y * h;
        // Drop shadow
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.beginPath(); ctx.ellipse(dx, dy + 1.2, d.r, d.r * 1.2, 0, 0, Math.PI * 2); ctx.fill();
        // Catchlight highlight
        ctx.fillStyle = "rgba(235,244,255,0.68)";
        ctx.beginPath(); ctx.ellipse(dx, dy, d.r * 0.85, d.r * 1.05, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.88)";
        ctx.beginPath(); ctx.arc(dx - d.r * 0.22, dy + d.r * 0.35, d.r * 0.3, 0, Math.PI * 2); ctx.fill();
      }
    }

    /* 3. COZY LIBRARY — warm breathing lamp, curling tea steam & golden dust motes */
    _drawCozyLibrary(ctx, w, h, dt) {
      this._drawCoverImage(ctx, w, h, "wallpapers/cozy-library.jpg", 1.04, 14);
      this._drawVignette(ctx, w, h, 0.28, 0.42);

      // Gentle breathing amber desk-lamp glow (lower-left)
      const pulse = 0.12 + Math.sin(this.t * 0.8) * 0.025;
      const lg = ctx.createRadialGradient(w * 0.23, h * 0.50, 8, w * 0.23, h * 0.54, w * 0.34);
      lg.addColorStop(0, `rgba(255, 200, 120, ${pulse})`);
      lg.addColorStop(0.5, `rgba(245, 162, 82, ${pulse * 0.35})`);
      lg.addColorStop(1, "rgba(245, 162, 82, 0)");
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, w, h);

      // Soft curling steam rising from the ceramic tea mug (~x=0.30, y=0.69)
      for (const s of this.steam) {
        s.age += dt * 0.22;
        if (s.age > 1) s.age = 0;
        const sx = w * (0.30 + s.ox + Math.sin(this.t * 1.4 + s.phase + s.age * 3) * 0.012);
        const sy = h * (0.69 - s.age * 0.19);
        const r = s.r * (0.6 + s.age * 1.15);
        const a = Math.sin(s.age * Math.PI) * 0.11;
        const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, r);
        sg.addColorStop(0, `rgba(255,246,232,${a.toFixed(3)})`);
        sg.addColorStop(1, "rgba(255,246,232,0)");
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      }

      // Golden dust motes drifting softly through the room
      this._drawMotes(ctx, w, h, dt, "rgba(255,222,162,");
    }

    /* 4. MT. FUJI DUSK — serene fine-art twilight mirrored in calm lake + sakura petals */
    _drawFujiDusk(ctx, w, h, dt) {
      const hor = h * 0.78;
      const sky = ctx.createLinearGradient(0, 0, 0, hor);
      sky.addColorStop(0, "#0b1126");
      sky.addColorStop(0.42, "#1c2248");
      sky.addColorStop(0.74, "#4c3b64");
      sky.addColorStop(0.92, "#9a5f72");
      sky.addColorStop(1, "#d99280");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, hor + 2);

      // Faint twinkling twilight stars
      for (const s of this.stars) {
        const a = (0.18 + 0.58 * Math.abs(Math.sin(this.t * s.spd + s.phase))) * (1 - s.y / 0.5);
        if (a <= 0.02) continue;
        ctx.fillStyle = `rgba(255,248,240,${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2); ctx.fill();
      }

      // Soft horizon sun glow
      const hg = ctx.createRadialGradient(w * 0.5, hor, 12, w * 0.5, hor, w * 0.44);
      hg.addColorStop(0, "rgba(255,204,158,0.30)");
      hg.addColorStop(0.5, "rgba(218,128,136,0.10)");
      hg.addColorStop(1, "rgba(218,128,136,0)");
      ctx.fillStyle = hg; ctx.fillRect(0, 0, w, h);

      // Parallax shift for Mount Fuji (framed low so digits float in clear twilight sky)
      const fx = w * 0.5 + (this.px - 0.5) * -10;
      const fujiW = Math.min(w * 0.54, 580);
      const fujiH = Math.min(h * 0.22, 162);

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

        // Delicate dusk-tinted snow cap (low-glare so white timer pops!)
        ctx.fillStyle = signY > 0 ? "rgba(232,208,224,0.46)" : "rgba(220,190,214,0.18)";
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

      // Still Lake Kawaguchiko reflection
      const lake = ctx.createLinearGradient(0, hor, 0, h);
      lake.addColorStop(0, "#75526e");
      lake.addColorStop(0.32, "#2f2a4c");
      lake.addColorStop(1, "#0b0e1c");
      ctx.fillStyle = lake;
      ctx.fillRect(0, hor, w, h - hor);

      drawFuji(-0.72, 0.42);

      // Soft horizontal shimmering water ripples
      ctx.fillStyle = "rgba(255,218,200,0.16)";
      for (let i = 0; i < 18; i++) {
        const y = hor + 6 + (i / 18) * (h - hor - 14);
        const sw = 32 + Math.sin(this.t * 0.9 + i * 1.9) * 18 + i * 4;
        const x = fx + Math.sin(this.t * 0.25 + i * 0.8) * 120;
        ctx.fillRect(x - sw * 0.5, y, sw, 1.4);
      }

      // Gently drifting sakura petals
      for (const p of this.petals) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt;
        if (p.x > 1.06) p.x = -0.05;
        if (p.y > 1.06) { p.y = -0.05; p.x = Math.random(); }
        ctx.save();
        ctx.translate(p.x * w, p.y * h);
        ctx.rotate(p.rot);
        ctx.fillStyle = `rgba(255,205,220,${p.a})`;
        ctx.beginPath(); ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    /* 5. ZEN MINIMAL — Warm Paper Light, Matte Graphite, Pure OLED */
    _drawZen(ctx, w, h) {
      if (this.scene === "zen-paper") {
        ctx.fillStyle = "#f2eee6";
        ctx.fillRect(0, 0, w, h);
        // Whisper-soft warm paper corner gradient
        const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        g.addColorStop(0, "rgba(255,252,246,0.6)");
        g.addColorStop(1, "rgba(208,198,182,0.34)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      } else if (this.scene === "zen-oled") {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, w, h);
        // Ultra-faint architectural center dot field
        ctx.fillStyle = "rgba(255,255,255,0.032)";
        const step = 36;
        for (let y = step; y < h; y += step) {
          for (let x = step; x < w; x += step) {
            const dist = Math.hypot(x - this.px * w, y - this.py * h);
            const r = this.cursorFx && dist < 170 ? 1.6 : 0.9;
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else {
        // Matte Graphite
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, "#14161a"); g.addColorStop(1, "#1c1f26");
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }
    }

    /* 6. CUSTOM USER WALLPAPER + LIVE FX */
    _drawCustom(ctx, w, h, dt) {
      this._drawCoverImage(ctx, w, h, this.customWallpaperUrl, 1.05, 16);
      this._drawVignette(ctx, w, h, 0.25, 0.36);
      const ov = this.customOverlay || "rain-glass";
      if (ov === "rain-glass") this._drawRainyWindowOverlay(ctx, w, h, dt);
      else if (ov === "petals") this._drawPetalsOnly(ctx, w, h, dt);
      else if (ov === "motes") this._drawMotes(ctx, w, h, dt, "rgba(255,232,180,");
      else if (ov === "snow") this._drawSnow(ctx, w, h, dt);
    }

    _drawRainyWindowOverlay(ctx, w, h, dt) {
      for (const d of this.glassDrops) {
        if (d.stall > 0) d.stall -= dt;
        else {
          d.y += d.spd * dt;
          if (d.y > 1.08) { d.y = -0.05; d.x = Math.random(); }
        }
        ctx.fillStyle = "rgba(235,244,255,0.58)";
        ctx.beginPath(); ctx.ellipse(d.x * w, d.y * h, d.r * 0.85, d.r * 1.1, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    _drawPetalsOnly(ctx, w, h, dt) {
      for (const p of this.petals) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt;
        if (p.x > 1.06) p.x = -0.05;
        if (p.y > 1.06) { p.y = -0.05; p.x = Math.random(); }
        ctx.save(); ctx.translate(p.x * w, p.y * h); ctx.rotate(p.rot);
        ctx.fillStyle = `rgba(255,214,224,${p.a})`;
        ctx.beginPath(); ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    _drawCoverImage(ctx, w, h, src, scale, maxPan) {
      const img = this._getImage(src);
      ctx.fillStyle = "#080b12";
      ctx.fillRect(0, 0, w, h);
      if (!img) return;
      const breathe = this.motion === "still" ? scale : scale + 0.015 + Math.sin(this.t * 0.2) * 0.014;
      const ia = img.naturalWidth / Math.max(1, img.naturalHeight);
      const va = w / Math.max(1, h);
      const dw = va > ia ? w * breathe : h * breathe * ia;
      const dh = va > ia ? (w * breathe) / ia : h * breathe;
      const ox = (this.px - 0.5) * -Math.min(maxPan, (dw - w) * 0.5);
      const oy = (this.py - 0.5) * -Math.min(maxPan * 0.7, (dh - h) * 0.5);
      ctx.drawImage(img, (w - dw) * 0.5 + ox, (h - dh) * 0.5 + oy, dw, dh);
    }

    _drawMotes(ctx, w, h, dt, prefix) {
      for (const m of this.motes) {
        m.x += m.vx * dt; m.y += m.vy * dt;
        if (m.y < -0.04) { m.y = 1.04; m.x = Math.random(); }
        if (m.x < -0.04) m.x = 1.04; if (m.x > 1.04) m.x = -0.04;
        const glow = 0.2 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(this.t * 1.4 + m.phase), 2);
        const mx = m.x * w + (this.px - 0.5) * -14;
        const my = m.y * h + (this.py - 0.5) * -10;
        const g = ctx.createRadialGradient(mx, my, 0.2, mx, my, m.r * 3.8);
        g.addColorStop(0, `${prefix}${glow.toFixed(3)})`);
        g.addColorStop(1, `${prefix}0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(mx, my, m.r * 3.8, 0, Math.PI * 2); ctx.fill();
      }
    }

    _drawSnow(ctx, w, h, dt) {
      for (const s of this.snow) {
        s.y += s.spd * dt;
        s.x += Math.sin(this.t * 0.7 + s.phase) * 0.014 * dt;
        if (s.y > 1.05) { s.y = -0.04; s.x = Math.random(); }
        ctx.fillStyle = `rgba(242,248,255,${s.a})`;
        ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2); ctx.fill();
      }
    }

    _drawVignette(ctx, w, h, innerA, outerA) {
      const vg = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.16, w * 0.5, h * 0.5, Math.max(w, h) * 0.74);
      vg.addColorStop(0, `rgba(4,6,12,${innerA})`);
      vg.addColorStop(1, `rgba(4,6,12,${outerA})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    }

    _drawCursorBloom(ctx, w, h) {
      if (!this.cursorFx || this.motion === "still") return;
      const lightPaper = this.theme === "zen" && this.scene === "zen-paper";
      const bx = this.px * w, by = this.py * h;
      const rad = Math.min(w, h) * 0.36;
      const g = ctx.createRadialGradient(bx, by, 8, bx, by, rad);
      if (lightPaper) {
        g.addColorStop(0, "rgba(255,255,255,0.42)");
        g.addColorStop(1, "rgba(255,255,255,0)");
      } else {
        g.addColorStop(0, "rgba(255,255,255,0.085)");
        g.addColorStop(1, "rgba(255,255,255,0)");
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    _drawRipples(ctx, dt) {
      if (!this.ripples.length) return;
      const lightPaper = this.theme === "zen" && this.scene === "zen-paper";
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += Math.max(dt, 0.016) * 200;
        rp.a -= Math.max(dt, 0.016) * 0.62;
        if (rp.a <= 0.01) { this.ripples.splice(i, 1); continue; }
        ctx.strokeStyle = lightPaper ? `rgba(28,28,26,${rp.a.toFixed(3)})` : `rgba(255,255,255,${rp.a.toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  window.SceneEngine = SceneEngine;
})();
