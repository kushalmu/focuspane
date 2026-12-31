/* FocusPane v6.1 — Silky 60 FPS GPU/Canvas Live Scene Engine
 * Built-in atmospheric themes (100% offline, <10 KB, zero video bloat):
 *   nothing | apple (5 moods) | rain | forest | cosmos | dusk | snow | lofi
 * Untouched user wallpapers (pack:*) stream 1:1 verbatim with canvas paused!
 */
(function () {
  const BUILTIN_ATMOS = new Set(["rain", "forest", "cosmos", "dusk", "snow", "lofi"]);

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

  class SceneEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: true });
      this.theme = "nothing";
      this.scene = "midnight";
      this.motion = "full";
      this.cursorFx = true;
      this.timerActive = false;
      this.raf = null;
      this.running = false;
      this.lastFrame = 0;
      this.t = 0;
      this.w = 1160;
      this.h = 720;
      this.dpr = 1;
      this.isTouch = window.matchMedia?.("(hover: none) and (pointer: coarse)").matches || false;
      this.targetPX = 0.5;
      this.targetPY = 0.5;
      this.px = 0.5;
      this.py = 0.5;
      this.ripples = [];
      this.pulses = [];
      this.particles = [];
      this.bloom = makeRadialSprite(220, [[0, "rgba(255,255,255,0.11)"], [0.5, "rgba(255,255,255,0.03)"], [1, "rgba(255,255,255,0)"]]);
      this.glowWarm = makeRadialSprite(128, [[0, "rgba(255,208,140,0.55)"], [0.45, "rgba(255,168,90,0.14)"], [1, "rgba(255,168,90,0)"]]);
      this.glowFirefly = makeRadialSprite(96, [[0, "rgba(182,255,190,0.75)"], [0.35, "rgba(110,231,183,0.18)"], [1, "rgba(110,231,183,0)"]]);
      this.glowBlue = makeRadialSprite(128, [[0, "rgba(147,197,253,0.42)"], [0.5, "rgba(99,102,241,0.10)"], [1, "rgba(99,102,241,0)"]]);
      this._bindEvents();
    }

    _bindEvents() {
      const resize = () => {
        const cap = this.isTouch ? 1.5 : 1.25;
        this.dpr = Math.min(window.devicePixelRatio || 1, cap);
        this.w = Math.max(1, window.innerWidth);
        this.h = Math.max(1, window.innerHeight);
        this.canvas.width = Math.round(this.w * this.dpr);
        this.canvas.height = Math.round(this.h * this.dpr);
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this._seedParticles();
        this.drawFrame(0);
      };
      let rt = null;
      const debouncedResize = () => {
        clearTimeout(rt);
        rt = setTimeout(resize, 60);
      };
      window.addEventListener("resize", debouncedResize, { passive: true });
      window.addEventListener("orientationchange", () => setTimeout(resize, 160), { passive: true });
      if (!this.isTouch) {
        window.addEventListener("pointermove", (e) => {
          this.targetPX = e.clientX / Math.max(1, this.w);
          this.targetPY = e.clientY / Math.max(1, this.h);
        }, { passive: true });
      }
      window.addEventListener("pointerdown", (e) => {
        if (!this.cursorFx || this.motion === "still") return;
        if (this.theme.startsWith("pack:") || this.theme === "custom") return;
        if (e.target.closest("button, input, select, .settings-modal, .player-card, .mini-shell")) return;
        this.ripples.push({ x: e.clientX, y: e.clientY, r: 4, a: 0.38, red: this.theme === "nothing" || this.theme === "dusk" });
        if (this.ripples.length > 5) this.ripples.shift();
        if (this.theme === "nothing") {
          this.pulses.push({ x: e.clientX, y: e.clientY, r: 8, maxR: Math.max(this.w, this.h) * 0.72, a: 0.85, spd: 580, red: true });
        }
      }, { passive: true });
      resize();
    }

    _seedParticles() {
      const th = this.theme;
      const mobile = this.w < 768;
      this.particles = [];
      if (th === "rain") {
        const n = mobile ? 56 : 96;
        for (let i = 0; i < n; i++) {
          this.particles.push({
            x: Math.random() * this.w, y: Math.random() * this.h,
            len: 16 + Math.random() * 28,
            vy: 340 + Math.random() * 320,
            vx: -48 - Math.random() * 34,
            a: 0.08 + Math.random() * 0.22,
            lw: 0.8 + Math.random() * 0.9,
          });
        }
        const drops = mobile ? 14 : 24;
        for (let i = 0; i < drops; i++) {
          this.particles.push({
            kind: "bokeh",
            x: Math.random() * this.w, y: Math.random() * this.h,
            r: 22 + Math.random() * 48,
            a: 0.05 + Math.random() * 0.08,
            ph: Math.random() * Math.PI * 2,
          });
        }
      } else if (th === "forest") {
        const n = mobile ? 20 : 34;
        for (let i = 0; i < n; i++) {
          this.particles.push({
            x: Math.random() * this.w, y: Math.random() * this.h,
            r: 16 + Math.random() * 26,
            vx: -6 + Math.random() * 14,
            vy: -14 - Math.random() * 14,
            ph: Math.random() * Math.PI * 2,
            sp: 0.9 + Math.random() * 1.4,
          });
        }
      } else if (th === "cosmos") {
        const n = mobile ? 75 : 140;
        for (let i = 0; i < n; i++) {
          this.particles.push({
            x: Math.random() * this.w, y: Math.random() * this.h,
            r: 0.6 + Math.random() * 1.5,
            a: 0.25 + Math.random() * 0.65,
            tw: 0.6 + Math.random() * 1.8,
            ph: Math.random() * Math.PI * 2,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 3,
          });
        }
      } else if (th === "dusk") {
        const n = mobile ? 18 : 30;
        for (let i = 0; i < n; i++) {
          this.particles.push({
            x: Math.random() * this.w, y: Math.random() * this.h,
            rx: 3 + Math.random() * 4.5, ry: 1.5 + Math.random() * 2.5,
            vx: 14 + Math.random() * 26,
            vy: 22 + Math.random() * 28,
            rot: Math.random() * Math.PI,
            vr: (Math.random() - 0.5) * 1.6,
            ph: Math.random() * Math.PI * 2,
            a: 0.35 + Math.random() * 0.45,
          });
        }
      } else if (th === "snow") {
        const n = mobile ? 52 : 95;
        for (let i = 0; i < n; i++) {
          const z = 0.4 + Math.random() * 0.8;
          this.particles.push({
            x: Math.random() * this.w, y: Math.random() * this.h,
            r: 1.1 + z * 2.1,
            vy: 22 + z * 42,
            sw: 0.5 + Math.random() * 1.1,
            amp: 12 + Math.random() * 24,
            ph: Math.random() * Math.PI * 2,
            a: 0.2 + z * 0.45,
          });
        }
      } else if (th === "lofi") {
        const n = mobile ? 12 : 20;
        for (let i = 0; i < n; i++) {
          this.particles.push({
            x: Math.random() * this.w, y: Math.random() * this.h,
            r: 36 + Math.random() * 74,
            vx: (Math.random() - 0.5) * 8,
            vy: -6 - Math.random() * 10,
            ph: Math.random() * Math.PI * 2,
            a: 0.14 + Math.random() * 0.22,
          });
        }
      }
    }

    pulse(strength = 1, red = false) {
      if (this.motion === "still" || this.theme !== "nothing") return;
      this.pulses.push({
        x: this.w * 0.5, y: this.h * 0.5,
        r: 20, maxR: Math.max(this.w, this.h) * 0.68,
        a: Math.min(1, 0.72 * strength), spd: 540,
        red: red || this.theme === "nothing",
      });
      if (this.pulses.length > 4) this.pulses.shift();
    }

    setTimerState({ active }) {
      if (typeof active === "boolean") this.timerActive = active;
    }

    configure({ theme, scene, motion, cursorFx }) {
      const changedTheme = theme && theme !== this.theme;
      if (theme) this.theme = theme;
      if (scene) this.scene = scene;
      if (motion) this.motion = motion;
      if (typeof cursorFx === "boolean") this.cursorFx = cursorFx;
      if (changedTheme) this._seedParticles();
      this.drawFrame(0);
      const isUserPack = this.theme.startsWith("pack:") || this.theme === "custom";
      if (this.motion === "still" || isUserPack) {
        this.ctx.clearRect(0, 0, this.w, this.h);
        this.stop();
      } else {
        this.start();
      }
    }

    start() {
      if (this.running || this.motion === "still") return;
      this.running = true;
      this.lastFrame = performance.now();
      const tick = (now) => {
        if (!this.running) return;
        this.raf = requestAnimationFrame(tick);
        if (document.hidden) return;
        const interval = this.motion === "reduced" ? 33 : (this.isTouch ? 24 : 15);
        const dt = now - this.lastFrame;
        if (dt < interval) return;
        this.lastFrame = now;
        const cdt = (Math.min(dt, 60) / 1000) * (this.motion === "reduced" ? 0.55 : 1);
        this.t += cdt;
        this.px += ((this.cursorFx && !this.isTouch ? this.targetPX : 0.5) - this.px) * 0.12;
        this.py += ((this.cursorFx && !this.isTouch ? this.targetPY : 0.5) - this.py) * 0.12;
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

      if (this.theme === "nothing") {
        this._drawNothingOS(ctx, w, h, dt);
      } else if (this.theme === "apple") {
        if (this.cursorFx && !this.isTouch && this.motion !== "still") {
          const rad = Math.min(w, h) * 0.52;
          ctx.drawImage(this.bloom, this.px * w - rad * 0.5, this.py * h - rad * 0.5, rad, rad);
        }
        this._drawRipples(ctx, dt);
      } else if (BUILTIN_ATMOS.has(this.theme)) {
        if (this.theme === "rain") this._drawRain(ctx, w, h, dt);
        else if (this.theme === "forest") this._drawForest(ctx, w, h, dt);
        else if (this.theme === "cosmos") this._drawCosmos(ctx, w, h, dt);
        else if (this.theme === "dusk") this._drawDusk(ctx, w, h, dt);
        else if (this.theme === "snow") this._drawSnow(ctx, w, h, dt);
        else if (this.theme === "lofi") this._drawLofi(ctx, w, h, dt);
        this._drawRipples(ctx, dt);
      }
    }

    _drawNothingOS(ctx, w, h, dt) {
      ctx.fillStyle = "#050506";
      ctx.fillRect(0, 0, w, h);

      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        p.r += Math.max(dt, 0.016) * p.spd;
        p.a *= Math.pow(0.24, Math.max(dt, 0.016));
        if (p.r > p.maxR || p.a < 0.02) this.pulses.splice(i, 1);
      }

      const cx = w * 0.5, cy = h * 0.5;
      const step = this.isTouch ? 36 : 30;
      const px = this.px * w, py = this.py * h;
      const breath = this.timerActive ? (0.5 + 0.5 * Math.sin(this.t * 3.1)) : 0;

      for (let y = step * 0.5; y < h; y += step) {
        for (let x = step * 0.5; x < w; x += step) {
          let r = 0.85, alpha = 0.085, isRed = false;
          const dc = Math.hypot(x - cx, y - cy);

          if (this.timerActive) {
            const wave = Math.sin(dc * 0.022 - this.t * 3.2);
            if (wave > 0.65) { r += (wave - 0.65) * 1.4; alpha += (wave - 0.65) * 0.24; }
          }
          if (this.cursorFx && !this.isTouch) {
            const dp = Math.hypot(x - px, y - py);
            if (dp < 165) {
              const f = 1 - dp / 165;
              const fe = f * f;
              r += fe * 2.1; alpha += fe * 0.56;
            }
          }
          for (let i = 0; i < this.pulses.length; i++) {
            const p = this.pulses[i];
            const dist = Math.abs(Math.hypot(x - p.x, y - p.y) - p.r);
            if (dist < 44) {
              const pf = (1 - dist / 44) * p.a;
              r += pf * 2.4; alpha += pf * 0.85;
              if (pf > 0.34 && p.red) isRed = true;
            }
          }
          if (Math.abs(dc - Math.min(w, h) * 0.39) < 18) alpha += 0.07 + breath * 0.05;

          ctx.fillStyle = isRed
            ? `rgba(215,25,33,${Math.min(1, alpha + 0.16).toFixed(3)})`
            : `rgba(255,255,255,${Math.min(0.95, alpha).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    _drawRain(ctx, w, h, dt) {
      const stepDt = Math.max(dt, 0.016);
      ctx.lineCap = "round";
      for (const p of this.particles) {
        if (p.kind === "bokeh") {
          const pulse = 0.72 + 0.28 * Math.sin(this.t * 0.8 + p.ph);
          ctx.globalAlpha = p.a * pulse * 4.5;
          ctx.drawImage(this.glowBlue, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
          continue;
        }
        p.x += p.vx * stepDt; p.y += p.vy * stepDt;
        if (p.y > h + 30 || p.x < -30) { p.y = -20 - Math.random() * 60; p.x = Math.random() * (w + 120); }
        ctx.globalAlpha = p.a;
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = p.lw;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * (p.len / 420), p.y + p.len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    _drawForest(ctx, w, h, dt) {
      const stepDt = Math.max(dt, 0.016);
      for (const p of this.particles) {
        p.x += (p.vx + Math.sin(this.t * 0.6 + p.ph) * 10) * stepDt;
        p.y += p.vy * stepDt;
        if (p.y < -30) { p.y = h + 20; p.x = Math.random() * w; }
        if (p.x < -30) p.x = w + 20;
        if (p.x > w + 30) p.x = -20;
        const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.t * p.sp + p.ph));
        ctx.globalAlpha = glow * 0.72;
        ctx.drawImage(this.glowFirefly, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      ctx.globalAlpha = 1;
    }

    _drawCosmos(ctx, w, h, dt) {
      const stepDt = Math.max(dt, 0.016);
      const cx = w * 0.5, cy = h * 0.5;
      const rr = Math.min(w, h) * 0.36;
      // Subtle accretion halo
      ctx.save();
      ctx.globalAlpha = 0.24 + (this.timerActive ? 0.08 * Math.sin(this.t * 1.4) : 0);
      ctx.strokeStyle = "#60a5fa";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rr * 1.18, rr * 0.42, -0.22 + Math.sin(this.t * 0.1) * 0.04, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (const p of this.particles) {
        p.x += p.vx * stepDt; p.y += p.vy * stepDt;
        if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
        const tw = 0.45 + 0.55 * Math.sin(this.t * p.tw + p.ph);
        ctx.fillStyle = `rgba(224,242,254,${(p.a * tw).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    }

    _drawDusk(ctx, w, h, dt) {
      const stepDt = Math.max(dt, 0.016);
      for (const p of this.particles) {
        p.x += (p.vx + Math.sin(this.t * 0.9 + p.ph) * 14) * stepDt;
        p.y += p.vy * stepDt;
        p.rot += p.vr * stepDt;
        if (p.y > h + 16 || p.x > w + 24) { p.y = -14; p.x = Math.random() * w * 0.9 - 40; }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = `rgba(251,146,120,${p.a.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawSnow(ctx, w, h, dt) {
      const stepDt = Math.max(dt, 0.016);
      for (const p of this.particles) {
        p.y += p.vy * stepDt;
        const dx = Math.sin(this.t * p.sw + p.ph) * p.amp * 0.14 * stepDt;
        p.x += dx;
        if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }
        if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
        ctx.fillStyle = `rgba(241,245,249,${p.a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    }

    _drawLofi(ctx, w, h, dt) {
      const stepDt = Math.max(dt, 0.016);
      for (const p of this.particles) {
        p.x += p.vx * stepDt; p.y += p.vy * stepDt;
        if (p.y < -p.r) { p.y = h + p.r; p.x = Math.random() * w; }
        if (p.x < -p.r) p.x = w + p.r; if (p.x > w + p.r) p.x = -p.r;
        const pulse = 0.7 + 0.3 * Math.sin(this.t * 0.7 + p.ph);
        ctx.globalAlpha = p.a * pulse * 2.2;
        ctx.drawImage(this.glowWarm, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      ctx.globalAlpha = 1;
    }

    _drawRipples(ctx, dt) {
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += Math.max(dt, 0.016) * 240;
        rp.a -= Math.max(dt, 0.016) * 0.72;
        if (rp.a <= 0.01) { this.ripples.splice(i, 1); continue; }
        ctx.strokeStyle = rp.red ? `rgba(215,25,33,${rp.a.toFixed(3)})` : `rgba(255,255,255,${rp.a.toFixed(3)})`;
        ctx.lineWidth = rp.red ? 1.6 : 1.2;
        ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  window.SceneEngine = SceneEngine;
})();
