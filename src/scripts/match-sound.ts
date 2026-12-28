/** Small synthesized sounds, and the music. Off until the visitor turns them on. */
import { player, type Tune } from './match-music';

let on = false, ctx: AudioContext | null = null;
try { on = localStorage.getItem('match-sound') === 'on'; } catch { /* private mode */ }
let score: ReturnType<typeof player> | null = null, wanted: Tune | null = null;
const audio = () => { if (!on) return null; ctx ??= new AudioContext(); if (ctx.state !== 'running') void ctx.resume(); return ctx; };
function tone(freq: number, at: number, length: number, level: number, type: OscillatorType = 'triangle', to = freq) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), v = a.createGain(), t = a.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(level, t + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(v).connect(a.destination); o.start(t); o.stop(t + length + 0.02);
}
const SCALE = [587, 698, 784, 880, 1047, 1175, 1397, 1568]; // in key with the music
export const sound = {
  get on() { return on; },
  toggle() { on = !on; try { localStorage.setItem('match-sound', on ? 'on' : 'off'); } catch { /* private mode */ } if (on) { // Asking for sound means sound, even with an iPhone's silent switch on.
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (session) session.type = 'playback'; this.hoop(3); if (wanted) this.music(wanted); } else score?.stop(0.1); return on; },
  /** What should be playing now. It's remembered, so turning the sound on later picks it up. */
  music(tune: Tune | null) { wanted = tune === 'win' ? 'waltz' : tune; const a = audio(); if (!a) return; score ??= player(a); if (tune) score.play(tune); else score.stop(); },
  /** Nothing may play before the first click, so the title only names its tune. */
  wait(tune: Tune) { wanted = tune; },
  hush(quiet: boolean) { if (ctx && on) void (quiet ? ctx.suspend() : ctx.resume()); },
  hoop(n: number) { const f = SCALE[Math.min(n - 1, 7)]; tone(f, 0, 0.35, 0.16); tone(f * 1.5, 0.05, 0.4, 0.08, 'sine'); },
  thud() { tone(150, 0, 0.35, 0.4, 'sine', 42); tone(90, 0.02, 0.2, 0.12, 'square', 50); },
  /** The goal bell. */
  bell() { for (const [f, l] of [[523, 0.2], [1046, 0.09], [1444, 0.06], [2093, 0.03]]) { tone(f, 0, 1.3, l, 'sine'); tone(f, 0.24, 1.5, l * 0.8, 'sine'); } },
  bat() { tone(320, 0, 0.1, 0.3, 'square', 120); tone(900, 0, 0.05, 0.1, 'triangle', 300); },
  flit() { tone(1500, 0, 0.12, 0.05, 'sine', 2600); },
  whistle() { tone(2100, 0, 0.16, 0.05, 'square', 2050); tone(2100, 0.22, 0.4, 0.05, 'square', 2000); },
  fanfare() { this.music('win'); this.cheer(1); },
  cheer(level = 0.7) {
    const a = audio(); if (!a) return;
    const n = a.createBuffer(1, a.sampleRate * 1.8, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / d.length) ** 1.4;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain(); s.buffer = n; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7; v.gain.value = 0.22 * level; s.connect(f).connect(v).connect(a.destination); s.start();
  },
};
