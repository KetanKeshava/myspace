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

/** A working QR code for https://www.ticketdude.app, one block per module. */
const CODE = [
  '1111111010100100001111111',
  '1000001010111100101000001',
  '1011101010101101001011101',
  '1011101001111100101011101',
  '1011101010000010101011101',
  '1000001000111010001000001',
  '1111111010101010101111111',
  '0000000001110111000000000',
  '1001111110010010110010111',
  '0001100100101001010111110',
  '1011011111010001101101001',
  '1010110001000011100101111',
  '1001111110111001101000001',
  '1101010011001111110010010',
  '1110101101001111011011111',
  '1000010001001010110101101',
  '1011101000010100111110110',
  '0000000010000000100010110',
  '1111111011011100101010001',
  '1000001010001101100010000',
  '1011101010000001111110000',
  '1011101010110110101000011',
  '1011101001110100010011111',
  '1000001000011001000110111',
  '1111111011111000110001001',
];
export const code = (n: number) => make(n, 0.03, -0.14, (put) => {
  const quiet = 4, size = CODE.length + quiet * 2, g = 5.6 / size;
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    const on = CODE[r - quiet]?.[c - quiet] === '1';
    put((c - (size - 1) / 2) * g, ((size - 1) / 2 - r) * g, on ? 0.03 : 0, g * 0.99, g * 0.99, on ? 0.34 : 0.3, on ? ACCENT : BASE);
  }
});

/** 100 people, one per thousand tickets sold. The first 75 have checked in. */
export const crowd = (n: number) => make(n, 0.5, -0.66, (put) => {
  const per = Math.floor(n / 100), body = per - 4, g = 0.58;
  for (let i = 0; i < 100; i++) {
    const x = ((i % 10) - 4.5) * g + (rand(i) - 0.5) * 0.14, z = (4.5 - Math.floor(i / 10)) * g + (rand(i + 200) - 0.5) * 0.14;
    const c = i < 75 ? ACCENT : BASE, h = 0.95 + rand(i + 50) * 0.3, layers = Math.max(1, Math.floor(body / 2)), s = h / layers;
    for (let k = 0; k < layers * 2; k++) put(x + (k % 2 ? 0.095 : -0.095), -0.9 + (Math.floor(k / 2) + 0.5) * s, z, 0.175, s * 0.92, 0.26, c);
    for (let k = 0; k < 4; k++) put(x + (k % 2 ? 0.075 : -0.075), -0.9 + h + 0.12 + (k > 1 ? 0.15 : 0), z, 0.14, 0.14, 0.26, c);
  }
});

/** A certificate with a seal, on a small stack of others. */
export const certificate = (n: number) => make(n, 0.14, -0.42, (put) => {
  const W = 6, H = 4.1, g = Math.sqrt((W * H) / (n * 0.9)), nx = Math.floor(W / g), ny = Math.floor(H / g);
  put(0.22, -0.2, -0.4, W, H, 0.14, DIM);
  put(0.44, -0.4, -0.72, W, H, 0.14, DIM);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i - (nx - 1) / 2) * g, y = (j - (ny - 1) / 2) * g;
    const inset = Math.min(i, j, nx - 1 - i, ny - 1 - j);
    const seal = Math.hypot(x, y - 0.95), line = (Math.abs(y + 0.2) < 0.17 && Math.abs(x) < 1.75) || (Math.abs(y + 0.75) < 0.09 && Math.abs(x) < 1.15) || (Math.abs(y + 1.35) < 0.07 && Math.abs(Math.abs(x) - 1.6) < 0.6);
    const up = seal < 0.55 || line;
    put(x, y, up ? 0.12 : 0, g * 0.95, g * 0.95, seal < 0.3 ? 0.75 : up ? 0.45 : 0.22, seal < 0.3 ? BASE : up || inset === 2 ? ACCENT : BASE);
  }
});

/** A night of sensor data with one stretch lost. */
export const dropout = (n: number) => make(n, 0.34, -0.5, (put) => {
  const depth = 8, cols = Math.floor(n / depth), g = 6.8 / cols, dz = 0.24;
  for (let c = 0; c < cols; c++) {
    const u = c / cols, lost = u > 0.56 && u < 0.7;
    for (let z = 0; z < depth; z++) {
      const h = lost ? 0.12 : 1.1 + 0.5 * Math.sin(u * 17 + z * 0.25) + 0.28 * Math.sin(u * 47 - z * 0.4) + 0.3 * rand(c * 11 + z);
      put((c - cols / 2) * g, -0.9 + h / 2, (z - (depth - 1) / 2) * dz, g * 0.9, h, dz * 0.86, lost ? ACCENT : z % 3 === 1 ? DIM : BASE);
    }
  }
});

/** A four-class confusion matrix: agreement on the diagonal. Heights are illustrative. */
export const confusion = (n: number) => make(n, 0.6, -0.72, (put) => {
  const heights = [[2.5, 0.35, 0.5, 0.12], [0.3, 2.7, 0.6, 0.12], [0.4, 0.5, 3.1, 0.55], [0.12, 0.12, 0.7, 2.3]];
  const f = 4, layers = Math.max(1, Math.floor(n / 16 / (f * f))), pitch = 1.38, g = 1.14 / f;
  heights.forEach((row, r) => row.forEach((h, c) => {
    for (let k = 0; k < layers; k++) for (let a = 0; a < f; a++) for (let b = 0; b < f; b++) {
      put((c - 1.5) * pitch + (a - 1.5) * g, -1.4 + ((k + 0.5) * h) / layers, (r - 1.5) * pitch + (b - 1.5) * g, g * 0.92, (h / layers) * 0.94, g * 0.92, r === c ? ACCENT : BASE);
    }
  }));
});

/** 343 blocks: one per hundred recordings, stacked 7 by 7 by 7. */
export const batch = (n: number) => make(n, 0.46, -0.68, (put) => {
  const g = 0.6;
  for (let i = 0; i < 343; i++) {
    const x = i % 7, z = Math.floor(i / 7) % 7, y = Math.floor(i / 49), top = y === 6;
    put((x - 3) * g, (y - 3) * g + (top ? 0.35 + rand(i) * 0.5 : 0), (z - 3) * g, g * 0.86, g * 0.86, g * 0.86, top ? ACCENT : (x + y + z) % 5 === 0 ? DIM : BASE);
  }
});

/** A guided conversation: every answer narrows the next question. */
export const branches = (n: number) => make(n, 0.08, -0.36, (put) => {
  const node = (x: number, y: number, w: number, c: number) => {
    const g = 0.165;
    for (let a = -w; a <= w + 0.001; a += g) for (let b = -0.24; b <= 0.25; b += g) for (let d = 0; d < 2; d++) put(x + a, y + b, d * g, g * 0.94, g * 0.94, g * 0.94, c);
  };
  const link = (x0: number, y0: number, x1: number, y1: number, c: number) => {
    const mid = (y0 + y1) / 2, g = 0.1;
    for (let y = y0; y > mid; y -= g) put(x0, y, 0, g * 0.8, g, g, c);
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1) + 0.01; x += g) put(x, mid, 0, g, g * 0.8, g, c);
    for (let y = mid; y > y1; y -= g) put(x1, y, 0, g * 0.8, g, g, c);
  };
  const rows = [[0], [-1.75, 1.75], [-2.65, -0.88, 0.88, 2.65], [-3.05, -2.2, -1.3, -0.45, 0.45, 1.3, 2.2, 3.05]], ys = [2.2, 0.75, -0.7, -2.15], w = [0.85, 0.66, 0.5, 0.25];
  // One path through the tree is lit.
  const path = [0, 1, 2, 5];
  rows.forEach((xs, r) => xs.forEach((x, i) => {
    const on = path[r] === i;
    node(x, ys[r], w[r], on ? ACCENT : BASE);
    if (r) link(rows[r - 1][i >> 1], ys[r - 1] - 0.3, x, ys[r] + 0.3, on ? ACCENT : DIM);
  }));
});

/** A clock at ten past ten, for a bot that never closes. */
export const clock = (n: number) => make(n, 0.12, -0.42, (put) => {
  const R = 2.55, g = Math.sqrt((Math.PI * R * R) / (n * 0.97));
  const hand = (x: number, y: number, deg: number, len: number, w: number) => {
    const a = (deg * Math.PI) / 180, along = x * Math.sin(a) + y * Math.cos(a), off = Math.abs(x * Math.cos(a) - y * Math.sin(a));
    return along > -0.25 && along < len && off < w;
  };
  for (let y = -R; y <= R; y += g) for (let x = -R; x <= R; x += g) {
    const r = Math.hypot(x, y);
    if (r > R) continue;
    const deg = ((Math.atan2(x, y) * 180) / Math.PI + 360) % 30, near = Math.min(deg, 30 - deg) * (Math.PI / 180) * r;
    const hands = hand(x, y, 305, 1.25, 0.13) || hand(x, y, 60, 1.85, 0.1), rim = r > R - 0.24, tick = r > R - 0.68 && r < R - 0.38 && near < 0.09;
    const up = hands || rim || tick;
    put(x, y, up ? 0.14 : 0, g * 0.95, g * 0.95, hands ? 0.62 : up ? 0.5 : 0.24, hands ? ACCENT : rim ? DIM : tick ? ACCENT : BASE);
  }
});

/** An elephant, found by an object detector. */
export const animal = (n: number) => make(n, 0.1, -0.5, (put) => {
  type E = [number, number, number, number, number, number];
  const parts: E[] = [
    [-0.5, 0.35, 0, 1.55, 1.05, 0.95], [1.15, 0.85, 0, 0.72, 0.75, 0.62],
    [0.85, 0.85, 0.72, 0.52, 0.72, 0.16], [0.85, 0.85, -0.72, 0.52, 0.72, 0.16],
    [1.82, 0.35, 0, 0.26, 0.5, 0.24], [2.0, -0.2, 0, 0.2, 0.5, 0.2], [2.02, -0.72, 0, 0.17, 0.42, 0.17], [2.2, -1.1, 0, 0.26, 0.16, 0.16],
    [-2.05, 0.3, 0, 0.12, 0.62, 0.1],
  ];
  const legs = [[-1.45, 0.48], [-1.45, -0.48], [0.4, 0.48], [0.4, -0.48]];
  const inside = (x: number, y: number, z: number) => parts.some(([a, b, c, p, q, r]) => ((x - a) / p) ** 2 + ((y - b) / q) ** 2 + ((z - c) / r) ** 2 <= 1)
    || (y > -1.75 && y < 0 && legs.some(([a, c]) => Math.hypot(x - a, z - c) < 0.34));
  const tusk = (x: number, y: number, z: number) => Math.abs(Math.abs(z) - 0.3) < 0.1 && x > 1.6 && x < 2.35 && Math.abs(y - (0.12 + (x - 1.6) * 0.2)) < 0.1;
  // Corner brackets of the detection box.
  const X0 = -2.75, X1 = 2.95, Y0 = -2.05, Y1 = 2.0, e = 0.12, zf = 1.1;
  for (const [cx, dx] of [[X0, 1], [X1, -1]]) for (const [cy, dy] of [[Y0, 1], [Y1, -1]]) for (let k = 0; k < 9; k++) {
    put(cx + dx * k * e, cy, zf, e, e, e, ACCENT); put(cx, cy + dy * k * e, zf, e, e, e, ACCENT);
  }
  // Only the skin is built, at the finest grid the block count allows.
  const solve = (g: number, emit: boolean) => {
    let count = 0;
    for (let y = -1.8; y <= 1.7; y += g) for (let x = -2.2; x <= 2.5; x += g) for (let z = -1; z <= 1; z += g) {
      const t = tusk(x, y, z);
      if (!t && !inside(x, y, z)) continue;
      if (!t && inside(x + g, y, z) && inside(x - g, y, z) && inside(x, y + g, z) && inside(x, y - g, z) && inside(x, y, z + g) && inside(x, y, z - g)) continue;
      count++;
      if (emit) put(x, y, z, g * 0.95, g * 0.95, g * 0.95, t ? ACCENT : rand(x * 31 + y * 17 + z * 7) > 0.82 ? DIM : BASE);
    }
    return count;
  };
  let g = 0.1;
  while (solve(g, false) > n - 90) g += 0.008;
  solve(g, true);
});

/** Sightings as a height map. Illustrative. */
export const heatmap = (n: number) => make(n, 0.62, -0.7, (put) => {
  const side = Math.floor(Math.sqrt(n)), g = 5.4 / side;
  const spots = [[-1.3, -0.9, 2.1, 0.55], [1.1, -1.4, 1.3, 0.4], [0.6, 0.9, 2.6, 0.5], [-1.5, 1.5, 1.1, 0.45], [1.9, 1.7, 0.9, 0.3]];
  for (let r = 0; r < side; r++) for (let c = 0; c < side; c++) {
    const x = (c - (side - 1) / 2) * g, z = (r - (side - 1) / 2) * g;
    const h = 0.12 + rand(r * 53 + c) * 0.1 + spots.reduce((s, [a, b, k, w]) => s + k * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / w), 0);
    put(x, -1.1 + h / 2, z, g * 0.9, h, g * 0.9, h > 1.05 ? ACCENT : h > 0.45 ? DIM : BASE);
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
