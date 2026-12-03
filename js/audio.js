// audio.js — every sound is synthesised (no files). The context is created on the first touch; audioSession keeps sound on in silent mode (iOS).

// ---- landing and take-off sounds ------------------------------------------------------------------------
// The original game plays two fixed samples here: a hiss of noise with thin whistling tones. These are my own rebuilds from measurements
// of that sound (which tones glide where and how loud, how the hiss swells and fades) — nothing is copied from the original.
// A curve is a list of [seconds, value] points joined by straight lines. The landing curves are measured from the moment a plane first shows
// on the screen; touchTime() moves them so that 0 is the moment of touch-down (that moment is 0.95 s after the plane shows).
// Loudness numbers are in the scale of the measurements; LVL brings them down to a comfortable level.
const touchTime = pts => pts.map(p => [p[0] - 0.95, p[1]]);
const LAND_PRE = 6.85;                                                 // the approach sound lasts this long before the touch
const LVL = 0.186, LAND_LVL = LVL * 1.3, TAKE_LVL = LVL;                // overall loudness (the landing is a little quieter than the take-off, as in the original)
const LAND_WHINES = [                                                  // [frequency Hz, loudness 0..1, amplitude]
  [[[-5.9, 1770], [-4.9, 1745], [-3, 1730], [-2, 1700], [-1, 1620], [0, 1550], [0.7, 1480], [0.95, 1440]], [[-5.9, 0], [-5.8, 0.68], [-4, 0.7], [-3, 0.9], [-1.5, 1], [0, 1], [0.55, 0.87], [0.95, 0]], 0.054],
  [[[-5.9, 3560], [-5.3, 3550], [-4, 3520], [-3, 3470], [-2, 3420], [-0.8, 3300], [0, 3140], [0.7, 3000], [0.95, 2950]], [[-5.9, 0], [-5.4, 0], [-5.2, 0.9], [-3.5, 0.85], [-1.5, 1], [0, 1], [0.4, 0.5], [0.7, 0.45], [0.95, 0]], 0.0266],
  [[[-5.2, 2700], [-4.3, 2620], [-3.3, 2570], [-1.45, 2510], [-0.5, 2420], [0.1, 2360], [0.95, 2330]],
    [[-5.3, 0], [-5.1, 0.5], [-4.2, 0.58], [-3.2, 0.8], [-2.6, 1], [-1.8, 0.95], [-1.2, 0.55], [-0.5, 0.45], [0, 0.3], [0.5, 0.18], [0.95, 0]], 0.057],
  [[[-5.2, 2780], [-3.8, 2760]], [[-5.3, 0], [-5.1, 1], [-4.2, 1], [-3.7, 0]], 0.02],
  [[[-1.75, 4400], [-1.3, 4220], [-0.5, 4100], [0, 3950], [0.5, 3800], [0.95, 3720]], [[-1.8, 0], [-1.5, 1], [-0.5, 1], [0.6, 0.9], [0.95, 0]], 0.0185],
  [[[-0.8, 4950], [0, 4750], [0.7, 4450], [0.95, 4380]], [[-0.9, 0], [-0.6, 1], [0, 0.9], [0.6, 0.7], [0.95, 0]], 0.010],
  [[[-5.2, 4390], [-2.5, 4380]], [[-5.3, 0], [-5, 1], [-3, 1], [-2.5, 0]], 0.008],
].map(([f, g, a]) => [touchTime(f), touchTime(g), a]);
const LAND_HISS = [                                                    // [filters, loudness, amplitude]: two swells that peak about 3 and 2 s before the touch
  [[['bandpass', 2700, 2.5], ['lowpass', 3300]], [[-5.9, 0.05], [-5.2, 0.3], [-4.6, 0.55], [-4, 0.78], [-2.75, 1], [-2.25, 0.88], [-1.75, 0.55], [-1.25, 0.25], [-0.75, 0.06], [-0.35, 0]], 0.36],
  [[['highpass', 3000], ['lowpass', 5800], ['lowpass', 5800]], [[-4.25, 0], [-3.75, 0.2], [-3.25, 0.3], [-2.75, 0.54], [-2.25, 0.83], [-1.75, 1], [-1.35, 0.6], [-0.95, 0.2], [-0.65, 0]], 0.33],
].map(([ch, g, a]) => [ch, touchTime(g), a]);
const LAND_DOWN = {                                                    // after the touch (seconds from the touch)
  whines: [
    [[[0, 1780], [0.2, 1780]], [[0, 0], [0.01, 1], [0.12, 0.6], [0.2, 0]], 0.057],                                  // tyre squeak
    [[[0.03, 2800], [0.1, 2800]], [[0.03, 0], [0.05, 1], [0.1, 0]], 0.02],
    [[[0, 1000], [0.6, 1050]], [[0, 0], [0.05, 0.2], [0.35, 0.3], [0.45, 1], [0.6, 1], [0.63, 0]], 0.07],            // the 1 kHz hum before the second bump
    [[[0.35, 2150], [0.5, 2130], [0.6, 1950]], [[0.33, 0], [0.38, 1], [0.58, 1], [0.62, 0]], 0.077],
    [[[0, 105], [0.3, 52]], [[0, 0], [0.01, 1], [0.3, 0]], 0.05],                                                    // low thump
  ],
  hiss: [
    [[['highpass', 1000], ['lowpass', 6000]], [[0.565, 0], [0.57, 1], [0.62, 0.3], [0.7, 0]], 0.16],                 // second bump
    [[['highpass', 1000], ['lowpass', 3500]], [[0, 0], [0.15, 0.5], [0.8, 0.4], [1.6, 0.25], [2.3, 0.12], [3, 0]], 0.12],  // faint roll-out hiss
  ],
  len: 3,
};
const TAKE_LEN = 12.7;                                                 // the take-off sample is about this long (counted from the noise onset)
const TAKE_LOW = [[0, 0], [0.035, 1], [7.5, 1], [9, 0.63], [11, 0.5], [12.5, 0]], TAKE_HIGH = [[0, 0], [0.035, 1], [7.5, 1], [9, 0.4], [11, 0]];
const TAKE_HISS = [                                                    // the engine noise: switches on in a flash, stays level, fades after 7.5 s; the lower band lingers longer
  [[['highpass', 300], ['highpass', 300], ['lowpass', 2000]], TAKE_LOW, 0.485],                                          // the body of the hiss, up to 2 kHz
  [[['highpass', 560], ['highpass', 560], ['lowpass', 860, 6], ['lowpass', 860], ['lowpass', 860], ['lowpass', 860]], TAKE_LOW, 1.8],   // the rumble: a hump around 800 Hz
  [[['highpass', 2000], ['lowpass', 5400], ['lowpass', 5400]], TAKE_HIGH, 0.485],                                        // the bright part, which ends at about 6 kHz
];
const TAKE_GATE = [[0.8, 0], [0.85, 1], [1.65, 1], [1.7, 0], [3, 0], [3.05, 0.72], [3.45, 0.72], [3.5, 0], [4.1, 0], [4.15, 0.62], [4.85, 0.62], [4.9, 0]];
const TAKE_WHINES = [
  [[[-0.1, 5550], [5.3, 5550]], [[-0.1, 0], [0, 1], [1.5, 1], [2, 0.58], [5.2, 0.58], [5.3, 0]], 0.061],                 // steady high whistle
  [[[0, 2870], [4.3, 2870], [4.9, 2950]], [[0, 0], [0.05, 0.27], [1.3, 0.27], [1.8, 0.85], [3, 0.85], [3.5, 1], [4.3, 1], [4.9, 0.3], [5, 0]], 0.092],   // steady middle whistle
  [[[1.65, 2580], [4.3, 2600]], [[1.65, 0], [2, 0.85], [3, 0.85], [3.5, 1], [4.2, 1], [4.3, 0]], 0.068],                // second middle whistle
  [[[4.3, 2600], [5, 2680], [5.25, 2780], [5.5, 2950], [5.75, 3150], [6, 3450], [6.25, 3800], [6.5, 4150], [6.75, 4500], [7, 4900], [7.35, 5200]],
    [[4.3, 0], [4.4, 1], [5.6, 0.8], [6, 1.2], [7, 1.2], [7.35, 0]], 0.035],                                              // the same pitch, climbing at the end
  [[[5.45, 5550], [5.5, 5560], [6, 6000], [6.25, 6500], [6.5, 6900], [6.9, 7300], [7.2, 7500], [7.5, 8700]], [[5.45, 0], [5.55, 0.6], [6.2, 0.6], [6.4, 1], [7.1, 1], [7.5, 0]], 0.0146],   // bright climbing whistle
  [[[7.1, 7100], [7.9, 4500]], [[7.1, 0], [7.3, 0.4], [7.7, 0.4], [7.9, 0]], 0.008],                                      // faint falling tail
  [[[0.8, 6530], [4.9, 6530]], TAKE_GATE, 0.0143],                                                                       // two weak blinking whistles
  [[[0.8, 7520], [4.9, 7520]], TAKE_GATE, 0.007],
];

const SND = {
  ctx: null, master: null, vol: 0.8, noiseBuf: null, longBuf: null, longs: [], LAND_PRE, TAKE_LEN,
  init() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
        this.ctx = new AC();
        this.master = this.ctx.createGain(); this.master.gain.value = this.vol;
        const comp = this.ctx.createDynamicsCompressor(); this.master.connect(comp); comp.connect(this.ctx.destination);
        const mk = s => { const n = Math.round(this.ctx.sampleRate * s), b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; };
        this.noiseBuf = mk(2); this.longBuf = mk(6);
        const s = this.ctx.createBufferSource(), e = this.ctx.createBuffer(1, 1, 22050); s.buffer = e; s.connect(this.ctx.destination); s.start(0);
      }
      if (this.ctx.state !== 'running') this.ctx.resume();
      return true;
    } catch (e) { return false; }
  },
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02); },
  ok() { return this.ctx && this.vol > 0.001 && this.ctx.state === 'running'; },
  tone(f, t0, dur, type = 'sine', peak = 0.25, f2 = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.015, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.05);
  },
  noise(t0, dur, peak, ftype, f0, f1, attack = 0.02, q = 0.8) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; f.type = ftype; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t0); s.stop(t0 + dur + 0.05);
  },

  // ---- long sounds: built from curves, can be started part-way and stopped with a fade ----
  at(pts, t) {                                                         // value of a curve at time t
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0] || 1); }
    return pts[pts.length - 1][1];
  },
  ramp(param, pts, t0, from, k = 1) {                                  // run an AudioParam along a curve; curve time `from` happens at context time t0
    param.setValueAtTime(this.at(pts, from) * k, t0);
    for (const p of pts) if (p[0] > from) param.linearRampToValueAtTime(p[1] * k, t0 + p[0] - from);
  },
  bus(t0, dur, lvl) {
    const g = this.ctx.createGain(), l = this.ctx.createGain(); l.gain.value = lvl; g.connect(l); l.connect(this.master);
    const h = { out: g, srcs: [], end: t0 + dur + 0.1 };
    this.longs = this.longs.filter(x => x.end > this.ctx.currentTime); this.longs.push(h); return h;
  },
  whistle(h, t0, from, f, g, a) {                                      // a thin sine whistle with a gliding pitch
    const end = g[g.length - 1][0]; if (end <= from) return;
    const c = this.ctx, o = c.createOscillator(), v = c.createGain();
    o.type = 'sine'; this.ramp(o.frequency, f, t0, from); this.ramp(v.gain, g, t0, from, a);
    o.connect(v); v.connect(h.out); o.start(t0 + Math.max(0, g[0][0] - from)); o.stop(t0 + end - from + 0.05); h.srcs.push(o);
  },
  hiss(h, t0, from, chain, g, a) {                                     // noise through a chain of filters, with a loudness curve
    const end = g[g.length - 1][0]; if (end <= from) return;
    const c = this.ctx, s = c.createBufferSource(), v = c.createGain(); s.buffer = this.longBuf; s.loop = true;
    let n = s; chain.forEach(([type, f, q = type === 'bandpass' ? 1 : -3.01]) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; n.connect(b); n = b; });
    this.ramp(v.gain, g, t0, from, a); n.connect(v); v.connect(h.out);
    s.start(t0 + Math.max(0, g[0][0] - from), Math.random() * 5); s.stop(t0 + end - from + 0.05); h.srcs.push(s);
  },
  stopLong(fade = 0.12, only) {                                        // fade out and cut every long sound (or just one)
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const h of this.longs) if (!only || h === only) {
      h.out.gain.cancelScheduledValues(now); h.out.gain.setTargetAtTime(0, now, fade / 3); h.end = now + fade;
      h.srcs.forEach(s => { try { s.stop(now + fade + 0.05); } catch (e) {} });
    }
    this.longs = only ? this.longs.filter(h => h !== only) : [];
  },
  landing(toTouch) {                                                   // a plane is on its way and touches down in toTouch seconds: whistles and the swelling hiss
    if (!this.ok() || toTouch < 0.3) return null;
    const t = this.ctx.currentTime + 0.005, from = -Math.min(LAND_PRE, toTouch), h = this.bus(t, -from, LAND_LVL);
    h.out.gain.setValueAtTime(0.0001, t); h.out.gain.linearRampToValueAtTime(1, t + (from > 0.1 - LAND_PRE ? 0.3 : 0.05));
    LAND_WHINES.forEach(([f, g, a]) => this.whistle(h, t, from, f, g, a));
    LAND_HISS.forEach(([ch, g, a]) => this.hiss(h, t, from, ch, g, a));
    return h;
  },
  touchdown(approach, delay = 0) {                                     // the wheels touch the runway: squeak, thump and the fading roll-out hiss
    if (!this.ok()) return;
    if (approach) this.stopLong(0.08, approach);
    const t = this.ctx.currentTime + 0.005 + delay, h = this.bus(t, LAND_DOWN.len, LAND_LVL);
    LAND_DOWN.whines.forEach(([f, g, a]) => this.whistle(h, t, 0, f, g, a));
    LAND_DOWN.hiss.forEach(([ch, g, a]) => this.hiss(h, t, 0, ch, g, a));
  },
  takeoff(delay) {                                                     // the engine noise switches on in `delay` seconds (negative: it already did and we join it part-way)
    if (!this.ok() || delay < 0.1 - TAKE_LEN) return null;
    const t0 = this.ctx.currentTime + 0.005, from = Math.max(-0.1, -delay), t = t0 + delay + from, h = this.bus(t, TAKE_LEN - from, TAKE_LVL);
    if (from > -0.1) { h.out.gain.setValueAtTime(0.0001, t); h.out.gain.linearRampToValueAtTime(1, t + 0.25); }
    TAKE_WHINES.forEach(([f, g, a]) => this.whistle(h, t, from, f, g, a));
    TAKE_HISS.forEach(([ch, g, a]) => this.hiss(h, t, from, ch, g, a));
    return h;
  },
  play(name) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime + 0.005;
    switch (name) {
      case 'tap': this.tone(560, t, 0.06, 'sine', 0.16); break;
      case 'select': this.tone(660, t, 0.07, 'sine', 0.18); this.tone(990, t + 0.06, 0.09, 'sine', 0.16); break;
      case 'back': this.tone(520, t, 0.07, 'sine', 0.15); this.tone(390, t + 0.06, 0.09, 'sine', 0.13); break;
      case 'warn': [0, 0.42].forEach(d => { this.tone(988, t + d, 0.16, 'triangle', 0.26); this.tone(740, t + d + 0.17, 0.26, 'triangle', 0.26); }); break;
      case 'done': this.tone(1047, t, 0.16, 'triangle', 0.22); this.tone(1319, t + 0.11, 0.26, 'triangle', 0.22); break;
      case 'coin': this.tone(1568, t, 0.1, 'sine', 0.2); this.tone(2093, t + 0.08, 0.22, 'sine', 0.2); break;
      case 'error': this.tone(170, t, 0.13, 'square', 0.13); this.tone(150, t + 0.16, 0.16, 'square', 0.13); break;
      case 'ready': this.tone(1319, t, 0.12, 'sine', 0.2); this.tone(1760, t + 0.1, 0.3, 'sine', 0.2); break;
      case 'beacon': this.tone(1200, t, 0.08, 'sine', 0.2); this.tone(1200, t + 0.2, 0.08, 'sine', 0.2); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.14, 0.34, 'triangle', 0.26)); break;
      case 'lose': [392, 330, 262].forEach((f, i) => this.tone(f, t + i * 0.24, 0.42, 'sawtooth', 0.14)); break;
      case 'bridge': this.noise(t, 0.9, 0.1, 'bandpass', 400, 700, 0.1, 1.2); break;
    }
  },
};
