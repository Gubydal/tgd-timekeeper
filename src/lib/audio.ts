// Physical-modeling Web Audio engine inspired by peetzweg/sonics & romainsimon/uisfx
// Zero external audio assets, Safari/iOS safe, DynamicsCompressor anti-clipping master bus.

export type BellVoice = 'bell' | 'gavel';

let _ctx: AudioContext | null = null;
let _master: GainNode | null = null;
let _noiseBuf: AudioBuffer | null = null;

function getAudioGraph(): { ctx: AudioContext; master: GainNode; noise: AudioBuffer } | null {
  if (typeof window === 'undefined') return null;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;

  if (!_ctx || _ctx.state === 'closed') {
    _ctx = new AC();
    _master = _ctx.createGain();
    _master.gain.value = 1.0;

    const comp = _ctx.createDynamicsCompressor();
    comp.threshold.value = -6;
    comp.knee.value = 12;
    comp.ratio.value = 4;
    comp.attack.value = 0.002;
    comp.release.value = 0.1;

    _master.connect(comp).connect(_ctx.destination);

    const len = Math.floor(_ctx.sampleRate * 0.5);
    _noiseBuf = _ctx.createBuffer(1, len, _ctx.sampleRate);
    const data = _noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  if (_ctx.state !== 'running') {
    _ctx.resume().catch(() => {});
  }
  return { ctx: _ctx, master: _master!, noise: _noiseBuf! };
}

export function unlockAudio(): void {
  getAudioGraph();
}

/** Realistic Brass Desk Bell with inharmonic partials, mode-splitting beating & mallet transient */
export function playBrassBell(baseFreq = 587.33 /* D5 */, volume = 0.72): void {
  const g = getAudioGraph();
  if (!g) return;
  const { ctx, master, noise } = g;
  const now = ctx.currentTime + 0.005;
  const bus = ctx.createGain();
  bus.gain.value = volume;
  bus.connect(master);

  // Metallic strike transient
  const strike = ctx.createBufferSource();
  strike.buffer = noise;
  const strikeBp = ctx.createBiquadFilter();
  strikeBp.type = 'bandpass';
  strikeBp.frequency.value = baseFreq * 5.5;
  strikeBp.Q.value = 3.5;
  const strikeEnv = ctx.createGain();
  strikeEnv.gain.setValueAtTime(0.0001, now);
  strikeEnv.gain.linearRampToValueAtTime(0.14, now + 0.001);
  strikeEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
  strike.connect(strikeBp).connect(strikeEnv).connect(bus);
  strike.start(now);
  strike.stop(now + 0.025);

  const partials = [
    { mult: 0.5, detuneHz: 0, gain: 0.16, decay: 2.6 },
    { mult: 1.0, detuneHz: -0.45, gain: 0.3, decay: 3.1 },
    { mult: 1.0, detuneHz: +0.45, gain: 0.26, decay: 3.1 },
    { mult: 1.188, detuneHz: 0, gain: 0.18, decay: 2.0 },
    { mult: 1.995, detuneHz: 0, gain: 0.2, decay: 1.7 },
    { mult: 2.756, detuneHz: -0.9, gain: 0.11, decay: 1.2 },
    { mult: 2.756, detuneHz: +0.9, gain: 0.1, decay: 1.2 },
    { mult: 4.07, detuneHz: 0, gain: 0.06, decay: 0.6 },
    { mult: 5.404, detuneHz: 0, gain: 0.035, decay: 0.32 },
  ];

  for (const p of partials) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * p.mult + p.detuneHz, now);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(p.gain, now + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
    osc.connect(env).connect(bus);
    osc.start(now);
    osc.stop(now + p.decay + 0.02);
  }
}

/** Realistic Wooden Gavel / Table Knock with cavity resonators & downward impact bend */
export function playWoodenGavel(volume = 0.88, pitchJitter = 1.0): void {
  const g = getAudioGraph();
  if (!g) return;
  const { ctx, master, noise } = g;
  const now = ctx.currentTime + 0.005;
  const bus = ctx.createGain();
  bus.gain.value = volume;
  bus.connect(master);

  const crack = ctx.createBufferSource();
  crack.buffer = noise;
  const crackBp = ctx.createBiquadFilter();
  crackBp.type = 'bandpass';
  crackBp.frequency.value = 1350 * pitchJitter;
  crackBp.Q.value = 1.6;
  const crackEnv = ctx.createGain();
  crackEnv.gain.setValueAtTime(0.0001, now);
  crackEnv.gain.linearRampToValueAtTime(0.45, now + 0.0008);
  crackEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
  crack.connect(crackBp).connect(crackEnv).connect(bus);
  crack.start(now);
  crack.stop(now + 0.025);

  const resonators = [
    { freq: 180 * pitchJitter, q: 5.5, gain: 0.75, decay: 0.085 },
    { freq: 420 * pitchJitter, q: 7.0, gain: 0.55, decay: 0.06 },
  ];
  for (const r of resonators) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = r.freq;
    bp.Q.value = r.q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(r.gain, now + 0.001);
    env.gain.exponentialRampToValueAtTime(0.0001, now + r.decay);
    src.connect(bp).connect(env).connect(bus);
    src.start(now);
    src.stop(now + r.decay + 0.02);
  }

  const woodModes = [
    { startHz: 196 * pitchJitter, endHz: 178 * pitchJitter, gain: 0.42, decay: 0.088 },
    { startHz: 445 * pitchJitter, endHz: 418 * pitchJitter, gain: 0.26, decay: 0.062 },
    { startHz: 910 * pitchJitter, endHz: 870 * pitchJitter, gain: 0.11, decay: 0.028 },
  ];
  for (const m of woodModes) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(m.startHz, now);
    osc.frequency.exponentialRampToValueAtTime(m.endHz, now + 0.014);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(m.gain, now + 0.001);
    env.gain.exponentialRampToValueAtTime(0.0001, now + m.decay);
    osc.connect(env).connect(bus);
    osc.start(now);
    osc.stop(now + m.decay + 0.015);
  }
}

/** Warm harmonic celesta fifth (E5 -> B5) for POI completion */
export function playPoiEndChime(volume = 0.55): void {
  const g = getAudioGraph();
  if (!g) return;
  const { ctx, master, noise } = g;
  const now = ctx.currentTime + 0.005;

  const lpf = ctx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.value = 4500;
  const bus = ctx.createGain();
  bus.gain.value = volume;
  lpf.connect(bus).connect(master);

  const notes = [
    { at: 0, freq: 659.25, decay: 0.42, gain: 0.3 },
    { at: 0.075, freq: 987.77, decay: 0.65, gain: 0.34 },
  ];

  for (const n of notes) {
    const t0 = now + n.at;
    const tap = ctx.createBufferSource();
    tap.buffer = noise;
    const tapBp = ctx.createBiquadFilter();
    tapBp.type = 'bandpass';
    tapBp.frequency.value = 1800;
    tapBp.Q.value = 2.0;
    const tapEnv = ctx.createGain();
    tapEnv.gain.setValueAtTime(0.0001, t0);
    tapEnv.gain.linearRampToValueAtTime(0.06, t0 + 0.001);
    tapEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.009);
    tap.connect(tapBp).connect(tapEnv).connect(lpf);
    tap.start(t0);
    tap.stop(t0 + 0.015);

    const harmonics = [
      { mult: 1, g: n.gain, d: n.decay },
      { mult: 2, g: n.gain * 0.22, d: n.decay * 0.55 },
      { mult: 3, g: n.gain * 0.06, d: n.decay * 0.3 },
    ];
    for (const h of harmonics) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq * h.mult, t0);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(h.g, t0 + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + h.d);
      osc.connect(env).connect(lpf);
      osc.start(t0);
      osc.stop(t0 + h.d + 0.02);
    }
  }
}

/** Debate signal dispatcher (0 = POI chime, 1/2/3 = single/double/triple strikes) */
export function ringCue(strikes: number, muted: boolean, voice: BellVoice = 'bell'): void {
  if (muted) return;
  if (strikes === 0) {
    playPoiEndChime();
    return;
  }
  const gap = voice === 'gavel' ? (strikes === 3 ? 160 : 210) : strikes === 3 ? 280 : 380;
  for (let i = 0; i < strikes; i++) {
    window.setTimeout(() => {
      if (voice === 'gavel') playWoodenGavel(0.88, 1 + i * 0.02);
      else playBrassBell(587.33, 0.72);
    }, i * gap);
  }
}

/* =========================================================================
   TASTEFUL UI MICRO-SFX (-18dB to -14dB — used sparingly on key actions)
   ========================================================================= */

/** Dual-tick mechanical switch for Start / Pause */
export function playTimerToggleSfx(isStarting: boolean, enabled: boolean): void {
  if (!enabled) return;
  const g = getAudioGraph();
  if (!g) return;
  const { ctx, master, noise } = g;
  const now = ctx.currentTime + 0.003;

  const ticks = isStarting
    ? [
        { at: 0, freq: 2900, gain: 0.14, decay: 0.0035 },
        { at: 0.026, freq: 3500, gain: 0.2, decay: 0.0032 },
      ]
    : [
        { at: 0, freq: 2500, gain: 0.15, decay: 0.0035 },
        { at: 0.026, freq: 1950, gain: 0.125, decay: 0.0034 },
      ];

  for (const t of ticks) {
    const t0 = now + t.at;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = t.freq;
    bp.Q.value = 7.0;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t0);
    ng.gain.linearRampToValueAtTime(t.gain, t0 + 0.0004);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + t.decay);
    src.connect(bp).connect(ng).connect(master);
    src.start(t0);
    src.stop(t0 + t.decay + 0.01);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = t.freq;
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t0);
    og.gain.linearRampToValueAtTime(t.gain * 0.55, t0 + 0.0004);
    og.gain.exponentialRampToValueAtTime(0.0001, t0 + t.decay * 1.3);
    osc.connect(og).connect(master);
    osc.start(t0);
    osc.stop(t0 + t.decay * 1.3 + 0.01);
  }
}

/** Soft wooden/taptic tap for POI trigger */
export function playPoiTapSfx(enabled: boolean): void {
  if (!enabled) return;
  const g = getAudioGraph();
  if (!g) return;
  const { ctx, master, noise } = g;
  const now = ctx.currentTime + 0.003;

  const src = ctx.createBufferSource();
  src.buffer = noise;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1150;
  bp.Q.value = 4.5;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.0001, now);
  ng.gain.linearRampToValueAtTime(0.14, now + 0.0006);
  ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.008);
  src.connect(bp).connect(ng).connect(master);
  src.start(now);
  src.stop(now + 0.015);

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(720, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.014);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.0001, now);
  og.gain.linearRampToValueAtTime(0.18, now + 0.0008);
  og.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
  osc.connect(og).connect(master);
  osc.start(now);
  osc.stop(now + 0.025);
}

/** Airy glass fifth ping for Next Speaker transition */
export function playNextSpeakerSfx(enabled: boolean): void {
  if (!enabled) return;
  const g = getAudioGraph();
  if (!g) return;
  const { ctx, master } = g;
  const now = ctx.currentTime + 0.003;

  const lpf = ctx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.value = 3200;
  lpf.connect(master);

  const notes = [
    { at: 0, freq: 783.99, gain: 0.11, decay: 0.18 },
    { at: 0.045, freq: 1174.66, gain: 0.14, decay: 0.24 },
  ];

  for (const n of notes) {
    const t0 = now + n.at;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(n.freq, t0);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(n.gain, t0 + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + n.decay);
    osc.connect(env).connect(lpf);
    osc.start(t0);
    osc.stop(t0 + n.decay + 0.02);
  }
}
