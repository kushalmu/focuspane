/* FocusPane v7.0 — Ultra-Light Nothing OS + Apple StandBy Canvas Engine
 * Extra procedural themes removed per user request; all 9 real MP4 live wallpapers
 * run natively on hardware <video> with canvas loop 100% PAUSED for minimum RAM & CPU!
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
      this.bloom = makeRadialSprite(220, [[0, "rgba(255,255,255,0.11)"], [0.5, "rgba(255,255,255,0.03)"], [1, "rgba(255,255,255,0)"]]);
      this._bindEvents();
    }

    _bindEvents() {
      const resize = () => {
        this.dpr = Math.min(window.devicePixelRatio || 1, this.isTouch ? 1.5 : 1.25);
        this.w = Math.max(1, window.innerWidth);
        this.h = Math.max(1, window.innerHeight);
        this.canvas.width = Math.round(this.w * this.dpr);
        this.canvas.height = Math.round(this.h * this.dpr);
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.drawFrame(0);
      };
      let rt = null;
      const debouncedResize = () => { clearTimeout(rt); rt = setTimeout(resize, 60); };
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
        if (this.theme !== "nothing" && this.theme !== "apple") return;
        if (e.target.closest("button, input, select, .settings-modal, .player-card, .mini-shell")) return;
        this.ripples.push({ x: e.clientX, y: e.clientY, r: 4, a: 0.42, red: this.theme === "nothing" });
        if (this.ripples.length > 5) this.ripples.shift();
        if (this.theme === "nothing") {
          this.pulses.push({ x: e.clientX, y: e.clientY, r: 8, maxR: Math.max(this.w, this.h) * 0.72, a: 0.88, spd: 580, red: true });
        }
      }, { passive: true });
      resize();
    }

    pulse(strength = 1, red = false) {
      if (this.motion === "still" || this.theme !== "nothing") return;
      this.pulses.push({
        x: this.w * 0.5, y: this.h * 0.5,
        r: 20, maxR: Math.max(this.w, this.h) * 0.68,
        a: Math.min(1, 0.76 * strength), spd: 540,
        red: red || this.theme === "nothing",
      });
      if (this.pulses.length > 4) this.pulses.shift();
    }

    setTimerState({ active }) {
      if (typeof active === "boolean") this.timerActive = active;
    }

    configure({ theme, scene, motion, cursorFx }) {
      if (theme) this.theme = theme;
      if (scene) this.scene = scene;
      if (motion) this.motion = motion;
      if (typeof cursorFx === "boolean") this.cursorFx = cursorFx;
      this.drawFrame(0);
      // Completely pause canvas RAF loop when showing any real MP4/image wallpaper (minimum RAM & CPU!)
      const isVideoOrImage = this.theme.startsWith("pack:") || this.theme === "custom";
      if (this.motion === "still" || isVideoOrImage) {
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
