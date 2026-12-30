// The warehouse drone, in under a minute. One long warehouse, and a camera that moves through it.
import { C, H, W, box, caption, clamp, dot, g, io, keys, line, mix, out, person, pop, random, say, seg, shape, tick } from './kit.js';
export const length = 53;
const LOW = 980, STEP = 178, RACK = 520, GAP = 70, left = (i) => 90 + i * (RACK + GAP);
const colors = [C.kraft, C.tan, C.kraft, C.brown, C.leaf, C.blue, C.tan, C.kraft];
const rnd = random(41), goods = [];
for (let i = 0; i < 9; i++) for (let l = 0; l < 4; l++) {
  let x = left(i) + 22; const end = left(i) + RACK - 22;
  while (x < end - 70) { const w = Math.min(84 + rnd() * 78, end - x), h = 74 + rnd() * 56; goods.push({ i, l, x, w, h, fill: colors[Math.floor(rnd() * colors.length)] }); x += w + 9; }
}
// The one box to follow, and three gaps for the drone to find.
const star = goods.filter((b) => b.i === 1 && b.l === 2)[1]; star.fill = C.gold; star.star = true;
const gaps = [goods.filter((b) => b.i === 5 && b.l === 1)[1], goods.filter((b) => b.i === 5 && b.l === 2)[0], goods.filter((b) => b.i === 6 && b.l === 1)[0]];
for (const b of gaps) { b.gap = true; b.h = 112; b.fill = C.bright; }
const level = (l) => LOW - 26 - l * STEP;
export const parcel = (w, h, fill) => box(0, -h, w, h, fill, 6) + box(w / 2 - 9, -h, 18, Math.min(34, h * 0.4), 'rgb(255 255 255 / 0.28)') + box(w - 42, -24, 30, 12, 'rgb(255 255 255 / 0.32)', 2);

export const drone = (t, beam = 0) => {
  const spin = Math.cos(t * 41), wing = (x) => g(x, -44, `<ellipse rx="${70 * Math.max(0.35, Math.abs(spin))}" ry="6" fill="${C.ink}" opacity="0.75"/>` + box(-6, 0, 12, 24, C.ink, 4));
  return (beam ? shape('M-26 34h52l74 210h-200z', C.gold, `opacity="${beam * 0.45}"`) : '') + line('M-112-18h224', C.ink, 13) + line('M-42 30l-18 32M42 30l18 32', C.ink, 10) + wing(-112) + wing(112)
    + box(-68, -34, 136, 72, C.red, 32) + box(-68, -10, 136, 12, C.gold) + dot(0, 14, 23, C.paper) + dot(0, 14, 13, C.ink) + dot(5, 9, 4.500, '#fff');
};
const SCAN = [16.2, 22.4], scanX = (t) => mix(left(3) - 40, left(5) + 30, io(seg(t, ...SCAN)) * 0.6 + seg(t, ...SCAN) * 0.4);
const flight = (t) => t < 15.8 ? keys(t, [[10.9, left(3) - 100, 925], [11.7, left(3) - 100, 925], [13.2, left(3) - 100, 470], [15.8, left(3) - 40, 420]])
  : t < 22.6 ? [scanX(t), 420] : keys(t, [[22.4, left(5) + 30, 420], [23.6, left(5) + 300, 440], [29.0, left(5) + 330, 440], [30.6, left(6) + 60, 410], [35.8, left(7) + 470, 410], [37.2, left(7) + 700, 420]]);
const camera = (t) => keys(t, [[0, star.x - 190, 560, 2.300], [0.9, star.x - 190, 560, 2.300], [4.2, 960, 600, 0.98], [5.1, 960, 600, 0.98], [6.4, left(2) - 60, 600, 1.12], [9.9, left(2) - 20, 600, 1.16], [11.2, left(3) - 60, 610, 1.2], [15.4, left(3) + 80, 600, 1.06], [22.6, left(5) + 160, 600, 1.06], [28.8, left(5) + 330, 600, 1.1], [30.4, left(6) + 100, 600, 1.06], [35.8, left(7) + 420, 600, 1.06], [37.4, left(7) + 640, 600, 1.12]]);

function shelves(t) {
  const [dx] = flight(t); let s = '', marks = '', count = 0;
  for (let i = 0; i < 9; i++) {
    const x = left(i);
    s += box(x - 8, 372, 16, LOW - 372, C.navy) + box(x + RACK - 8, 372, 16, LOW - 372, C.navy);
    for (let l = 0; l < 4; l++) s += box(x - 8, level(l), RACK + 16, 14, C.blue);
  }
  for (const b of goods) {
    const y = level(b.l), mid = b.x + b.w / 2, seen = (b.i === 3 || b.i === 4) && t > SCAN[0] && dx > mid;
    if (b.star && t > 29.2) continue;
    if (b.gap) {
      const k = gaps.indexOf(b), at = 24.1 + k * 0.45, fill = 26 + k * 0.62, o = out(seg(t, at, at + 0.4)) * (1 - seg(t, fill + 0.5, fill + 0.8)), p = io(seg(t, fill, fill + 0.8));
      if (o) s += `<rect x="${b.x}" y="${y - b.h}" width="${b.w}" height="${b.h}" rx="6" fill="${C.gold}" fill-opacity="${0.3 * o}" stroke="${C.bright}" stroke-width="7" stroke-dasharray="18 13" stroke-dashoffset="${-t * 30}" opacity="${o}"/>`;
      if (p > 0) s += g(mix(left(5) + 210 + k * 130, b.x, p), mix(LOW - 34, y, p) - Math.sin(p * Math.PI) * 60, parcel(b.w, b.h, b.fill), 1, Math.sin(p * Math.PI) * 7);
      else if (t > 22 && t < 30) s += g(left(5) + 210 + k * 130, LOW - 34, parcel(b.w, b.h, b.fill));
      continue;
    }
    if (seen) count++;
    s += g(b.x, y, parcel(b.w, b.h, b.fill));
    if (seen) { marks += tick(mid, y - b.h / 2, 25, seg((dx - mid) / 90, 0, 1)); }
  }
  return [s + marks, count];
}
const ladder = () => line('M0 0L58-610M92 0L118-610', C.brown, 13) + Array.from({ length: 11 }, (_, k) => line(`M${6 + k * 5.2} ${-54 - k * 53}h${88 - k * 3}`, C.brown, 10)).join('');
const clipboard = box(-30, -14, 60, 78, C.brown, 6) + box(-23, -4, 46, 60, C.paper, 2) + line('M-14 12h28M-14 26h28M-14 40h18', C.ink, 4) + box(-12, -20, 24, 14, C.ink, 4);
const tablet = box(-44, -34, 88, 66, C.ink, 9) + box(-36, -26, 72, 50, C.gold, 3);

function world(t) {
  let [s, count] = shelves(t);
  const [dx, dy] = flight(t), bob = Math.sin(t * 2.6) * 9;
  // Counting by hand.
  if (t < 13) {
    const lx = left(2) - 150, climb = seg(t, 5.6, 9.4), up = 95 + climb * 235;
    s += g(lx, LOW, ladder(), 1, 0) + g(lx + 62 + climb * 22, LOW - up, person({ shirt: C.bright, legs: C.blue, cap: C.gold, walk: t > 5.6 && t < 9.4 ? t * 7 : null, left: 150, right: -52, bendR: -48, held: clipboard }), 0.98);
    const k = seg(t, 6.8, 7.3) * (1 - seg(t, 9.9, 10.3)); if (k) s += g(lx + 455, 500, dot(0, 0, 84, C.paper, `stroke="${C.ink}" stroke-width="12"`) + g(0, 0, line('M0 0v-54', C.ink, 11), 1, t * 400) + g(0, 0, line('M0 0h34', C.bright, 11), 1, t * 33) + dot(0, 0, 9, C.ink), pop(k));
  }
  // The drone and where it sleeps.
  s += box(left(3) - 190, LOW - 14, 180, 16, C.ink, 5);
  if (t > 4) {
    const scan = seg(t, 16, 16.4) * (1 - seg(t, 22.3, 22.7)), tilt = clamp((flight(t + 0.05)[0] - flight(t - 0.05)[0]) * 0.55, -11, 11), y = dy + (t > 11.7 ? bob * seg(t, 12, 13) : 0);
    if (scan) s += box(dx - 58, 372, 116, LOW - 372, C.gold, 0, `opacity="${0.36 * scan}"`) + line(`M${dx + 58} 372V${LOW}`, C.gold, 7, `opacity="${scan}"`);
    // The counter hangs from the drone.
    if (t > 29 && t < 37.6) s += line(`M${dx} ${y + 60}L${carry(t)[0] + 40} ${carry(t)[1] - 225}`, C.bright, 6, `stroke-dasharray="4 20" opacity="${seg(t, 30, 30.6)}"`);
    s += g(dx, y - 6, drone(t < 10.6 ? 0 : t, t > 23.6 && t < 28.6 ? seg(t, 23.6, 24) : 0), 1.12, tilt);
    if (scan) s += g(dx + 100, y - 150, shape('M0 20q0-20 20-20h216q20 0 20 20v66q0 20-20 20H52l-46 36 12-40q-18-4-18-20z', C.ink) + say(128, 72, `${count} counted`, 42, C.paper, { anchor: 'middle' }), pop(scan));
  }
  // One box on the move.
  if (t > 29) {
    const [x, y, walking] = carry(t);
    if (x < left(7) + 560) s += g(x - 52, LOW, person({ shirt: C.leaf, legs: C.navy, long: true, walk: walking ? t * 8 : null, left: -62, right: -66, bendL: -22, bendR: -22 }), 1.05) + g(x - 14, y, parcel(108, 92, C.gold));
    const k = seg(t, 30, 30.5); s += g(x + 40, y - 112 - Math.abs(Math.sin(t * 3)) * 10, shape('M0 0C-14-26-36-40-36-66a36 36 0 0 1 72 0C36-40 14-26 0 0z', C.bright) + dot(0, -66, 14, C.paper), pop(k));
  }
  return s;
}
const carry = (t) => [mix(left(5) + 560, left(7) + 470, seg(t, 29.4, 35.9)), LOW - 128 + Math.abs(Math.sin(t * 8)) * 5, t < 35.9];

function answers(t) {
  const p = out(seg(t, 36.6, 37.4)), slide = (1 - p) * 1200; if (!p) return '';
  let s = box(0, 0, W, H, C.green, 0, `opacity="${p}"`), m = '';
  s += g(420, 1010 + slide, person({ shirt: C.leaf, legs: C.navy, long: true, left: 16, right: -58, bendR: -74, held: g(0, 0, tablet, 1, 128) }), 1.95);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const at = 37.5 + (c + r) * 0.05, hit = r === 1 && c === 6; m += g(66 + c * 92 + 38, 206 + r * 104 + 38, box(-38, -38, 76, 76, hit ? C.gold : (r * 9 + c) % 7 === 3 ? 'none' : C.tan, 8, (r * 9 + c) % 7 === 3 && !hit ? `stroke="${C.kraft}" stroke-width="5" stroke-dasharray="12 9"` : ''), pop(seg(t, at, at + 0.35))); }
  m += g(66 + 6 * 92 + 38, 206 + 104 + 6, shape('M0 0C-12-22-30-34-30-56a30 30 0 0 1 60 0C30-34 12-22 0 0z', C.bright) + dot(0, -56, 12, C.paper), pop(seg(t, 38.8, 39.2)));
  s += g(840, 260 + slide, box(-18, -18, 976, 716, C.ink, 40) + box(12, 12, 916, 656, C.paper, 18) + say(66, 116, 'Where is it?', 60, C.ink) + m + g(700, 88, box(0, -46, 176, 76, C.leaf, 38) + say(88, 9, 'Found', 42, '#fff', { anchor: 'middle' }), pop(seg(t, 39.5, 39.9))));
  // Who it's for: the person who used to climb, and the person waiting for the box.
  const q = io(seg(t, 41.6, 42.5)); if (q) {
    const walk = seg(t, 42.4, 45), give = io(seg(t, 45, 45.7)), sx = mix(-120, 1010, walk);
    s += g(0, (1 - q) * -1100, box(0, 0, W, H, C.navy) + box(0, 960, W, 120, C.blue)
      + box(1180, 440, 620, 520, C.kraft) + shape('M1120 460L1490 270 1860 460z', C.bright) + box(1390, 560, 230, 400, C.ink, 8) + box(1404, 574, 202, 386, C.gold, 4) + box(1240, 520, 100, 110, C.gold, 6) + box(1670, 520, 100, 110, C.gold, 6)
      + g(1500, 960, person({ shirt: C.blue, legs: C.dark, skin: '#a8703f', long: true, left: mix(12, 70, give), right: mix(-12, 62, give), bendL: 20 * give, bendR: 26 * give, face: 1 }), 1.12)
      + line('M150 960L250 480M260 960L250 480M170 860h72M190 760h52M210 660h38', C.kraft, 14)
      + g(sx, 960, person({ shirt: C.bright, legs: C.leaf, cap: C.gold, walk: walk < 1 ? t * 8.500 : null, left: -58, right: -64, bendL: -24, bendR: -24 }), 1.12) + g(sx + mix(38, 262, give), 960 - 146 - Math.sin(give * Math.PI) * 20, parcel(120, 100, C.gold))
      + g(1500, 512, shape('M0 34C-60-12-34-62 0-30 34-62 60-12 0 34z', C.bright), pop(seg(t, 45.8, 46.3)) * 0.72));
  }
  return s;
}
function ending(t) {
  const p = io(seg(t, 47.2, 48)); if (!p) return '';
  const k = pop(seg(t, 48.1, 48.7)), rise = out(seg(t, 47.8, 49.2)), o = (a) => out(seg(t, a, a + 0.5));
  return `<clipPath id="iris"><circle cx="1440" cy="560" r="${p * 1900}"/></clipPath><g clip-path="url(#iris)">` + box(0, 0, W, H, C.red)
    + g(1440, 600, dot(0, 0, 250, C.gold) + dot(0, 0, 205, 'none', `stroke="${C.red}" stroke-width="9"`) + say(0, 92, '3', 270, C.red, { anchor: 'middle', weight: 700 }) + shape('M-150 190l-46 210 96-52 66 86 34-196zM150 190l46 210-96-52-66 86-34-196z', C.paper), k * 0.86)
    + g(1440, mix(-200, 205, rise) + Math.sin(t * 2.6) * 10, drone(t).replaceAll(C.red, C.navy).replaceAll(`stroke="${C.ink}"`, `stroke="${C.paper}"`).replaceAll(`fill="${C.ink}" opacity`, `fill="${C.paper}" opacity`), 1.35)
    + say(110, 400, 'Team Unbeatables', 118, C.paper, { font: 'fell', o: o(48.2) }) + say(110, 520, 'Third place, TCS EngiNX 2019', 58, C.gold, { o: o(48.6) }) + say(110, 636, 'Four students from Bangalore,', 46, C.paper, { weight: 480, o: o(49) }) + say(110, 700, 'in a contest 100,000 signed up for.', 46, C.paper, { weight: 480, o: o(49) }) + '</g>';
}
export function draw(t) {
  const [cx, cy, z] = camera(t);
  return box(0, 0, W, H, C.cream) + g(W / 2, H / 2, g(-cx, -cy, box(-400, LOW, 7000, 700, C.tan) + box(-400, LOW, 7000, 10, C.kraft) + world(t)), z)
    + (t < 36.9 ? shape(`M0 0h${W}v205H0z`, C.cream) : '') + answers(t) + caption(t, caps) + ending(t);
}
export const caps = [
  [0.4, 4.9, 'A big warehouse holds thousands of boxes.'],
  [5.1, 10.3, 'Counting them by hand means ladders and lists.'],
  [10.6, 15.5, 'So we imagined a flying eye.'],
  [15.8, 22.6, 'It flies along the shelves and counts them.'],
  [22.9, 28.9, 'It spots the empty spaces, so they get used.'],
  [29.2, 36.4, 'It keeps track of a box while it moves.'],
  [36.9, 41.9, 'And people get answers from the ground.', C.paper],
  [42.1, 47.3, 'The aim: safer work, and orders found faster.', C.paper],
];
