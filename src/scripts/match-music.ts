/**
 * The score. Every note is played by the browser; there are no recordings.
 * "waltz" is an original tune for this game. "chase" is Edvard Grieg's In the Hall of the Mountain King (1875, public domain).
 */
export type Tune = 'waltz' | 'hoops' | 'iron' | 'chase' | 'win';
type Note = [pitch: number, at: number, length: number];
const STEP: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** "d5:2 f#5 r:2" is a D for two beats' worth of eighths, an F sharp for one, then a rest. Bars are split by |. */
const bars = (text: string): Note[][] => text.split('|').map((bar) => {
  let at = 0; const out: Note[] = [];
  for (const word of bar.trim().split(/\s+/)) {
    const [, name, sign, octave, length] = /^([a-gr])([#b]?)(\d?)(?::(\d))?$/.exec(word)!, n = +(length ?? 1);
    if (name !== 'r') out.push([12 * (+octave + 1) + STEP[name] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0), at, n]);
    at += n;
  }
  return out;
});
const chords = (text: string) => text.split('|').map((c) => bars(c)[0].map((n) => n[0]));

const theme = bars(`a5:2 d6 c#6 d6:2 | f6:3 e6 d6:2 | bb5:2 d6 c6 bb5:2 | a5:4 e5:2 | f5:2 a5 g#5 a5:2 | db6:3 c6 bb5:2 | a5:2 g5 e5 c#5:2 | d5:6 |
  c6:3 a5 f5:2 | ab5:3 f5 db5:2 | g5:2 bb5 d6 g6:2 | e6:4 c#6:2 | d6:2 a5 f5 d5:2 | eb5:2 g5 bb5 eb6:2 | e6 c#6 a5 g5 e5 c#5 | d5:6`);
const under = chords('d3 a3 f4 | d3 bb3 f4 | g2 bb3 d4 | a2 g3 c#4 | d3 a3 f4 | bb2 f3 db4 | a2 g3 c#4 | d3 a3 f4 | f3 a3 c4 | db3 ab3 f4 | g2 bb3 d4 | a2 g3 c#4 | d3 a3 f4 | eb3 g3 bb3 | a2 g3 c#4 | d3 a3 f4');
/** What the horns sing underneath. */
const counter = bars('a3:4 d4:2 | f4:4 d4:2 | g4:4 d4:2 | c#4:4 e4:2 | f4:4 a4:2 | db4:4 f4:2 | e4:4 g4:2 | f4:6 | a4:4 c5:2 | ab4:4 f4:2 | bb4:4 g4:2 | a4:4 g4:2 | f4:4 a4:2 | g4:4 bb4:2 | a4:2 g4:2 e4:2 | d4:6');
const line1 = 'b3 c#4 d4 e4 f#4 d4 f#4:2 | f4 c#4 f4:2 e4 c4 e4:2 | b3 c#4 d4 e4 f#4 d4 f#4 b4 | a4 f#4 d4 f#4 a4:4';
const line2 = 'f#4 g#4 a#4 b4 c#5 a#4 c#5:2 | d5 a#4 d5:2 c#5 a#4 c#5:2 | f#4 g#4 a#4 b4 c#5 a#4 c#5:2 | d5 a#4 d5:2 c#5:4';
const hall = bars([line1, line1, line2, line2].join(' | '));
const hallBass = chords([...Array(2).fill('b2 f#3 | b2 f3 | b2 f#3 | d3 a3'), ...Array(2).fill('f#2 c#3 | f#2 d3 | f#2 c#3 | f#2 c#3')].join(' | '));
const victory = bars('a4:2 d5 c#5 d5:2 | f#5:3 e5 d5:2 | b4:2 d5 e5 f#5:2 | a5:4 a5 b5 | d6:6 | d6:6'), victoryUnder = chords('d3 a3 f#4 | d3 b3 f#4 | g2 b3 d4 | a2 c#4 e4 | bb2 d4 f4 | d3 a3 f#4');

const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

/** A great stone hall: a short gap, then a long tail that gets darker as it fades. */
export function stoneHall(ctx: BaseAudioContext) {
  const room = ctx.createGain(), tail = ctx.createConvolver(), gap = ctx.createDelay(0.1), wet = ctx.createGain(), dark = ctx.createBiquadFilter(), level = ctx.createDynamicsCompressor();
  const ir = ctx.createBuffer(2, ctx.sampleRate * 2.8, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let held = 0; for (let i = 0; i < d.length; i++) { const p = i / d.length; held += ((Math.random() * 2 - 1) - held) * (0.8 - p * 0.6); d[i] = held * (1 - p) ** 3; } }
  tail.buffer = ir; gap.delayTime.value = 0.028; wet.gain.value = 0.55; dark.type = 'highpass'; dark.frequency.value = 180;
  level.threshold.value = -14; level.ratio.value = 4; level.attack.value = 0.006; level.release.value = 0.22;
  room.connect(level); room.connect(gap).connect(dark).connect(tail).connect(wet).connect(level); level.connect(ctx.destination);
  return room;
}

/** The players, each in their own seat from left to right. */
export function band(ctx: BaseAudioContext, out: AudioNode) {
  const seat = (pan: number, into: AudioNode = out) => { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(into); return p; };
  const filter = (type: BiquadFilterType, freq: number, q: number, into: AudioNode, level = 1) => { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = level; f.connect(g).connect(into); return f; };
  // One slow wobble shared by the strings and the choir
  const lfo = ctx.createOscillator(), depth = ctx.createGain(); lfo.frequency.value = 5.2; depth.gain.value = 9; lfo.connect(depth); lfo.start();
  const voice = (freq: number, t: number, length: number, level: number, type: OscillatorType, attack: number, into: AudioNode, bend = 0, sung = false) => {
    const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.value = freq; o.detune.value = bend; if (sung) { o.detune.automationRate = 'k-rate'; depth.connect(o.detune); }
    v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(level, t + attack);
    if (sung) { v.gain.setValueAtTime(level, t + Math.max(length * 0.75, attack)); v.gain.linearRampToValueAtTime(0.0001, t + length + 0.12); } else v.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(v).connect(into); o.start(t); o.stop(t + length + 0.15); if (sung) o.onended = () => { try { depth.disconnect(o.detune); } catch { /* already gone */ } };
  };
  const glass = [seat(-0.45), seat(0.1), seat(0.5)], harp = [seat(-0.6), seat(-0.3)], middle = seat(0), deep = filter('lowpass', 620, 0.7, middle);
  const left = filter('lowpass', 2600, 0.5, seat(-0.7)), right = filter('lowpass', 2200, 0.5, seat(0.7)), horns = filter('lowpass', 1700, 0.9, seat(0.35)), trumpets = filter('lowpass', 3000, 0.8, seat(-0.2));
  // An open "ah": the same sound through the three places a throat makes louder
  const throat = ctx.createGain(); for (const [f, q, g] of [[720, 6, 1], [1160, 8, 0.6], [2850, 9, 0.28]]) throat.connect(filter('bandpass', f, q, middle, g));
  const hiss = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
  const metal = filter('highpass', 5200, 0.5, seat(0.25)); let turn = 0;
  const plate = (t: number, length: number, level: number, rise: number) => { const n = ctx.createBufferSource(), v = ctx.createGain(); n.buffer = hiss; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(level, t + rise); v.gain.exponentialRampToValueAtTime(0.0001, t + length); n.connect(v).connect(metal); n.start(t); n.stop(t + length); };
  return {
    end() { lfo.stop(); },
    /** Struck metal plates: a pure tone with bright partials that die quickly. */
    celesta(n: number, t: number, level = 0.16) { const f = hz(n), to = glass[turn++ % 3]; voice(f, t, 1.8, level, 'sine', 0.004, to); voice(f * 2, t, 0.8, level * 0.32, 'sine', 0.003, to); voice(f * 4, t, 0.35, level * 0.26, 'sine', 0.002, to); },
    glint(n: number, t: number, level = 0.03) { voice(hz(n), t, 0.9, level, 'sine', 0.002, glass[turn++ % 3]); },
    bell(n: number, t: number, level = 0.12) { for (const [r, l, d] of [[1, 1, 4], [2, 0.7, 3], [2.76, 0.35, 1.8], [5.4, 0.18, 0.7]]) voice(hz(n) * r, t, d, level * l, 'sine', 0.004, middle); },
    pluck(n: number, t: number, level = 0.2) { voice(hz(n), t, 0.6, level, 'triangle', 0.005, harp[turn++ % 2]); },
    bass(n: number, t: number, length: number, level = 0.2) { level *= 0.62; voice(hz(n), t, length * 1.2, level, 'triangle', 0.015, middle); voice(hz(n), t, length, level * 0.5, 'sawtooth', 0.03, deep); },
    bow(n: number, t: number, length: number, level = 0.03) { level *= 1.6; const a = Math.min(0.16, length * 0.25); voice(hz(n), t, length, level, 'sawtooth', a, left, -8, true); voice(hz(n), t, length, level, 'sawtooth', a, right, 7, true); },
    sing(n: number, t: number, length: number, level = 0.1) { level *= 1.7; for (const bend of [-11, 10]) voice(hz(n), t, length, level, 'sawtooth', Math.min(0.28, length * 0.3), throat, bend, true); },
    horn(n: number, t: number, length: number, level = 0.06, bright = false) { for (const bend of [-5, 5]) voice(hz(n), t, length * 1.08, level, 'sawtooth', 0.045, bright ? trumpets : horns, bend); },
    drum(t: number, level = 0.3, n = 38) { level *= 0.72; voice(hz(n), t, 0.9, level, 'sine', 0.004, middle); voice(hz(n) * 1.5, t, 0.4, level * 0.35, 'sine', 0.003, middle); voice(hz(n + 12), t, 0.07, level * 0.4, 'triangle', 0.002, middle); },
    roll(t: number, length: number, level = 0.22, n = 38) { const k = Math.round(length / 0.095); for (let i = 0; i < k; i++) voice(hz(n), t + (i * length) / k, 0.3, level * (0.2 + (0.8 * i) / k), 'sine', 0.004, middle); },
    swell(t: number, length: number, level = 0.1) { plate(t, length + 0.25, level, length); },
    crash(t: number, level = 0.12) { plate(t, 2.6, level, 0.006); },
    /** The harp runs up (or down) through a chord. */
    sweep(notes: number[], t: number, length: number, level = 0.09, down = false) { const all = [0, 12, 24, 36].flatMap((o) => notes.map((n) => (n % 12) + 48 + o)).sort((x, y) => (down ? y - x : x - y)); all.forEach((n, i) => voice(hz(n), t + (i * length) / all.length, 0.8, level * (0.5 + (0.5 * i) / all.length), 'triangle', 0.004, harp[i % 2])); },
  };
}
type Band = ReturnType<typeof band>;

/** Plays one bar and returns how long it lasts, or 0 when the piece is over. */
export function bar(b: Band, tune: Tune, i: number, t: number): number {
  if (tune === 'win') {
    if (i >= victory.length) return 0;
    const last = i === victory.length - 1, e = 60 / 152 / 2, [low, mid, high] = victoryUnder[i];
    if (!i) { b.crash(t, 0.16); b.bell(62, t, 0.12); } if (i === 3) { b.roll(t, 6 * e, 0.3); b.swell(t, 6 * e, 0.13); } if (i === 5) { b.crash(t, 0.18); b.bell(62, t, 0.14); b.sweep([62, 66, 69], t, 5 * e, 0.09); }
    for (const [n, at, len] of victory[i]) { const s = t + at * e, d = len * e * (last ? 1.6 : 1); b.horn(n, s, d, 0.05, true); b.horn(n - 12, s, d, 0.055); b.bow(n, s, d, 0.035); b.celesta(n + 12, s, 0.09); b.sing(n - 12, s, d, 0.09); }
    b.bass(low - 12, t, 6 * e, 0.24); for (const n of [mid, high, mid + 12]) { b.bow(n, t, 6 * e, 0.026); b.sing(n, t, 6 * e, 0.07); }
    b.drum(t, 0.4); if (!last) { b.drum(t + 4 * e, 0.22); b.drum(t + 5 * e, 0.26); } return last ? 12 * e : 6 * e;
  }
  if (tune === 'chase') {
    // It creeps in on plucked strings. Every few bars it's faster and someone else has joined.
    const k = i % 16, e = 60 / Math.min(168 + i * 7, 300) / 2, full = Math.min(Math.floor(i / 4), 5), roots = hallBass[k];
    for (const [n, at, len] of hall[k]) {
      const s = t + at * e, d = len * e; b.pluck(n, s, 0.2); b.pluck(n - 12, s, 0.14);
      if (full >= 1) b.bow(n + 12, s, d, 0.02 + full * 0.004); if (full >= 2) b.celesta(n + 24, s, 0.05); if (full >= 3) b.horn(n, s, d, 0.05); if (full >= 4) { b.horn(n + 12, s, d, 0.035, true); b.sing(n, s, d, 0.08); }
    }
    for (let q = 0; q < 4; q++) { b.bass(roots[q % 2] - (q % 2 ? 0 : 12), t + q * 2 * e, e * 1.6, 0.18); if (full >= 1) b.drum(t + q * 2 * e, (q % 2 ? 0.08 : 0.16) + full * 0.03, q % 2 ? 42 : 35); }
    if (full >= 2) for (const n of [roots[0] + 24, roots[1] + 12]) b.sing(n, t, 7.6 * e, 0.05 + full * 0.012);
    if (k % 4 === 3) { b.swell(t + 3 * e, 5 * e, 0.05 + full * 0.018); b.roll(t + 4 * e, 4 * e, 0.12 + full * 0.03, 35); } if (i && k % 4 === 0) b.crash(t, 0.05 + full * 0.02); return 8 * e;
  }
  const slow = tune === 'waltz', iron = tune === 'iron';
  if (!slow && i < 2) {
    // While "Round one" is on the screen: a rumble, a rush of harp and the lights come up.
    const e = 60 / 168 / 2; if (!i) { b.roll(t, 12 * e, 0.26); b.swell(t, 12 * e, 0.12); b.sing(50, t, 12 * e, 0.09); b.sing(57, t, 12 * e, 0.09); b.bow(62, t, 12 * e, 0.025); } else b.sweep([57, 61, 64, 67], t, 6 * e, 0.1); return 6 * e;
  }
  const n0 = slow ? i : i - 2, k = n0 % 16, again = n0 >= 16, second = k >= 8, big = !slow && (second || again || iron), [low, mid, high] = under[k];
  const e = (60 / (slow ? 116 : iron ? 178 : 164) / 2) * (slow && k === 15 ? 1.25 : 1), beat = (at: number) => t + at * e;
  for (const [n, at, len] of theme[k]) {
    const s = beat(at), d = len * e; b.celesta(n, s, slow ? 0.16 : 0.15); b.celesta(n + 12, s, 0.045);
    if (big) { b.bow(n, s, d, 0.036); b.bow(n - 12, s, d, 0.03); } else if (!slow) b.bow(n - 12, s, d, 0.02);
    if (slow && second) b.sing(n - 12, s, d, 0.06); if (iron) b.horn(n - 12, s, d, 0.04, true);
  }
  // The horns answer, and the choir opens up behind them
  if (big) for (const [n, at, len] of counter[k]) { b.horn(n, beat(at), len * e, 0.05); b.sing(n + (second ? 12 : 0), beat(at), len * e, 0.08); }
  for (const n of [mid, high, mid + 12]) { b.bow(n, t, 6 * e, big ? 0.02 : 0.013); b.sing(n, t, 6 * e, big ? 0.055 : 0.035); }
  b.bass(low - (big ? 12 : 0), t, (slow ? 5 : 3) * e, big ? 0.26 : 0.17); for (const at of [2, 4]) { b.pluck(mid, beat(at), 0.1); b.pluck(high, beat(at), 0.1); }
  // Specks of light falling through the hall
  [high + 24, mid + 24, high + 12, mid + 24, high + 12, mid + 12].forEach((n, j) => { b.glint(n, beat(j), slow ? 0.03 : 0.022); b.glint(n + 12, beat(j + 0.5), 0.012); });
  if (k % 8 === 0) { b.bell(slow ? 74 : 62, t, slow ? 0.045 : 0.1); if (big) b.crash(t, 0.11); }
  if (k % 8 === 7) { b.sweep([low, mid, high], beat(2), 4 * e, slow ? 0.05 : 0.08); if (!slow) { b.swell(beat(1), 5 * e, 0.09); b.roll(beat(2), 4 * e, 0.22); } }
  if (big) { b.drum(t, iron ? 0.36 : 0.28); b.drum(beat(4), 0.13, 45); if (iron) { b.drum(beat(3), 0.15, 45); b.drum(beat(5), 0.2, 45); } }
  return 6 * e;
}

/** Keeps a tune going a little ahead of the clock. */
export function player(ctx: AudioContext) {
  const room = stoneHall(ctx); let now: { tune: Tune; out: GainNode; b: Band; i: number; at: number } | null = null, timer = 0;
  const stop = (fade = 0.5) => { if (!now) return; const { out, b } = now; out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); setTimeout(() => { b.end(); out.disconnect(); }, fade * 1000 + 1200); now = null; clearInterval(timer); };
  const fill = () => { while (now && now.at < ctx.currentTime + 0.6) { const at = Math.max(now.at, ctx.currentTime + 0.02), d = bar(now.b, now.tune, now.i++, at); if (!d) { api.play('waltz'); return; } now.at = at + d; } };
  const api = {
    stop,
    play(tune: Tune) { if (now?.tune === tune) return; stop(); const out = ctx.createGain(); out.gain.value = 1.15; out.connect(room); now = { tune, out, b: band(ctx, out), i: 0, at: ctx.currentTime + 0.12 }; timer = window.setInterval(fill, 120); fill(); },
  };
  return api;
}
