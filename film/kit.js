// Cut paper, pens and pinned puppets. Every film is drawn at twelve pictures a second, like a stop-motion one.
export const W = 1600, H = 900;
export const C = { cream: '#efe0bd', paper: '#f8eed6', white: '#fffaf0', ink: '#2c1712', red: '#7c1219', bright: '#b9302a', gold: '#eab53c', mustard: '#c98a2b', navy: '#1f2a4f', blue: '#38508a', sky: '#8fb0bd', green: '#2a4d36', leaf: '#4c8157', mint: '#a9c4a0', tan: '#cfb27e', kraft: '#b98a58', brown: '#855131', dark: '#4a2c1d', pink: '#dc9c8c', grey: '#8d8a85' };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (t, a, b) => clamp((t - a) / (b - a)), mix = (a, b, p) => a + (b - a) * p;
export const io = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2), out = (p) => 1 - (1 - p) ** 3, back = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2);
export const keys = (t, stops, ease = io) => { if (t <= stops[0][0]) return stops[0].slice(1); for (let i = 1; i < stops.length; i++) if (t < stops[i][0]) { const a = stops[i - 1], b = stops[i], p = ease((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, k) => mix(v, b[k + 1], p)); } return stops.at(-1).slice(1); };
export const random = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; };
export let c, frame = 0;
export const begin = (ctx, n) => { c = ctx; frame = n; };
/** A steady little wobble for things a hand has just moved. */
export const nudge = (seed, size = 1) => (random(hash(`${seed}/${frame}`))() - 0.5) * 2 * size;

export function at(x, y, fn, { s = 1, r = 0, sx = 1, o = 1, live = '' } = {}) {
  if (o <= 0 || s === 0) return;
  c.save(); c.globalAlpha *= o; c.translate(x + (live ? nudge(live, 0.9) : 0), y + (live ? nudge(`${live}y`, 0.9) : 0)); c.rotate(((r + (live ? nudge(`${live}r`, 0.35) : 0)) * Math.PI) / 180); c.scale(s * sx, s); fn(); c.restore();
}
/* Paper. Each color is its own sheet, with fibers and flecks in it. */
const sheets = {};
function sheet(color) {
  if (sheets[color]) return sheets[color];
  const n = 420, el = document.createElement('canvas'), x = el.getContext('2d', { willReadFrequently: true }), rnd = random(hash(color)); el.width = el.height = n; x.fillStyle = color; x.fillRect(0, 0, n, n);
  const cloud = document.createElement('canvas'); cloud.width = cloud.height = 21; const y = cloud.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < 441; i++) { const v = rnd() > 0.5 ? 255 : 0; y.fillStyle = `rgba(${v},${v},${v},${rnd() * 0.075})`; y.fillRect(i % 21, Math.floor(i / 21), 1, 1); }
  x.filter = 'blur(14px)'; x.imageSmoothingQuality = 'high'; x.drawImage(cloud, -30, -30, n + 60, n + 60); x.filter = 'none';
  const d = x.getImageData(0, 0, n, n); for (let i = 0; i < d.data.length; i += 4) { const v = (rnd() + rnd() - 1) * 15; d.data[i] += v; d.data[i + 1] += v; d.data[i + 2] += v; } x.putImageData(d, 0, 0);
  for (let i = 0; i < 90; i++) { const v = rnd() > 0.45 ? 255 : 30; x.strokeStyle = `rgba(${v},${v},${v},${0.05 + rnd() * 0.12})`; x.lineWidth = 0.6 + rnd() * 0.7; x.beginPath(); const a = rnd() * n, b = rnd() * n; x.moveTo(a, b); x.quadraticCurveTo(a + rnd() * 24 - 12, b + rnd() * 24 - 12, a + rnd() * 34 - 17, b + rnd() * 34 - 17); x.stroke(); }
  return (sheets[color] = el);
}
/* Shapes are walked point by point, then pushed about a little, the way scissors do. */
const cuts = new Map(), ruler = typeof document === 'undefined' ? null : document.createElementNS('http://www.w3.org/2000/svg', 'path');
function points(d, step) {
  if (Array.isArray(d)) { const o = []; d.forEach((p, i) => { const q = d[(i + 1) % d.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / (step * 5))); for (let k = 0; k < n; k++) o.push([mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]); }); return o; }
  ruler.setAttribute('d', d); const long = ruler.getTotalLength(), n = Math.max(6, Math.round(long / step)); return Array.from({ length: n }, (_, i) => { const p = ruler.getPointAtLength((i / n) * long); return [p.x, p.y]; });
}
const trim = (d, seed, rough, step) => { const k = `${d}|${seed}|${rough}|${step}`; if (!cuts.has(k)) { const rnd = random(hash(k)); cuts.set(k, points(d, step).map(([x, y]) => [x + (rnd() - 0.5) * rough * 2, y + (rnd() - 0.5) * rough * 2])); } return cuts.get(k); };
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const oval = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0z`;
export function cut(d, color, { seed = 0, up = 1, rough = 1.3, step = 9 } = {}) {
  const p = trim(d, seed, rough, step), m = c.getTransform(), z = Math.hypot(m.a, m.b);
  // Clipping to the shape's own surroundings keeps each shadow cheap.
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), m0 = 34 * Math.max(1, up), l = Math.min(...xs) - m0, u = Math.min(...ys) - m0;
  c.save(); c.beginPath(); c.rect(l, u, Math.max(...xs) + m0 - l, Math.max(...ys) + m0 - u); c.clip();
  c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  if (up) { c.save(); c.fillStyle = color; c.shadowColor = 'rgba(38,16,8,0.42)'; c.shadowBlur = 9 * up * z; c.shadowOffsetX = 2.5 * up * z; c.shadowOffsetY = 5 * up * z; c.fill(); c.restore(); }
  const fill = c.createPattern(sheet(color), 'repeat'), rnd = random(hash(`${d}${seed}`)); fill.setTransform(new DOMMatrix().translate(rnd() * 400, rnd() * 400).rotate(rnd() * 360)); c.fillStyle = fill; c.fill();
  c.lineWidth = 1.3; c.strokeStyle = 'rgba(255,250,235,0.28)'; c.stroke(); c.restore();
}
/** A pen line. It's redrawn every few pictures, so it never sits quite still. `p` draws part of it. */
export function pen(d, color = C.ink, w = 5, how = {}) {
  const parts = d.match(/M[^M]+/g); if (parts.length > 1) return parts.forEach((part, i) => pen(part, color, w, { ...how, p: clamp((how.p ?? 1) * parts.length - i) }));
  const { p = 1, seed = 0, rough = 0.9, dash = 0, step = 7 } = how;
  if (p <= 0) return; const all = trim(d, `${seed}~${Math.floor(frame / 3) % 3}`, rough, step), shut = /z$/i.test(d) && p >= 1, n = Math.max(2, Math.ceil(all.length * p)) + (shut ? 1 : 0), rnd = random(hash(`${d}${seed}`));
  c.save(); c.strokeStyle = color; c.lineCap = c.lineJoin = 'round';
  for (let i = 1; i < n; i++) { c.lineWidth = w * (0.78 + rnd() * 0.4); if (dash && Math.floor(i / dash) % 2) continue; c.beginPath(); c.moveTo(...all[i - 1]); c.lineTo(...all[i % all.length]); c.stroke(); }
  c.restore();
}
export const HAND = '"Nanum Pen Script"', FELL = '"IM Fell Double Pica"';
export function write(text, x, y, size, { color = C.ink, font = HAND, align = 'left', r = 0, o = 1, p = 1 } = {}) { at(x, y, () => { c.font = `${size}px ${font}`; c.textAlign = align; c.fillStyle = color; if (p < 1) { c.textAlign = 'left'; c.fillText(text.slice(0, Math.round(text.length * p)), align === 'center' ? -c.measureText(text).width / 2 : 0, 0); } else c.fillText(text, 0, 0); }, { r, o }); }
/** What the film says: a printed strip of paper, slapped down by hand. [from, to, text, x, y, tilt, paper, ink] */
export function strips(t, list, size = 66) {
  list.forEach(([a, b, text, x, y, r = -1, paper = C.paper, ink = C.ink], i) => { if (t < a || t >= b) return;
    const p = seg(t, a, a + 0.25), q = seg(t, b - 0.17, b); c.font = `${size}px ${FELL}`; const w = c.measureText(text).width;
    at(x + (1 - p) * 26, y - (1 - p) * 34 - q * 160, () => { cut([[-30, -size * 0.92], [w + 26, -size * 0.96], [w + 32, size * 0.4], [-26, size * 0.43]], paper, { seed: `s${i}`, up: 1.3 + (1 - p) * 3, rough: 2 }); write(text, 0, 0, size, { font: FELL, color: ink }); }, { r: r + (1 - p) * 3, s: 1 + (1 - p) * 0.1, o: 1 - q * 0.4 }); });
}
/** Draws on a sheet of its own, to be used later. */
export function apart(x, y, w, h, k, fn) { const el = document.createElement('canvas'), was = c; el.width = w * k; el.height = h * k; c = el.getContext('2d', { willReadFrequently: true }); c.scale(k, k); c.translate(-x, -y); fn(); c = was; return el; }
/** Something that never moves is drawn once and kept. */
const kept = {};
export function keep(key, x, y, w, h, k, fn) { kept[key] ??= apart(x, y, w, h, k, fn); c.imageSmoothingQuality = 'high'; c.drawImage(kept[key], x, y, w, h); }
export function floor(color, seed = 0) { keep(`${color}${seed}`, -200, -200, W + 400, H + 400, 1, () => cut(rect(-900, -700, W + 1800, H + 1400), color, { up: 0, seed, rough: 0 })); }
export function camera(x, y, z, fn, r = 0) { c.save(); c.translate(W / 2, H / 2); c.rotate((r * Math.PI) / 180); c.scale(z, z); c.translate(-x, -y); fn(); c.restore(); }
/** One lamp, up and to the left. It isn't perfectly steady either. */
export function lamp() { const g = c.createRadialGradient(W * 0.4, H * 0.3, 200, W * 0.48, H * 0.48, 1060); g.addColorStop(0, 'rgba(255,236,190,0.10)'); g.addColorStop(0.5, 'rgba(60,25,10,0.02)'); g.addColorStop(1, 'rgba(40,15,8,0.46)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = `rgba(255,244,214,${0.012 + 0.018 * random(Math.floor(frame / 2) * 91)()})`; c.fillRect(0, 0, W, H); }
export const tape = (x, y, r = 0, w = 120) => at(x, y, () => { c.globalAlpha *= 0.72; cut(rect(-w / 2, -19, w, 38), '#e9d9a6', { up: 0.25, seed: x, rough: 2 }); }, { r });
export const pin = (x, y, r = 6.5) => { cut(oval(x, y, r), C.mustard, { up: 0.35, step: 5, rough: 0.4 }); c.fillStyle = 'rgba(255,246,200,0.75)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.35, r * 0.28, 0, 7); c.fill(); };

/* Puppets. Feet at 0,0, facing right. Arms and legs are [from the body, at the joint] in degrees: 0 hangs down, 90 points ahead. */
const limb = (x, y, a, b, l1, l2, w, one, two, end, name) => at(x, y, () => {
  at(0, l1, () => { cut(`M${-w * 0.42} -8Q0 -18 ${w * 0.42} -8L${w * 0.34} ${l2}Q0 ${l2 + 9} ${-w * 0.34} ${l2}z`, two, { seed: name }); at(0, l2, end); }, { r: -b });
  cut(`M${-w * 0.5} -4Q0 -22 ${w * 0.5} -4L${w * 0.45} ${l1 + 6}Q0 ${l1 + 18} ${-w * 0.45} ${l1 + 6}z`, one, { seed: `${name}u` }); pin(0, l1 - 1, 4.5);
}, { r: -a });
const mouths = { smile: 'M12 26Q27 40 42 24', grin: 'M10 22Q28 48 45 20Q28 30 10 22z', flat: 'M14 30L42 28', sad: 'M14 36Q28 22 42 33', oh: oval(30, 31, 7, 9), wave: 'M10 30Q18 22 25 30T41 29', smirk: 'M16 31Q32 34 43 22' };
export function puppet(x, y, look, pose = {}) {
  const { skin = '#c08a5e', top = C.bright, bottom = C.navy, shoe = C.ink, wide = 1, tall = 1, belly = 0, sleeve = top, hair, nose = 1, beard, glasses, extra, name = 'p', skirt } = look;
  const { s = 1, flip = 1, walk = null, lean = 0, tip = 0, near = [6, 8], far = [-6, 8], legs = [[4, 0], [-5, 0]], brow = 0, mouth = 'smile', eye = 0.6, eyeY = 0, blink = false, hold, holdFar, drop = 0, still = false } = pose;
  const w = walk === null ? 0 : Math.sin(walk), v = walk === null ? 0 : Math.cos(walk), [l1, l2] = walk === null ? legs : [[w * 27, -Math.max(0, v) * 38 - 3], [-w * 27, -Math.max(0, -v) * 38 - 3]];
  const nearA = walk !== null && !pose.near ? [-w * 24, 16] : near, farA = walk !== null && !pose.far ? [w * 24, 16] : far, leg = 74 * tall, hip = -(leg * 2 + 14) + drop + Math.abs(w) * 7, body = 150 * (0.75 + tall * 0.25), foot = () => cut('M-14 -6L10 -8Q34 -2 33 9L-15 10z', shoe, { seed: name });
  at(x, y, () => at(0, hip, () => {
    const arm = (a, held, n) => limb(n ? -2 : 6, -body + 24, a[0], a[1], 64, 58, 30, sleeve, look.long === false ? skin : sleeve, () => { held?.(0); cut(oval(0, 9, 13, 14), skin, { seed: name + n, step: 6 }); held?.(1); }, name + n);
    arm(farA, holdFar, 1);
    limb(-13 * wide, -6, l2[0], l2[1], leg, leg - 8, 36, bottom, bottom, foot, `${name}f`); limb(13 * wide, -6, l1[0], l1[1], leg, leg - 8, 36, bottom, bottom, foot, `${name}n`);
    const b = 38 * wide, g = belly * 34; if (skirt) cut(`M${-b} -34L${b} -34L${b + 26} 66L${-b - 26} 62z`, skirt, { seed: name });
    cut(`M${-b * 0.8} ${-body}Q0 ${-body - 16} ${b * 0.8} ${-body}Q${b + 8 + g} ${-body * 0.55} ${b + 4 + g * 0.8} -4Q0 14 ${-b - 5} -2Q${-b - 9} ${-body * 0.5} ${-b * 0.8} ${-body}z`, top, { seed: name, up: 1.2 }); look.chest?.(body, b, g);
    at(2, -body - 4, () => {
      cut('M-13 -14L15 -14L17 14L-15 14z', skin, { up: 0.4, seed: name });
      hair?.(0); cut('M-36 -48Q-36 -96 6 -97Q47 -96 47 -52Q49 -8 12 -4Q-34 -4 -36 -48z', skin, { seed: name, up: 1 });
      at(4, -52, () => { const px = 14 + eye * 5, col = C.ink;
        if (blink) { pen('M5 -2Q11 2 17 -1', col, 3.5, { seed: 1 }); pen('M27 -2Q33 2 39 -1', col, 3.5, { seed: 2 }); } else { c.fillStyle = C.white; for (const e of [11, 32]) { c.beginPath(); c.ellipse(e, -2, 9.5, 11, 0, 0, 7); c.fill(); } c.fillStyle = col; for (const e of [-3, 18]) { c.beginPath(); c.arc(e + px, -2 + eyeY * 5, 4.8, 0, 7); c.fill(); } }
        pen(`M2 ${-19 - brow * 7}L18 ${-19 + brow * 5}`, look.brows ?? C.ink, 4.5, { seed: 3 }); pen(`M26 ${-19 + brow * 5}L42 ${-19 - brow * 7}`, look.brows ?? C.ink, 4.5, { seed: 4 });
        pen(mouths[mouth], C.ink, 4, { seed: 5, step: 5, rough: 0.6 });
        if (glasses) { pen(oval(10, -2, 13, 14), glasses, 3.5, { seed: 6, step: 6 }); pen(oval(35, -2, 13, 14), glasses, 3.5, { seed: 7, step: 6 }); }
        cut(`M19 0Q${27 + nose * 14} 9 ${24 + nose * 10} 18Q24 21 17 15z`, look.snout ?? skin, { up: 0.6, step: 5, rough: 0.5, seed: name }); beard?.(); });
      hair?.(1); extra?.();
    }, { r: tip });
    arm(nearA, hold, 0); pin(6, -body + 24); pin(13 * wide, -7, 5);
  }, { r: lean }), { s, sx: flip, live: still ? '' : name });
}
/* Things that turn up in more than one film. */
export function qr(x, y, size, seed = 3) { const n = 15, k = size / n, rnd = random(seed), eye = (a, b) => [[0, 0], [n - 5, 0], [0, n - 5]].some(([p, q]) => a >= p && a < p + 5 && b >= q && b < q + 5); c.fillStyle = C.ink; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const v = rnd() > 0.48; if (!eye(a, b) && v) c.fillRect(x + a * k, y + b * k, k + 0.4, k + 0.4); } for (const [p, q] of [[0, 0], [n - 5, 0], [0, n - 5]]) { c.lineWidth = k * 0.95; c.strokeStyle = C.ink; c.strokeRect(x + (p + 0.6) * k, y + (q + 0.6) * k, k * 3.8, k * 3.8); c.fillRect(x + (p + 1.7) * k, y + (q + 1.7) * k, k * 1.6, k * 1.6); } }
export function clock(x, y, r, hours, live = 'clock') { at(x, y, () => { cut(oval(0, 0, r), C.dark, { up: 1.4 }); cut(oval(0, 0, r * 0.86), C.paper, { up: 0.3 }); for (let i = 0; i < 12; i++) at(0, 0, () => pen(`M0 ${-r * 0.76}L0 ${-r * (i % 3 ? 0.68 : 0.6)}`, C.ink, r * 0.045, { seed: i, step: 4 }), { r: i * 30 }); at(0, 0, () => cut(rect(-r * 0.05, -r * 0.45, r * 0.1, r * 0.52), C.ink, { up: 0.5 }), { r: hours * 30 }); at(0, 0, () => cut(rect(-r * 0.035, -r * 0.68, r * 0.07, r * 0.78), C.bright, { up: 0.7 }), { r: (hours % 1) * 360 }); pin(0, 0, r * 0.08); }, { live }); }
