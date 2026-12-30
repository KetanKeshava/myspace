// The warehouse drone. Somewhere in the warehouse is one yellow box, and nobody can find it.
import { C, FELL, H, W, at, back, c, camera, clamp, clock, cut, floor, frame, io, keep, keys, mix, nudge, out, oval, pen, pin, puppet, random, rect, seg, strips, tape, write } from './kit.js';
export const pictures = { team: '/public/img/enginx.webp' };
export const length = 52;

/* People */
const moe = { name: 'moe', skin: '#c98f63', top: C.blue, bottom: C.brown, wide: 1.15, tall: 0.86, belly: 1, nose: 1.7, snout: '#d98a6a',
  hair: (n) => { if (n) { cut('M-41 -72Q-42 -114 6 -116Q50 -114 50 -78L80 -72Q82 -64 71 -63L-41 -66z', C.gold, { seed: 'cap' }); cut(oval(4, -116, 7, 5), C.mustard, { up: 0.5 }); } else cut(oval(-24, -48, 18, 24), C.dark); },
  beard: () => cut('M4 22Q16 12 26 18Q38 12 50 24Q40 34 26 27Q14 36 4 22z', C.dark, { up: 0.5, step: 5 }),
  chest: (body, b) => { cut([[-b - 2, -body + 8], [-b + 18, -body - 2], [-b + 12, -8], [-b - 6, -8]], C.gold, { up: 0.6 }); cut([[b - 12, -body - 2], [b + 6, -body + 12], [b + 34, -10], [b + 12, -8]], C.gold, { up: 0.6 }); } };
const nani = { name: 'nani', skin: '#a56f45', top: '#8b3f5e', bottom: '#8b3f5e', skirt: '#8b3f5e', sleeve: C.gold, tall: 0.7, wide: 1.05, nose: 1.1, glasses: C.ink, brows: '#d8d2c6', shoe: C.brown,
  hair: (n) => { if (n) cut('M-40 -44Q-48 -106 8 -104Q50 -100 50 -66Q20 -88 2 -80Q-20 -72 -26 -36z', '#d8d2c6'); else { cut(oval(-44, -62, 24), '#d8d2c6'); cut(oval(-20, -50, 26, 34), '#d8d2c6'); } } };

/** The drone hangs on two threads. `eye` is where it looks, `lid` how surprised it is. */
function drone(x, y, { r = 0, s = 1, eye = [0, 0], lid = 0.35, beam = 0, on = true, threads = true } = {}) {
  if (threads) { c.save(); c.strokeStyle = 'rgba(40,20,12,0.55)'; c.lineWidth = 1.6; for (const k of [-60, 60]) { c.beginPath(); c.moveTo(x + k * s, y - 40 * s); c.lineTo(x + k * s * 0.7 + nudge(`th${k}`, 2), -900); c.stroke(); } c.restore(); }
  at(x, y, () => {
    if (beam) { c.save(); c.globalAlpha = beam * 0.5; cut('M-22 40L22 40L118 330L-118 330z', '#f6d778', { up: 0 }); c.restore(); }
    for (const k of [-1, 1]) { cut([[k * 50, -14], [k * 138, -34], [k * 138, -22], [k * 50, 4]], C.ink); cut(rect(k * 138 - 7, -56, 14, 34), C.ink); at(k * 138, -58, () => { const f = on ? (frame + (k > 0 ? 1 : 0)) % 3 : 0; at(0, 0, () => cut('M-74 0Q-60 -12 -8 -5L8 -5Q60 -12 74 0Q60 10 8 5L-8 5Q-60 10 -74 0z', C.tan, { up: 0.8, seed: k }), { sx: [1, 0.35, 0.75][f], s: 1, r: [0, 4, -4][f] }); pin(0, 0, 5); }); }
    for (const k of [-1, 1]) cut([[k * 34, 30], [k * 44, 28], [k * 66, 70], [k * 54, 72]], C.ink);
    cut('M-76 4Q-78 -48 0 -50Q78 -48 76 4Q74 46 0 48Q-74 46 -76 4z', C.bright, { up: 1.3, seed: 'hull' }); cut('M-76 -6Q0 -18 76 -6L75 12Q0 0 -75 12z', C.gold, { up: 0.4 });
    cut(oval(0, 8, 38), C.ink, { up: 0.6 }); cut(oval(0, 8, 31), C.white, { up: 0.3 }); cut(oval(eye[0] * 13, 8 + eye[1] * 12, 15), C.leaf, { up: 0.2, step: 5 }); c.fillStyle = C.ink; c.beginPath(); c.arc(eye[0] * 15, 8 + eye[1] * 14, 8, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(eye[0] * 15 + 3, 5 + eye[1] * 14, 2.6, 0, 7); c.fill();
    if (lid > 0) at(0, 8, () => { c.save(); c.beginPath(); c.rect(-40, -42, 80, 80 * lid); c.clip(); cut(oval(0, 0, 36), C.red, { up: 0.3 }); c.restore(); });
  }, { s, r, live: 'drone' });
}
/* Boxes */
const words = ['this side up', 'mugs', 'fragile', 'spares', 'A4', 'cables', 'do not drop', 'shoes', 'books', 'misc', 'more misc', 'lamps', 'tea', 'socks', '?'];
function parcel(x, y, w, h, color, { seed = 0, note, r = 0, live = '' } = {}) {
  at(x, y, () => { cut(rect(-w / 2, -h, w, h), color, { seed }); if (color !== C.gold) { c.fillStyle = 'rgba(255,240,200,0.42)'; c.fillRect(-10, -h + 1, 20, h * 0.4); c.fillStyle = 'rgba(40,18,8,0.25)'; c.fillRect(-w / 2 + 2, -h + h * 0.13, w - 4, 1.6); }
    if (note) { const z = Math.min(29, ((w - 32) / note.length) * 2.35), long = note.length * z * 0.43 + 18; cut(rect(-w / 2 + 9, -h * 0.42, long, 27), C.white, { up: 0.15, seed, rough: 0.8 }); write(note, -w / 2 + 17, -h * 0.42 + 21, z); } }, { r, live });
}
const odd = { // things that aren't boxes
  rug: (k) => { cut(rect(-24, -150, 48, 150), C.bright, { seed: k }); for (const y of [-130, -96, -52, -20]) cut(rect(-25, y, 50, 9), C.gold, { up: 0.1, seed: y }); cut(oval(0, -150, 24, 9), C.pink, { up: 0.3 }); },
  plant: () => { for (const r of [-34, -12, 14, 38]) at(0, -52, () => cut('M0 0Q-18 -40 0 -92Q18 -40 0 0z', C.leaf), { r }); cut([[-30, -56], [30, -56], [22, 0], [-22, 0]], C.brown); },
  lamp: () => { cut(rect(-5, -92, 10, 90), C.ink); cut(oval(0, -5, 26, 8), C.ink); cut([[-22, -138], [22, -138], [42, -84], [-42, -84]], C.pink); },
  duck: () => { cut('M-46 -34Q-40 0 4 0Q48 0 46 -34Q20 -24 14 -40Q30 -84 0 -86Q-30 -84 -22 -50Q-34 -40 -46 -34z', C.white); cut([[-28, -66], [-50, -58], [-26, -54]], C.mustard); c.fillStyle = C.ink; c.beginPath(); c.arc(-12, -68, 4, 0, 7); c.fill(); },
};
const rnd = random(77), shelf = [], LEFT = -240, RIGHT = 2300, rows = [250, 440, 630, 820], kinds = [C.kraft, C.tan, C.kraft, C.brown, C.kraft, C.blue, C.tan, C.pink, C.leaf, C.kraft];
export const LOST = [1186, 440]; // where the yellow box has been all along: behind the green one
rows.forEach((y, row) => { let x = LEFT + 20, k = 0; while (x < RIGHT) { const thing = rnd() < 0.1 ? Object.keys(odd)[Math.floor(rnd() * 4)] : '', w = thing ? 92 : 74 + rnd() * 74, h = 70 + rnd() * 74;
  if (row === 1 && x + w > LOST[0] - 92 && x < LOST[0] + 78) { x = LOST[0] + 84; continue; }
  if (row === 2 && x + w > 1750 && x < 1886) { x = 1888; continue; } // a gap, for later
  shelf.push({ row, x: x + w / 2, y, w, h, thing, color: kinds[Math.floor(rnd() * kinds.length)], note: rnd() < 0.42 ? words[k++ % 15 ? Math.floor(rnd() * 15) : 0] : '', r: rnd() < 0.2 ? (rnd() - 0.5) * 5 : 0, seed: `${row}/${k}/${x.toFixed(0)}` }); x += w + 5 + rnd() * 9; } });
function shelves({ green = 0, gone = false, filled = 0, marks = null } = {}) {
  keep('shelves', -500, -200, 3100, 1500, 1.5, () => {
    cut(rect(-900, -500, 4200, 2200), '#7d5f4a', { up: 0, rough: 0 }); cut(rect(-900, -500, 4200, 1330), '#9aaea6', { up: 0.8, rough: 0 });
    for (let x = LEFT; x < RIGHT + 40; x += 508) cut(rect(x - 12, 60, 24, 800), C.navy, { seed: x });
    rows.forEach((y, i) => cut(rect(LEFT - 20, y, RIGHT - LEFT + 60, 17), C.navy, { seed: i, step: 14 }));
    for (const b of shelf) if (b.thing) at(b.x, b.y, () => odd[b.thing](b.seed)); else parcel(b.x, b.y, b.w, b.h, b.color, b);
  });
  if (!gone) parcel(LOST[0] + 26, LOST[1], 88, 96, C.gold, { seed: 'lost', r: 2 });
  parcel(LOST[0] - 14 - green * 66, LOST[1], 104, 122, C.green, { seed: 'green', note: 'jam', r: -green * 9 });
  if (filled > 0) parcel(1818, mix(760, 630, filled), 122, 118, C.bright, { seed: 'fill', note: 'mugs', r: (1 - filled) * -8 });
  marks?.();
}
const ladder = (x, y, h = 520, r = 9) => at(x, y, () => { for (let k = 1; k < h / 56; k++) cut(rect(-42, -k * 56, 84, 13), C.mustard, { seed: k, up: 0.7 }); cut(rect(-52, -h, 15, h), C.brown, { seed: 'l' }); cut(rect(38, -h, 15, h), C.brown, { seed: 'r' }); }, { r, live: 'ladder' });
const board = (s = 1) => at(0, 14, () => { cut(rect(-26, -8, 56, 74), C.brown); cut(rect(-21, 0, 46, 60), C.white, { up: 0.2 }); for (const y of [12, 24, 36]) pen(`M-14 ${y}L16 ${y}`, C.ink, 3, { seed: y }); cut(rect(-10, -14, 24, 12), C.grey, { up: 0.4 }); }, { s, r: -20 });

/* Scenes: [starts at, draw(t, pictures)] with t counted from the start of the whole film. */
const hunt = (t) => { const [x, y, z] = keys(t, [[0, 800, 470, 1.02], [6.4, 830, 480, 1.1]], (p) => p); camera(x, y, z, () => shelves()); };
const climb = (t) => camera(720, 500, 1.12, () => {
  shelves(); const up = seg(t, 7.7, 9.4), wob = t > 9.4 && t < 10.7 ? Math.sin(t * 16) * 2.2 : 0;
  if (t < 7.6) { const x = mix(-60, 560, seg(t, 6.4, 7.5)); at(x + 20, 640, () => ladder(0, 0, 520, 0), { r: 82 }); puppet(x, 868, moe, { s: 0.98, walk: t * 11, near: [66, 40], brow: -0.4, mouth: 'flat' }); } else {
    ladder(600 + wob * 5, 872, 560, 6 + wob); puppet(640 + up * 34 + wob * 4, 862 - Math.floor(up * 6) / 6 * 235, moe, { s: 0.98, r: wob, lean: wob * 1.6, legs: up < 1 ? (Math.floor(t * 5) % 2 ? [[52, -80], [6, -8]] : [[10, -14], [50, -76]]) : [[12, -20], [2, -6]], near: up < 1 ? [130 + Math.sin(t * 14) * 20, 20] : [mix(90, 118, back(seg(t, 9.6, 10))), 10], far: [28, 88], hold: null, holdFar: (n) => n && board(0.9), brow: -0.7, mouth: t > 9.4 ? 'wave' : 'flat', eye: 1, eyeY: -0.5 }); }
});
const notes = [['not it', 11.3], ['not it', 12.1], ['also not it', 12.9], ['a duck??', 13.9]];
const list = (t) => { floor('#7a5a41', 3); at(830, 500, () => {
  cut(rect(-330, -390, 660, 900), C.brown, { up: 2 }); cut(rect(-290, -330, 580, 860), C.white, { up: 0.6, step: 14 }); cut(rect(-90, -424, 180, 74), C.grey, { up: 1.4 }); pin(0, -386, 13);
  write('Looking for: yellow box', -248, -238, 62); pen('M-250 -218L230 -222', C.bright, 6);
  notes.forEach(([word, a], i) => { const y = -120 + i * 118; write(['shelf 1', 'shelf 2', 'shelf 3', 'shelf 4'][i], -248, y, 66, { color: C.grey }); write(word, -30, y + 2, 84, { p: seg(t, a, a + 0.42), color: C.bright, r: -2 + i }); }); }, { r: -3 });
  const i = Math.max(0, notes.findLastIndex(([, a]) => t >= a - 0.25)), p = seg(t, notes[i][1], notes[i][1] + 0.42), hx = 830 - 20 + p * [150, 150, 240, 230][i], hy = 500 - 120 + i * 118 + nudge('hand', p > 0 && p < 1 ? 9 : 1);
  at(hx, hy, () => { cut([[-4, 4], [12, -10], [196, 92], [184, 112]], C.gold, { up: 1.4 }); cut([[-4, 4], [12, -10], [26, 0], [16, 16]], C.ink, { up: 0.2 }); cut('M96 28Q150 10 196 62L470 330L330 440L128 150Q84 116 78 82Q74 44 96 28z', moe.skin, { up: 2, seed: 'hand' }); cut('M210 150L330 40L640 330L430 560z', C.blue, { up: 2 }); pen('M92 58Q118 66 134 88', '#8f5f3c', 5); }); };
const slump = (t) => camera(760, 560, 1.22, () => { shelves(); ladder(1010, 872, 560, 8);
  puppet(640, 872, moe, { s: 1.08, drop: 116, legs: [[84, 6], [76, 4]], near: [30, 74], far: [24, 60], lean: -6, tip: mix(12, 2, seg(t, 16.8, 17.1)), blink: t < 16.6 || frame % 22 < 2, mouth: t < 16.8 ? 'sad' : 'oh', brow: -1, eyeY: t > 16.8 ? -1 : 1, eye: 0.9 });
  at(840, 850, () => board(1.2), { r: 60 }); const k = back(seg(t, 16.8, 17.2)); at(890, 560, () => { cut('M-84 -70Q0 -104 88 -66Q112 0 80 44Q10 74 -40 52L-96 88L-80 34Q-112 -10 -84 -70z', C.white, { up: 1.2 }); write('hm.', 0, 26, 104, { align: 'center' }); }, { s: k, r: 4 }); });
/* The sketchbook */
const sketch = (t) => { floor('#5c4030', 8); const pop = back(seg(t, 22.2, 22.7)); at(800, 490, () => {
  cut(rect(-640, -350, 1280, 720), C.white, { up: 2, step: 16 }); for (let y = -280; y < 340; y += 52) { c.fillStyle = 'rgba(80,120,150,0.22)'; c.fillRect(-630, y, 1260, 2); } for (let y = -310; y < 350; y += 47) { c.fillStyle = '#5c4030'; c.beginPath(); c.arc(-604, y, 11, 0, 7); c.fill(); }
  const P = '#43506e', d = (a, b, path, w = 5) => pen(path, P, w, { p: seg(t, a, b), seed: a }); if (pop < 1) at(-40, 30, () => {
    d(18.4, 19, oval(0, 20, 96, 92), 7); d(19, 19.3, oval(6, 22, 40), 7); d(19.2, 19.4, oval(12, 18, 15), 9);
    d(19.6, 19.9, 'M-92 -10L-236 -62M-236 -62L-236 -104M-330 -106Q-236 -128 -142 -106Q-236 -90 -330 -106'); d(19.9, 20.2, 'M92 -10L236 -62M236 -62L236 -104M330 -106Q236 -128 142 -106Q236 -90 330 -106'); d(20.2, 20.4, 'M-50 100L-88 168M50 100L88 168');
  }, { o: 1 - pop });
  write('an eye', 150, 240, 74, { color: P, p: seg(t, 19.3, 19.7) }); pen('M150 210Q90 180 44 92', P, 4, { p: seg(t, 19.6, 19.8) }); write('it flies!', 330, -190, 78, { color: P, p: seg(t, 20.2, 20.6) }); write('NO LADDER', -560, 270, 92, { color: C.bright, p: seg(t, 20.9, 21.5), r: -4 }); pen('M-560 294L-250 272M-552 306L-262 288', C.bright, 6, { p: seg(t, 21.5, 21.8) });
  }, { r: -1.5 }); if (pop > 0) drone(762, 520 - pop * 60, { s: 0.9 + pop * 0.75, eye: [Math.sin(t * 5) * 0.9, 0], lid: t < 22.9 ? 0.75 : 0.1, threads: t > 22.5 }); };
const count = (t) => { const x = keys(t, [[23.6, 120], [24.3, 250], [28.2, 1420]], (p) => p)[0], n = shelf.filter((b) => b.x > 200 && b.x < x + 30).length; camera(x + 180, 470, 1.12, () => { shelves({ marks: () => { for (const b of shelf) if (b.x > 200 && b.x < x + 30) pen(`M${b.x - 16} ${b.y - b.h * 0.55}l12 14l24 -32`, C.white, 8, { seed: b.seed, step: 5 }); } }); drone(x, 236 + Math.sin(t * 3) * 10, { r: 7, eye: [0.3, 0.9], lid: 0.2, beam: 1, s: 1.05 }); });
  at(1370, 700, () => { cut(rect(-150, -100, 300, 200), C.white, { up: 2 }); write(String(n), 0, 34, 170, { align: 'center' }); write('counted', 0, 84, 46, { align: 'center', color: C.grey }); }, { r: 4, live: `n${n}` }); };
const gap = (t) => { const f = back(seg(t, 30.4, 30.9)); camera(1760, 560, 1.5, () => { shelves({ filled: f });
  if (f === 0) { pen('M1752 506L1884 506L1884 626L1752 626z', C.bright, 7, { dash: 3, p: seg(t, 28.9, 29.5) }); write('room for one!', 1742, 492, 52, { color: C.bright, p: seg(t, 29.4, 29.8), r: -3 }); if (t > 29.8) parcel(1818, 800 - seg(t, 29.8, 30.4) * 40, 122, 118, C.bright, { seed: 'fill', note: 'mugs', r: -8, live: 'up' }); }
  puppet(1690, 990, moe, { s: 0.98, near: [f ? 60 : 118, f ? 30 : 16], far: [f ? 40 : 112, 20], mouth: f >= 1 ? 'grin' : 'oh', brow: -0.3, eyeY: -1, eye: 1 }); drone(1570, 372 + Math.sin(t * 3) * 7, { s: 0.85, eye: [0.9, 0.7], lid: f >= 1 ? 0.45 : 0 }); }); };
const found = (t) => { const g = back(seg(t, 34.2, 34.6)), dx = keys(t, [[31.4, 640], [32.4, 1150], [32.7, 1290], [33, 1290], [33.4, 1186]])[0]; camera(...keys(t, [[31.4, 1010, 420, 1.25], [33.2, 1090, 390, 1.35], [34, 1160, 360, 1.95]]), () => { shelves({ green: g }); if (g >= 1) for (const r of [-62, -30, 0, 30, 62]) at(LOST[0] + 20, 388, () => pen('M0 -84L0 -112', C.bright, 7, { seed: r }), { r });
  drone(dx, 220 + Math.sin(t * 3) * 6 - (t > 33 && t < 33.3 ? 16 : 0), { r: t < 32.7 ? 6 : t < 33.4 && t > 33 ? -9 : 0, eye: t < 32.8 ? [0.4, 0.7] : t < 33.1 ? [-1, 0.3] : [0.15, 1], lid: t < 32.9 ? 0.4 : 0, s: 0.86, beam: t > 33.4 ? 1 : 0 }); }); };
const follow = (t) => { const x = mix(120, 1230, seg(t, 37.2, 42)); camera(Math.max(500, x + 120), 500, 1.1, () => { shelves({ gone: true, green: 1, filled: 1 }); pen(`M60 852L${x} 852`, C.bright, 6, { dash: 3 }); puppet(x, 866, moe, { walk: t * 10, near: [72, 24], far: [66, 28], mouth: 'smile', brow: 0, holdFar: null }); parcel(x + 104, 716 + Math.abs(Math.sin(t * 10)) * 5, 104, 108, C.gold, { seed: 'lost', live: 'lost' });
  drone(x + 40, 356 + Math.sin(t * 3.4) * 12, { r: 5, eye: [0.35, 1], lid: 0.3, s: 0.95 }); pen(`M${x + 50} 428L${x + 100} 590`, C.bright, 4, { dash: 2, seed: 9 }); }); };
const door = (t) => { camera(...keys(t, [[42.2, 900, 500, 1.12], [44.9, 960, 510, 1.18], [45.4, 1060, 520, 1.62]]), () => { floor('#a9bfae', 5); cut(rect(-300, 780, 2300, 500), '#6d7f5c', { up: 0.6, rough: 2 }); cut(rect(820, -60, 900, 850), '#cf9f7c', { up: 1.6 }); for (let k = 0; k < 9; k++) for (let m = 0; m < 5; m++) if ((k * 7 + m * 3) % 5 === 0) cut(rect(850 + m * 170 + (k % 2) * 50, 20 + k * 84, 88, 30), '#c08f6c', { up: 0.15, seed: k * 9 + m });
  cut(rect(1010, 250, 300, 540), C.green, { up: 1 }); const open = io(seg(t, 43.4, 43.9)); cut(rect(1034, 276, 252, 514), '#3b2418', { up: 0.2 }); if (open < 1) at(1034, 0, () => cut(rect(0, 276, 252, 514), C.bright), { sx: 1 - open * 0.97 }); cut(rect(980, 776, 360, 26), C.grey); at(1440, 780, () => odd.plant(), { s: 1.3 }); write('14', 1130, 236, 64, { color: C.ink });
  const give = io(seg(t, 44.3, 44.8)), hug = seg(t, 45, 45.2); if (open > 0.4) puppet(1168, 782, nani, { flip: -1, s: 0.92, near: hug ? [52, 84] : [mix(20, 74, give), 14], far: hug ? [44, 90] : [mix(16, 66, give), 18], mouth: hug ? 'grin' : 'smile', brow: 0.3, blink: hug > 0 && t > 45.4 });
  const x = mix(-100, 790, seg(t, 42.2, 43.3)), walking = t < 43.3; puppet(x, 872, { ...moe, name: 'post', skin: '#8b5836', snout: '#8b5836', top: C.leaf, bottom: C.navy, belly: 0, wide: 0.9, tall: 1.12, nose: 1.1, beard: null, chest: null }, { s: 0.98, walk: walking ? t * 11 : null, near: [hug ? 46 : 70, hug ? 96 : 16], far: hug ? [6, 10] : [64, 20], mouth: 'smile' });
  const quack = back(seg(t, 45.5, 45.8)); if (quack) at(1112, 612 - quack * 38, () => odd.duck(), { s: 0.9, r: -4, live: 'duck' });
  parcel(mix(x + 106, hug ? 1112 : 1060, give), mix(716, 640, give) + (hug ? 40 : 0), 100, 104, C.gold, { seed: 'lost', live: 'lost', r: hug ? 4 : 0 }); }); };
const end = (t, pics) => { floor('#7a5a41', 3); const p = back(seg(t, 46.6, 47)); at(570, 420, () => { cut(rect(-410, -262, 820, 560), C.white, { up: 2.4, step: 14 }); c.save(); c.filter = 'saturate(0.85) contrast(1.05)'; c.imageSmoothingQuality = 'high'; c.drawImage(pics.team, -378, -232, 756, 425); c.restore(); write('Kolkata, September 2019', 0, 262, 62, { align: 'center' }); tape(-370, -250, -38, 150); tape(370, -250, 36, 150); }, { r: -4 + (1 - p) * 9, s: 1.25 - p * 0.25, o: p ? 1 : 0 });
  const k = seg(t, 47.8, 48); if (k) at(1270, 330, () => { cut(rect(-210, -200, 420, 390), C.paper, { up: 1.6 }); pen(oval(0, 0, 158, 150), C.bright, 11, { rough: 2 }); pen(oval(2, 1, 134, 127), C.bright, 5, { rough: 2 }); write('3rd', 0, 34, 170, { align: 'center', color: C.bright }); write('PLACE', 0, 88, 58, { align: 'center', color: C.bright }); }, { r: 6, s: 1.4 - k * 0.4 });
  drone(keys(t, [[48.8, 1800, 0], [49.8, 1360, 0]])[0], 690 + Math.sin(t * 3) * 10, { s: 0.7, r: -5, eye: [-1, -0.2], lid: t % 2.6 < 0.17 ? 1 : 0.3 }); };
const scenes = [[0, hunt], [6.4, climb], [10.8, list], [15.2, slump], [18, sketch], [23.6, count], [28.6, gap], [31.4, found], [37.2, follow], [42.2, door], [46.4, end]];
export const said = [
  [0.4, 3, 'There’s one yellow box in here.', 90, 130], [3, 6.4, 'Can you find it?', 90, 130, -2, C.gold], [6.8, 10.8, 'He’s been looking all morning.', 90, 130], [18.5, 23.4, 'In 2019, four of us had an idea.', 90, 110, 1],
  [24, 28.6, 'It counts what’s on the shelves,', 90, 846], [28.8, 31.4, 'spots the empty spaces,', 90, 846], [31.7, 34.2, 'and finds what’s lost.', 90, 846, 1], [34.5, 37.2, 'It was behind the jam.', 90, 846, -2, C.gold], [37.5, 42.2, 'Once it moves, the drone keeps an eye on it.', 90, 130],
  [42.5, 46.4, 'We wanted fewer ladders and faster orders.', 90, 110], [47, 52.5, 'TCS EngiNX. Over 100,000 students signed up.', 90, 846],
];
const steps = (a, b, gap = 0.29) => Array.from({ length: Math.floor((b - a) / gap) }, (_, i) => [a + i * gap, 'step']);
export const cues = [...said.map(([a]) => [a, 'slap']), ...steps(6.5, 7.5), [7.6, 'thud'], ...steps(7.8, 9.4, 0.22), [9.5, 'creak'], [10.1, 'creak'], [10.8, 'paper'], ...notes.map(([, a]) => [a, 'scratch']), [15.2, 'thud'], [16.8, 'pop'], [18.05, 'paper'], ...[18.4, 19, 19.6, 20.2, 20.9, 21.5].map((a) => [a, 'scratch']), [22.2, 'pop'], [22.4, 'hum', 14.7], ...Array.from({ length: 13 }, (_, i) => [24.4 + i * 0.32, 'tick']),
  [28.9, 'scratch'], [29.8, 'paper'], [30.4, 'thud'], [32.95, 'pop'], [34.2, 'paper'], [34.5, 'ding'], ...steps(37.3, 41.9), [37.2, 'hum', 4.8], ...steps(42.3, 43.3), [43.4, 'creak'], [44.6, 'paper'], [45.5, 'pop'], [45.6, 'quack'], [46.6, 'paper'], [47.8, 'stamp'], [48.8, 'hum', 2.6]];
export function draw(t, pics, bare) { const s = scenes.findLast(([a]) => t >= a); s[1](t, pics); if (!bare) strips(t, said); }
