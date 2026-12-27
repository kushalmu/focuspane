/* FocusPane v3.0 — 10-Channel Offline Procedural Ambient Audio Engine
 * Zero external files. Smooth setTargetAtTime crossfades. Auto-suspends AudioContext when silent.
 * Channels: rain, forest, brown, thunder, crickets, fire, ocean, cafe, wind, space
 */
(function () {
  const CHANNELS = ["rain", "forest", "brown", "thunder", "crickets", "fire", "ocean", "cafe", "wind", "space"];

  const PRESETS = {
    "cosmic":      { space: 0.72, brown: 0.24, wind: 0.16, rain: 0, forest: 0, thunder: 0, crickets: 0, fire: 0, ocean: 0, cafe: 0 },
    "ocean":       { ocean: 0.78, wind: 0.18, brown: 0.12, rain: 0, forest: 0, thunder: 0, crickets: 0, fire: 0, cafe: 0, space: 0 },
    "cafe":        { cafe: 0.74, rain: 0.24, fire: 0.16, brown: 0.14, forest: 0, thunder: 0, crickets: 0, ocean: 0, wind: 0, space: 0 },
    "rainy-study": { rain: 0.62, brown: 0.28, thunder: 0.24, forest: 0, crickets: 0, fire: 0, ocean: 0, cafe: 0, wind: 0, space: 0 },
    "forest-calm": { rain: 0.18, forest: 0.62, crickets: 0.34, wind: 0.22, brown: 0.12, thunder: 0, fire: 0, ocean: 0, cafe: 0, space: 0 },
    "cozy-fire":   { fire: 0.68, rain: 0.34, brown: 0.18, forest: 0, crickets: 0, thunder: 0, ocean: 0, cafe: 0, wind: 0, space: 0 },
    "deep-brown":  { brown: 0.72, rain: 0, forest: 0, thunder: 0, crickets: 0, fire: 0, ocean: 0, cafe: 0, wind: 0, space: 0 },
    "night-drive": { rain: 0.42, brown: 0.46, thunder: 0.14, wind: 0.18, forest: 0, crickets: 0, fire: 0, ocean: 0, cafe: 0, space: 0 },
    "silence":     { rain: 0, forest: 0, brown: 0, thunder: 0, crickets: 0, fire: 0, ocean: 0, cafe: 0, wind: 0, space: 0 },
  };

  class FocusAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.nodes = {};
      this.gains = {};
      this.levels = {
        rain: 0, forest: 0, brown: 0, thunder: 0, crickets: 0, fire: 0,
        ocean: 0, cafe: 0, wind: 0, space: 0, master: 0.6,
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

    _makeNoiseBuffer(type, seconds = 6) {
      const ctx = this.ensureContext();
      const len = Math.floor(ctx.sampleRate * seconds);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        if (type === "pink" || type === "cafe") {
          let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
          for (let i = 0; i < len; i++) {
            const w = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + w * 0.0555179;
            b1 = 0.99332 * b1 + w * 0.0750759;
            b2 = 0.96900 * b2 + w * 0.1538520;
            b3 = 0.86650 * b3 + w * 0.3104856;
            b4 = 0.55000 * b4 + w * 0.5329522;
            b5 = -0.7616 * b5 - w * 0.0168980;
            let sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.055;
            b6 = w * 0.115926;
            if (type === "cafe") {
              // Subtle rhythmic murmur swell + rare delicate cup clink shimmer
              const mod = 0.72 + 0.28 * Math.sin(i / (ctx.sampleRate * 0.42)) * Math.sin(i / (ctx.sampleRate * 1.9));
              sample *= mod;
            }
            data[i] = sample;
          }
        } else if (type === "crackle") {
          let last = 0;
          for (let i = 0; i < len; i++) {
            const w = Math.random() * 2 - 1;
            last = (last + 0.025 * w) / 1.025;
            const pop = Math.random() < 0.00058 ? (Math.random() * 2 - 1) * 1.15 : 0;
            data[i] = last * 1.1 + pop;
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
        const src = ctx.createBufferSource(); src.buffer = this._makeNoiseBuffer("pink", 5); src.loop = true;
        const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 380;
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 4200;
        const lfo = ctx.createOscillator(); const lg = ctx.createGain(); lfo.frequency.value = 0.22; lg.gain.value = 560;
        lfo.connect(lg).connect(lp.frequency);
        src.connect(hp).connect(lp).connect(gain); src.start(); lfo.start(); list.push(src, lfo);
      } else if (name === "forest") {
        const src = ctx.createBufferSource(); src.buffer = this._makeNoiseBuffer("pink", 6); src.loop = true;
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 620; bp.Q.value = 0.7;
        const lfo = ctx.createOscillator(); const lg = ctx.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 340;
        lfo.connect(lg).connect(bp.frequency);
        src.connect(bp).connect(gain); src.start(); lfo.start(); list.push(src, lfo);
      } else if (name === "brown") {
        const src = ctx.createBufferSource(); src.buffer = this._makeNoiseBuffer("brown", 6); src.loop = true;
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 320;
        src.connect(lp).connect(gain); src.start(); list.push(src);
      } else if (name === "thunder") {
        const src = ctx.createBufferSource(); src.buffer = this._makeNoiseBuffer("brown", 6); src.loop = true;
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 140;
        const swell = ctx.createGain(); swell.gain.value = 0.16;
        src.connect(lp).connect(swell).connect(gain); src.start(); list.push(src);
        this._scheduleThunder(swell);
      } else if (name === "fire") {
        const src = ctx.createBufferSource(); src.buffer = this._makeNoiseBuffer("crackle", 5); src.loop = true;
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 0.45;
        src.connect(bp).connect(gain); src.start(); list.push(src);
      } else if (name === "crickets") {
        const osc = ctx.createOscillator(); osc.type = "sine"; osc.frequency.value = 4150;
        const mod = ctx.createOscillator(); mod.type = "square"; mod.frequency.value = 19;
        const mg = ctx.createGain(); mg.gain.value = 0.06;
        const amp = ctx.createGain(); amp.gain.value = 0.02;
        mod.connect(mg).connect(amp.gain); osc.connect(amp).connect(gain);
        osc.start(); mod.start(); list.push(osc, mod);
        this._scheduleCrickets(amp);
      } else if (name === "ocean") {
        // Slow rolling coastal waves (dual LFO swell!)
        const src = ctx.createBufferSource(); src.buffer = this._makeNoiseBuffer("pink", 7); src.loop = true;
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 520;
        const swell = ctx.createGain(); swell.gain.value = 0.52;
        const lfoF = ctx.createOscillator(); const lgF = ctx.createGain(); lfoF.frequency.value = 0.11; lgF.gain.value = 380;
        const lfoA = ctx.createOscillator(); const lgA = ctx.createGain(); lfoA.frequency.value = 0.11; lgA.gain.value = 0.34;
        lfoF.connect(lgF).connect(lp.frequency);
        lfoA.connect(lgA).connect(swell.gain);
        src.connect(lp).connect(swell).connect(gain);
        src.start(); lfoF.start(); lfoA.start();
        list.push(src, lfoF, lfoA);
      } else if (name === "cafe") {
        // Warm cozy cafe murmur room tone
        const src = ctx.createBufferSource(); src.buffer = this._makeNoiseBuffer("cafe", 7); src.loop = true;
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 780; bp.Q.value = 0.42;
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1850;
        src.connect(bp).connect(lp).connect(gain);
        src.start(); list.push(src);
      } else if (name === "wind") {
        // Sweeping mountain/night wind howl
        const src = ctx.createBufferSource(); src.buffer = this._makeNoiseBuffer("pink", 6); src.loop = true;
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 460; bp.Q.value = 2.4;
        const lfo1 = ctx.createOscillator(); const g1 = ctx.createGain(); lfo1.frequency.value = 0.08; g1.gain.value = 240;
        const lfo2 = ctx.createOscillator(); const g2 = ctx.createGain(); lfo2.frequency.value = 0.17; g2.gain.value = 110;
        lfo1.connect(g1).connect(bp.frequency);
        lfo2.connect(g2).connect(bp.frequency);
        src.connect(bp).connect(gain);
        src.start(); lfo1.start(); lfo2.start();
        list.push(src, lfo1, lfo2);
      } else if (name === "space") {
        // Deep cosmic Black Hole harmonic pad (warm detuned low sine/triangle drone!)
        const o1 = ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = 55;     // A1
        const o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = 82.41;  // E2
        const o3 = ctx.createOscillator(); o3.type = "triangle"; o3.frequency.value = 110.35; // gently detuned A2
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 240;
        const shimmer = ctx.createOscillator(); const sg = ctx.createGain();
        shimmer.frequency.value = 0.07; sg.gain.value = 95;
        shimmer.connect(sg).connect(lp.frequency);
        const subG = ctx.createGain(); subG.gain.value = 0.24;
        const padG = ctx.createGain(); padG.gain.value = 0.12;
        o1.connect(subG).connect(lp);
        o2.connect(padG).connect(lp);
        o3.connect(padG).connect(lp);
        lp.connect(gain);
        o1.start(); o2.start(); o3.start(); shimmer.start();
        list.push(o1, o2, o3, shimmer);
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
      for (const node of list) { try { node.stop(); } catch (_) {} try { node.disconnect(); } catch (_) {} }
      try { this.gains[name].disconnect(); } catch (_) {}
      delete this.nodes[name];
      delete this.gains[name];
    }

    setLevel(name, value, timeConst = 0.28) {
      const v = Math.max(0, Math.min(1, Number(value) || 0));
      this.levels[name] = v;
      if (name === "master") {
        if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx.currentTime, 0.12);
        return;
      }
      if (v > 0.005) {
        this._startChannel(name);
        const multMap = { brown: 0.55, thunder: 0.9, crickets: 0.35, fire: 0.45, ocean: 0.58, cafe: 0.62, wind: 0.36, space: 0.72 };
        const mult = multMap[name] || 0.48;
        this.gains[name].gain.setTargetAtTime(v * mult, this.ctx.currentTime, timeConst);
      } else if (this.gains[name]) {
        this.gains[name].gain.setTargetAtTime(0, this.ctx.currentTime, 0.22);
        setTimeout(() => {
          if (this.levels[name] <= 0.005) { this._stopChannel(name); this._maybeSuspend(); }
        }, 900);
      }
    }

    applyPreset(presetId) {
      const p = PRESETS[presetId];
      if (!p) return null;
      CHANNELS.forEach((k) => this.setLevel(k, p[k] ?? 0, 0.42));
      return { ...this.levels };
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : this.levels.master, this.ctx.currentTime, 0.14);
    }

    isAnyAmbientPlaying() {
      return !this.muted && this.levels.master > 0.01 && CHANNELS.some((k) => this.levels[k] > 0.01);
    }

    _maybeSuspend() {
      if (this.ctx && Object.keys(this.nodes).length === 0) {
        setTimeout(() => {
          if (this.ctx && Object.keys(this.nodes).length === 0 && this.ctx.state === "running") this.ctx.suspend().catch(() => {});
        }, 1800);
      }
    }

    playChime(type = "bowl", volume = 0.65) {
      if (type === "silent" || volume <= 0.01) return;
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const v = Math.max(0.05, Math.min(1, volume));
      if (type === "bowl") {
        [[293.66, 0.28, 3.6], [587.33, 0.14, 2.7], [882.0, 0.06, 2.1], [1174.6, 0.025, 1.4]].forEach(([f, amp, dur]) => {
          const osc = ctx.createOscillator(); const g = ctx.createGain();
          osc.type = "sine"; osc.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(amp * v, now + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          osc.connect(g).connect(ctx.destination); osc.start(now); osc.stop(now + dur + 0.1);
        });
      } else if (type === "bell") {
        [523.25, 659.25, 783.99].forEach((f, i) => {
          const osc = ctx.createOscillator(); const g = ctx.createGain();
          osc.type = "triangle"; const start = now + i * 0.11; osc.frequency.setValueAtTime(f, start);
          g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(0.14 * v, start + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, start + 1.9);
          osc.connect(g).connect(ctx.destination); osc.start(start); osc.stop(start + 2.0);
        });
      } else if (type === "tap") {
        [0, 0.14].forEach((offset, idx) => {
          const osc = ctx.createOscillator(); const g = ctx.createGain();
          osc.type = "sine"; const t = now + offset; osc.frequency.setValueAtTime(idx === 0 ? 480 : 620, t); osc.frequency.exponentialRampToValueAtTime(220, t + 0.06);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
          osc.connect(g).connect(ctx.destination); osc.start(t); osc.stop(t + 0.14);
        });
      }
      this._maybeSuspend();
    }
  }

  window.FocusAudio = new FocusAudio();
  window.FocusAudioPresets = PRESETS;
})();
