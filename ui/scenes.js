/* FocusPane — Live Animated Wallpaper + Atmospheric Canvas Engine
 * Renders:
 *   - Real-world / Anime wallpapers (bundled offline in ui/wallpapers/)
 *     WITH live parallax, subtle Ken Burns breathing, rain, fog, snow,
 *     drifting fireflies, volumetric rays, taillight/lamp pulse & click ripples!
 *   - Procedural scenes: fog-drive, rainforest, ocean, dusk
 *   - Theme backdrops: bokeh (Ref 2), liquid (Ref 3), nothing (Ref 1)
 *   - Custom user wallpaper with selectable live overlay
 * Automatically caps FPS (~30fps full / 15fps low) & pauses when hidden.
 */
(function () {
  const WALLPAPERS = {
    "car-rain":      "wallpapers/car-rain.jpg",
    "car-drift":     "wallpapers/car-drift.jpg",
    "konbini-rain":  "wallpapers/konbini-rain.jpg",
    "forest-stream": "wallpapers/forest-stream.jpg",
    "samurai-mist":  "wallpapers/samurai-mist.jpg",
  };

  class SceneEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.mode = "scenic";
      this.scene = "car-rain";
      this.customWallpaperUrl = "";
      this.customOverlay = "rain-mist";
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

      // Smoothed cursor parallax coordinates (0..1)
      this.targetPX = 0.5;
      this.targetPY = 0.5;
      this.px = 0.5;
      this.py = 0.5;

      // Image cache
      this.images = {};
      this.ripples = [];

      // Pre-allocated particle pools
      this.rain = [];
      this.snow = [];
      this.fireflies = [];
      this.fog = [];
      this.petals = [];
      this.streaks = [];
      this.clouds = [];
      this.stars = [];
      this.bokeh = [];
      this.pineLayers = [];

      this._initPools();
      this._bindEvents();
    }

    _initPools() {
      for (let i = 0; i < 120; i++) {
        this.rain.push({
          x: Math.random(), y: Math.random(),
          len: 14 + Math.random() * 26,
          spd: 0.65 + Math.random() * 0.65,
          a: 0.08 + Math.random() * 0.24,
          lw: Math.random() < 0.3 ? 1.25 : 0.85,
        });
      }
      for (let i = 0; i < 70; i++) {
        this.snow.push({
          x: Math.random(), y: Math.random(),
          r: 1.0 + Math.random() * 2.4,
          spd: 0.04 + Math.random() * 0.09,
          drift: Math.random() * Math.PI * 2,
          a: 0.25 + Math.random() * 0.5,
        });
      }
      for (let i = 0; i < 28; i++) {
        this.fireflies.push({
          x: Math.random(), y: 0.2 + Math.random() * 0.72,
          r: 1.3 + Math.random() * 2.4,
          phase: Math.random() * Math.PI * 2,
          vx: (Math.random() - 0.5) * 0.011,
          vy: -0.005 - Math.random() * 0.01,
        });
      }
      for (let i = 0; i < 16; i++) {
        this.fog.push({
          x: Math.random() * 1.4 - 0.2,
          y: 0.34 + Math.random() * 0.52,
          rx: 0.18 + Math.random() * 0.25,
          ry: 0.07 + Math.random() * 0.1,
          spd: 0.006 + Math.random() * 0.014,
          a: 0.06 + Math.random() * 0.09,
          layer: i % 2,
        });
      }
      for (let i = 0; i < 24; i++) {
        this.petals.push({
          x: Math.random(), y: Math.random(),
          rx: 2 + Math.random() * 3.2,
          ry: 1.1 + Math.random() * 1.8,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 2.2,
          vx: 0.018 + Math.random() * 0.028,
          vy: 0.016 + Math.random() * 0.026,
          a: 0.25 + Math.random() * 0.5,
        });
      }
      for (let i = 0; i < 26; i++) {
        this.streaks.push({
          x: Math.random(), y: 0.2 + Math.random() * 0.7,
          len: 50 + Math.random() * 110,
          spd: 0.25 + Math.random() * 0.45,
          a: 0.04 + Math.random() * 0.08,
        });
      }
      for (let i = 0; i < 10; i++) {
        this.clouds.push({
          x: Math.random() * 1.4 - 0.2, y: 0.2 + Math.random() * 0.42,
          scale: 0.55 + Math.random() * 1.05,
          spd: 0.003 + Math.random() * 0.006,
          a: 0.22 + Math.random() * 0.28,
        });
      }
      for (let i = 0; i < 75; i++) {
        this.stars.push({
          x: Math.random(), y: Math.random() * 0.65,
          r: 0.6 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          spd: 0.6 + Math.random() * 1.6,
        });
      }
      const bCols = [[255,62,165],[163,74,255],[255,146,68],[92,138,255],[255,102,196],[118,60,235]];
      for (let i = 0; i < 12; i++) {
        this.bokeh.push({
          x: Math.random(), y: Math.random(),
          r: 0.09 + Math.random() * 0.18,
          vx: (Math.random() - 0.5) * 0.012,
          vy: (Math.random() - 0.5) * 0.009,
          c: bCols[i % bCols.length],
          a: 0.28 + Math.random() * 0.32,
          phase: Math.random() * Math.PI * 2,
        });
      }
      for (let layer = 0; layer < 3; layer++) {
        const trees = [];
        const count = 18 + layer * 8;
        for (let i = 0; i <= count; i++) {
          trees.push({
            u: i / count,
            h: 0.16 + Math.random() * 0.16 + layer * 0.05,
            w: 0.032 + Math.random() * 0.028,
            phase: Math.random() * Math.PI * 2,
          });
        }
        this.pineLayers.push(trees);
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
        if (e.target.closest("button, input, select, .drawer, .music-popover, .mode-dock, .sub-dock, .mini-shell")) return;
        this.ripples.push({ x: e.clientX, y: e.clientY, r: 4, a: 0.42 });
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

    configure({ mode, scene, motion, cursorFx, accent, customWallpaperUrl, customOverlay }) {
      if (mode) this.mode = mode;
      if (scene) this.scene = scene;
      if (motion) this.motion = motion;
      if (typeof cursorFx === "boolean") this.cursorFx = cursorFx;
      if (accent) this.accent = accent;
      if (typeof customWallpaperUrl === "string") this.customWallpaperUrl = customWallpaperUrl;
      if (customOverlay) this.customOverlay = customOverlay;

      if (this.mode === "scenic") {
        if (WALLPAPERS[this.scene]) this._getImage(WALLPAPERS[this.scene]);
        else if (this.scene === "custom" && this.customWallpaperUrl) this._getImage(this.customWallpaperUrl);
      }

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

        // Smooth spring follow for cursor parallax
        const follow = this.cursorFx ? 0.08 : 0.02;
        this.px += ((this.cursorFx ? this.targetPX : 0.5) - this.px) * follow;
        this.py += ((this.cursorFx ? this.targetPY : 0.5) - this.py) * follow;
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
      if (this.mode === "nothing") {
        this._drawNothing(ctx, w, h);
      } else if (this.mode === "bokeh") {
        this._drawBokeh(ctx, w, h, dt);
      } else if (this.mode === "liquid") {
        this._drawLiquid(ctx, w, h);
      } else if (WALLPAPERS[this.scene] || (this.scene === "custom" && this.customWallpaperUrl)) {
        this._drawWallpaperScene(ctx, w, h, dt);
      } else if (this.scene === "rainforest") {
        this._drawRainforest(ctx, w, h, dt);
      } else if (this.scene === "ocean") {
        this._drawOcean(ctx, w, h, dt);
      } else if (this.scene === "dusk") {
        this._drawDusk(ctx, w, h, dt);
      } else {
        this._drawFogDrive(ctx, w, h, dt);
      }

      // Click glass ripples on top
      this._drawRipples(ctx, dt);
    }

    /* === REALISTIC & ANIME LIVE WALLPAPER ENGINE === */
    _drawWallpaperScene(ctx, w, h, dt) {
      const src = this.scene === "custom" ? this.customWallpaperUrl : WALLPAPERS[this.scene];
      const img = this._getImage(src);
      ctx.fillStyle = "#080b12";
      ctx.fillRect(0, 0, w, h);

      if (img) {
        // Cover-fit + subtle breathing zoom + smooth cursor parallax!
        const breathe = this.motion === "still" ? 1.03 : 1.06 + Math.sin(this.t * 0.22) * 0.022;
        const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const viewAspect = w / Math.max(1, h);
        let dw, dh;
        if (viewAspect > imgAspect) {
          dw = w * breathe;
          dh = dw / imgAspect;
        } else {
          dh = h * breathe;
          dw = dh * imgAspect;
        }
        const panX = (this.px - 0.5) * -Math.min(28, (dw - w) * 0.5);
        const panY = (this.py - 0.5) * -Math.min(18, (dh - h) * 0.5);
        ctx.drawImage(img, (w - dw) * 0.5 + panX, (h - dh) * 0.5 + panY, dw, dh);
      }

      // Tailored atmospheric lighting + live particle overlays
      if (this.scene === "car-rain") {
        this._drawVignette(ctx, w, h, 0.34, 0.44);
        this._drawFog(ctx, w, h, dt, "rgba(170,198,225,", 0.9);
        this._drawRain(ctx, w, h, dt, 0.92, "rgba(215,232,248,");
        // Subtle pulsing red taillight reflection bloom on wet asphalt
        const pulse = 0.14 + Math.sin(this.t * 1.4) * 0.04;
        const rg = ctx.createRadialGradient(w * 0.61, h * 0.86, 8, w * 0.61, h * 0.86, w * 0.24);
        rg.addColorStop(0, `rgba(255,48,66,${pulse})`);
        rg.addColorStop(1, "rgba(255,40,56,0)");
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, w, h);
      } else if (this.scene === "car-drift") {
        this._drawVignette(ctx, w, h, 0.42, 0.38);
        this._drawSpeedStreaks(ctx, w, h, dt);
        this._drawFog(ctx, w, h, dt, "rgba(225,228,242,", 1.25);
        // Subtle warm headlight shimmer
        const g = ctx.createRadialGradient(w * 0.56, h * 0.72, 10, w * 0.56, h * 0.72, w * 0.26);
        g.addColorStop(0, `rgba(255,195,120,${0.08 + Math.sin(this.t * 2.1) * 0.025})`);
        g.addColorStop(1, "rgba(255,180,100,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      } else if (this.scene === "konbini-rain") {
        this._drawVignette(ctx, w, h, 0.36, 0.38);
        // Gentle warm storefront breathing glow
        const wg = ctx.createRadialGradient(w * 0.48, h * 0.67, 10, w * 0.48, h * 0.67, w * 0.34);
        wg.addColorStop(0, `rgba(255,212,138,${0.10 + Math.sin(this.t * 0.9) * 0.025})`);
        wg.addColorStop(1, "rgba(255,196,110,0)");
        ctx.fillStyle = wg;
        ctx.fillRect(0, 0, w, h);
        this._drawRain(ctx, w, h, dt, 0.85, "rgba(205,232,240,");
        this._drawFireflies(ctx, w, h, dt, "rgba(255,228,155,", 10);
      } else if (this.scene === "forest-stream") {
        this._drawVignette(ctx, w, h, 0.36, 0.32);
        this._drawSunbeams(ctx, w, h, "rgba(255,236,178,");
        this._drawFireflies(ctx, w, h, dt, "rgba(248,242,155,", 22);
      } else if (this.scene === "samurai-mist") {
        this._drawVignette(ctx, w, h, 0.28, 0.34);
        this._drawFog(ctx, w, h, dt, "rgba(225,228,232,", 1.0);
        this._drawPetals(ctx, w, h, dt);
      } else if (this.scene === "custom") {
        this._drawVignette(ctx, w, h, 0.32, 0.32);
        const ov = this.customOverlay || "rain-mist";
        if (ov === "rain" || ov === "rain-mist") this._drawRain(ctx, w, h, dt, 0.85, "rgba(215,232,248,");
        if (ov === "fog" || ov === "rain-mist") this._drawFog(ctx, w, h, dt, "rgba(200,214,228,", 0.95);
        if (ov === "fireflies") this._drawFireflies(ctx, w, h, dt, "rgba(255,235,165,", 22);
        if (ov === "snow") this._drawSnow(ctx, w, h, dt);
      }
    }

    _drawVignette(ctx, w, h, topDark, edgeDark) {
      const vg = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.14, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      vg.addColorStop(0, `rgba(4,6,12,${topDark * 0.55})`);
      vg.addColorStop(1, `rgba(4,6,12,${edgeDark})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
    }

    _drawRain(ctx, w, h, dt, speed, colorPrefix) {
      ctx.lineCap = "round";
      for (const d of this.rain) {
        d.y += d.spd * dt * speed;
        d.x -= d.spd * dt * 0.14 * speed;
        if (d.y > 1.08) { d.y = -0.06; d.x = Math.random() * 1.18; }
        if (d.x < -0.08) d.x = 1.08;
        const x1 = d.x * w, y1 = d.y * h;
        ctx.strokeStyle = `${colorPrefix}${d.a})`;
        ctx.lineWidth = d.lw;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - 4, y1 + d.len);
        ctx.stroke();
      }
    }

    _drawSnow(ctx, w, h, dt) {
      for (const s of this.snow) {
        s.y += s.spd * dt;
        s.x += Math.sin(this.t * 0.8 + s.drift) * 0.015 * dt;
        if (s.y > 1.05) { s.y = -0.05; s.x = Math.random(); }
        ctx.fillStyle = `rgba(240,248,255,${s.a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawFog(ctx, w, h, dt, colorPrefix, speedMult) {
      for (const p of this.fog) {
        p.x += p.spd * dt * speedMult * (p.layer === 1 ? 1.3 : 0.75);
        if (p.x > 1.35) p.x = -0.35;
        const px = p.x * w + (this.px - 0.5) * (p.layer === 1 ? -22 : -10);
        const py = p.y * h;
        const rx = p.rx * w, ry = p.ry * h;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
        g.addColorStop(0, `${colorPrefix}${p.a.toFixed(3)})`);
        g.addColorStop(1, `${colorPrefix}0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawFireflies(ctx, w, h, dt, colorPrefix, limit = 24) {
      for (let i = 0; i < Math.min(limit, this.fireflies.length); i++) {
        const f = this.fireflies[i];
        f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.y < 0.16) { f.y = 0.94; f.x = Math.random(); }
        if (f.x < 0) f.x = 1; if (f.x > 1) f.x = 0;
        const glow = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(this.t * 1.8 + f.phase), 2);
        const px = f.x * w + (this.px - 0.5) * -14;
        const py = f.y * h + (this.py - 0.5) * -10;
        const g = ctx.createRadialGradient(px, py, 0.2, px, py, f.r * 5.2);
        g.addColorStop(0, `${colorPrefix}${(glow * 0.85).toFixed(3)})`);
        g.addColorStop(0.4, `${colorPrefix}${(glow * 0.26).toFixed(3)})`);
        g.addColorStop(1, `${colorPrefix}0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, f.r * 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawSunbeams(ctx, w, h, colorPrefix) {
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const bx = w * (0.28 + i * 0.19) + Math.sin(this.t * 0.35 + i) * 28 + (this.px - 0.5) * 18;
        const a = 0.045 + Math.sin(this.t * 0.55 + i * 1.7) * 0.02;
        const g = ctx.createLinearGradient(bx, 0, bx + 160, h * 0.85);
        g.addColorStop(0, `${colorPrefix}${a.toFixed(3)})`);
        g.addColorStop(1, `${colorPrefix}0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(bx - 40, 0);
        ctx.lineTo(bx + 60, 0);
        ctx.lineTo(bx + 260, h);
        ctx.lineTo(bx + 90, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawPetals(ctx, w, h, dt) {
      for (const p of this.petals) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt;
        if (p.x > 1.06) p.x = -0.04;
        if (p.y > 1.06) { p.y = -0.04; p.x = Math.random(); }
        ctx.save();
        ctx.translate(p.x * w, p.y * h);
        ctx.rotate(p.rot);
        ctx.fillStyle = `rgba(235,235,240,${p.a})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawSpeedStreaks(ctx, w, h, dt) {
      ctx.strokeStyle = "rgba(210,222,255,0.08)";
      ctx.lineWidth = 1.2;
      for (const s of this.streaks) {
        s.x -= s.spd * dt;
        if (s.x < -0.15) { s.x = 1.15; s.y = 0.2 + Math.random() * 0.72; }
        ctx.beginPath();
        ctx.moveTo(s.x * w, s.y * h);
        ctx.lineTo(s.x * w + s.len, s.y * h);
        ctx.stroke();
      }
    }

    _drawRipples(ctx, dt) {
      if (!this.ripples.length) return;
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += Math.max(dt, 0.016) * 210;
        rp.a -= Math.max(dt, 0.016) * 0.65;
        if (rp.a <= 0.01) { this.ripples.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(255,255,255,${rp.a.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    /* === THEME BACKDROPS === */
    _drawNothing(ctx, w, h) {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);
      const cx = w * 0.5 + (this.px - 0.5) * -12;
      const cy = h * 0.5 + (this.py - 0.5) * -10;
      const maxR = Math.min(w, h) * 0.48;
      for (let rIdx = 1; rIdx <= 9; rIdx++) {
        const rad = (rIdx / 9) * maxR + Math.sin(this.t * 0.5 + rIdx * 0.6) * 2.5;
        const count = Math.max(12, rIdx * 10);
        const rot = this.t * (rIdx % 2 === 0 ? 0.015 : -0.012);
        const dotR = rIdx > 6 ? 1.1 : 1.45;
        ctx.fillStyle = `rgba(255,255,255,${(0.03 + 0.045 * (1 - rIdx / 11)).toFixed(3)})`;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + rot;
          const x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad;
          ctx.moveTo(x + dotR, y); ctx.arc(x, y, dotR, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }

    _drawBokeh(ctx, w, h, dt) {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#1c0d3d"); bg.addColorStop(0.5, "#3a146b"); bg.addColorStop(1, "#1e0c42");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      const minDim = Math.min(w, h);
      for (const orb of this.bokeh) {
        orb.x += orb.vx * dt; orb.y += orb.vy * dt;
        if (orb.x < -0.25) orb.x = 1.25; if (orb.x > 1.25) orb.x = -0.25;
        if (orb.y < -0.25) orb.y = 1.25; if (orb.y > 1.25) orb.y = -0.25;
        const px = orb.x * w + (this.px - 0.5) * 44 * (orb.r * 3);
        const py = orb.y * h + (this.py - 0.5) * 32 * (orb.r * 3);
        const r = orb.r * minDim * (1 + Math.sin(this.t * 0.6 + orb.phase) * 0.08);
        const g = ctx.createRadialGradient(px, py, r * 0.08, px, py, r);
        const [cr, cg, cb] = orb.c;
        g.addColorStop(0, `rgba(${cr},${cg},${cb},${orb.a})`);
        g.addColorStop(0.58, `rgba(${cr},${cg},${cb},${orb.a * 0.68})`);
        g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
      }
      this._drawVignette(ctx, w, h, 0.05, 0.42);
    }

    _drawLiquid(ctx, w, h) {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#1d1042"); bg.addColorStop(0.45, "#2b1963");
      bg.addColorStop(0.85, "#422782"); bg.addColorStop(1, "#5c3b9c");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2; i++) {
        ctx.save(); ctx.beginPath();
        const yOff = h * (0.28 + i * 0.34) + Math.sin(this.t * 0.35 + i * 1.9) * 18 + (this.py - 0.5) * 18;
        ctx.moveTo(-40, h + 40);
        ctx.bezierCurveTo(w * 0.25, yOff - 90 + Math.sin(this.t * 0.4) * 28,
          w * 0.62, yOff + 130 + Math.cos(this.t * 0.32) * 26, w + 60, yOff - 120);
        ctx.lineTo(w + 60, h + 40); ctx.closePath();
        const grad = ctx.createLinearGradient(0, yOff - 100, w, h);
        grad.addColorStop(0, i === 0 ? "rgba(155,118,255,0.2)" : "rgba(210,185,255,0.13)");
        grad.addColorStop(1, i === 0 ? "rgba(30,14,68,0.3)" : "rgba(24,12,54,0.38)");
        ctx.fillStyle = grad; ctx.fill();
        ctx.strokeStyle = "rgba(230,215,255,0.14)"; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.restore();
      }
      const step = Math.max(18, Math.round(Math.min(w, h) / 34));
      ctx.fillStyle = "rgba(225,205,255,0.12)";
      for (let y = step; y < h * 0.72; y += step) {
        const yFade = 1 - y / (h * 0.78);
        for (let x = step; x < w; x += step) {
          const dist = Math.hypot(x - this.px * w, y - this.py * h);
          const hoverBoost = this.cursorFx ? Math.max(0, 1 - dist / 210) * 1.6 : 0;
          const wave = Math.sin(x * 0.008 + this.t * 0.45) * Math.cos(y * 0.01 - this.t * 0.28);
          const r = Math.max(0, (wave * 0.5 + 0.55) * 2.0 * yFade + hoverBoost);
          if (r < 0.35) continue;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (this.cursorFx) {
        const pg = ctx.createRadialGradient(this.px * w, this.py * h, 10, this.px * w, this.py * h, Math.min(w, h) * 0.44);
        pg.addColorStop(0, "rgba(176,142,255,0.22)");
        pg.addColorStop(1, "rgba(176,142,255,0)");
        ctx.fillStyle = pg; ctx.fillRect(0, 0, w, h);
      }
    }

    /* === PROCEDURAL SCENIC FALLBACKS === */
    _drawFogDrive(ctx, w, h, dt) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#070c14"); sky.addColorStop(0.4, "#101b29"); sky.addColorStop(1, "#0a0f16");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#0e1722";
      ctx.beginPath(); ctx.moveTo(0, h * 0.8);
      for (let i = 0; i <= 12; i++) ctx.lineTo((i / 12) * w, h * 0.65 - Math.sin(i * 0.9 + 1.2) * h * 0.065);
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
      this._drawFog(ctx, w, h, dt, "rgba(178,205,230,", 0.9);
      const roadY = h * 0.79;
      ctx.fillStyle = "#0a0f17"; ctx.fillRect(0, roadY, w, h - roadY);
      const carScale = Math.min(w * 0.34, 340);
      const cx = w * 0.5 - carScale * 0.5 + (this.px - 0.5) * -10, cy = roadY + 20, ch = carScale * 0.26;
      const tail = ctx.createRadialGradient(cx + carScale * 0.04, cy - ch * 0.42, 3, cx, cy - ch * 0.36, carScale * 0.32);
      tail.addColorStop(0, "rgba(255,68,78,0.28)"); tail.addColorStop(1, "rgba(255,40,60,0)");
      ctx.fillStyle = tail; ctx.beginPath(); ctx.arc(cx, cy - ch * 0.36, carScale * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#06090f";
      ctx.beginPath(); ctx.moveTo(cx + carScale * 0.03, cy - ch * 0.14);
      ctx.quadraticCurveTo(cx + carScale * 0.02, cy - ch * 0.48, cx + carScale * 0.09, cy - ch * 0.56);
      ctx.lineTo(cx + carScale * 0.25, cy - ch * 0.62);
      ctx.quadraticCurveTo(cx + carScale * 0.42, cy - ch * 1.04, cx + carScale * 0.58, cy - ch * 0.96);
      ctx.quadraticCurveTo(cx + carScale * 0.72, cy - ch * 0.74, cx + carScale * 0.88, cy - ch * 0.55);
      ctx.quadraticCurveTo(cx + carScale * 0.99, cy - ch * 0.46, cx + carScale * 0.97, cy - ch * 0.16);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ff4d5a"; ctx.fillRect(cx + carScale * 0.048, cy - ch * 0.46, carScale * 0.055, 3.2);
      ctx.fillStyle = "#eef6ff"; ctx.fillRect(cx + carScale * 0.895, cy - ch * 0.40, carScale * 0.052, 3);
      [0.21, 0.79].forEach((u) => {
        ctx.fillStyle = "#04060a"; ctx.beginPath(); ctx.arc(cx + carScale * u, cy - ch * 0.14, ch * 0.25, 0, Math.PI * 2); ctx.fill();
      });
    }

    _drawRainforest(ctx, w, h, dt) {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#091b1a"); bg.addColorStop(0.5, "#12322d"); bg.addColorStop(1, "#091a16");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      const cols = ["#153a33","#0e2924","#071815"], ys = [0.7, 0.81, 0.93];
      for (let l = 0; l < 3; l++) {
        ctx.fillStyle = cols[l]; const by = ys[l] * h;
        ctx.fillRect(0, by - 4, w, h - by + 8);
        for (const tr of this.pineLayers[l]) {
          const sway = Math.sin(this.t * 0.42 + tr.phase) * 2.5;
          const x = tr.u * w, th = tr.h * h * 0.92, tw = tr.w * w * 1.08;
          for (let tier = 0; tier < 3; tier++) {
            const topY = by - th * (0.58 + tier * 0.21), botY = by - th * (tier * 0.18), hw = tw * (0.62 - tier * 0.15);
            ctx.beginPath(); ctx.moveTo(x + sway, topY); ctx.lineTo(x + hw, botY); ctx.lineTo(x - hw, botY); ctx.closePath(); ctx.fill();
          }
        }
      }
      this._drawRain(ctx, w, h, dt, 0.9, "rgba(210,240,232,");
      this._drawFireflies(ctx, w, h, dt, "rgba(255,238,165,", 20);
    }

    _drawOcean(ctx, w, h, dt) {
      const hor = h * 0.83;
      const sky = ctx.createLinearGradient(0, 0, 0, hor);
      sky.addColorStop(0, "#4f8bb0"); sky.addColorStop(0.55, "#77a9be"); sky.addColorStop(1, "#bccbc5");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, hor + 4);
      for (const c of this.clouds) {
        c.x += c.spd * dt; if (c.x > 1.3) c.x = -0.3;
        const cx = c.x * w + (this.px - 0.5) * -14, cy = c.y * h, s = 48 * c.scale;
        [[-1.2,0.18,0.72],[-0.5,-0.18,0.88],[0.35,-0.08,0.78],[1.05,0.2,0.62]].forEach(([ox,oy,rr]) => {
          const r = s * rr;
          const g = ctx.createRadialGradient(cx + ox * s, cy + oy * s, r * 0.1, cx + ox * s, cy + oy * s, r);
          g.addColorStop(0, `rgba(255,255,255,${c.a})`); g.addColorStop(1, "rgba(242,248,250,0)");
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx + ox * s, cy + oy * s, r, 0, Math.PI * 2); ctx.fill();
        });
      }
      const sea = ctx.createLinearGradient(0, hor, 0, h);
      sea.addColorStop(0, "#104c6d"); sea.addColorStop(1, "#07263d");
      ctx.fillStyle = sea; ctx.fillRect(0, hor, w, h - hor);
      ctx.fillStyle = "rgba(225,244,252,0.22)";
      for (let i = 0; i < 16; i++) {
        const y = hor + 4 + (i / 16) * (h - hor - 8);
        const sw = 30 + Math.sin(this.t * 1.1 + i * 2) * 18 + i * 3;
        const x = ((i * 0.21 + this.t * 0.012 * (i % 2 ? -1 : 1) + 10) % 1) * w;
        ctx.fillRect(x - sw * 0.5, y, sw, 1.5);
      }
    }

    _drawDusk(ctx, w, h, dt) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#10142c"); sky.addColorStop(0.38, "#2c2454");
      sky.addColorStop(0.7, "#7b4668"); sky.addColorStop(0.88, "#d48470"); sky.addColorStop(1, "#2a1b2e");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      for (const s of this.stars) {
        const a = (0.2 + 0.65 * Math.abs(Math.sin(this.t * s.spd + s.phase))) * (1 - s.y / 0.72);
        if (a <= 0.02) continue;
        ctx.fillStyle = `rgba(255,246,236,${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#1a1326"; ctx.beginPath(); ctx.moveTo(0, h);
      for (let i = 0; i <= 14; i++) ctx.lineTo((i / 14) * w, h * 0.86 - Math.sin(i * 0.7 + 0.5) * h * 0.045);
      ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
      this._drawFireflies(ctx, w, h, dt, "rgba(255,224,194,", 16);
    }
  }

  window.SceneEngine = SceneEngine;
})();
