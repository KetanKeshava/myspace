/** The Seeker's Match. Three rounds: hoops, hoops with iron balls, then the golden snitch. */
import { note as tell } from './note';
import { banners, ouch } from '../data/match';
import { banner, day, disc, flyer, goldBall, hoop, ironBall, night, paintScene, rider, STAND, TILE, warm, type Scene } from './match-art';
import { sound } from './match-sound';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const root = document.documentElement, stage = $('#match'), canvas = $<HTMLCanvasElement>('#pitch'), c = canvas.getContext('2d')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const DISPLAY = "'IM Fell Double Pica', Georgia, serif", BODY = "'Familjen Grotesk Variable', Arial, sans-serif";
const TITLES = [['Round one', matchMedia('(pointer: coarse)').matches ? 'Drag your finger to fly' : 'Fly through the hoops'], ['Round two', 'Mind the iron balls'], ['Round three', 'Catch the golden snitch']];
const LENGTH = [24, 28, Infinity];
const rand = (a: number, b: number) => a + Math.random() * (b - a), clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

interface Hoop { x: number; y: number; r: number; done: boolean; lit: number }
interface Iron { x: number; y: number; vy: number; near: number; hit: boolean; wait: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string }
interface Note { x: number; y: number; text: string; life: number; big: boolean }
type State = 'title' | 'play' | 'pause' | 'card' | 'end';

let W = 1600, H = 900, k = 1, scene: Scene;
const g = {
  state: 'title' as State, round: 0, clock: 0, world: 0, time: 0, intro: 0, ending: 0,
  score: 0, streak: 0, best: 0, hoops: 0, hits: 0, caught: 0,
  p: { x: 300, y: 400, vx: 0, vy: 0, spin: 0, tilt: 0, reach: 0 }, aim: { x: 300, y: 400 },
  rings: [] as Hoop[], irons: [] as Iron[], sparks: [] as Spark[], notes: [] as Note[],
  gold: { on: false, x: 0, y: 0, vx: 0, vy: 0, rest: 0, slip: 0, darts: 0 },
  cloth: null as null | { text: string; x: number; w: number; age: number; bad: boolean }, quiet: 0, deck: [] as string[],
  nextRing: 0, nextIron: 0, lastY: 400, shake: 0, cheer: 0,
};
// For the curious: open the console and look around.
(stage as unknown as { match: typeof g }).match = g;

/* Stage */
let sharp = 2; // Drawing resolution. Slower phones step down until it runs smoothly.
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight, dpr = Math.min(devicePixelRatio || 1, sharp), tall = H;
  if (!w || !h) return;
  H = w / h > 1.05 ? 900 : 1150; k = h / H; const old = W; W = w / k;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); k *= dpr;
  scene = paintScene(W, H, Math.min(k, 1.5), root.dataset.theme === 'light' ? day : night);
  // Turning the phone reshapes the pitch, so everything keeps its place and the match waits for you.
  const sx = W / old, sy = H / tall; for (const o of [g.p, g.aim, g.gold, ...g.rings, ...g.irons]) { o.x *= sx; o.y *= sy; } g.lastY *= sy;
  if (g.cloth) g.cloth.x = W > 1000 ? W * 0.52 : (W - g.cloth.w) / 2;
  if (sy !== 1 && g.state === 'play' && g.intro < 2.1) { bounds(g.p); bounds(g.aim); g.p.vx = g.p.vy = 0; drag = null; pause(); }
  if (g.state !== 'play') draw();
}
/** Where the rider flies behind the title: clear of the words when the screen is short. */
const demo = () => (W > 1000 ? 0.72 : 0.3);
const floor = () => H * 0.76 - 80;
/** On a phone the score sits above the action instead of beside it. */
const ceiling = () => (W < 900 ? 190 : 188);
/** Narrow screens show less of what is coming, so everything flies slower there. */
const pace = () => (W < 900 ? 0.7 : 1);
const bounds = (a: { x: number; y: number }) => { a.x = clamp(a.x, W < 900 ? 138 : 160, W * 0.86); a.y = clamp(a.y, ceiling(), floor()); };

/* Controls: a mouse sets the place to fly to, a finger drags it from wherever it is, and keys push it. */
const keys = new Set<string>(); let drag: { id: number; x: number; y: number } | null = null;
const at = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(), s = H / r.height; return { x: (e.clientX - r.left) * s, y: (e.clientY - r.top) * s }; };
stage.addEventListener('pointerdown', (e) => { if (g.state !== 'play' || e.pointerType === 'mouse' || (e.target as HTMLElement).closest('button')) return; drag = { id: e.pointerId, ...at(e) }; });
stage.addEventListener('pointermove', (e) => {
  if (g.state !== 'play') return;
  const p = at(e);
  if (e.pointerType !== 'mouse' && !drag && e.buttons) drag = { id: e.pointerId, ...p }; // a finger already down when the round began
  if (e.pointerType === 'mouse') { g.aim.x = p.x - 20; g.aim.y = p.y + 24; }
  else if (drag?.id === e.pointerId) { g.aim.x += (p.x - drag.x) * 1.5; g.aim.y += (p.y - drag.y) * 1.5; drag = { id: drag.id, ...p }; }
  bounds(g.aim);
});
for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, (e) => { if (drag?.id === (e as PointerEvent).pointerId) drag = null; });
// Older iPhones scroll and zoom the page under a finger unless told not to.
stage.addEventListener('touchmove', (e) => { if (g.state === 'play' && e.cancelable) e.preventDefault(); }, { passive: false });
const MOVES: Record<string, string> = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if ((e.code === 'Escape' || e.code === 'KeyP') && (g.state === 'play' || g.state === 'pause')) { e.preventDefault(); g.state === 'play' ? pause() : resume(); return; }
  if (g.state === 'play' && MOVES[e.code]) { e.preventDefault(); keys.add(MOVES[e.code]); }
});
addEventListener('keyup', (e) => keys.delete(MOVES[e.code]));
addEventListener('blur', () => { keys.clear(); if (g.state === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && g.state === 'play') pause(); else if (g.state !== 'pause') sound.hush(document.hidden); });

/* Screens */
const screens = [...stage.querySelectorAll<HTMLElement>('[data-screen]')], live = $('#match-live');
function show(name: string | null) {
  for (const s of screens) s.hidden = s.dataset.screen !== name;
  stage.classList.toggle('flying', g.state === 'play');
  if (name) { const s = screens.find((x) => x.dataset.screen === name)!; s.scrollTop = 0; s.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true }); }
}
const say = (s: string) => { live.textContent = s; };
function begin(round: number) {
  if (!round) { tell('game', 'started'); stage.dispatchEvent(new Event('match-start')); }
  paced = 0; Object.assign(g, { state: 'play', round, clock: 0, intro: 2.1, ending: 0, rings: [], irons: [], notes: [], sparks: [], cloth: null, quiet: 0, nextRing: 0, nextIron: 1.5, lastY: H * 0.4, shake: 0 });
  g.deck = [...banners[round]]; g.gold.on = false; keys.clear(); drag = null;
  if (!round) Object.assign(g, { score: 0, streak: 0, best: 0, hoops: 0, hits: 0, caught: 0 });
  g.p.spin = 0; g.aim = { x: W * (W < 900 ? 0.26 : 0.24), y: H * 0.4 };
  stage.classList.add('full'); root.classList.add('in-match'); show(null); resize(); hud(true); sound.hush(false); sound.whistle(); sound.music((['hoops', 'iron', 'chase'] as const)[round]);
  say(TITLES[round].join('. '));
}
function pause() { g.state = 'pause'; show('pause'); sound.hush(true); }
function resume() { paced = 0; sound.hush(false); g.state = 'play'; keys.clear(); last = performance.now(); show(null); }
function leave() {
  sound.hush(false); sound.music('waltz');
  g.state = 'title'; g.rings = []; g.irons = []; g.cloth = null; g.gold.on = false; g.notes = [];
  stage.classList.remove('full'); root.classList.remove('in-match'); show('title'); resize(); scrollTo(0, 0);
}
/* The card just won: it turns over, and it tilts and shines under the pointer. */
const flip = $<HTMLButtonElement>('#flip'), prize = () => stage.querySelector<HTMLElement>('[data-card]:not([hidden]) .won')!;
function turn(over: boolean) {
  prize().classList.toggle('over', over); prize().querySelector<HTMLElement>('.verso')!.inert = !over;
  flip.setAttribute('aria-pressed', String(over)); flip.textContent = over ? 'Turn it back' : 'Turn it over';
}
flip.addEventListener('click', () => turn(!prize().classList.contains('over')));
for (const card of stage.querySelectorAll<HTMLElement>('[data-card] .won')) {
  card.addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('a')) turn(!card.classList.contains('over')); });
  card.addEventListener('pointermove', (e) => {
    if (calm.matches) return; const r = card.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1);
    card.style.cssText = `--rx:${(0.5 - y) * 16}deg;--ry:${(x - 0.5) * 20}deg;--sx:${x * 100}%;--on:1`;
  });
  card.addEventListener('pointerleave', () => { card.style.cssText = ''; });
}
function finishRound() {
  sound.cheer(); g.cloth = null; g.notes = []; draw();
  if (g.round < 2) {
    g.state = 'card';
    for (const card of stage.querySelectorAll<HTMLElement>('[data-card]')) card.hidden = card.dataset.card !== String(g.round);
    $('#next-round').textContent = ['Round two: mind the iron balls', 'Round three: catch the golden snitch'][g.round];
    $('#card-score').textContent = `${g.score} points so far. Longest streak: ${g.best} ${g.best === 1 ? 'hoop' : 'hoops'}.`;
    turn(false); show('card'); sound.music('waltz');
  } else {
    g.state = 'end'; tell('game', `finished with ${g.score} points`);
    stage.dispatchEvent(new CustomEvent('match-end', { detail: { score: g.score, time: g.caught, streak: g.best, hoops: g.hoops } }));
    show('end');
  }
}
$('#play').addEventListener('click', () => begin(0));
$('#play-loud').addEventListener('click', () => { if (!sound.on) document.querySelector<HTMLElement>('.hud-buttons [data-sound]')!.click(); begin(0); });
sound.wait('waltz');
$('#next-round').addEventListener('click', () => begin(g.round + 1));
$('#resume').addEventListener('click', resume);
$('#pause').addEventListener('click', pause);
for (const b of stage.querySelectorAll('[data-again]')) b.addEventListener('click', () => begin(0));
for (const b of stage.querySelectorAll('[data-leave]')) b.addEventListener('click', leave);

/* Head-up display */
const hudScore = $('#hud-score'), hudStreak = $('#hud-streak'), hudBar = $('#hud-bar'); let shown = '';
function hud(force = false) {
  const mult = 1 + Math.min(Math.floor(g.streak / 3), 4);
  const part = g.round === 2 ? 1 : 1 - clamp(g.clock / LENGTH[g.round], 0, 1);
  const key = `${g.score}|${g.streak}|${mult}`;
  if (key !== shown || force) { shown = key; hudScore.textContent = String(g.score); hudStreak.textContent = g.streak > 1 ? `${g.streak} in a row${mult > 1 ? `, ×${mult}` : ''}` : ''; }
  hudBar.style.scale = `${part} 1`; hudBar.parentElement!.hidden = g.round === 2;
}

/* The match */
const burst = (x: number, y: number, n: number, speed: number, colors = ['#f0bd45', '#fff0c4', '#e0ac3f']) => {
  if (calm.matches) n = Math.ceil(n / 4);
  for (let i = 0; i < n; i++) { const a = rand(0, 6.283), v = rand(0.2, 1) * speed; g.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.4, 1), size: rand(2, 6), color: colors[i % colors.length] }); }
};
const note = (text: string, x = g.p.x, y = g.p.y - 110, big = false) => g.notes.push({ text, x: clamp(x, 130, W - 130), y, life: 1, big });
function raise(text: string | undefined, bad = false) {
  if (!text) return;
  const w = Math.min(W - 50, 640);
  g.cloth = { text, w, x: W > 1000 ? W * 0.52 : (W - w) / 2, age: 0, bad }; g.quiet = 0; if (!bad) g.cheer = 1;
}
const free = () => !g.cloth || g.cloth.age > 2.8;

function step(dt: number) {
  const { p, aim } = g, playing = g.state === 'play', speed = [440, 520, 400][g.round] * pace();
  g.time += dt; g.world += speed * dt; g.cheer = Math.max(g.cheer - dt * 0.6, 0); g.shake = Math.max(g.shake - dt * 2.5, 0);
  if (g.intro > 0) g.intro -= dt; else if (playing) g.clock += dt;
  // Flying
  if (!playing) { const r = g.rings.find((o) => o.x > p.x - 10); aim.x = W * demo(); aim.y = r ? r.y + 24 : H * 0.24 + Math.sin(g.time) * 30; }
  if (keys.size) {
    const s = 900 * dt; aim.x += ((keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0)) * s; aim.y += ((keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0)) * s;
    // Keys steer from where the broom is, so letting go stops it soon after.
    aim.x = clamp(aim.x, p.x - 170, p.x + 170); aim.y = clamp(aim.y, p.y - 170, p.y + 170);
  }
  bounds(aim);
  const grip = p.spin > 0 ? 14 : 62;
  p.vx += ((aim.x - p.x) * grip - p.vx * 12.5) * dt; p.vy += ((aim.y - p.y) * grip - p.vy * 12.5) * dt;
  p.x += p.vx * dt; p.y += p.vy * dt; bounds(p);
  p.tilt += (clamp(p.vy / 1500, -0.5, 0.5) - p.tilt) * Math.min(dt * 12, 1); p.spin = Math.max(p.spin - dt, 0);
  if (Math.random() < dt * 26 && !calm.matches) g.sparks.push({ x: p.x - 140, y: p.y + rand(-6, 22), vx: -rand(80, 220), vy: rand(-20, 30), life: rand(0.3, 0.7), size: rand(1.5, 3.5), color: '#f0bd45' });

  // Hoops
  const over = playing && g.clock > LENGTH[g.round];
  if (g.intro <= 0.4 && !over && (g.round < 2 || !playing)) {
    g.nextRing -= dt;
    if (g.nextRing <= 0) {
      const r = [104, 90, 90][g.round], swing = [250, 300, 300][g.round];
      g.lastY = clamp(g.lastY + rand(-swing, swing), ceiling() + (playing ? 80 : 40), playing ? H * 0.76 - 105 - r : H * (stage.clientHeight < 560 && W < 900 ? 0.24 : 0.29));
      g.rings.push({ x: W + 60, y: g.lastY, r, done: false, lit: 0 }); g.nextRing = [1.15, 1.25, 1.2][g.round] * rand(0.9, 1.2);
    }
  }
  for (const o of g.rings) {
    o.x -= speed * dt; o.lit = Math.max(o.lit - dt * 3, 0);
    if (!o.done && o.x < p.x + 20) {
      o.done = true;
      const off = Math.abs(p.y - 24 - o.y);
      if (off < o.r - 4) {
        o.lit = 1; burst(o.x, o.y, 18, 420);
        if (playing) {
          g.hoops++; g.streak++; g.best = Math.max(g.best, g.streak);
          const mult = 1 + Math.min(Math.floor((g.streak - 1) / 3), 4), bull = off < 24, pts = 10 * mult + (bull ? 5 : 0);
          g.score += pts; note(bull ? `Dead center +${pts}` : `+${pts}`); sound.hoop(g.streak);
          if (g.streak % 3 === 0 && free()) { raise(g.deck.shift()); sound.cheer(0.35); }
        }
      } else if (playing) { if (g.streak > 2) note('Streak lost'); g.streak = 0; }
    }
  }
  g.rings = g.rings.filter((o) => o.x > -80);

  if (playing) {
    // Iron balls. They steer toward the rider, but only up and down, so a late dodge always works.
    if (g.round > 0 && g.intro <= 0 && !over) {
      g.nextIron -= dt;
      if (g.nextIron <= 0) { g.irons.push({ x: W + 50, y: clamp(p.y + rand(-160, 160), ceiling(), floor()), vy: 0, near: 1e9, hit: false, wait: 0.75 }); g.nextIron = g.round === 1 ? rand(1.7, 2.7) : rand(4.5, 6.5); }
    }
    for (const b of g.irons) {
      if ((b.wait -= dt) > 0) continue;
      const dx = b.x - p.x, dy = p.y - 24 - b.y;
      if (dx > 150) b.vy = clamp(b.vy + clamp(dy, -200, 200) * 3.4 * dt, -230, 230);
      b.x -= (speed + 190 * pace()) * dt; b.y = clamp(b.y + b.vy * dt, 80, floor() + 20);
      const d = Math.hypot(b.x - p.x - 6, dy); b.near = Math.min(b.near, d);
      if (d < 62 && !b.hit && p.spin <= 0) {
        b.hit = true; b.vy = -500; g.hits++; g.streak = 0; g.score = Math.max(g.score - 10, 0); p.spin = 0.9; g.shake = calm.matches ? 0 : 1;
        burst(p.x, p.y - 20, 22, 520, ['#f08a6c', '#fff0c4', '#4a4040']); note('Ouch! −10'); sound.thud(); navigator.vibrate?.(60);
        raise(ouch[(g.hits - 1) % ouch.length], true);
      } else if (!b.hit && dx < -40 && b.near < 120) { g.score += 5; b.near = 1e9; b.hit = true; note('Close one! +5'); }
    }
    g.irons = g.irons.filter((b) => b.x > -80);

    // The golden snitch rests, darts when you get close, and tires a little every time.
    const s = g.gold;
    if (g.round === 2 && g.intro <= 0 && !g.ending) {
      if (!s.on) Object.assign(s, { on: true, x: W + 40, y: H * 0.3, vx: -620, vy: 60, rest: 0.5, slip: 0, darts: 0 });
      const dx = s.x - p.x - 40, dy = s.y - p.y + 34, d = Math.hypot(dx, dy) || 1, tired = g.clock > 26;
      s.rest -= dt; s.slip -= dt;
      // It is fresh at first and always gets away. Later it needs a moment between darts, and that is the chance.
      if (!tired && p.spin <= 0 && ((d < 230 && s.rest <= 0) || (d < 130 && s.darts < 7 && s.slip <= 0))) {
        // Of a few ways out, it takes the one that ends furthest from the rider.
        const v = Math.max(1400 - s.darts * 60, 850) * (W < 900 ? 0.75 : 1); let far = -1;
        for (let i = 0; i < 10; i++) {
          const a = rand(0, 6.283), x = clamp(s.x + Math.cos(a) * v * 0.32, 90, W - 90), y = clamp(s.y + Math.sin(a) * v * 0.32, ceiling(), floor()), gap = Math.hypot(x - p.x - 40, y - p.y + 34) * rand(0.75, 1);
          if (gap > far) { far = gap; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; }
        }
        s.darts++; s.slip = 0.16; s.rest = 0.2 + Math.min(s.darts * 0.06, 0.8); sound.flit(); burst(s.x, s.y, 7, 200);
      }
      const calmX = W * (0.56 + Math.sin(g.clock * 0.8) * 0.22), calmY = H * (0.38 + Math.sin(g.clock * 1.3 + 1) * 0.2), pull = tired ? 0.6 : 1.5;
      s.vx += (calmX - s.x) * pull * dt - s.vx * 2.3 * dt; s.vy += (calmY - s.y) * pull * dt - s.vy * 2.3 * dt;
      s.x = clamp(s.x + s.vx * dt, 60, W + 60); s.y = clamp(s.y + s.vy * dt, ceiling() - 20, floor());
      p.reach += ((d < 300 ? 1 : 0) - p.reach) * Math.min(dt * 10, 1);
      if (Math.random() < dt * 22) burst(s.x, s.y, 1, 60);
      if (d < 50 && p.spin <= 0 && s.slip <= 0) {
        g.caught = g.clock; g.score += 150; g.ending = 2.6; s.on = false; g.irons = []; sound.fanfare(); navigator.vibrate?.([30, 40, 90]);
        burst(s.x, s.y, 120, 900, ['#f0bd45', '#fff0c4', '#a3161d', '#fbf1d6']); note('Caught it!', p.x, p.y - 130, true); g.cheer = 1.6; say('You caught the golden snitch.');
      }
    }
    if (g.ending > 0) { s.on = false; if (Math.random() < dt * 30) burst(rand(0, W), rand(60, H * 0.4), 6, 260, ['#f0bd45', '#a3161d', '#fbf1d6']); g.ending -= dt; if (g.ending <= 0) finishRound(); }
    else if (over && !g.rings.some((o) => !o.done) && !g.irons.some((b) => b.x > p.x)) g.ending = 0.9;
    g.quiet += dt; if (g.quiet > (g.round === 2 ? 5 : 8) && free() && g.intro <= 0) raise(g.deck.shift());
    hud();
  }
  if (g.cloth) { const b = g.cloth; b.age += dt; b.x -= speed * (W > 1000 ? 0.32 : 0.02) * dt; if (b.age > 5.6 || b.x < -b.w) g.cloth = null; }
  for (const s of g.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 260 * dt; s.life -= dt; }
  g.sparks = g.sparks.filter((s) => s.life > 0).slice(-260);
  for (const n of g.notes) { n.y -= 70 * dt; n.life -= dt * (n.big ? 0.42 : 0.95); }
  g.notes = g.notes.filter((n) => n.life > 0);
}

/* Drawing */
const strip = (img: HTMLCanvasElement, pace: number, y: number, h: number) => { let x = -((g.world * pace) % TILE); for (; x < W; x += TILE) c.drawImage(img, x, y, TILE + 1, h); };
/** Two teams playing their own match across the pitch, behind you and above the banners. */
const TEAMS = [['ada', 0.26, 0.31, 0], ['gus', 0.3, 0.37, 1.1], ['cy', 0.22, 0.53, 2.4], ['ezra', 0.25, 0.44, 3.9], ['bo', 0.21, 0.58, 5.2]] as const;
function far(t: number) {
  c.globalAlpha = 0.86;
  for (const [who, size, height, phase] of TEAMS) {
    const lap = (t * (0.055 + size * 0.06) + phase) % 2, right = lap < 1, u = right ? lap : 2 - lap;
    flyer(c, who, -80 + u * (W + 160), H * height + Math.sin(t * 0.9 + phase * 2) * 34, size, right ? 1 : -1, t + phase, Math.cos(t * 0.9 + phase * 2) * 0.14);
  }
  c.globalAlpha = 1;
}
function draw() {
  if (!scene) return;
  const { p } = g, t = g.time;
  c.setTransform(k, 0, 0, k, 0, 0);
  c.drawImage(scene.sky, 0, 0, W, H);
  if (g.shake > 0) c.translate(rand(-1, 1) * 14 * g.shake, rand(-1, 1) * 14 * g.shake);
  strip(scene.castle, 0.05, 0, H); strip(scene.towers, 0.18, 0, H); strip(scene.pitch, 0.24, H * 0.7 + 16, H * 0.32); far(t);
  const top = H * STAND, hop = 4 + g.cheer * 15;
  c.fillStyle = '#170c0c'; c.fillRect(-20, top + 50, W + 40, H);
  const row = (n: number) => strip(scene.rows[Math.min(n, 2)], 0.32, top + n * 48 - 22 - Math.abs(Math.sin(t * (4 + g.cheer * 3) + n * 1.3)) * hop, 90);
  for (const o of g.rings) hoop(c, o.x, o.y, o.r, H, false, o.lit);
  row(0);
  if (g.cloth) { const b = g.cloth, up = clamp(Math.min(b.age / 0.35, (5.6 - b.age) / 0.35), 0, 1); banner(c, b.text, b.x, top - 88, b.w, t, 1 - (1 - up) ** 3, b.bad, BODY); }
  row(1); row(2); if (H > 1000) row(3); strip(scene.rail, 0.32, H - 66, 80);
  for (const s of g.sparks) { c.globalAlpha = Math.min(s.life * 2, 1); disc(c, s.x, s.y, s.size, s.color); } c.globalAlpha = 1;
  if (g.gold.on) goldBall(c, g.gold.x, g.gold.y, t);
  // Before the first hoop the golden snitch is let go: it circles you once and is gone.
  if (g.state === 'play' && !g.round && g.intro > 0.3) { const q = 2.1 - g.intro, off = Math.max(q - 1.15, 0) ** 2 * 2600; goldBall(c, p.x + 40 + Math.cos(q * 6 - 1) * 130 + off, p.y - 40 + Math.sin(q * 6 - 1) * 74 - off * 0.5, t, 0.85); }
  c.save(); c.translate(p.x, p.y + Math.sin(t * 3.4) * 5); c.rotate(p.tilt + (p.spin > 0 ? (p.spin / 0.9) ** 2 * -Math.PI * 2 : 0)); const big = (W < 900 ? 1 : 1.14) * (g.state === 'title' && stage.clientHeight > 560 ? 1.22 : 1); c.scale(big, big); rider(c, t, g.ending && g.round === 2 ? 1 : p.reach, k * (W < 900 ? 1 : 1.14));
  if (g.ending && g.round === 2) goldBall(c, 122, -46, t, 0.8);
  c.restore();
  for (const o of g.rings) hoop(c, o.x, o.y, o.r, H, true, o.lit);
  for (const b of g.irons) {
    if (b.wait > 0) { c.globalAlpha = 0.5 + Math.sin(t * 24) * 0.4; c.fillStyle = '#f08a6c'; c.beginPath(); c.moveTo(W - 52, b.y); c.lineTo(W - 20, b.y - 22); c.lineTo(W - 20, b.y + 22); c.fill(); c.globalAlpha = 1; } else ironBall(c, b.x, b.y, 31, -b.x / 60);
  }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  for (const n of g.notes) { c.globalAlpha = Math.min(n.life * 2.5, 1); c.font = n.big ? `68px ${DISPLAY}` : `700 34px ${BODY}`; c.lineWidth = n.big ? 12 : 8; c.strokeStyle = '#170c0c'; c.strokeText(n.text, n.big ? W / 2 : n.x, n.big ? H * 0.24 : n.y); c.fillStyle = /Ouch|lost/.test(n.text) ? '#ffb59c' : '#ffe08a'; c.fillText(n.text, n.big ? W / 2 : n.x, n.big ? H * 0.24 : n.y); } c.globalAlpha = 1;
  if (g.state === 'play' && g.intro > 0) {
    const a = clamp(Math.min((2.1 - g.intro) / 0.25, g.intro / 0.35), 0, 1), [one, two] = TITLES[g.round], big = Math.min(118, W / 5.6), mid = W * (W > 1000 ? 0.6 : 0.5);
    c.globalAlpha = a; c.strokeStyle = '#170c0c'; c.lineWidth = 14; c.font = `${big}px ${DISPLAY}`; c.strokeText(one, mid, H * 0.3); c.fillStyle = '#f0bd45'; c.fillText(one, mid, H * 0.3);
    c.font = `640 ${Math.min(44, W / 14)}px ${BODY}`; c.lineWidth = 9; c.strokeText(two, mid, H * 0.3 + big * 0.86); c.fillStyle = '#fff3da'; c.fillText(two, mid, H * 0.3 + big * 0.86); c.globalAlpha = 1;
  }
}

let last = performance.now(), slow = 1, seen = true;
let paced = 0, frames = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 1 / 24); last = now;
  if (!seen || g.state === 'pause' || g.state === 'card' || g.state === 'end' || (g.state === 'title' && calm.matches)) return;
  // Time stretches a little when the golden snitch is within reach.
  const s = g.gold, close = g.state === 'play' && s.on && Math.hypot(s.x - g.p.x - 40, s.y - g.p.y + 34) < 125;
  slow += ((close || (g.ending > 1.7 && g.round === 2) ? 0.5 : 1) - slow) * Math.min(dt * 14, 1);
  step(dt * slow); draw(); if (g.state === 'title') warm();
  if (g.state === 'play' && now - paced > 1500) { if (paced && frames / (now - paced) * 1000 < 42 && sharp > 1) { sharp -= 0.5; resize(); } paced = now; frames = 0; } frames++;
}
new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(stage);
new ResizeObserver(resize).observe(stage);
new MutationObserver(resize).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
resize(); g.p.x = W * demo(); g.aim.x = g.p.x;
document.fonts.load(`40px ${DISPLAY}`).then(() => { if (calm.matches) { for (let i = 0; i < 200; i++) step(1 / 60); draw(); } });
show('title'); requestAnimationFrame(frame);
