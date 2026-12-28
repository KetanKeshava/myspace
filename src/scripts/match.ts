/** The Seeker's Match. Three rounds: score goals, score them under fire, then catch the golden ball. */
import { banners, calls, ouch } from '../data/match';
import { banner, day, disc, flyer, goldBall, hoop, ironBall, night, paintScene, redBall, rider, STAND, warm, TILE, type Scene } from './match-art';
import { sound } from './match-sound';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const root = document.documentElement, stage = $('#match'), canvas = $<HTMLCanvasElement>('#pitch'), c = canvas.getContext('2d')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const DISPLAY = "'IM Fell Double Pica', Georgia, serif", BODY = "'Familjen Grotesk Variable', Arial, sans-serif";
const TITLES = [['Round one', matchMedia('(pointer: coarse)').matches ? 'Drag your finger to fly' : 'Put the red ball through a hoop'], ['Round two', 'Keep scoring. Mind the iron balls'], ['Round three', 'Catch the golden ball']];
const LENGTH = [24, 28, Infinity];
const rand = (a: number, b: number) => a + Math.random() * (b - a), clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

/** Three hoops at different heights, and the keeper in front of them. */
interface Goal { x: number; hoops: { dx: number; y: number; r: number; lit: number }[]; keeper: { y: number; to: number; think: number; dive: number } | null; done: boolean }
/** The red ball: passed to you, held, thrown at the hoops, or gone. */
interface Red { mode: 'pass' | 'held' | 'shot' | 'loose'; x: number; y: number; vx: number; vy: number; past: number }
interface Iron { x: number; y: number; vy: number; near: number; hit: boolean; wait: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string }
interface Note { x: number; y: number; text: string; life: number; big: boolean }
type State = 'title' | 'play' | 'pause' | 'card' | 'end';

let W = 1600, H = 900, k = 1, scene: Scene;
const g = {
  state: 'title' as State, round: 0, clock: 0, world: 0, time: 0, intro: 0, ending: 0,
  score: 0, rival: 0, streak: 0, best: 0, goals: 0, hits: 0, caught: 0,
  p: { x: 300, y: 400, vx: 0, vy: 0, spin: 0, tilt: 0, reach: 0 }, aim: { x: 300, y: 400 },
  posts: [] as Goal[], red: null as Red | null, mate: null as null | { who: 'ada' | 'bo'; x: number; y: number; age: number; thrown: boolean },
  foe: { on: false, x: 0, y: 0, vx: 0, vy: 0 }, irons: [] as Iron[], sparks: [] as Spark[], notes: [] as Note[],
  gold: { on: false, x: 0, y: 0, vx: 0, vy: 0, rest: 0, slip: 0, darts: 0 },
  cloth: null as null | { text: string; x: number; w: number; age: number; bad: boolean }, quiet: 0, deck: [] as string[],
  nextPlay: 0, nextIron: 0, nextCall: 0, shake: 0, cheer: 0,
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
  const sx = W / old, sy = H / tall; for (const o of [g.p, g.aim, g.gold, g.foe, ...g.irons, ...(g.red ? [g.red] : []), ...(g.mate ? [g.mate] : [])]) { o.x *= sx; o.y *= sy; } for (const o of g.posts) { o.x *= sx; for (const h of o.hoops) h.y *= sy; if (o.keeper) { o.keeper.y *= sy; o.keeper.to *= sy; } }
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
const pace = () => (W < 900 ? 0.62 : 1);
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
  paced = 0; Object.assign(g, { state: 'play', round, clock: 0, intro: 2.1, ending: 0, posts: [], red: null, mate: null, irons: [], notes: [], sparks: [], cloth: null, quiet: 0, nextPlay: 0, nextIron: 1.5, nextCall: 5, shake: 0 });
  g.deck = [...banners[round]]; g.gold.on = g.foe.on = false; keys.clear(); drag = null; call(calls.start[round]);
  if (!round) Object.assign(g, { score: 0, rival: 0, streak: 0, best: 0, goals: 0, hits: 0, caught: 0 });
  g.p.spin = 0; g.aim = { x: W * (W < 900 ? 0.26 : 0.24), y: H * 0.4 };
  stage.classList.add('full'); root.classList.add('in-match'); show(null); resize(); hud(true); sound.hush(false); sound.whistle(); sound.music((['hoops', 'iron', 'chase'] as const)[round]);
  say(TITLES[round].join('. '));
}
function pause() { g.state = 'pause'; show('pause'); sound.hush(true); }
function resume() { paced = 0; sound.hush(false); g.state = 'play'; keys.clear(); last = performance.now(); show(null); }
function leave() {
  sound.hush(false); sound.music('waltz');
  g.state = 'title'; g.posts = []; g.red = g.mate = null; g.foe.on = false; g.irons = []; g.cloth = null; g.gold.on = false; g.notes = [];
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
    $('#next-round').textContent = ['Round two: mind the iron balls', 'Round three: catch the golden ball'][g.round];
    $('#card-score').textContent = `Scarlet ${g.score}, Emerald ${g.rival}. The catch is still worth 150.`;
    turn(false); show('card'); sound.music('waltz');
  } else {
    g.state = 'end';
    stage.dispatchEvent(new CustomEvent('match-end', { detail: { score: g.score, rival: g.rival, time: g.caught, streak: g.best, goals: g.goals } }));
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
const hudScore = $('#hud-score'), hudRival = $('#hud-rival'), hudBar = $('#hud-bar'), box = $('#call'); let shown = '', hold = 0;
function hud(force = false) {
  const part = g.round === 2 ? 1 : 1 - clamp(g.clock / LENGTH[g.round], 0, 1), key = `${g.score}|${g.rival}`;
  if (key !== shown || force) { shown = key; hudScore.textContent = String(g.score); hudRival.textContent = String(g.rival); }
  hudBar.style.scale = `${part} 1`; hudBar.parentElement!.hidden = g.round === 2;
}
/** The commentator says one thing at a time, and it stays up long enough to read. */
function call(text: string) { box.textContent = text; box.classList.remove('on'); void box.offsetWidth; box.classList.add('on'); hold = 2.6; }
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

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

/* An attack: a teammate passes, you catch, and the ball flies when the hoops are close. */
function plant(x: number, keeper: boolean, top = ceiling() + (W < 900 ? 84 : 34), low = floor() - 40): Goal {
  const r = playingSize(), ys = [(top + low) / 2 + rand(-14, 14), top, low];
  if (Math.random() > 0.5) ys.reverse();
  return { x, done: false, hoops: ys.map((y, i) => ({ dx: (i - 1) * 96, y, r, lit: 0 })), keeper: keeper ? { y: ys[1], to: ys[Math.floor(rand(0, 3))], think: 0.9, dive: 0 } : null };
}
const playingSize = () => (g.state === 'title' ? 58 : H > 1000 ? 82 : 70);
const lose = (text: string, points: boolean) => {
  g.streak = 0; if (g.red) Object.assign(g.red, { mode: 'loose', vx: -120, vy: -260 }); if (points) g.rival += 10; call(text);
};
function attack(dt: number, speed: number, over: boolean) {
  const { p } = g, small = W < 900, live = g.red && g.red.mode !== 'loose';
  if (!g.mate && !live && !over && !g.posts.some((o) => !o.done) && (g.nextPlay -= dt) <= 0) g.mate = { who: Math.random() > 0.5 ? 'ada' : 'bo', x: W + 170, y: rand(ceiling() + 60, floor() - 60), age: 0, thrown: false };
  if (g.mate) {
    const m = g.mate; m.age += dt; m.x += (m.thrown ? 520 : (W * (small ? 0.8 : 0.66) - m.x) * 4) * dt; m.y += Math.sin(m.age * 4) * 24 * dt;
    if (!m.thrown && m.age > 0.85) {
      const T = small ? 0.85 : 0.75, to = clamp(m.y + rand(-170, 170), ceiling(), floor()) - 20;
      m.thrown = true; g.red = { mode: 'pass', x: m.x - 20, y: m.y - 20, vx: (p.x + 50 - m.x) / T, vy: (to - m.y + 20) / T - 210 * T, past: 0 }; sound.flit(); if (!g.round && !g.goals && g.clock < 6) call(calls.pass);
    }
    if (m.x > W + 220 || m.age > 6) g.mate = null;
  }
  const b = g.red;
  if (b) {
    if (b.mode === 'held') { b.x = p.x + 66; b.y = p.y - 22; }
    else { b.x += b.vx * dt; b.y += b.vy * dt; }
    if (b.mode === 'pass') {
      b.vy += 420 * dt;
      if (Math.abs(b.x - p.x - 40) < 78 && Math.abs(b.y - p.y + 24) < 98 && p.spin <= 0) {
        b.mode = 'held'; sound.hoop(g.streak + 1); burst(b.x, b.y, 8, 220, ['#ff8f78', '#fff0c4']); g.posts.push(plant(W + 170, true)); if (!g.round && !g.goals && g.clock < 9) call(calls.carry);
      } else if (b.x < p.x - 110) { lose(pick(calls.drop), true); note('Dropped', p.x, p.y - 110); }
    }
    const goal = g.posts.find((o) => !o.done);
    if (b.mode === 'held' && goal && goal.x - p.x < (small ? 330 : 520)) { Object.assign(b, { mode: 'shot', vx: small ? 760 : 1050, vy: 0, past: 0 }); p.reach = 1; sound.flit(); }
    if (b.mode === 'shot') {
      if (Math.random() < dt * 60) burst(b.x - 16, b.y, 1, 70, ['#ff8f78', '#fff0c4']);
      if (!goal) { b.mode = 'loose'; } else {
        const k = goal.keeper!;
        if (!b.past && b.x > goal.x - 190) { b.past = 1; if (Math.abs(b.y - k.y + 20) < 74) { goal.done = true; k.dive = 1; b.vx = -300; lose(pick(calls.save), false); b.vx = -340; b.vy = -160; note('Saved', goal.x - 120, b.y - 70); sound.thud(); sound.cheer(0.12); } }
        if (b.mode === 'shot') for (const h of goal.hoops) if (!goal.done && b.x >= goal.x + h.dx && Math.abs(b.y - h.y) < h.r - 4) {
          goal.done = true; h.lit = 1; g.goals++; g.streak++; g.best = Math.max(g.best, g.streak); g.score += 10; burst(goal.x + h.dx, h.y, 34, 520, ['#f0bd45', '#fff0c4', '#a3161d']); note('+10', goal.x + h.dx, h.y - h.r - 40);
          sound.bell(); sound.cheer(0.6); g.cheer = 1; call(g.streak > 2 ? `${g.streak} in a row for Scarlet!` : pick(calls.goal)); if (free()) raise(g.deck.shift());
        }
        if (b.mode === 'shot' && !goal.done && b.x > goal.x + 150) { goal.done = true; lose(pick(calls.wide), false); b.vx = 260; }
      }
    }
    if (b.mode === 'loose') b.vy += 1100 * dt;
    if (b.y > H + 60 || b.x > W + 120 || b.x < -120) { g.red = null; g.nextPlay = 0.35; }
  }
}
function planted(dt: number, speed: number) {
  for (const o of g.posts) {
    o.x -= speed * dt; for (const h of o.hoops) h.lit = Math.max(h.lit - dt * 1.6, 0);
    const k = o.keeper; if (!k) continue;
    // In round one the keeper drifts between hoops. In round two it watches you, a beat behind.
    if (!o.done && (k.think -= dt) <= 0) { k.think = g.round ? 0.62 : rand(1, 1.5); k.to = (g.round ? o.hoops.reduce((a, h) => (Math.abs(h.y - g.p.y + 24) < Math.abs(a.y - g.p.y + 24) ? h : a)) : o.hoops[Math.floor(rand(0, 3))]).y; }
    k.y += clamp(k.to + 20 - k.y, -1, 1) * Math.min((g.round ? 330 : 260) * dt, Math.abs(k.to + 20 - k.y)); k.dive = Math.max(k.dive - dt * 1.5, 0);
  }
  g.posts = g.posts.filter((o) => o.x > -260);
}

function step(dt: number) {
  const { p, aim } = g, playing = g.state === 'play', speed = [430, 480, 400][g.round] * pace();
  g.time += dt; g.world += speed * dt; g.cheer = Math.max(g.cheer - dt * 0.6, 0); g.shake = Math.max(g.shake - dt * 2.5, 0);
  if (g.intro > 0) g.intro -= dt; else if (playing) g.clock += dt;
  // Flying
  if (!playing) { aim.x = W * demo(); aim.y = H * 0.25 + Math.sin(g.time * 0.9) * 34; }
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

  // The red ball and the goals
  const over = playing && g.clock > LENGTH[g.round];
  if (playing && g.round < 2 && g.intro <= 0.5) attack(dt, speed, over);
  if (!playing && !g.posts.length && (g.nextPlay -= dt) <= 0) { g.posts.push(plant(W + 170, false, H * 0.17, H * (stage.clientHeight < 560 ? 0.3 : 0.44))); g.nextPlay = 1.5; }
  planted(dt, speed); if (g.round < 2) p.reach = Math.max(p.reach - dt * 3, 0);
  if ((hold -= dt) < 0 && hold > -9) { box.classList.remove('on'); hold = -10; }

  if (playing) {
    // Iron balls. A beater hits each one, and it steers toward the rider, but only up and down, so a late dodge always works.
    if (g.round > 0 && g.intro <= 0 && !over) {
      g.nextIron -= dt;
      if (g.nextIron <= 0) { g.irons.push({ x: W - (W < 900 ? 70 : 130), y: clamp(p.y + rand(-160, 160), ceiling(), floor()), vy: 0, near: 1e9, hit: false, wait: 0.85 }); g.nextIron = g.round === 1 ? rand(1.7, 2.7) : rand(4.5, 6.5); }
    }
    for (const b of g.irons) {
      if (b.wait > 0) { if ((b.wait -= dt) <= 0) sound.bat(); continue; }
      const dx = b.x - p.x, dy = p.y - 24 - b.y;
      if (dx > 150) b.vy = clamp(b.vy + clamp(dy, -200, 200) * 3.4 * dt, -230, 230);
      b.x -= (speed + 190 * pace()) * dt; b.y = clamp(b.y + b.vy * dt, 80, floor() + 20);
      const d = Math.hypot(b.x - p.x - 6, dy); b.near = Math.min(b.near, d);
      if (d < 62 && !b.hit && p.spin <= 0) {
        b.hit = true; b.vy = -500; g.hits++; p.spin = 0.9; g.shake = calm.matches ? 0 : 1;
        burst(p.x, p.y - 20, 22, 520, ['#f08a6c', '#fff0c4', '#4a4040']); note('Ouch!'); sound.thud(); if (g.red?.mode === 'held' || g.red?.mode === 'pass') { for (const o of g.posts) o.done = true; lose(pick(calls.hit), true); } g.streak = 0; navigator.vibrate?.(60);
        raise(ouch[(g.hits - 1) % ouch.length], true);
      } else if (!b.hit && dx < -40 && b.near < 120) { b.near = 1e9; b.hit = true; note('Close one!'); if (hold < 0) call(calls.near); }
    }
    g.irons = g.irons.filter((b) => b.x > -80);

    // The golden ball rests, darts when you get close, and tires a little every time.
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
        s.darts++; if (hold < 0) call(calls.chase[Math.floor(rand(0, 3))]); s.slip = 0.16; s.rest = 0.2 + Math.min(s.darts * 0.06, 0.8); sound.flit(); burst(s.x, s.y, 7, 200);
      }
      const calmX = W * (0.56 + Math.sin(g.clock * 0.8) * 0.22), calmY = H * (0.38 + Math.sin(g.clock * 1.3 + 1) * 0.2), pull = tired ? 0.6 : 1.5;
      s.vx += (calmX - s.x) * pull * dt - s.vx * 2.3 * dt; s.vy += (calmY - s.y) * pull * dt - s.vy * 2.3 * dt;
      s.x = clamp(s.x + s.vx * dt, 60, W + 60); s.y = clamp(s.y + s.vy * dt, ceiling() - 20, floor());
      // The other seeker stays on its tail, and you two can bump shoulders.
      const f = g.foe; if (!f.on) Object.assign(f, { on: true, x: W + 200, y: H * 0.5, vx: 0, vy: 0 });
      const fx = s.x - 150 + Math.sin(g.clock * 1.7) * 60, fy = s.y + 66 + Math.cos(g.clock * 1.3) * 90; f.vx += ((fx - f.x) * 7 - f.vx * 4.6) * dt; f.vy += ((fy - f.y) * 7 - f.vy * 4.6) * dt;
      const ox = f.x - p.x, oy = f.y - p.y, gap = Math.hypot(ox * 0.6, oy) || 1; if (gap < 110) { const push = (110 - gap) * 26 * dt; f.vx += (ox / gap) * push * 1.4; f.vy += (oy / gap) * push * 1.4; p.vy -= (oy / gap) * push * 0.35; }
      f.x += f.vx * dt; f.y = clamp(f.y + f.vy * dt, ceiling(), floor()); if (tired && g.nextCall > 0) { g.nextCall = 0; call(calls.chase[3]); }
      p.reach += ((d < 300 ? 1 : 0) - p.reach) * Math.min(dt * 10, 1);
      if (Math.random() < dt * 22) burst(s.x, s.y, 1, 60);
      if (d < 50 && p.spin <= 0 && s.slip <= 0) {
        g.caught = g.clock; g.score += 150; g.ending = 2.6; s.on = false; g.irons = []; sound.fanfare(); call(calls.caught); navigator.vibrate?.([30, 40, 90]);
        burst(s.x, s.y, 120, 900, ['#f0bd45', '#fff0c4', '#a3161d', '#fbf1d6']); note('150 points!', p.x, p.y - 130, true); g.cheer = 1.6; say('You caught the golden ball.');
      }
    }
    if (g.ending > 0) { s.on = false; if (Math.random() < dt * 30) burst(rand(0, W), rand(60, H * 0.4), 6, 260, ['#f0bd45', '#a3161d', '#fbf1d6']); g.ending -= dt; if (g.ending <= 0) finishRound(); }
    else if (g.round < 2 && over && !g.red && !g.posts.some((o) => !o.done) && !(g.mate && !g.mate.thrown) && !g.irons.some((b) => b.x > p.x)) g.ending = 0.9;
    if (g.foe.on && g.ending) { g.foe.x -= 260 * dt; }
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
/** The rest of both teams, playing on across the pitch. */
const CROWD = [['ada', 0.26, 0.31, 0], ['gus', 0.3, 0.37, 1.1], ['cy', 0.22, 0.53, 2.4], ['ezra', 0.25, 0.44, 3.9], ['bo', 0.21, 0.6, 5.2]] as const;
function far(t: number) {
  c.globalAlpha = 0.86;
  for (const [who, size, height, phase] of CROWD) {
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
  for (const o of g.posts) for (const h of o.hoops) hoop(c, o.x + h.dx, h.y, h.r, H, false, h.lit);
  row(0);
  if (g.cloth) { const b = g.cloth, up = clamp(Math.min(b.age / 0.35, (5.6 - b.age) / 0.35), 0, 1); banner(c, b.text, b.x, top - 88, b.w, t, 1 - (1 - up) ** 3, b.bad, BODY); }
  row(1); row(2); if (H > 1000) row(3); strip(scene.rail, 0.32, H - 66, 80);
  for (const s of g.sparks) { c.globalAlpha = Math.min(s.life * 2, 1); disc(c, s.x, s.y, s.size, s.color); } c.globalAlpha = 1;
  for (const o of g.posts) if (o.keeper) flyer(c, 'dex', o.x - 150, o.keeper.y + Math.sin(t * 3) * 4, 0.92, -1, t, o.keeper.dive * -0.25);
  if (g.mate) flyer(c, g.mate.who, g.mate.x, g.mate.y, 0.95, g.mate.thrown || g.mate.x < W * 0.8 ? 1 : -1, t);
  if (g.foe.on) flyer(c, 'fay', g.foe.x, g.foe.y, 1, 1, t, clamp(g.foe.vy / 1600, -0.4, 0.4));
  if (g.red && g.red.mode !== 'held') redBall(c, g.red.x, g.red.y, 21, t * 9);
  if (g.gold.on) goldBall(c, g.gold.x, g.gold.y, t);
  // Before the first pass the golden ball is let go: it circles you once and is gone.
  if (g.state === 'play' && !g.round && g.intro > 0.3) { const q = 2.1 - g.intro, off = Math.max(q - 1.15, 0) ** 2 * 2600; goldBall(c, p.x + 40 + Math.cos(q * 6 - 1) * 130 + off, p.y - 40 + Math.sin(q * 6 - 1) * 74 - off * 0.5, t, 0.85); }
  c.save(); c.translate(p.x, p.y + Math.sin(t * 3.4) * 5); c.rotate(p.tilt + (p.spin > 0 ? (p.spin / 0.9) ** 2 * -Math.PI * 2 : 0)); const big = (W < 900 ? 1 : 1.14) * (g.state === 'title' && stage.clientHeight > 560 ? 1.22 : 1); c.scale(big, big); rider(c, t, g.ending && g.round === 2 ? 1 : p.reach, k * (W < 900 ? 1 : 1.14));
  if (g.ending && g.round === 2) goldBall(c, 122, -46, t, 0.8);
  if (g.red?.mode === 'held') redBall(c, 64, -24, 19, 0.6);
  c.restore();
  for (const o of g.posts) for (const h of o.hoops) hoop(c, o.x + h.dx, h.y, h.r, H, true, h.lit);
  for (const b of g.irons) {
    // A beater rides in, swings, and sends it your way.
    const small = W < 900, swing = b.wait > 0 ? clamp(1 - b.wait / 0.3, 0, 1) : 1, ride = b.wait > 0 ? clamp((0.85 - b.wait) / 0.4, 0, 1) : 1, gone = b.wait > 0 ? 0 : (W - (small ? 70 : 130) - b.x) * 0.55;
    if (gone < 500) flyer(c, 'ezra', W + (small ? 24 : -20) + (1 - ride) * 260 + gone * 0.9, b.wait > 0 ? b.y + 44 : b.y + 44 - gone * 0.5, small ? 0.86 : 1, -1, t, -0.18 + swing * 0.4);
    if (b.wait > 0) { c.globalAlpha = ride; ironBall(c, b.x + (1 - ride) * 220, b.y - Math.sin(ride * 3.1) * 40, 25, t * 5); c.globalAlpha = 1; } else ironBall(c, b.x, b.y, 28, -b.x / 60);
  }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  for (const n of g.notes) { c.globalAlpha = Math.min(n.life * 2.5, 1); c.font = n.big ? `700 68px ${BODY}` : `700 34px ${BODY}`; c.lineWidth = n.big ? 12 : 8; c.strokeStyle = '#170c0c'; c.strokeText(n.text, n.big ? W / 2 : n.x, n.big ? H * 0.24 : n.y); c.fillStyle = /Ouch|Saved|Dropped/.test(n.text) ? '#ffb59c' : '#ffe08a'; c.fillText(n.text, n.big ? W / 2 : n.x, n.big ? H * 0.24 : n.y); } c.globalAlpha = 1;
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
  // Time stretches a little when the golden ball is within reach.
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
