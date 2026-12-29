/* The thinking behind "Catch one": where to aim, which cut to keep, and what to call the animal. No page or model code in here, so it can be tested on its own. */
export const NAME = 384, CUT = 512, GRID = 128;
export type Spot = { x: number; y: number; on: boolean };
export type Names = { count: number; labels: [string, string, ...number[]][] };
type Grid = { w: number; h: number; v: Float32Array };

/** Turns canvas pixels into what both models expect. */
export function pixels(rgba: Uint8ClampedArray, z: number) {
  const n = z * z, out = new Float32Array(3 * n), mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) if (rgba[i * 4 + 3]) out[c * n + i] = (rgba[i * 4 + c] / 255 - mean[c]) / std[c];
  return out;
}

/** Shrinks a photo the careful way, weighing every pixel. The browser's own shrinking loses thin legs. Lands in the middle of a z by z square, or in its corner. */
export function shrink(src: { data: Uint8ClampedArray; width: number; height: number }, x: number, y: number, w: number, h: number, z: number, middle: boolean) {
  const k = z / Math.max(w, h), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), out = new Uint8ClampedArray(z * z * 4), half = new Float32Array(W * h * 3), ox = middle ? (z - W) >> 1 : 0, oy = middle ? (z - H) >> 1 : 0;
  const weigh = (from: number, to: number) => Array.from({ length: to }, (_, i) => {
    const s = from / to, r = Math.max(1, s), c = (i + 0.5) * s - 0.5, a = Math.max(0, Math.ceil(c - r)), b = Math.min(from - 1, Math.floor(c + r)), v: number[] = [];
    let sum = 0; for (let j = a; j <= b; j++) { const q = 1 - Math.abs(j - c) / r; v.push(q); sum += q; }
    return { a, v: v.map((q) => q / sum) };
  });
  const across = weigh(w, W), down = weigh(h, H);
  for (let j = 0; j < h; j++) for (let i = 0; i < W; i++) { const { a, v } = across[i]; for (let c = 0; c < 3; c++) { let s = 0; for (let n = 0; n < v.length; n++) s += v[n] * src.data[((j + y) * src.width + x + a + n) * 4 + c]; half[(j * W + i) * 3 + c] = s; } }
  for (let j = 0; j < H; j++) { const { a, v } = down[j]; for (let i = 0; i < W; i++) { const o = ((j + oy) * z + i + ox) * 4; for (let c = 0; c < 3; c++) { let s = 0; for (let n = 0; n < v.length; n++) s += v[n] * half[((a + n) * W + i) * 3 + c]; out[o + c] = s; } out[o + 3] = 255; } }
  return out;
}

/** The namer's warmth map, stretched over the photo. The photo sits in the middle of a square when it's named, and in the corner when it's cut. */
export function warm(heat: Float32Array, w: number, h: number): Grid {
  const n = Math.round(Math.sqrt(heat.length)), v = new Float32Array(w * h), side = Math.max(w, h), ox = (side - w) / 2, oy = (side - h) / 2;
  const k = (t: number) => { t = Math.abs(t); const a = -0.75; return t <= 1 ? (a + 2) * t ** 3 - (a + 3) * t * t + 1 : t < 2 ? a * t ** 3 - 5 * a * t * t + 8 * a * t - 4 * a : 0; };
  const at = (i: number) => Math.min(n - 1, Math.max(0, i));
  let lo = Infinity, hi = -Infinity;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = ((x + ox + 0.5) / side) * n - 0.5, t = ((y + oy + 0.5) / side) * n - 0.5, i = Math.floor(u), j = Math.floor(t);
    let s = 0;
    for (let b = -1; b < 3; b++) for (let a = -1; a < 3; a++) s += heat[at(j + b) * n + at(i + a)] * k(u - i - a) * k(t - j - b);
    v[y * w + x] = s; lo = Math.min(lo, s); hi = Math.max(hi, s);
  }
  for (let i = 0; i < v.length; i++) v[i] = (v[i] - lo) / (hi - lo || 1);
  return { w, h, v };
}

/** Aim at the warmest point, and at the middle of the warm patch around it. */
export function aim({ w, h, v }: Grid): Spot[] {
  const top = v.indexOf(v.reduce((a, b) => Math.max(a, b))), x = top % w, y = (top / w) | 0;
  let sx = 0, sy = 0, s = 0;
  for (let i = 0; i < v.length; i++) {
    const a = i % w, b = (i / w) | 0;
    if (v[i] > 0.6 && Math.hypot(a - x, b - y) < 0.35 * Math.max(w, h)) { sx += a * v[i]; sy += b * v[i]; s += v[i]; }
  }
  return [{ x: x + 0.5, y: y + 0.5, on: true }, { x: sx / s + 0.5, y: sy / s + 0.5, on: true }];
}

/** The cutter offers three cuts. Keep the most complete one that's still clearly the animal. */
export function choose(cuts: Float32Array[], scores: ArrayLike<number>, heat: Grid) {
  const { w, h, v } = heat;
  let all = 0, hot = 0;
  for (const x of v) { all += x; if (x > 0.45) hot++; }
  const marks = cuts.map((m, k) => {
    let size = 0, inside = 0, kept = 0, edge = 0;
    for (let i = 0; i < m.length; i++) if (m[i] > 0) { size++; inside += v[i]; if (v[i] > 0.45) kept++; }
    for (let x = 0; x < w; x++) edge += +(m[x] > 0) + +(m[(h - 1) * w + x] > 0);
    for (let y = 0; y < h; y++) edge += +(m[y * w] > 0) + +(m[y * w + w - 1] > 0);
    const area = size / m.length, lift = size && size < m.length ? inside / size / ((all - inside) / (m.length - size)) : 0;
    return scores[k] + (area < 0.6 ? 0.22 * Math.log2(Math.max(area, 1e-4)) : 0) - (edge / (2 * (w + h)) > 0.45 || area > 0.8 ? 3 : 0) - (lift < 1.5 ? 1.5 : 0) - (kept < 0.12 * hot ? 1 : 0);
  });
  return cuts[marks.indexOf(Math.max(...marks))];
}

/** After someone taps, keep the cut that does what the tap asked and otherwise changes least. */
export function follow(cuts: Float32Array[], scores: ArrayLike<number>, spots: Spot[], w: number, before?: Float32Array) {
  const marks = cuts.map((m, k) => {
    let both = 0, either = 0;
    if (before) for (let i = 0; i < m.length; i++) { const a = m[i] > 0, b = before[i] > 0; both += +(a && b); either += +(a || b); }
    const obeyed = spots.filter((s) => m[Math.floor(s.y) * w + Math.floor(s.x)] > 0 === s.on).length / spots.length;
    return scores[k] + 2 * obeyed + (either ? both / either : 0);
  });
  return cuts[marks.indexOf(Math.max(...marks))];
}

/** Thin legs often land a hair under zero, so the line is drawn there. */
export const EDGE = -0.12;
/** Drops stray specks and fills pinholes. */
export function tidy(cut: Float32Array, w: number, spots: Spot[]) {
  const m = cut.slice(), seen = new Int32Array(m.length), parts: { on: boolean; cells: number[]; rim: boolean }[] = [];
  for (let s = 0; s < m.length; s++) {
    if (seen[s]) continue;
    const on = m[s] > EDGE, cells = [s]; let rim = false; seen[s] = parts.length + 1;
    for (let q = 0; q < cells.length; q++) {
      const i = cells[q], x = i % w;
      rim ||= x === 0 || x === w - 1 || i < w || i >= m.length - w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < m.length && !seen[j] && m[j] > EDGE === on) { seen[j] = parts.length + 1; cells.push(j); }
    }
    parts.push({ on, cells, rim });
  }
  const big = Math.max(0, ...parts.filter((p) => p.on).map((p) => p.cells.length)), held = new Set(spots.filter((s) => s.on).map((s) => seen[Math.floor(s.y) * w + Math.floor(s.x)] - 1));
  parts.forEach((p, k) => {
    if (p.on && p.cells.length < 0.12 * big && !held.has(k)) for (const i of p.cells) m[i] = -4;
    if (!p.on && !p.rim && p.cells.length < 0.02 * big) for (const i of p.cells) m[i] = 4;
  });
  // Anything that isn't touching the animal goes fully clear, so faint leftovers don't turn into rings around the sticker.
  const off = m.map((v, i) => { for (let y = -w; y <= w; y += w) for (let x = -1; x < 2; x++) if (m[i + y + x] > EDGE) return v; return Math.min(v, -1); });
  return off;
}

export type Named = { name: string; kind: string; sure: number; next: string[] };
/** Gives the most specific name that's more likely than not. Unsure which fox? Then it just says fox. */
export function call(logits: Float32Array, { labels }: Names): Named {
  const top = logits.reduce((a, b) => Math.max(a, b)), p = Float32Array.from(logits, (x) => Math.exp(1.4 * (x - top))), sum = p.reduce((a, b) => a + b);
  const all = labels.map(([name, kind, ...members]) => ({ name, kind, size: members.length, sure: members.reduce((s, i) => s + p[i], 0) / sum }));
  const best = all.filter((l) => l.sure >= 0.5).sort((a, b) => a.size - b.size || b.sure - a.sure)[0];
  const next = all.filter((l) => l.size < 3 && l !== best && l.sure > 0.04).sort((a, b) => b.sure - a.sure).slice(0, 2).map((l) => l.name);
  return best ? { name: best.name, kind: best.kind, sure: best.sure, next } : { name: 'some kind of animal', kind: 'animal', sure: 0, next };
}
