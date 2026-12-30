// Ticketdude at a conference, in under a minute.
import { C, H, W, box, caption, clamp, dot, g, io, line, mix, out, person, pop, qr, say, seg, shape, tick } from './kit.js';
export const length = 54;
const looks = [[C.bright, C.navy, '#c98d63', '#2a1512', false], [C.leaf, C.dark, '#a8703f', '#1b0f0c', true], [C.blue, C.dark, '#e0ab84', '#8f5c33', false], [C.gold, C.navy, '#7b4a2c', '#1b0f0c', true], [C.kraft, C.blue, '#c98d63', '#2a1512', true], [C.red, C.dark, '#e8bd98', '#c98d63', false]];
const who = (n, more = {}) => { const [shirt, legs, skin, hair, long] = looks[((n % 6) + 6) % 6]; return person({ shirt, legs, skin, hair, long, ...more }); };
const wipe = (id, p, inner) => (p <= 0 ? '' : p >= 1 ? inner : `<clipPath id="${id}"><path d="M0 0h${(W + 260) * p}l-260 ${H}H0z"/></clipPath><g clip-path="url(#${id})">${inner}</g>`);
const phone = (w, h, inner, screen = C.paper) => box(-w / 2, -h / 2, w, h, C.ink, 46) + box(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32, screen, 32) + box(-48, -h / 2 + 28, 96, 14, C.ink, 7) + inner;
const pass = (name = 'Asha', seed = 7) => shape('M-190-250h380a22 22 0 0 1 22 22v300a26 26 0 0 0 0 52v104a22 22 0 0 1-22 22h-380a22 22 0 0 1-22-22V124a26 26 0 0 0 0-52v-300a22 22 0 0 1 22-22z', C.paper) + shape('M-190-250h380a22 22 0 0 1 22 22v62h-424v-62a22 22 0 0 1 22-22z', C.gold) + say(0, -192, 'Your ticket', 44, C.ink, { anchor: 'middle' }) + qr(-105, -138, 210, C.ink, seed) + line('M-176 98h352', C.kraft, 5, 'stroke-dasharray="4 16"') + say(0, 188, name, 60, C.ink, { anchor: 'middle' });

/* 1. Three things in three places */
function mess(t) {
  const join = io(seg(t, 8.6, 10)), k = (n) => pop(seg(t, 4.2 + n * 0.75, 4.8 + n * 0.75)), sway = (n) => Math.sin(t * 1.9 + n * 2) * 7;
  const hall = 1 - io(seg(t, 3.4, 4.2)); let s = box(0, 0, W, H, C.cream);
  s += g(0, (1 - hall) * 900, box(-20, 930, W + 40, 200, C.tan) + box(420, 430, 1080, 500, C.kraft) + shape('M360 440L960 215l600 225z', C.dark) + box(500, 560, 130, 370, C.paper) + box(700, 560, 130, 370, C.paper) + box(1090, 560, 130, 370, C.paper) + box(1290, 560, 130, 370, C.paper) + box(868, 640, 184, 290, C.ink, 6)
    + g(960, 500, box(-330, -52, 660, 104, C.bright, 8) + say(0, 20, 'Conference today', 62, C.paper, { anchor: 'middle' }), pop(seg(t, 0.9, 1.5)))
    + [0, 1, 2, 3, 4, 5, 6].map((n) => { const x = mix(n % 2 ? W + 120 + n * 90 : -120 - n * 90, 420 + n * 175, out(seg(t, 0.4 + n * 0.12, 3 + n * 0.1))); return g(x, 985, who(n, { walk: t < 3 + n * 0.1 ? t * 8 + n : null, face: n % 2 ? -1 : 1 }), 0.92); }).join(''));
  const at = (n, x) => [mix(x, 960, join), mix(610 + sway(n), 600, join), (1 - join * 0.9) * k(n), sway(n + 1) * 0.6 * (1 - join)];
  const card = (n, x, inner, label) => { const [a, b, z, r] = at(n, x); return g(a, b, inner + say(0, 262, label, 50, C.ink, { anchor: 'middle' }), z, r); };
  if (t > 4) s += card(0, 390, box(-190, -180, 380, 340, C.leaf, 14) + box(-166, -120, 332, 256, C.paper, 4) + [0, 1, 2, 3].map((r) => line(`M-166 ${-56 + r * 64}h332`, C.tan, 5)).join('') + line('M-60-120v256M60-120v256', C.tan, 5) + [0, 1, 2, 3, 4].map((r) => box(-146, -100 + r * 52, 66, 16, C.kraft, 4) + box(-40, -100 + r * 52, 80, 16, C.tan, 4)).join(''), 'Sales in one place')
    + card(1, 960, box(-150, -205, 300, 380, C.brown, 14) + box(-128, -170, 256, 324, C.paper, 4) + box(-54, -226, 108, 50, C.ink, 10) + [0, 1, 2, 3, 4].map((r) => box(-106, -124 + r * 54, 30, 30, 'none', 5, `stroke="${C.ink}" stroke-width="5"`) + box(-58, -116 + r * 54, 150 - (r * 37) % 60, 15, C.kraft, 4)).join('') + line('M-102-112l12 13 24-30M-102-4l12 13 24-30', C.bright, 8), 'A list at the door')
    + card(2, 1530, box(-210, -150, 420, 290, C.gold, 10) + box(-188, -128, 376, 246, C.paper, 4) + box(-110, -84, 220, 24, C.red, 6) + box(-140, -28, 280, 13, C.tan, 6) + box(-110, 6, 220, 13, C.tan, 6) + dot(112, 74, 34, C.bright) + line('M-130 82h120', C.ink, 6), 'Certificates in another');
  const logo = pop(seg(t, 9.7, 10.3));
  if (logo) s += g(960, 640, dot(0, 0, 1300 * out(seg(t, 9.7, 10.5)), C.red));
  if (logo) s += g(960, 640, shape('M-420-150h840a30 30 0 0 1 30 30v66a54 54 0 0 0 0 108v66a30 30 0 0 1-30 30h-840a30 30 0 0 1-30-30v-66a54 54 0 0 0 0-108v-66a30 30 0 0 1 30-30z', C.gold) + say(0, 46, 'Ticketdude', 146, C.red, { font: 'fell', anchor: 'middle' }), logo, (1 - logo) * -8);
  return s;
}
/* 2. Buying */
function buy(t) {
  const typed = (text, a) => text.slice(0, Math.round(text.length * seg(t, a, a + 0.8))), paid = seg(t, 18.1, 18.5), up = out(seg(t, 13.1, 13.9)), leave = io(seg(t, 18.7, 19.7));
  const row = (y, label, value, ok) => say(-196, y, label, 30, C.brown, { weight: 500 }) + box(-196, y + 14, 392, 66, '#fff', 12, `stroke="${C.tan}" stroke-width="4"`) + say(-176, y + 60, value, 36, C.ink) + tick(160, y + 47, 21, ok);
  let s = box(0, 0, W, H, C.navy) + box(0, 985, W, 100, C.blue);
  s += g(430, 985, who(1, { left: 14, right: -46, bendR: -92, held: g(0, 0, box(-22, -36, 44, 72, C.ink, 8) + box(-17, -29, 34, 58, C.gold, 3), 1, 138) }), 2.05);
  s += g(1080, 625 + (1 - up) * 900, phone(480, 780, say(-196, -262, 'Get a ticket', 48, C.ink) + row(-190, 'Name', typed('Asha', 14.1), seg(t, 15, 15.3)) + row(-54, 'IEEE member number', typed('9 4 1 0 2 7', 15.1), seg(t, 16.2, 16.6)) + g(0, 100, box(-196, -14, 392, 66, C.gold, 12) + say(0, 32, 'Member price', 36, C.ink, { anchor: 'middle' }), pop(seg(t, 16.5, 16.9)))
    + g(0, 250, box(-196, -52, 392, 104, paid ? C.leaf : C.bright, 18) + say(0, 16, paid ? 'Paid' : 'Pay by card', 46, '#fff', { anchor: 'middle' }), 1 - 0.07 * Math.sin(seg(t, 17.8, 18.2) * Math.PI))));
  s += g(mix(1080, 1570, leave), 640 - Math.sin(leave * Math.PI) * 120, pass(), 0.98 * pop(seg(t, 18.6, 19.3)), mix(-14, 5, leave) + Math.sin(t * 2) * 1.500);
  return s;
}
/* 3. The door */
function door(t) {
  const start = 21.8, each = 0.7, n = (t - start) / each, done = clamp(Math.floor(n), 0, 11), beat = n - Math.floor(n), run = n > 0 && n < 11.5;
  let s = box(0, 0, W, H, C.cream) + box(0, 985, W, 100, C.tan) + box(1380, 330, 460, 655, C.dark, 10) + box(1412, 362, 396, 623, C.gold) + g(1610, 300, box(-190, -46, 380, 92, C.bright, 10) + say(0, 19, 'Main hall', 54, C.paper, { anchor: 'middle' }));
  const pace = clamp(done + io(seg(beat, 0.42, 1)), 0, 11), moving = run && n < 11 && beat > 0.42;
  for (let i = 13; i >= -1; i--) { const x = 1000 - (i - pace) * 300; if (x < -120 || x > 1660) continue; const past = x > 1010, o = 1 - seg(x, 1540, 1640); s += g(x, 985, who(i + 2, { walk: moving ? t * 9 + i : null, right: past ? -14 : -50, bendR: past ? 0 : -76, held: past ? '' : g(0, 0, box(-21, -34, 42, 68, C.ink, 8) + box(-16, -28, 32, 56, C.paper, 3) + qr(-12, -12, 24, C.ink, i + 9), 1, 126) }), 1.24, 0, o); }
  // The desk stands in front, with a scanner on it.
  s += box(1130, 800, 250, 185, C.red, 10) + box(1112, 782, 286, 30, C.ink, 8) + say(1255, 912, 'Check-in', 48, C.paper, { anchor: 'middle' }) + g(1318, 782, box(-14, -46, 28, 46, C.ink, 6) + box(-52, -82, 92, 50, C.ink, 14) + box(-58, -75, 12, 36, C.gold, 4));
  if (run) s += shape('M1258 725l-72-46v92z', C.gold, `opacity="${n < 11 ? 0.75 * Math.sin(Math.min(1, beat / 0.42) * Math.PI) : 0}"`);
  if (n > 0) s += tick(1000, 540 - 20 * out(beat), 54, n < 11.2 ? Math.min(1, Math.max(0, beat - 0.14) * 5) * (1 - seg(beat, 0.8, 1)) : 1);
  const p = pop(seg(t, 21.2, 21.8));
  s += g(330, 420, box(-220, -170, 440, 300, C.navy, 26) + say(0, -96, 'Checked in', 46, C.gold, { anchor: 'middle' }) + g(0, 40, say(0, 0, String(373 + done), 170, C.paper, { anchor: 'middle', weight: 700 }), 1 + (run ? 0.07 * (1 - out(Math.min(1, beat * 2.500))) : 0)) + say(0, 98, 'of 460 registered', 38, C.tan, { anchor: 'middle', weight: 500 }), p);
  return s;
}
/* 4. A change of room */
function change(t) {
  let s = box(0, 0, W, H, C.green) + box(0, 1000, W, 100, C.leaf);
  const sent = seg(t, 32.2, 33);
  for (let i = 0; i < 6; i++) { const x = 760 + i * 200, hit = 32.7 + i * 0.13, on = seg(t, hit, hit + 0.3), away = io(seg(t, 35.4, 37.2)) * 1500; s += g(x + away, 1000, who(i, { walk: away > 0 ? t * 9 + i : null, left: 14, right: -44, bendR: -92, held: g(0, 0, box(-24, -40, 48, 80, C.ink, 8) + box(-18, -32, 36, 64, on ? C.gold : C.paper, 3), 1, 136) }), 1.12) + g(x + 40 + away, 600 - (i % 2) * 34, shape('M-74-66h148a18 18 0 0 1 18 18v66a18 18 0 0 1-18 18h-50l-24 30-24-30h-50a18 18 0 0 1-18-18v-66a18 18 0 0 1 18-18z', C.paper) + say(0, 2, 'Hall B', 44, C.bright, { anchor: 'middle' }), pop(on)); }
  s += g(330, 1000, person({ shirt: C.bright, legs: C.navy, cap: C.gold, left: 12, right: -76, bendR: -40, held: '' }), 1.9);
  s += g(330, 330, box(-220, -84, 440, 150, C.navy, 22) + say(0, -20, 'Room change', 44, C.gold, { anchor: 'middle' }) + say(0, 38, sent ? 'Sent to everyone' : 'Hall A to Hall B', 40, C.paper, { anchor: 'middle', weight: 520 }), pop(seg(t, 31.2, 31.8)));
  for (let k = 0; k < 3; k++) { const p = seg(t, 32.1 + k * 0.22, 33.1 + k * 0.22); if (p > 0 && p < 1) s += `<path d="M${520 + p * 900} ${430}a${60 + p * 420} ${60 + p * 420} 0 0 1 0 ${340}" fill="none" stroke="${C.gold}" stroke-width="12" stroke-linecap="round" opacity="${(1 - p) * 0.8}"/>`; }
  return s;
}
/* 5. Certificates */
const names = ['Asha', 'Daniel', 'Mei', 'Omar', 'Priya', 'Lucas'];
const certificate = (name) => box(-190, -132, 380, 264, C.paper, 8) + box(-174, -116, 348, 232, 'none', 4, `stroke="${C.gold}" stroke-width="6"`) + say(0, -58, 'Certificate', 40, C.red, { font: 'fell', anchor: 'middle' }) + say(0, 16, name, 62, C.ink, { font: 'fell', anchor: 'middle' }) + box(-110, 42, 220, 9, C.tan, 4) + dot(112, 76, 26, C.bright) + shape('M98 92l-8 40 22-14 22 14-8-40z', C.bright);
function certs(t) {
  let s = box(0, 0, W, H, C.tan) + box(0, 1000, W, 100, C.kraft);
  for (let i = 0; i < 6; i++) {
    const x = 330 + i * 255, a = 38.7 + i * 0.32, p = io(seg(t, a, a + 0.9)), got = seg(t, a + 0.8, a + 1.1);
    s += g(x, 1000, who(i, { left: mix(14, 146, got), right: mix(-14, -146, got) }), 1.05);
    if (p > 0) s += g(mix(960, x, p), mix(260, 590 + Math.sin(t * 3 + i) * 5, p) - Math.sin(p * Math.PI) * 60, certificate(names[i]), mix(0.2, 0.62, p), mix(-30, (i % 2 ? 3 : -3), p));
  }
  s += g(960, 285, box(-250, -44, 500, 88, C.ink, 22) + box(-206, 6, 412, 14, C.gold, 7), pop(seg(t, 37.8, 38.4)));
  return s;
}
/* 6. What it adds up to */
function sums(t) {
  const all = [['100,000+', 'tickets sold'], ['75,000+', 'people checked in'], ['40+', 'organizers']]; let s = box(0, 0, W, H, C.gold);
  all.forEach(([big, small], i) => { const p = out(seg(t, 44.1 + i * 0.35, 44.8 + i * 0.35)); s += g(110, 390 + i * 250 + (1 - p) * 60, say(0, 0, big, 190, C.red, { weight: 700, space: -0.04 }) + say(1010, 0, small, 74, C.ink), 1, 0, p); });
  return s;
}
function ending(t) {
  const o = (a) => out(seg(t, a, a + 0.5));
  return box(0, 0, W, H, C.red) + g(1450, 560 + Math.sin(t * 2) * 8, pass('You', 19), 1.32 * pop(seg(t, 49.4, 50)), 7) + say(110, 480, 'Ticketdude', 190, C.paper, { font: 'fell', o: o(49.2) }) + say(114, 610, 'One place for the whole event.', 58, C.gold, { o: o(49.7) }) + say(114, 730, 'ticketdude.app', 50, C.paper, { weight: 500, o: o(50.1) });
}
export const caps = [
  [0.4, 3.9, 'Running a conference is a lot of work.'], [4.1, 8.8, 'Everything lives somewhere else.'], [10.3, 12.8, 'Ticketdude keeps it together.', C.paper],
  [13.1, 20.4, 'Someone buys a ticket, and gets a code.', C.paper], [20.8, 29.9, 'On the day, staff scan it at the door.'], [30.5, 36.9, 'If plans change, everyone hears about it.', C.paper],
  [37.4, 43.3, 'Afterward, everyone who came gets a certificate.'], [43.8, 48.8, 'So far:'],
];
const scenes = [[0, mess], [12.7, buy], [20.3, door], [30, change], [36.9, certs], [43.3, sums], [48.7, ending]];
export function draw(t) {
  let s = '';
  scenes.forEach(([at, f], i) => { const next = scenes[i + 1]?.[0] ?? Infinity; if (t >= at && t < next + 0.75) s += wipe(`w${i}`, i ? io(seg(t, at, at + 0.7)) : 1, f(t)); });
  return s + caption(t, caps);
}
