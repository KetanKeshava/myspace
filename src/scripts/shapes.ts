/**
 * Every figure on the site is the same set of blocks in a different arrangement.
 * A shape writes, for each block: position (3), size (3) and a color slot.
 */
export const BASE = 0, ACCENT = 1, DIM = 2;

export interface Shape {
  pos: Float32Array; size: Float32Array; color: Uint8Array;
  /** Resting rotation of the whole figure. */
  rx: number; ry: number;
}

type Put = (x: number, y: number, z: number, sx: number, sy: number, sz: number, c?: number) => void;

function make(n: number, rx: number, ry: number, fill: (put: Put) => void): Shape {
  const pos = new Float32Array(n * 3), size = new Float32Array(n * 3), color = new Uint8Array(n);
  let i = 0;
  fill((x, y, z, sx, sy, sz, c = BASE) => {
    if (i >= n) return;
    pos.set([x, y, z], i * 3); size.set([sx, sy, sz], i * 3); color[i] = c; i++;
  });
  // Blocks a figure doesn't need hide inside one that it does.
  const used = Math.max(i, 1);
  for (let k = i; k < n; k++) {
    const j = ((k - i) * 7) % used;
    for (let a = 0; a < 3; a++) { pos[k * 3 + a] = pos[j * 3 + a]; size[k * 3 + a] = size[j * 3 + a] * 0.5; }
    color[k] = color[j];
  }
  return { pos, size, color, rx, ry };
}

const rand = (seed: number) => { const s = Math.sin(seed * 127.1) * 43758.5453; return s - Math.floor(s); };

/** Hero: a field that the render loop animates as a wave. */
export const signal = (n: number) => make(n, 0.36, 0, (put) => {
  const cols = Math.round(Math.sqrt(n * 1.9)), rows = Math.floor(n / cols), g = 24 / cols;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    put((c - (cols - 1) / 2) * g, 0, (r - (rows - 1) / 2) * g + 3, g * 0.72, 0.2, g * 0.72, rand(r * 91 + c) > 0.965 ? ACCENT : BASE);
  }
});

/** Frozen weight matrices with thin low-rank adapters beside them. */
export const lora = (n: number) => make(n, 0.42, -0.62, (put) => {
  const layers = 4, rank = 2, k = Math.floor(-2 * rank / 2 + Math.sqrt(rank * rank + n / layers));
  const g = 4.3 / k, gap = 1.22;
  for (let l = 0; l < layers; l++) {
    const y = (l - (layers - 1) / 2) * gap;
    for (let r = 0; r < k; r++) for (let c = 0; c < k; c++) {
      const w = rand(l * 999 + r * 37 + c);
      put((c - (k - 1) / 2) * g, y, (r - (k - 1) / 2) * g, g * 0.84, 0.1 + w * 0.22, g * 0.84, w > 0.74 ? DIM : BASE);
    }
    // One factor is k-by-rank, the other rank-by-k: together a sliver of the full matrix.
    const e = ((k - 1) / 2) * g + g * 2;
    for (let r = 0; r < k; r++) for (let a = 0; a < rank; a++) {
      const along = (r - (k - 1) / 2) * g;
      put(e + a * g, y, along, g * 0.84, 0.36, g * 0.84, ACCENT);
      put(along, y, e + a * g, g * 0.84, 0.36, g * 0.84, ACCENT);
    }
  }
});

/** One night of sleep. Levels: 3 wake, 2 REM, 1 light, 0 deep. */
export const hypnogram = (n: number) => make(n, 0.2, -0.5, (put) => {
  const night: [number, number][] = [[3, 4], [1, 5], [0, 13], [1, 5], [2, 3], [1, 8], [0, 10], [1, 6], [2, 7], [3, 1.5], [1, 10], [0, 4], [1, 8], [2, 11], [1, 9], [3, 1.5], [1, 6], [2, 14], [1, 4], [3, 3]];
  const total = night.reduce((s, [, d]) => s + d, 0);
  const depth = 9, cols = Math.floor(n / depth), g = 6.8 / cols, dz = 0.2;
  let prev = 3;
  for (let c = 0; c < cols; c++) {
    let t = (c / cols) * total, stage = 1;
    for (const [s, d] of night) { if (t < d) { stage = s; break; } t -= d; }
    const y = (stage - 1.5) * 1.15, py = (prev - 1.5) * 1.15;
    for (let z = 0; z < depth; z++) {
      put((c - cols / 2) * g, (y + py) / 2, (z - (depth - 1) / 2) * dz, g * 0.96, Math.abs(y - py) + 0.22, dz * 0.88, stage === 2 ? ACCENT : stage === 0 ? DIM : BASE);
    }
    prev = stage;
  }
});

/** Two speech bubbles. */
export const chat = (n: number) => make(n, 0.1, -0.48, (put) => {
  const g = Math.sqrt((4.9 * 2.4 + 3.9 * 2.05) / n);
  const bubble = (cx: number, cy: number, w: number, h: number, z: number, side: number, c: number, dots: boolean) => {
    const r = 0.72;
    for (let y = -h / 2 - 0.6; y <= h / 2; y += g) for (let x = -w / 2; x <= w / 2; x += g) {
      const qx = Math.max(Math.abs(x) - w / 2 + r, 0), qy = Math.max(Math.abs(y) - h / 2 + r, 0);
      const tx = side * x - (w / 2 - 1.15), ty = -h / 2 - y;
      const tail = ty >= 0 && ty < 0.6 && tx > ty * 0.9 - 0.3 && tx < 0.32;
      if (!((Math.abs(y) <= h / 2 && Math.hypot(qx, qy) <= r) || tail)) continue;
      const dot = dots && [-0.9, 0, 0.9].some((d) => Math.hypot(x - d, y) < 0.27);
      const line = !dots && ((Math.abs(y - 0.36) < 0.13 && x > -1.7 && x < 1.6) || (Math.abs(y + 0.32) < 0.13 && x > -1.7 && x < 0.5));
      const up = dot || line;
      put(cx + x, cy + y, z + (up ? 0.3 : 0), g * 0.9, g * 0.9, up ? 0.75 : 0.42, up ? (c === ACCENT ? BASE : ACCENT) : c);
    }
  };
  bubble(-0.75, 1.35, 4.9, 2.3, 0, -1, BASE, false);
  bubble(1.1, -1.65, 3.9, 1.9, 0.75, 1, ACCENT, true);
});

/** 100 columns, one per percent of test coverage. */
export const coverage = (n: number) => make(n, 0.62, -0.72, (put) => {
  const per = Math.floor(n / 100), g = 0.54;
  for (let i = 0; i < 100; i++) {
    const x = ((i % 10) - 4.5) * g, z = (4.5 - Math.floor(i / 10)) * g;
    const covered = i < 85, c = i < 40 ? BASE : covered ? ACCENT : DIM;
    const h = covered ? 1.9 + rand(i) * 0.8 : 0.35, step = h / per;
    for (let k = 0; k < per; k++) put(x, -1.3 + (k + 0.5) * step, z, g * 0.8, step * (covered ? 0.86 : 1), g * 0.8, c);
  }
});

/** A Ticketdude ticket: notched and perforated, with a code on the stub. */
export const ticket = (n: number) => make(n, 0.12, -0.42, (put) => {
  const W = 6.8, H = 3.6, g = Math.sqrt((W * H) / n), cut = 1.3;
  const nx = Math.floor(W / g), ny = Math.floor(H / g);
  const q = 0.215, q0x = cut + 0.1, q0y = -((9 * q) / 2);
  const finder = (a: number, b: number) => (a < 3 && b < 3 && !(a === 1 && b === 1)) || (a > 5 && b < 3 && !(a === 7 && b === 1)) || (a < 3 && b > 5 && !(a === 1 && b === 7));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i - (nx - 1) / 2) * g, y = (j - (ny - 1) / 2) * g;
    if (Math.hypot(x - cut, Math.abs(y) - H / 2) < 0.42) continue;
    if (Math.abs(x - cut) < g * 0.55 && j % 3 !== 0) continue;
    const a = Math.floor((x - q0x) / q), b = Math.floor((y - q0y) / q);
    const inCode = a >= 0 && a < 9 && b >= 0 && b < 9;
    const corner = (a < 4 && b < 4) || (a > 4 && b < 4) || (a < 4 && b > 4);
    const on = inCode && (finder(a, b) || (!corner && rand(a * 13 + b * 7 + 3) > 0.45));
    const text = (y > 0.5 && y < 1.1 && x > -2.9 && x < 0.1) || (Math.abs(y + 0.15) < 0.1 && x > -2.9 && x < -0.7) || (Math.abs(y + 0.6) < 0.1 && x > -2.9 && x < -1.3);
    const up = on || text;
    put(x, y, up ? 0.16 : 0, g * 0.94, g * 0.94, up ? 0.5 : 0.26, up ? BASE : ACCENT);
  }
});

export interface Tower { stars: number; merged: boolean }
/** One tower per open source project; height follows star count. */
export const skyline = (n: number, towers: Tower[]) => make(n, 0.4, -0.62, (put) => {
  if (!towers.length) return;
  const side = Math.ceil(Math.sqrt(towers.length)), f = 3, layers = Math.max(1, Math.floor(n / towers.length / (f * f)));
  const pitch = 5 / side, g = (pitch * 0.74) / f, max = Math.max(...towers.map((t) => t.stars), 1);
  // Tallest at the back so nothing is hidden.
  [...towers].sort((a, b) => b.stars - a.stars).forEach((t, i) => {
    const x = ((i % side) - (side - 1) / 2) * pitch, z = (Math.floor(i / side) - (side - 1) / 2) * pitch;
    const s = (0.4 + 4.2 * Math.sqrt(t.stars / max)) / layers;
    for (let k = 0; k < layers; k++) for (let a = 0; a < f; a++) for (let b = 0; b < f; b++) {
      put(x + (a - 1) * g, -2.1 + (k + 0.5) * s, z + (b - 1) * g, g * 0.9, s * 0.86, g * 0.9, t.merged ? ACCENT : k % 5 === 4 ? DIM : BASE);
    }
  });
});

/** Any short text, rasterized and rebuilt in blocks. */
export function text(n: number, value: string): Shape {
  const lines = wrap(value.trim().toUpperCase() || 'KK');
  const letters = lines.join('').length;
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true })!;
  const fs = 100, lh = 88, font = `800 ${fs}px "Archivo Variable", Arial, sans-serif`;
  ctx.font = font;
  cv.width = Math.ceil(Math.max(...lines.map((l) => ctx.measureText(l).width))) + 8;
  cv.height = lh * lines.length + 8;
  ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, cv.width / 2, lh * (i + 0.5) + 8));
  const px = ctx.getImageData(0, 0, cv.width, cv.height).data;
  let ink = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] > 128) ink++;
  const depth = letters <= 3 ? 3 : letters <= 8 ? 2 : 1;
  // Smallest grid step that still fits the available blocks.
  const step = Math.max(Math.sqrt((ink * depth) / (n * 0.94)), 1.2);
  const scale = Math.min(6.6 / cv.width, 4.4 / cv.height), g = step * scale, dz = 0.9 / depth;
  return make(n, 0.12, -0.38, (put) => {
    for (let y = step / 2; y < cv.height; y += step) for (let x = step / 2; x < cv.width; x += step) {
      if (px[(Math.floor(y) * cv.width + Math.floor(x)) * 4 + 3] <= 128) continue;
      for (let d = 0; d < depth; d++) {
        put((x - cv.width / 2) * scale, (cv.height / 2 - y) * scale, (d - (depth - 1) / 2) * dz, g * 0.92, g * 0.92, dz * 0.94, d === depth - 1 ? ACCENT : BASE);
      }
    }
  });
}

function wrap(s: string) {
  const out: string[] = [];
  for (const word of s.split(/\s+/)) {
    const last = out[out.length - 1];
    if (last && (last + ' ' + word).length <= 7) out[out.length - 1] = last + ' ' + word; else out.push(word);
  }
  return out;
}
