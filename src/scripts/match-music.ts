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
const line1 = 'b3 c#4 d4 e4 f#4 d4 f#4:2 | f4 c#4 f4:2 e4 c4 e4:2 | b3 c#4 d4 e4 f#4 d4 f#4 b4 | a4 f#4 d4 f#4 a4:4';
const line2 = 'f#4 g#4 a#4 b4 c#5 a#4 c#5:2 | d5 a#4 d5:2 c#5 a#4 c#5:2 | f#4 g#4 a#4 b4 c#5 a#4 c#5:2 | d5 a#4 d5:2 c#5:4';
const hall = bars([line1, line1, line2, line2].join(' | '));
const hallBass = chords([...Array(2).fill('b2 f#3 | b2 f3 | b2 f#3 | d3 a3'), ...Array(2).fill('f#2 c#3 | f#2 d3 | f#2 c#3 | f#2 c#3')].join(' | '));
const victory = bars('a4:2 d5 c#5 d5:2 | f#5:3 e5 d5:2 | b4:2 d5 e5 f#5:2 | a5:6 | a5:6'), victoryUnder = chords('d3 a3 f#4 | d3 b3 f#4 | g2 b3 d4 | a2 c#4 e4 | d3 a3 f#4');

const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
export function band(ctx: BaseAudioContext, out: AudioNode) {
  // A stone hall to play in
  const hallway = ctx.createConvolver(), ir = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate), wet = ctx.createGain();
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
  hallway.buffer = ir; wet.gain.value = 0.2; out.connect(hallway).connect(wet).connect(ctx.destination); out.connect(ctx.destination);
  const voice = (freq: number, t: number, length: number, level: number, type: OscillatorType, attack: number, into: AudioNode = out, bend = 0) => {
    const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.value = freq; o.detune.value = bend;
    v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(level, t + attack); v.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(v).connect(into); o.start(t); o.stop(t + length + 0.02);
  };
  const soft = (cut: number) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.connect(out); return f; };
  const strings = soft(1500), brass = soft(2300), low = soft(700);
  return {
    /** Struck metal plates: a pure tone with two bright partials that die quickly. */
    celesta(n: number, t: number, level = 0.16) { const f = hz(n); voice(f, t, 1.5, level, 'sine', 0.004); voice(f * 2, t, 0.7, level * 0.3, 'sine', 0.003); voice(f * 4, t, 0.32, level * 0.28, 'sine', 0.002); voice(f * 9.2, t, 0.06, level * 0.1, 'sine', 0.001); },
    pluck(n: number, t: number, level = 0.2) { voice(hz(n), t, 0.42, level, 'triangle', 0.006); voice(hz(n), t, 0.2, level * 0.35, 'sawtooth', 0.004, low); },
    bow(n: number, t: number, length: number, level = 0.03) { for (const bend of [-7, 6]) voice(hz(n), t, length * 1.15, level, 'sawtooth', Math.min(0.12, length * 0.3), strings, bend); },
    horn(n: number, t: number, length: number, level = 0.06) { for (const bend of [-4, 4]) voice(hz(n), t, length * 1.05, level, 'sawtooth', 0.03, brass, bend); },
    drum(t: number, level = 0.3, n = 38) { voice(hz(n), t, 0.5, level, 'sine', 0.004); voice(hz(n + 12), t, 0.09, level * 0.4, 'triangle', 0.002); },
  };
}
type Band = ReturnType<typeof band>;

/** Plays one bar and returns how long it lasts. */
export function bar(b: Band, tune: Tune, i: number, t: number): number {
  if (tune === 'win') {
    if (i >= victory.length) return 0;
    const e = 60 / 176 / 2; for (const [n, at, len] of victory[i]) { b.horn(n, t + at * e, len * e, 0.075); b.horn(n - 12, t + at * e, len * e, 0.045); b.celesta(n + 12, t + at * e, 0.1); }
    for (const n of victoryUnder[i]) b.bow(n, t, 6 * e, 0.034); b.drum(t, 0.36); if (i === 3) for (let k = 0; k < 6; k++) b.drum(t + k * e, 0.1 + k * 0.05); return 6 * e;
  }
  if (tune === 'chase') {
    // It creeps in on plucked strings, then every pass is faster and fuller.
    const pass = Math.floor(i / 16), k = i % 16, e = 60 / Math.min(168 + i * 7, 300) / 2, full = Math.min(i / 16, 2);
    for (const [n, at, len] of hall[k]) { b.pluck(n, t + at * e, 0.2); if (full >= 0.5) b.bow(n + 12, t + at * e, len * e, 0.022 + full * 0.008); if (pass) b.celesta(n + 24, t + at * e, 0.05); if (full >= 1.5) b.horn(n, t + at * e, len * e, 0.04); }
    for (let q = 0; q < 4; q++) b.pluck(hallBass[k][q % 2], t + q * 2 * e, 0.2);
    if (full >= 0.5) { b.drum(t, 0.2 + full * 0.07); b.drum(t + 4 * e, 0.14 + full * 0.05); } return 8 * e;
  }
  const k = i % 16, quick = tune !== 'waltz', e = 60 / (tune === 'waltz' ? 126 : tune === 'hoops' ? 176 : 192) / 2, [bass, mid, high] = under[k];
  for (const [n, at, len] of theme[k]) { b.celesta(n, t + at * e, quick ? 0.15 : 0.17); if (tune === 'hoops' && i >= 16) b.bow(n - 12, t + at * e, len * e, 0.03); if (tune === 'iron') { b.horn(n - 12, t + at * e, len * e, 0.045); b.bow(n, t + at * e, len * e, 0.02); } }
  b.pluck(bass, t, quick ? 0.24 : 0.17); for (const at of [2, 4]) { b.pluck(mid, t + at * e, 0.08); b.pluck(high, t + at * e, 0.08); }
  for (const n of [mid, high]) b.bow(n, t, 6 * e, quick ? 0.018 : 0.014);
  if (!quick) [mid, high, mid + 12, high + 12, mid + 12, high].forEach((n, j) => b.celesta(n, t + j * e, 0.028));
  if (tune === 'iron') { b.drum(t, 0.3); b.drum(t + 4 * e, 0.13); b.drum(t + 5 * e, 0.17); } else if (tune === 'hoops' && k % 4 === 3) b.drum(t + 4 * e, 0.16);
  return 6 * e;
}

/** Keeps a tune going a little ahead of the clock. */
export function player(ctx: AudioContext) {
  let now: { tune: Tune; out: GainNode; b: Band; i: number; at: number } | null = null, timer = 0;
  const stop = (fade = 0.35) => { if (!now) return; const { out } = now; out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); setTimeout(() => out.disconnect(), fade * 1000 + 2500); now = null; clearInterval(timer); };
  const fill = () => { while (now && now.at < ctx.currentTime + 0.6) { const d = bar(now.b, now.tune, now.i++, Math.max(now.at, ctx.currentTime + 0.02)); if (!d) { api.play('waltz'); return; } now.at = Math.max(now.at, ctx.currentTime + 0.02) + d; } };
  const api = {
    stop,
    play(tune: Tune) { if (now?.tune === tune) return; stop(); const out = ctx.createGain(); out.gain.value = 1; now = { tune, out, b: band(ctx, out), i: 0, at: ctx.currentTime + 0.12 }; timer = window.setInterval(fill, 120); fill(); },
  };
  return api;
}
