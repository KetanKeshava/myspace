/** Small synthesized sounds. Off until the visitor turns them on. */
let on = false, ctx: AudioContext | null = null;
try { on = localStorage.getItem('match-sound') === 'on'; } catch { /* private mode */ }
const audio = () => { if (!on) return null; ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); return ctx; };
function tone(freq: number, at: number, length: number, level: number, type: OscillatorType = 'triangle', to = freq) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), v = a.createGain(), t = a.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(level, t + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(v).connect(a.destination); o.start(t); o.stop(t + length + 0.02);
}
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];
export const sound = {
  get on() { return on; },
  toggle() { on = !on; try { localStorage.setItem('match-sound', on ? 'on' : 'off'); } catch { /* private mode */ } if (on) this.hoop(3); return on; },
  hoop(n: number) { const f = SCALE[Math.min(n - 1, 7)]; tone(f, 0, 0.35, 0.16); tone(f * 1.5, 0.05, 0.4, 0.08, 'sine'); },
  thud() { tone(150, 0, 0.35, 0.4, 'sine', 42); tone(90, 0.02, 0.2, 0.12, 'square', 50); },
  flit() { tone(1500, 0, 0.12, 0.05, 'sine', 2600); },
  whistle() { tone(2100, 0, 0.16, 0.05, 'square', 2050); tone(2100, 0.22, 0.4, 0.05, 'square', 2000); },
  fanfare() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(f, i * 0.12, i === 6 ? 0.9 : 0.24, 0.16); tone(f / 2, i * 0.12, 0.3, 0.08, 'sawtooth'); }); this.cheer(1); },
  cheer(level = 0.7) {
    const a = audio(); if (!a) return;
    const n = a.createBuffer(1, a.sampleRate * 1.8, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / d.length) ** 1.4;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain(); s.buffer = n; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7; v.gain.value = 0.22 * level; s.connect(f).connect(v).connect(a.destination); s.start();
  },
};
