/* FocusPane — Offline Procedural Ambient Audio & Gentle Chimes
 * Uses Web Audio API with zero external audio files and near-zero idle CPU.
 */
(function () {
  class FocusAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.nodes = {};
      this.gains = {};
      this.levels = { rain: 0, forest: 0, brown: 0, thunder: 0, master: 0.6 };
      this.muted = false;
      this.thunderTimer = null;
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

    _makeNoiseBuffer(type, seconds = 4) {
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
        } else {
          // brown noise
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
        hp.type = "highpass";
        hp.frequency.value = 380;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 4200;
        src.connect(hp).connect(lp).connect(gain);
        src.start();
        list.push(src);

        // Soft patter shimmer
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.22;
        lfoGain.gain.value = 600;
        lfo.connect(lfoGain).connect(lp.frequency);
        lfo.start();
        list.push(lfo);
      } else if (name === "forest") {
        const src = ctx.createBufferSource();
        src.buffer = this._makeNoiseBuffer("pink", 6);
        src.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 620;
        bp.Q.value = 0.7;
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.09;
        lfoGain.gain.value = 340;
        lfo.connect(lfoGain).connect(bp.frequency);
        src.connect(bp).connect(gain);
        src.start();
        lfo.start();
        list.push(src, lfo);
      } else if (name === "brown") {
        const src = ctx.createBufferSource();
        src.buffer = this._makeNoiseBuffer("brown", 6);
        src.loop = true;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 320;
        src.connect(lp).connect(gain);
        src.start();
        list.push(src);
      } else if (name === "thunder") {
        const src = ctx.createBufferSource();
        src.buffer = this._makeNoiseBuffer("brown", 6);
        src.loop = true;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 140;
        const swell = ctx.createGain();
        swell.gain.value = 0.18;
        src.connect(lp).connect(swell).connect(gain);
        src.start();
        list.push(src);
        this._scheduleThunder(swell);
      }
      this.nodes[name] = list;
    }

    _scheduleThunder(swellGain) {
      if (this.thunderTimer) clearTimeout(this.thunderTimer);
      const loop = () => {
        if (!this.ctx || !this.nodes.thunder) return;
        const now = this.ctx.currentTime;
        const peak = 0.55 + Math.random() * 0.45;
        swellGain.gain.cancelScheduledValues(now);
        swellGain.gain.setValueAtTime(swellGain.gain.value, now);
        swellGain.gain.linearRampToValueAtTime(peak, now + 0.8 + Math.random() * 0.6);
        swellGain.gain.exponentialRampToValueAtTime(0.14, now + 4.5 + Math.random() * 2.5);
        this.thunderTimer = setTimeout(loop, 8000 + Math.random() * 14000);
      };
      this.thunderTimer = setTimeout(loop, 2000 + Math.random() * 5000);
    }

    _stopChannel(name) {
      const list = this.nodes[name];
      if (!list) return;
      if (name === "thunder" && this.thunderTimer) {
        clearTimeout(this.thunderTimer);
        this.thunderTimer = null;
      }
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
        const target = name === "brown" ? v * 0.55 : name === "thunder" ? v * 0.9 : v * 0.48;
        this.gains[name].gain.setTargetAtTime(target, this.ctx.currentTime, 0.14);
      } else if (this.gains[name]) {
        const g = this.gains[name];
        g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
        setTimeout(() => {
          if (this.levels[name] <= 0.005) {
            this._stopChannel(name);
            this._maybeSuspend();
          }
        }, 380);
      }
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : this.levels.master, this.ctx.currentTime, 0.06);
      }
    }

    isAnyAmbientPlaying() {
      return !this.muted && this.levels.master > 0.01 &&
        (this.levels.rain > 0.01 || this.levels.forest > 0.01 || this.levels.brown > 0.01 || this.levels.thunder > 0.01);
    }

    applyAll(ambientObj) {
      if (!ambientObj) return;
      if (typeof ambientObj.master === "number") this.levels.master = ambientObj.master;
      for (const k of ["rain", "forest", "brown", "thunder"]) {
        if (typeof ambientObj[k] === "number" && ambientObj[k] > 0.005) {
          this.setLevel(k, ambientObj[k]);
        }
      }
    }

    _maybeSuspend() {
      if (this.ctx && Object.keys(this.nodes).length === 0) {
        // Keep context warm only briefly; suspend to save CPU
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
        // Warm singing bowl harmonic partials
        const freqs = [
          [293.66, 0.28, 3.6],
          [587.33, 0.14, 2.7],
          [882.0, 0.06, 2.1],
          [1174.6, 0.025, 1.4],
        ];
        freqs.forEach(([f, amp, dur]) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.exponentialRampToValueAtTime(amp * v, now + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          osc.connect(g).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + dur + 0.1);
        });
      } else if (type === "bell") {
        // Soft resonant chord chime
        const notes = [523.25, 659.25, 783.99];
        notes.forEach((f, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          const start = now + i * 0.11;
          osc.frequency.setValueAtTime(f, start);
          g.gain.setValueAtTime(0.0001, start);
          g.gain.exponentialRampToValueAtTime(0.14 * v, start + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, start + 1.9);
          osc.connect(g).connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 2.0);
        });
      } else if (type === "tap") {
        // Gentle double woodblock tap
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
          osc.start(t);
          osc.stop(t + 0.14);
        });
      }
      this._maybeSuspend();
    }
  }

  window.FocusAudio = new FocusAudio();
})();
