/* FocusPane — Ultra-Lightweight Animated Ambient Canvas Engine
 * Renders:
 *   - scenic: fog-drive, rainforest, ocean, dusk
 *   - bokeh: drifting warm/violet translucent bokeh spheres (Ref 2)
 *   - liquid: deep indigo light wave & soft halftone grid (Ref 3)
 *   - nothing: pure OLED black with subtle breathing dot-glyph field (Ref 1)
 * Automatically caps FPS (~30fps calm) and pauses when hidden to keep CPU near 0%.
 */
(function () {
  class SceneEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.mode = "scenic";
      this.scene = "fog-drive";
      this.motion = "full"; // full | reduced | still
      this.accent = "#ffffff";
      this.raf = null;
      this.lastFrame = 0;
      this.t = 0;
      this.w = 1280;
      this.h = 720;
      this.dpr = 1;
      this.running = false;
      this.pointerX = 0.5;
      this.pointerY = 0.5;

      // Seeded particle pools (allocated once to avoid GC churn!)
      this.rainDrops = [];
      this.fireflies = [];
      this.fogPuffs = [];
      this.clouds = [];
      this.stars = [];
      this.bokehOrbs = [];
      this.driveBokeh = [];
      this.pineLayers = [];

      this._initPools();
      this._bindResize();
    }

    _initPools() {
      for (let i = 0; i < 110; i++) {
        this.rainDrops.push({
          x: Math.random(),
          y: Math.random(),
          len: 14 + Math.random() * 24,
          spd: 0.55 + Math.random() * 0.55,
          alpha: 0.08 + Math.random() * 0.22,
          layer: Math.random() < 0.35 ? 1 : 0,
        });
      }
      for (let i = 0; i < 24; i++) {
        this.fireflies.push({
          x: Math.random(),
          y: 0.32 + Math.random() * 0.62,
          r: 1.4 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          vx: (Math.random() - 0.5) * 0.008,
          vy: -0.004 - Math.random() * 0.008,
        });
      }
      for (let i = 0; i < 18; i++) {
        this.fogPuffs.push({
          x: Math.random() * 1.4 - 0.2,
          y: 0.44 + Math.random() * 0.42,
          rx: 0.16 + Math.random() * 0.24,
          ry: 0.06 + Math.random() * 0.09,
          spd: 0.007 + Math.random() * 0.014,
          alpha: 0.06 + Math.random() * 0.10,
          layer: i % 3,
        });
      }
      for (let i = 0; i < 10; i++) {
        this.clouds.push({
          x: Math.random() * 1.4 - 0.2,
          y: 0.2 + Math.random() * 0.42,
          scale: 0.55 + Math.random() * 1.05,
          spd: 0.003 + Math.random() * 0.006,
          alpha: 0.22 + Math.random() * 0.28,
        });
      }
      for (let i = 0; i < 75; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random() * 0.65,
          r: 0.6 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          spd: 0.6 + Math.random() * 1.6,
        });
      }
      const bokehColors = [
        [255, 62, 165],   // magenta
        [163, 74, 255],   // orchid
        [255, 146, 68],   // warm tangerine
        [92, 138, 255],   // indigo blue
        [255, 102, 196],  // rose pink
        [118, 60, 235],   // violet
      ];
      for (let i = 0; i < 12; i++) {
        const c = bokehColors[i % bokehColors.length];
        this.bokehOrbs.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.09 + Math.random() * 0.18,
          vx: (Math.random() - 0.5) * 0.012,
          vy: (Math.random() - 0.5) * 0.009,
          c,
          alpha: 0.28 + Math.random() * 0.32,
          phase: Math.random() * Math.PI * 2,
        });
      }
      for (let i = 0; i < 14; i++) {
        this.driveBokeh.push({
          x: Math.random(),
          y: 0.48 + Math.random() * 0.16,
          r: 3 + Math.random() * 9,
          spd: 0.008 + Math.random() * 0.02,
          warm: Math.random() < 0.55,
          alpha: 0.12 + Math.random() * 0.24,
        });
      }
      // Pre-compute organic tree silhouettes for 3 parallax depths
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

    _bindResize() {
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
        this.pointerX = e.clientX / Math.max(1, this.w);
        this.pointerY = e.clientY / Math.max(1, this.h);
      }, { passive: true });
      resize();
    }

    configure({ mode, scene, motion, accent }) {
      if (mode) this.mode = mode;
      if (scene) this.scene = scene;
      if (motion) this.motion = motion;
      if (accent) this.accent = accent;
      this.drawFrame(0);
      if (this.motion === "still") {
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
        const targetInterval = this.motion === "reduced" ? 66 : 33; // 15fps or 30fps
        const dt = now - this.lastFrame;
        if (dt < targetInterval) return;
        this.lastFrame = now;
        const clampedDt = Math.min(dt, 100) / 1000;
        this.t += clampedDt * (this.motion === "reduced" ? 0.5 : 1);
        this.drawFrame(clampedDt * (this.motion === "reduced" ? 0.5 : 1));
      };
      this.raf = requestAnimationFrame(tick);
    }

    stop() {
      this.running = false;
      if (this.raf) {
        cancelAnimationFrame(this.raf);
        this.raf = null;
      }
    }

    drawFrame(dt) {
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      if (this.mode === "nothing") {
        this._drawNothing(ctx, w, h);
      } else if (this.mode === "bokeh") {
        this._drawBokeh(ctx, w, h, dt);
      } else if (this.mode === "liquid") {
        this._drawLiquid(ctx, w, h);
      } else {
        if (this.scene === "rainforest") this._drawRainforest(ctx, w, h, dt);
        else if (this.scene === "ocean") this._drawOcean(ctx, w, h, dt);
        else if (this.scene === "dusk") this._drawDusk(ctx, w, h, dt);
        else this._drawFogDrive(ctx, w, h, dt);
      }
    }

    /* 1. NOTHING MINIMAL (Ref 1) — OLED black + subtle radial breathing dot grid */
    _drawNothing(ctx, w, h) {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w, h) * 0.48;
      const rings = 9;
      ctx.fillStyle = "rgba(255,255,255,0.065)";
      for (let rIdx = 1; rIdx <= rings; rIdx++) {
        const rad = (rIdx / rings) * maxR + Math.sin(this.t * 0.5 + rIdx * 0.6) * 2.5;
        const count = Math.max(12, rIdx * 10);
        const rot = this.t * (rIdx % 2 === 0 ? 0.015 : -0.012);
        const dotR = rIdx > 6 ? 1.1 : 1.45;
        const a = 0.03 + 0.045 * (1 - rIdx / (rings + 2));
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + rot;
          const x = cx + Math.cos(ang) * rad;
          const y = cy + Math.sin(ang) * rad;
          ctx.moveTo(x + dotR, y);
          ctx.arc(x, y, dotR, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }

    /* 2. BOKEH GLASS (Ref 2) — Lush vibrant drifting orbs */
    _drawBokeh(ctx, w, h, dt) {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#1c0d3d");
      bg.addColorStop(0.5, "#3a146b");
      bg.addColorStop(1, "#1e0c42");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const minDim = Math.min(w, h);
      for (const orb of this.bokehOrbs) {
        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;
        if (orb.x < -0.25) orb.x = 1.25;
        if (orb.x > 1.25) orb.x = -0.25;
        if (orb.y < -0.25) orb.y = 1.25;
        if (orb.y > 1.25) orb.y = -0.25;

        const px = orb.x * w + (this.pointerX - 0.5) * 26 * (orb.r * 3);
        const py = orb.y * h + (this.pointerY - 0.5) * 18 * (orb.r * 3);
        const r = orb.r * minDim * (1 + Math.sin(this.t * 0.6 + orb.phase) * 0.08);

        const g = ctx.createRadialGradient(px, py, r * 0.08, px, py, r);
        const [cr, cg, cb] = orb.c;
        g.addColorStop(0, `rgba(${cr},${cg},${cb},${orb.alpha})`);
        g.addColorStop(0.58, `rgba(${cr},${cg},${cb},${orb.alpha * 0.68})`);
        g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle warm atmospheric vignette
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, minDim * 0.15, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(10,4,24,0.42)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    /* 3. LIQUID GLASS (Ref 3) — Deep royal indigo ribbon + halftone dot field */
    _drawLiquid(ctx, w, h) {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#1d1042");
      bg.addColorStop(0.45, "#2b1963");
      bg.addColorStop(0.85, "#422782");
      bg.addColorStop(1, "#5c3b9c");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Luminous sweeping glass fold ribbons (like Apple Liquid Glass keynote art)
      for (let i = 0; i < 2; i++) {
        ctx.save();
        ctx.beginPath();
        const yOff = h * (0.28 + i * 0.34) + Math.sin(this.t * 0.35 + i * 1.9) * 18;
        ctx.moveTo(-40, h + 40);
        ctx.bezierCurveTo(
          w * 0.25, yOff - 90 + Math.sin(this.t * 0.4) * 28,
          w * 0.62, yOff + 130 + Math.cos(this.t * 0.32) * 26,
          w + 60, yOff - 120
        );
        ctx.lineTo(w + 60, h + 40);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, yOff - 100, w, h);
        if (i === 0) {
          grad.addColorStop(0, "rgba(155, 118, 255, 0.20)");
          grad.addColorStop(0.5, "rgba(98, 66, 198, 0.12)");
          grad.addColorStop(1, "rgba(30, 14, 68, 0.30)");
        } else {
          grad.addColorStop(0, "rgba(210, 185, 255, 0.13)");
          grad.addColorStop(0.4, "rgba(130, 90, 230, 0.16)");
          grad.addColorStop(1, "rgba(24, 12, 54, 0.38)");
        }
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = "rgba(230, 215, 255, 0.14)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }

      // Soft halftone dot field across upper-mid canvas
      const step = Math.max(18, Math.round(Math.min(w, h) / 34));
      ctx.fillStyle = "rgba(225, 205, 255, 0.11)";
      for (let y = step; y < h * 0.72; y += step) {
        const yFade = 1 - y / (h * 0.78);
        for (let x = step; x < w; x += step) {
          const wave = Math.sin(x * 0.008 + this.t * 0.45) * Math.cos(y * 0.01 - this.t * 0.28);
          const r = Math.max(0, (wave * 0.5 + 0.55) * 2.1 * yFade);
          if (r < 0.35) continue;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Subtle glow near cursor
      const gx = this.pointerX * w;
      const gy = this.pointerY * h;
      const pg = ctx.createRadialGradient(gx, gy, 10, gx, gy, Math.min(w, h) * 0.42);
      pg.addColorStop(0, "rgba(166, 130, 255, 0.16)");
      pg.addColorStop(1, "rgba(166, 130, 255, 0)");
      ctx.fillStyle = pg;
      ctx.fillRect(0, 0, w, h);
    }

    /* 4A. SCENIC: FOGGY NIGHT DRIVE — mist drifting behind a sleek car silhouette */
    _drawFogDrive(ctx, w, h, dt) {
      // Moody alpine twilight sky
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#070c14");
      sky.addColorStop(0.38, "#101b29");
      sky.addColorStop(0.66, "#1f3042");
      sky.addColorStop(1, "#0a0f16");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Subtle moon halo behind mist
      const mx = w * 0.72;
      const my = h * 0.24;
      const mg = ctx.createRadialGradient(mx, my, 4, mx, my, Math.min(w, h) * 0.36);
      mg.addColorStop(0, "rgba(215,232,250,0.22)");
      mg.addColorStop(0.25, "rgba(160,192,226,0.09)");
      mg.addColorStop(1, "rgba(120,160,200,0)");
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, w, h);

      // Distant mountains ridge
      ctx.fillStyle = "#0e1722";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.80);
      for (let i = 0; i <= 12; i++) {
        const x = (i / 12) * w;
        const y = h * 0.65 - Math.sin(i * 0.9 + 1.2) * h * 0.065 - Math.cos(i * 1.7) * h * 0.025;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h * 0.81);
      ctx.lineTo(0, h * 0.81);
      ctx.closePath();
      ctx.fill();

      // Back fog layer behind car
      this._drawFogLayer(ctx, w, h, dt, 0, "rgba(182, 206, 228, ");
      this._drawFogLayer(ctx, w, h, dt, 1, "rgba(160, 188, 214, ");

      // Soft distant highway bokeh lights
      for (const b of this.driveBokeh) {
        b.x -= b.spd * dt * 0.25;
        if (b.x < -0.05) b.x = 1.05;
        const px = b.x * w;
        const py = b.y * h + Math.sin(this.t * 0.4 + b.r) * 2;
        const g = ctx.createRadialGradient(px, py, 0.5, px, py, b.r * 2.2);
        const col = b.warm ? "255,190,140" : "180,218,255";
        g.addColorStop(0, `rgba(${col},${b.alpha})`);
        g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, b.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Wet asphalt horizon road plane
      const roadY = h * 0.79;
      const roadGrad = ctx.createLinearGradient(0, roadY, 0, h);
      roadGrad.addColorStop(0, "#151f2b");
      roadGrad.addColorStop(0.28, "#0d131c");
      roadGrad.addColorStop(1, "#06090e");
      ctx.fillStyle = roadGrad;
      ctx.fillRect(0, roadY, w, h - roadY);

      // Subtle dashed lane divider drifting gently
      ctx.fillStyle = "rgba(180,205,230,0.09)";
      const dashW = 46;
      const dashGap = 96;
      const offset = (this.t * 28) % (dashW + dashGap);
      for (let x = -dashW - offset; x < w + dashW; x += dashW + dashGap) {
        ctx.fillRect(x, roadY + h * 0.085, dashW, 2);
      }

      // Sleek minimalist sports-coupe silhouette anchored on lower road
      const carScale = Math.min(w * 0.34, 340);
      const cx = w * 0.5 - carScale * 0.5 + Math.sin(this.t * 0.45) * 3;
      const cy = roadY + 20;
      const ch = carScale * 0.26;

      // Headlight beam cone casting forward right into mist
      const beam = ctx.createLinearGradient(cx + carScale * 0.9, cy - ch * 0.3, cx + carScale * 1.9, cy - ch * 0.15);
      beam.addColorStop(0, "rgba(225,240,255,0.22)");
      beam.addColorStop(0.45, "rgba(195,222,250,0.08)");
      beam.addColorStop(1, "rgba(195,222,250,0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(cx + carScale * 0.93, cy - ch * 0.40);
      ctx.lineTo(cx + carScale * 1.88, cy - ch * 0.85);
      ctx.lineTo(cx + carScale * 1.88, cy + ch * 0.16);
      ctx.lineTo(cx + carScale * 0.94, cy - ch * 0.18);
      ctx.closePath();
      ctx.fill();

      // Red taillight mist bloom casting behind left into fog
      const tail = ctx.createRadialGradient(cx + carScale * 0.03, cy - ch * 0.42, 3, cx - carScale * 0.04, cy - ch * 0.36, carScale * 0.32);
      const pulse = 0.28 + Math.sin(this.t * 1.1) * 0.04;
      tail.addColorStop(0, `rgba(255,68,78,${pulse})`);
      tail.addColorStop(0.35, `rgba(255,52,72,${pulse * 0.4})`);
      tail.addColorStop(1, "rgba(255,40,60,0)");
      ctx.fillStyle = tail;
      ctx.beginPath();
      ctx.arc(cx - carScale * 0.02, cy - ch * 0.36, carScale * 0.32, 0, Math.PI * 2);
      ctx.fill();

      // Wet road red reflection under rear
      const refl = ctx.createRadialGradient(cx + carScale * 0.08, cy + 12, 4, cx + carScale * 0.06, cy + 18, carScale * 0.24);
      refl.addColorStop(0, "rgba(255,65,78,0.16)");
      refl.addColorStop(1, "rgba(255,50,60,0)");
      ctx.fillStyle = refl;
      ctx.beginPath();
      ctx.ellipse(cx + carScale * 0.06, cy + 18, carScale * 0.24, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Car body silhouette (low fastback profile)
      ctx.fillStyle = "#06090f";
      ctx.beginPath();
      ctx.moveTo(cx + carScale * 0.03, cy - ch * 0.14);
      ctx.quadraticCurveTo(cx + carScale * 0.02, cy - ch * 0.48, cx + carScale * 0.09, cy - ch * 0.56);
      ctx.lineTo(cx + carScale * 0.25, cy - ch * 0.62);
      ctx.quadraticCurveTo(cx + carScale * 0.42, cy - ch * 1.04, cx + carScale * 0.58, cy - ch * 0.96);
      ctx.quadraticCurveTo(cx + carScale * 0.72, cy - ch * 0.74, cx + carScale * 0.88, cy - ch * 0.55);
      ctx.quadraticCurveTo(cx + carScale * 0.99, cy - ch * 0.46, cx + carScale * 0.97, cy - ch * 0.16);
      ctx.lineTo(cx + carScale * 0.03, cy - ch * 0.14);
      ctx.closePath();
      ctx.fill();

      // Crisp specular roof rim highlight
      ctx.strokeStyle = "rgba(195,220,245,0.22)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + carScale * 0.14, cy - ch * 0.59);
      ctx.quadraticCurveTo(cx + carScale * 0.42, cy - ch * 1.04, cx + carScale * 0.58, cy - ch * 0.96);
      ctx.quadraticCurveTo(cx + carScale * 0.72, cy - ch * 0.74, cx + carScale * 0.88, cy - ch * 0.55);
      ctx.stroke();

      // Side window tint glass
      ctx.fillStyle = "rgba(130,165,198,0.12)";
      ctx.beginPath();
      ctx.moveTo(cx + carScale * 0.30, cy - ch * 0.64);
      ctx.quadraticCurveTo(cx + carScale * 0.43, cy - ch * 0.93, cx + carScale * 0.56, cy - ch * 0.88);
      ctx.lineTo(cx + carScale * 0.69, cy - ch * 0.64);
      ctx.closePath();
      ctx.fill();

      // Glowing red taillight LED strip tucked inside rear profile
      ctx.fillStyle = "#ff4d5a";
      ctx.fillRect(cx + carScale * 0.048, cy - ch * 0.46, carScale * 0.055, 3.2);
      // Warm headlight LED strip tucked inside front fascia
      ctx.fillStyle = "#eef6ff";
      ctx.fillRect(cx + carScale * 0.895, cy - ch * 0.40, carScale * 0.052, 3.0);

      // Wheels + subtle alloy rims
      [0.21, 0.79].forEach((u) => {
        const wx = cx + carScale * u;
        const wy = cy - ch * 0.14;
        const wr = ch * 0.25;
        ctx.fillStyle = "#04060a";
        ctx.beginPath();
        ctx.arc(wx, wy, wr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(180,205,230,0.18)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(wx, wy, wr * 0.62, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Foreground low curling fog passing gently in front of tires
      this._drawFogLayer(ctx, w, h, dt, 2, "rgba(180, 206, 228, ");
    }

    _drawFogLayer(ctx, w, h, dt, layer, colorPrefix) {
      for (const p of this.fogPuffs) {
        if (p.layer !== layer) continue;
        p.x += p.spd * dt * (layer === 2 ? 1.55 : layer === 1 ? 1.0 : 0.65);
        if (p.x > 1.35) p.x = -0.35;
        const px = p.x * w;
        const py = (layer === 2 ? p.y + 0.16 : p.y) * h;
        const rx = p.rx * w;
        const ry = p.ry * h;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
        const a = p.alpha * (layer === 2 ? 0.75 : 1);
        g.addColorStop(0, `${colorPrefix}${a.toFixed(3)})`);
        g.addColorStop(1, `${colorPrefix}0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    /* 4B. SCENIC: RAINFOREST — misty layered forest canopy, slanted rain & fireflies */
    _drawRainforest(ctx, w, h, dt) {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#091b1a");
      bg.addColorStop(0.42, "#12322d");
      bg.addColorStop(0.76, "#1b443b");
      bg.addColorStop(1, "#091a16");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Soft sunbreak mist glow filtering through canopy
      const sg = ctx.createRadialGradient(w * 0.5, h * 0.28, 12, w * 0.5, h * 0.3, Math.min(w, h) * 0.62);
      sg.addColorStop(0, "rgba(176, 224, 200, 0.18)");
      sg.addColorStop(0.5, "rgba(98, 162, 136, 0.08)");
      sg.addColorStop(1, "rgba(20, 50, 40, 0)");
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, w, h);

      // 3 layered organic multi-tier conifer ridges with soft mist between them
      const layerColors = ["#153a33", "#0e2924", "#071815"];
      const baseYs = [0.70, 0.81, 0.93];
      for (let l = 0; l < 3; l++) {
        ctx.fillStyle = layerColors[l];
        const trees = this.pineLayers[l];
        const by = baseYs[l] * h;
        // Solid forest floor under each ridge
        ctx.fillRect(0, by - 4, w, h - by + 8);
        for (const tr of trees) {
          const sway = Math.sin(this.t * (0.42 + l * 0.14) + tr.phase) * (1.8 + l * 1.4);
          const x = tr.u * w;
          const th = tr.h * h * 0.92;
          const tw = tr.w * w * 1.08;
          // Draw 3 softly overlapping evergreen tiers per tree
          for (let tier = 0; tier < 3; tier++) {
            const topY = by - th * (0.58 + tier * 0.21);
            const botY = by - th * (tier * 0.18);
            const hw = tw * (0.62 - tier * 0.15);
            const tx = x + sway * (0.4 + tier * 0.35);
            ctx.beginPath();
            ctx.moveTo(tx, topY);
            ctx.quadraticCurveTo(tx + hw * 0.45, (topY + botY) * 0.56, x + hw, botY);
            ctx.lineTo(x - hw, botY);
            ctx.quadraticCurveTo(tx - hw * 0.45, (topY + botY) * 0.56, tx, topY);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Thin mist ribbon separating layers
        const mg = ctx.createLinearGradient(0, by - h * 0.18, 0, by + h * 0.05);
        mg.addColorStop(0, "rgba(165, 215, 198, 0)");
        mg.addColorStop(0.6, `rgba(165, 215, 198, ${0.075 - l * 0.016})`);
        mg.addColorStop(1, "rgba(165, 215, 198, 0)");
        ctx.fillStyle = mg;
        ctx.fillRect(0, by - h * 0.18, w, h * 0.24);
      }

      // Soft slanted rain streaks
      ctx.lineCap = "round";
      for (const d of this.rainDrops) {
        d.y += d.spd * dt * 0.95;
        d.x -= d.spd * dt * 0.12;
        if (d.y > 1.08) { d.y = -0.06; d.x = Math.random() * 1.15; }
        if (d.x < -0.06) d.x = 1.08;
        const x1 = d.x * w;
        const y1 = d.y * h;
        ctx.strokeStyle = `rgba(210, 240, 232, ${d.alpha})`;
        ctx.lineWidth = d.layer === 1 ? 1.2 : 0.85;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - 3.5, y1 + d.len);
        ctx.stroke();
      }

      // Warm slow fireflies drifting upward
      for (const f of this.fireflies) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.y < 0.25) { f.y = 0.94; f.x = Math.random(); }
        if (f.x < 0) f.x = 1;
        if (f.x > 1) f.x = 0;
        const glow = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(this.t * 1.8 + f.phase), 2);
        const px = f.x * w;
        const py = f.y * h;
        const fg = ctx.createRadialGradient(px, py, 0.2, px, py, f.r * 5);
        fg.addColorStop(0, `rgba(255, 238, 165, ${glow * 0.85})`);
        fg.addColorStop(0.35, `rgba(220, 245, 130, ${glow * 0.28})`);
        fg.addColorStop(1, "rgba(220, 245, 130, 0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(px, py, f.r * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    /* 4C. SCENIC: OCEAN SKY (Ref 4) — airy cerulean sky, drifting clouds & calm sea */
    _drawOcean(ctx, w, h, dt) {
      const hor = h * 0.83;
      const sky = ctx.createLinearGradient(0, 0, 0, hor);
      sky.addColorStop(0, "#4f8bb0");
      sky.addColorStop(0.45, "#77a9be");
      sky.addColorStop(0.82, "#a3c0c4");
      sky.addColorStop(1, "#bccbc5");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, hor + 4);

      // Soft puffy clouds drifting slowly
      for (const c of this.clouds) {
        c.x += c.spd * dt;
        if (c.x > 1.3) c.x = -0.3;
        const cx = c.x * w;
        const cy = c.y * h;
        const s = 48 * c.scale;
        const puffs = [
          [-s * 1.2, s * 0.18, s * 0.72],
          [-s * 0.5, -s * 0.18, s * 0.88],
          [s * 0.35, -s * 0.08, s * 0.78],
          [s * 1.05, s * 0.20, s * 0.62],
        ];
        for (const [ox, oy, r] of puffs) {
          const cg = ctx.createRadialGradient(cx + ox, cy + oy - r * 0.18, r * 0.12, cx + ox, cy + oy, r);
          cg.addColorStop(0, `rgba(255,255,255,${c.alpha})`);
          cg.addColorStop(0.6, `rgba(242,248,250,${c.alpha * 0.45})`);
          cg.addColorStop(1, "rgba(242,248,250,0)");
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Deep ocean horizon water
      const sea = ctx.createLinearGradient(0, hor, 0, h);
      sea.addColorStop(0, "#104c6d");
      sea.addColorStop(0.42, "#0c3c5a");
      sea.addColorStop(1, "#07263d");
      ctx.fillStyle = sea;
      ctx.fillRect(0, hor, w, h - hor);

      // Gentle shimmering horizon light glints
      ctx.fillStyle = "rgba(225,244,252,0.22)";
      for (let i = 0; i < 18; i++) {
        const y = hor + 4 + (i / 18) * (h - hor - 8);
        const shimmerW = 28 + Math.sin(this.t * 1.1 + i * 2.1) * 18 + (i / 18) * 60;
        const x = ((i * 0.21 + this.t * 0.012 * (i % 2 === 0 ? 1 : -1) + 10) % 1) * w;
        ctx.fillRect(x - shimmerW * 0.5, y, shimmerW, 1.5);
      }
      // Subtle horizon crisp sheen
      ctx.fillStyle = "rgba(255,255,255,0.24)";
      ctx.fillRect(0, hor, w, 1);
    }

    /* 4D. SCENIC: DUSK GLOW — calm indigo-to-peach twilight & stars */
    _drawDusk(ctx, w, h, dt) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#10142c");
      sky.addColorStop(0.36, "#2c2454");
      sky.addColorStop(0.68, "#7b4668");
      sky.addColorStop(0.88, "#d48470");
      sky.addColorStop(1, "#2a1b2e");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Breathing horizon sun aura
      const auraR = Math.min(w, h) * (0.42 + Math.sin(this.t * 0.4) * 0.03);
      const ag = ctx.createRadialGradient(w * 0.5, h * 0.85, 10, w * 0.5, h * 0.85, auraR);
      ag.addColorStop(0, "rgba(255, 198, 148, 0.36)");
      ag.addColorStop(0.5, "rgba(220, 128, 118, 0.14)");
      ag.addColorStop(1, "rgba(220, 128, 118, 0)");
      ctx.fillStyle = ag;
      ctx.fillRect(0, 0, w, h);

      // Subtle twinkling stars
      for (const s of this.stars) {
        const a = (0.2 + 0.65 * Math.abs(Math.sin(this.t * s.spd + s.phase))) * (1 - s.y / 0.72);
        if (a <= 0.02) continue;
        ctx.fillStyle = `rgba(255, 246, 236, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft distant hills silhouette
      ctx.fillStyle = "#1a1326";
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i <= 14; i++) {
        const x = (i / 14) * w;
        const y = h * 0.86 - Math.sin(i * 0.7 + 0.5) * h * 0.045 - Math.cos(i * 1.4) * h * 0.015;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Gentle drifting dust motes
      for (const f of this.fireflies) {
        f.x += f.vx * dt * 0.6;
        f.y += f.vy * dt * 0.5;
        if (f.y < 0.2) f.y = 0.88;
        if (f.x < 0) f.x = 1;
        if (f.x > 1) f.x = 0;
        const a = 0.16 + 0.22 * Math.sin(this.t * 0.9 + f.phase);
        ctx.fillStyle = `rgba(255, 224, 194, ${Math.max(0.04, a).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(f.x * w, f.y * h, f.r * 0.95, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  window.SceneEngine = SceneEngine;
})();
