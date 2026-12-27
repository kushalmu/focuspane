/* FocusPane — Offline Procedural Ambient Audio & Gentle Chimes
 * 6 zero-file Web Audio channels + mood presets + gentle chimes.
 * Automatically suspends AudioContext when silent so CPU stays near 0%.
 */
(function () {
  const PRESETS = {
    "rainy-study": { rain: 0.62, brown: 0.28, thunder: 0.24, forest: 0, crickets: 0, fire: 0 },
    "night-drive": { rain: 0.42, brown: 0.46, thunder: 0.14, forest: 0, crickets: 0, fire: 0 },
    "forest-calm": { rain: 0.18, forest: 0.62, crickets: 0.34, brown: 0.12, thunder: 0, fire: 0 },
    "cozy-fire":   { fire: 0.68, rain: 0.34, brown: 0.18, forest: 0, crickets: 0, thunder: 0 },
    "deep-brown":  { brown: 0.72, rain: 0, forest: 0, thunder: 0, crickets: 0, fire: 0 },
    "silence":     { rain: 0, forest: 0, brown: 0, thunder: 0, crickets: 0, fire: 0 },
  };

  class FocusAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.nodes = {};
      this.gains = {};
      this.levels = {
        rain: 0, forest: 0, brown: 0, thunder: 0, crickets: 0, fire: 0, master: 0.6,
      };
      this.muted = false;
      this.timers = {};
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        return this.ctx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.levels.master;
      this.master.connect(this.ctx.destination);
      return this.ctx;
    }

    _makeNoiseBuffer(type, seconds = 5) {
      const ctx = this.ensureContext();
      const len = Math.floor(ctx.sampleRate * seconds);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        if (type === "white") {
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        } else if (type === "pink") {
          let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
          for (let i = 0; i < len; i++) {
            const w = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + w * 0.0555179;
            b1 = 0.99332 * b1 + w * 0.0750759;
            b2 = 0.96900 * b2 + w * 0.1538520;
            b3 = 0.86650 * b3 + w * 0.3104856;
            b4 = 0.55000 * b4 + w * 0.5329522;
            b5 = -0.7616 * b5 - w * 0.0168980;
            data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.055;
            b6 = w * 0.115926;
          }
        } else if (type === "crackle") {
          let last = 0;
          for (let i = 0; i < len; i++) {
            const w = Math.random() * 2 - 1;
            last = (last + 0.025 * w) / 1.025;
            const pop = Math.random() < 0.00055 ? (Math.random() * 2 - 1) * 1.15 : 0;
            data[i] = last * 1.1 + pop;
          }
        } else {
          let last = 0;
          for (let i = 0; i < len; i++) {
            const w = Math.random() * 2 - 1;
            data[i] = (last + 0.02 * w) / 1.02;
            last = data[i];
            data[i] *= 2.4;
          }
        }
      }
      return buf;
    }

    _startChannel(name) {
      if (this.nodes[name]) return;
      const ctx = this.ensureContext();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(this.master);
      this.gains[name] = gain;

      const list = [];
      if (name === "rain") {
        const src = ctx.createBufferSource();
        src.buffer = this._makeNoiseBuffer("pink", 5);
        src.loop = true;
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass"; hp.frequency.value = 380;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass"; lp.frequency.value = 4200;
        src.connect(hp).connect(lp).connect(gain);
        src.start();
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        lfo.frequency.value = 0.22; lg.gain.value = 560;
        lfo.connect(lg).connect(lp.frequency);
        lfo.start();
        list.push(src, lfo);
      } else if (name === "forest") {
        const src = ctx.createBufferSource();
        src.buffer = this._makeNoiseBuffer("pink", 6);
        src.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass"; bp.frequency.value = 620; bp.Q.value = 0.7;
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        lfo.frequency.value = 0.09; lg.gain.value = 340;
        lfo.connect(lg).connect(bp.frequency);
        src.connect(bp).connect(gain);
        src.start(); lfo.start();
        list.push(src, lfo);
      } else if (name === "brown") {
        const src = ctx.createBufferSource();
        src.buffer = this._makeNoiseBuffer("brown", 6);
        src.loop = true;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass"; lp.frequency.value = 320;
        src.connect(lp).connect(gain);
        src.start();
        list.push(src);
      } else if (name === "thunder") {
        const src = ctx.createBufferSource();
        src.buffer = this._makeNoiseBuffer("brown", 6);
        src.loop = true;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass"; lp.frequency.value = 140;
        const swell = ctx.createGain();
        swell.gain.value = 0.16;
        src.connect(lp).connect(swell).connect(gain);
        src.start();
        list.push(src);
        this._scheduleThunder(swell);
      } else if (name === "fire") {
        const src = ctx.createBufferSource();
        src.buffer = this._makeNoiseBuffer("crackle", 5);
        src.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 0.45;
        src.connect(bp).connect(gain);
        src.start();
        list.push(src);
      } else if (name === "crickets") {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = 4150;
        const mod = ctx.createOscillator();
        mod.type = "square";
        mod.frequency.value = 19;
        const mg = ctx.createGain();
        mg.gain.value = 0.06;
        const amp = ctx.createGain();
        amp.gain.value = 0.02;
        mod.connect(mg).connect(amp.gain);
        osc.connect(amp).connect(gain);
        osc.start(); mod.start();
        list.push(osc, mod);
        this._scheduleCrickets(amp);
      }
      this.nodes[name] = list;
    }

    _scheduleThunder(swellGain) {
      if (this.timers.thunder) clearTimeout(this.timers.thunder);
      const loop = () => {
        if (!this.ctx || !this.nodes.thunder) return;
        const now = this.ctx.currentTime;
        const peak = 0.55 + Math.random() * 0.45;
        swellGain.gain.cancelScheduledValues(now);
        swellGain.gain.setValueAtTime(swellGain.gain.value, now);
        swellGain.gain.linearRampToValueAtTime(peak, now + 0.8 + Math.random() * 0.6);
        swellGain.gain.exponentialRampToValueAtTime(0.14, now + 4.5 + Math.random() * 2.5);
        this.timers.thunder = setTimeout(loop, 8000 + Math.random() * 14000);
      };
      this.timers.thunder = setTimeout(loop, 2000 + Math.random() * 5000);
    }

    _scheduleCrickets(ampGain) {
      if (this.timers.crickets) clearTimeout(this.timers.crickets);
      const loop = () => {
        if (!this.ctx || !this.nodes.crickets) return;
        const now = this.ctx.currentTime;
        ampGain.gain.cancelScheduledValues(now);
        ampGain.gain.setValueAtTime(0.01, now);
        ampGain.gain.linearRampToValueAtTime(0.24, now + 0.14);
        ampGain.gain.linearRampToValueAtTime(0.01, now + 0.55);
        this.timers.crickets = setTimeout(loop, 1400 + Math.random() * 2400);
      };
      this.timers.crickets = setTimeout(loop, 600);
    }

    _stopChannel(name) {
      const list = this.nodes[name];
      if (!list) return;
      if (this.timers[name]) { clearTimeout(this.timers[name]); delete this.timers[name]; }
      for (const node of list) {
        try { node.stop(); } catch (_) {}
        try { node.disconnect(); } catch (_) {}
      }
      try { this.gains[name].disconnect(); } catch (_) {}
      delete this.nodes[name];
      delete this.gains[name];
    }

    setLevel(name, value) {
      const v = Math.max(0, Math.min(1, Number(value) || 0));
      this.levels[name] = v;
      if (name === "master") {
        if (this.master && this.ctx) {
          this.master.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx.currentTime, 0.08);
        }
        return;
      }
      if (v > 0.005) {
        this._startChannel(name);
        const mult = name === "brown" ? 0.55 : name === "thunder" ? 0.9 : name === "crickets" ? 0.35 : name === "fire" ? 0.45 : 0.48;
        this.gains[name].gain.setTargetAtTime(v * mult, this.ctx.currentTime, 0.14);
      } else if (this.gains[name]) {
        this.gains[name].gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
        setTimeout(() => {
          if (this.levels[name] <= 0.005) {
            this._stopChannel(name);
            this._maybeSuspend();
          }
        }, 380);
      }
    }

    applyPreset(presetId) {
      const p = PRESETS[presetId];
      if (!p) return null;
      Object.entries(p).forEach(([k, v]) => this.setLevel(k, v));
      return { ...this.levels };
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : this.levels.master, this.ctx.currentTime, 0.06);
      }
    }

    isAnyAmbientPlaying() {
      return !this.muted && this.levels.master > 0.01 &&
        ["rain", "forest", "brown", "thunder", "crickets", "fire"].some((k) => this.levels[k] > 0.01);
    }

    _maybeSuspend() {
      if (this.ctx && Object.keys(this.nodes).length === 0) {
        setTimeout(() => {
          if (this.ctx && Object.keys(this.nodes).length === 0 && this.ctx.state === "running") {
            this.ctx.suspend().catch(() => {});
          }
        }, 1200);
      }
    }

    playChime(type = "bowl", volume = 0.65) {
      if (type === "silent" || volume <= 0.01) return;
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const v = Math.max(0.05, Math.min(1, volume));

      if (type === "bowl") {
        [[293.66, 0.28, 3.6], [587.33, 0.14, 2.7], [882.0, 0.06, 2.1], [1174.6, 0.025, 1.4]].forEach(([f, amp, dur]) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.exponentialRampToValueAtTime(amp * v, now + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          osc.connect(g).connect(ctx.destination);
          osc.start(now); osc.stop(now + dur + 0.1);
        });
      } else if (type === "bell") {
        [523.25, 659.25, 783.99].forEach((f, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          const start = now + i * 0.11;
          osc.frequency.setValueAtTime(f, start);
          g.gain.setValueAtTime(0.0001, start);
          g.gain.exponentialRampToValueAtTime(0.14 * v, start + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, start + 1.9);
          osc.connect(g).connect(ctx.destination);
          osc.start(start); osc.stop(start + 2.0);
        });
      } else if (type === "tap") {
        [0, 0.14].forEach((offset, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          const t = now + offset;
          osc.frequency.setValueAtTime(idx === 0 ? 480 : 620, t);
          osc.frequency.exponentialRampToValueAtTime(220, t + 0.06);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.22 * v, t + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
          osc.connect(g).connect(ctx.destination);
          osc.start(t); osc.stop(t + 0.14);
        });
      }
      this._maybeSuspend();
    }
  }

  window.FocusAudio = new FocusAudio();
  window.FocusAudioPresets = PRESETS;
})();
