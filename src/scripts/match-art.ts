/** Every drawing in the match. Units are world units: the stage is always 900 or 1150 tall. */
export type Ctx = CanvasRenderingContext2D;
export interface Sky { top: string; mid: string; low: string; far: string; near: string; grass: string; wood: string; window: string; night: boolean }
export const night: Sky = { top: '#0c0f26', mid: '#2b1a3f', low: '#8a3a2c', far: '#1a1430', near: '#150e22', grass: '#24472f', wood: '#2c1a1c', window: '#f0bd45', night: true };
export const day: Sky = { top: '#e79a4c', mid: '#f3c077', low: '#fbe6b4', far: '#c98d58', near: '#a5683d', grass: '#7f9a4a', wood: '#7a4a2a', window: '#fff3da', night: false };

const TAU = Math.PI * 2;
export const disc = (c: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const line = (c: Ctx, pts: number[], width: number, color: string) => {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
};
/** Repeatable randomness, so the scenery looks the same on every resize. */
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const layer = (w: number, h: number, k: number, draw: (c: Ctx) => void) => {
  const canvas = document.createElement('canvas'); canvas.width = Math.ceil(w * k); canvas.height = Math.ceil(h * k);
  const c = canvas.getContext('2d')!; c.scale(k, k); draw(c); return canvas;
};

function spire(c: Ctx, x: number, base: number, w: number, h: number, roof: number) {
  c.fillRect(x - w / 2, base - h, w, h + 4);
  for (let i = 0; i < 4; i++) c.fillRect(x - w * 0.6 + i * w * 0.32, base - h - 7, w * 0.22, 9);
  if (roof) { c.beginPath(); c.moveTo(x - w * 0.68, base - h - 2); c.lineTo(x, base - h - roof); c.lineTo(x + w * 0.68, base - h - 2); c.fill(); }
}

export interface Scene { sky: HTMLCanvasElement; castle: HTMLCanvasElement; towers: HTMLCanvasElement; pitch: HTMLCanvasElement; rows: HTMLCanvasElement[]; rail: HTMLCanvasElement }
export const TILE = 1680, STAND = 0.8;

export function paintScene(W: number, H: number, k: number, s: Sky): Scene {
  const sky = layer(W, H, k, (c) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, s.top); g.addColorStop(0.48, s.mid); g.addColorStop(0.86, s.low);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r = dice(77), mx = W * 0.78, my = H * 0.17;
    if (s.night) for (let i = 0; i < W / 9; i++) { c.globalAlpha = 0.25 + r() * 0.7; disc(c, r() * W, r() * H * 0.6, 0.8 + r() * 1.7, '#fbf0d9'); }
    c.globalAlpha = 1;
    const glow = c.createRadialGradient(mx, my, 20, mx, my, 330); glow.addColorStop(0, s.night ? 'rgb(251 240 217 / 0.4)' : 'rgb(255 250 230 / 0.9)'); glow.addColorStop(1, 'rgb(251 240 217 / 0)');
    c.fillStyle = glow; c.fillRect(0, 0, W, H); disc(c, mx, my, 62, s.night ? '#fbf0d9' : '#fffaf0');
    if (s.night) { c.globalAlpha = 0.13; disc(c, mx - 18, my - 12, 15, '#8a5530'); disc(c, mx + 20, my + 16, 10, '#8a5530'); disc(c, mx + 8, my - 26, 7, '#8a5530'); c.globalAlpha = 1; }
  });
  // A castle on a hill, well behind the pitch.
  const castle = layer(TILE, H, k, (c) => {
    const b = H * 0.66; c.fillStyle = s.far;
    c.beginPath(); c.moveTo(0, H); c.lineTo(0, b + 40); c.bezierCurveTo(260, b - 50, 420, b - 30, 640, b); c.bezierCurveTo(900, b + 60, 1180, b - 40, 1400, b + 6); c.bezierCurveTo(1520, b + 30, 1600, b + 44, TILE, b + 40); c.lineTo(TILE, H); c.fill();
    const list = [[300, 46, 170, 80], [352, 90, 112, 0], [410, 34, 230, 96], [462, 110, 128, 0], [536, 60, 198, 110], [596, 80, 92, 0], [640, 30, 158, 70], [1230, 34, 92, 54], [1262, 60, 48, 0]];
    for (const [x, w, h, roof] of list) spire(c, x, b + 14, w, h, roof);
    const r = dice(5); c.fillStyle = s.window; c.globalAlpha = 0.85;
    for (const [x, w, h] of list) for (let i = 0; i < 4; i++) if (r() > 0.3) { c.beginPath(); c.roundRect(x + (r() - 0.5) * w * 0.6 - 2.5, b + 10 - h * (0.2 + r() * 0.62), 5, 10, [3, 3, 0, 0]); c.fill(); }
  });
  // The far side of the stadium: a ring of stands, with tall cloth-wrapped towers above it in the colors of four houses.
  const towers = layer(TILE, H, k, (c) => {
    const cloths = [['#7c1219', '#e0ac3f'], ['#22492f', '#c3c8c0'], ['#26356e', '#a8743f'], ['#dba833', '#1d1712']], r = dice(31), foot = H * 0.7, skins = ['#3b2016', '#8a5530', '#c9986a'];
    const people = (x: number, y: number, w: number, step: number, size: number) => { for (let i = 0; i < w / step; i++) disc(c, x + (i + 0.5) * step + (r() - 0.5) * 3, y - r() * 5, size, skins[Math.floor(r() * 3)]); };
    const tower = (x: number, top: number, w: number, [a, b]: string[]) => {
      c.fillStyle = s.wood; for (const side of [-1, 1]) c.fillRect(x + side * (w / 2 - 3) - 3, top, 6, 62);
      people(x - w / 2 + 6, top + 48, w - 12, 15, 7.5);
      for (let j = 0; j < 6; j++) { c.fillStyle = j % 2 ? b : a; c.fillRect(x - w / 2 + (j * w) / 6, top + 62, w / 6 + 0.5, foot - top); }
      // Cloth hangs in shadow on one side, and a long pennant runs down the front.
      const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, 'rgb(0 0 0 / 0)'); g.addColorStop(0.5, 'rgb(0 0 0 / 0)'); g.addColorStop(1, 'rgb(0 0 0 / 0.45)'); c.fillStyle = g; c.fillRect(x - w / 2, top + 62, w, foot - top);
      c.fillStyle = a; c.beginPath(); c.moveTo(x - w * 0.2, top + 82); c.lineTo(x + w * 0.2, top + 82); c.lineTo(x + w * 0.2, top + 168); c.lineTo(x, top + 200); c.lineTo(x - w * 0.2, top + 168); c.fill(); c.strokeStyle = b; c.lineWidth = 3.5; c.stroke(); disc(c, x, top + 126, w * 0.1, b);
      c.fillStyle = s.wood; c.fillRect(x - w / 2 - 8, top + 54, w + 16, 12);
      // A scalloped edge under the balcony
      for (let j = 0; j < 8; j++) { c.fillStyle = j % 2 ? a : b; c.beginPath(); c.arc(x - w / 2 - 4 + (j + 0.5) * ((w + 8) / 8), top + 66, (w + 8) / 16, 0, Math.PI); c.fill(); }
      c.fillStyle = a; c.beginPath(); c.moveTo(x - w / 2 - 14, top + 5); c.quadraticCurveTo(x - w * 0.16, top - 22, x, top - 84); c.quadraticCurveTo(x + w * 0.16, top - 22, x + w / 2 + 14, top + 5); c.fill();
      c.fillStyle = b; c.beginPath(); c.moveTo(x - w / 6, top + 5); c.quadraticCurveTo(x - w * 0.05, top - 26, x, top - 84); c.quadraticCurveTo(x + w * 0.05, top - 26, x + w / 6, top + 5); c.fill();
      c.fillStyle = b; c.beginPath(); c.moveTo(x, top - 122); c.quadraticCurveTo(x + 20, top - 126, x + 44, top - 108); c.quadraticCurveTo(x + 20, top - 104, x, top - 96); c.fill(); c.fillStyle = s.wood; c.fillRect(x - 2, top - 124, 4, 48);
    };
    for (let i = 0; i < 6; i++) tower(140 + i * 280, H * [0.36, 0.45, 0.39, 0.47, 0.34, 0.43][i], [132, 108, 122, 104, 130, 112][i], cloths[[0, 1, 2, 3, 0, 2][i]]);
    // The lower stands run between them.
    const top = foot - 74; c.fillStyle = s.wood; c.fillRect(0, top + 6, TILE, 90); people(0, top + 6, TILE, 17, 7.5); people(0, top + 22, TILE, 17, 7.5);
    for (let i = 0; i < 24; i++) { const [a, b] = cloths[Math.floor(i / 6) % 4], x = i * 70; c.fillStyle = i % 2 ? b : a; c.fillRect(x, top + 30, 70.5, 60); c.fillStyle = i % 2 ? a : b; c.beginPath(); c.moveTo(x + 22, top + 38); c.lineTo(x + 48, top + 38); c.lineTo(x + 35, top + 66); c.fill(); }
    c.fillStyle = s.wood; c.fillRect(0, top + 26, TILE, 6);
    // They stand in the distance, so the air takes some of their color.
    c.globalCompositeOperation = 'source-atop'; c.globalAlpha = s.night ? 0.44 : 0.3; c.fillStyle = s.night ? '#21142f' : '#f3c077'; c.fillRect(0, 0, TILE, H);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    if (s.night) for (let x = 70; x < TILE; x += 140) { const g = c.createRadialGradient(x, top + 20, 1, x, top + 20, 46); g.addColorStop(0, 'rgb(255 214 130 / 0.75)'); g.addColorStop(1, 'rgb(255 170 70 / 0)'); c.fillStyle = g; c.fillRect(x - 46, top - 26, 92, 92); disc(c, x, top + 20, 4, '#fff0c4'); }
  });
  // Mown grass, with a ring of sand under the goals.
  const pitch = layer(TILE, H * 0.32, k, (c) => {
    const h = H * 0.32; c.fillStyle = s.grass; c.fillRect(0, 0, TILE, h); c.fillStyle = 'rgb(255 244 190 / 0.09)'; for (let x = 0; x < TILE; x += 168) { c.beginPath(); c.moveTo(x + 30, 0); c.lineTo(x + 114, 0); c.lineTo(x + 84, h); c.lineTo(x, h); c.fill(); }
    c.fillStyle = 'rgb(232 205 150 / 0.4)'; c.beginPath(); c.ellipse(TILE / 2, 52, 330, 20, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgb(255 248 226 / 0.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 16); c.lineTo(TILE, 16); c.stroke();
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgb(10 8 20 / 0.42)'); g.addColorStop(0.16, 'rgb(10 8 20 / 0.05)'); g.addColorStop(1, 'rgb(10 8 20 / 0.5)'); c.fillStyle = g; c.fillRect(0, 0, TILE, h);
  });
  const rowH = 90;
  const rows = [0, 1, 2].map((n) => layer(TILE, rowH, k, (c) => {
    const r = dice(101 + n * 7), step = 42, dim = [0.5, 0.28, 0.06][n];
    for (let i = 0; i < TILE / step; i++) {
      const x = i * step + step / 2 + (n % 2 ? 8 : -6) + (r() - 0.5) * 8, y = 34 + r() * 10, house = r() > 0.25;
      c.fillStyle = house ? '#7c1219' : ['#2a3768', '#24432f', '#74431f'][Math.floor(r() * 3)]; c.beginPath(); c.roundRect(x - 20, y + 10, 40, 60, 16); c.fill();
      if (r() > 0.62) line(c, [x + 14, y + 22, x + 20, y - 18], 8, house ? '#7c1219' : '#74431f');
      disc(c, x, y, 14, ['#6b4028', '#a56b45', '#d9a679', '#8a5530'][Math.floor(r() * 4)]);
      c.fillStyle = ['#1c100c', '#4a2712', '#8a4b1f', '#c9986a'][Math.floor(r() * 4)]; c.beginPath(); c.arc(x, y - 2, 14.5, Math.PI, TAU); c.fill();
      if (house) { line(c, [x - 11, y + 14, x + 11, y + 14], 7, '#e0ac3f'); line(c, [x + 7, y + 16, x + 8, y + 32], 7, '#e0ac3f'); }
    }
    c.globalCompositeOperation = 'source-atop'; c.globalAlpha = dim; c.fillStyle = '#170c0c'; c.fillRect(0, 0, TILE, rowH);
  }));
  const rail = layer(TILE, 80, k, (c) => {
    c.fillStyle = '#6d0f16'; c.fillRect(0, 0, TILE, 80);
    for (let x = 0; x < TILE; x += 120) { c.fillStyle = '#e0ac3f'; c.beginPath(); c.moveTo(x + 6, 9); c.lineTo(x + 114, 9); c.lineTo(x + 60, 66); c.fill(); c.fillStyle = '#7c1219'; c.beginPath(); c.moveTo(x + 24, 15); c.lineTo(x + 96, 15); c.lineTo(x + 60, 53); c.fill(); }
    c.fillStyle = '#8a5530'; c.fillRect(0, 0, TILE, 9);
  });
  return { sky, castle, towers, pitch, rows, rail };
}

/** The rider's still parts. The head is drawn larger than life and scaled down. */
const at = (d: string) => new Path2D(d);
const art = {
  torso: at('M-27-8C-31-24-12-48 16-58C27-61 38-57 41-49C43-38 31-26 20-16C12-8 5-1-3 2C-12 4-24 1-27-8Z'),
  shade: at('M-27-8C-18-9-2-14 12-24C25-33 36-41 41-49C43-38 31-26 20-16C12-8 5-1-3 2C-12 4-24 1-27-8Z'),
  sash: at('M-28-15C-20-12-10-4-7 2'),
  hood: at('M8-60C14-70 26-70 34-62C44-57 54-54 60-55C57-46 46-42 36-45C26-48 14-52 8-60Z'),
  hoodIn: at('M20-61C27-65 33-60 38-56C45-52 53-51 59-54C55-46 45-45 37-48C30-51 24-55 20-61Z'),
  handle: at('M-62 9C-20 13 20 9 58 0C82-6 98-13 126-15'),
  shine: at('M-54 7C-18 10 20 6 58-3C82-9 98-16 124-18'),
  neck: at('M-20 16L-26 58C-14 66 4 62 11 50L10 40Z'),
  face: at('M-27-34L-26 0C-24 15-15 31-3 45C3 52 12 55 18 50C26 43 32 29 35 13C37 1 38-14 37-28L30-50L-18-50Z'),
  jaw: at('M-27-20L-26 0C-24 15-15 31-3 45C3 52 12 55 18 50C13 49 6 44 0 35C-7 25-12 14-14 2C-16-8-20-14-27-20Z'),
  hollow: at('M-8 19C-2 24 4 33 7 43C0 38-6 30-10 22Z'),
  ear: at('M-22-8C-29-17-38-12-37-1C-36 9-31 17-25 15C-22 12-21 4-22-8Z'),
  nose: at('M23-6L31 15C29 19 24 19 20 16C22 12 22 2 23-6Z'),
  mouth: at('M8 33C14 34 21 33 28 28'),
  scar: at('M22-42L17-34L22-33L16-23'),
};
/** Untidy hair, in points: a gap, then a tip, then a gap. It sticks up at the back whatever anyone does. */
const HAIR = [37, -22, 42, -36, 39, -48, 45, -61, 36, -66, 23, -80, 10, -77, -4, -86, -13, -78, -26, -95, -29, -78, -45, -86, -41, -66, -59, -64, -48, -47, -61, -31, -49, -22, -57, -3, -43, -1, -49, 19, -32, 10, -23, 15, -22, -10, -20, -24, -20, -8, -10, -30, -3, -13, 2, -36, 12, -22, 13, -47, 21, -51, 28, -42, 33, -25, 34, -38];
const LOCKS = [[8, -68, 43, -61], [2, -70, 21, -79], [-8, -66, -5, -84], [-12, -66, -26, -92], [-16, -62, -44, -83], [-20, -55, -57, -62], [-24, -46, -59, -31], [-27, -36, -55, -5], [-30, -22, -47, 16], [-6, -66, -20, -11], [2, -66, -4, -16], [10, -66, 11, -25], [20, -66, 32, -28]];

/** Pastel grain, made once. */
let grain: HTMLCanvasElement | null = null;
const chalk = () => grain ??= layer(180, 180, 1, (c) => {
  const r = dice(77); for (let i = 0; i < 9000; i++) { c.fillStyle = r() > 0.5 ? `rgb(255 240 214 / ${r() * 0.34})` : `rgb(26 10 26 / ${r() * 0.36})`; c.fillRect(r() * 180, r() * 180, 0.7 + r() * 1.3, 0.7 + r()); }
  c.lineWidth = 1; for (let i = 0; i < 260; i++) { const x = r() * 200 - 10, y = r() * 200 - 10, l = 6 + r() * 16; c.strokeStyle = r() > 0.45 ? `rgb(255 236 200 / ${0.05 + r() * 0.12})` : `rgb(30 10 30 / ${0.05 + r() * 0.12})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y - l * 0.7); c.stroke(); }
});

/** Everyone else in the match: whose side, what they do and how they look. */
export interface Kit { team: 'scarlet' | 'emerald'; role: 'chase' | 'beat' | 'keep' | 'seek'; skin: [string, string, string]; hair: [string, string]; cut: 'short' | 'tail' | 'braids' | 'cap' }
const EMERALD: Record<string, string> = {'#4a0810': '#06301d', '#f3c65a': '#e4eae6', '#a8701c': '#7d8a84', '#e0353a': '#2f9a5f', '#b3161f': '#14703f', '#6b0c15': '#073a22', 'rgb(66 4 14 / 0.5)': 'rgb(2 34 20 / 0.55)', 'rgb(255 132 108 / 0.34)': 'rgb(150 236 184 / 0.32)', '#df3339': '#2f9a5f', '#a5131d': '#12663a', '#670b14': '#073a22', 'rgb(56 3 12 / 0.4)': 'rgb(2 30 18 / 0.42)', '#d9a13a': '#cdd6d1', '#d92f36': '#2b9159', '#7a0e18': '#09492b', '#e2a938': '#cdd6d1', '#750d17': '#084226', '#c9222b': '#1c8049', '#eeb845': '#dfe6e2', 'rgb(255 140 112 / 0.5)': 'rgb(160 240 190 / 0.45)'};
const PALE: Kit['skin'] = ['#ffe2c4', '#f0c19b', '#c98a68'], TAN: Kit['skin'] = ['#e3ac7e', '#c98a5b', '#965a38'], DEEP: Kit['skin'] = ['#a86d47', '#84502f', '#57301c'];
export const kits = {
  ada: { team: 'scarlet', role: 'chase', skin: DEEP, hair: ['#1d1420', '#4d4058'], cut: 'braids' },
  bo: { team: 'scarlet', role: 'chase', skin: PALE, hair: ['#7a4119', '#c07a35'], cut: 'tail' },
  cy: { team: 'scarlet', role: 'beat', skin: TAN, hair: ['#2a1710', '#5f3b26'], cut: 'short' },
  dex: { team: 'emerald', role: 'keep', skin: PALE, hair: ['#5a3315', '#9a6432'], cut: 'cap' },
  ezra: { team: 'emerald', role: 'beat', skin: DEEP, hair: ['#5a3315', '#9a6432'], cut: 'cap' },
  fay: { team: 'emerald', role: 'seek', skin: TAN, hair: ['#1a1620', '#4a4560'], cut: 'tail' },
  gus: { team: 'emerald', role: 'chase', skin: PALE, hair: ['#a87a30', '#e0ba6a'], cut: 'short' },
} satisfies Record<string, Kit>;
const CAP = at('M38-20C42-44 34-68 6-71C-26-74-46-54-43-22C-42-8-38 6-29 13L-22-9C-19-22-10-31 2-35C15-39 28-36 38-20Z');

function paintOther(c: Ctx, turn: number, { skin, hair, cut }: Kit) {
  const f = (p: number, a: number) => Math.sin(turn + p) * a;
  c.save(); c.translate(58, -89); c.rotate(-0.03 + f(0.4, 0.012)); c.scale(0.68, 0.68);
  if (cut === 'tail') { c.fillStyle = hair[0]; c.beginPath(); c.moveTo(-34, -46); c.bezierCurveTo(-60, -58 + f(1, 4), -84, -44 + f(2, 7), -112, -34 + f(3, 11)); c.bezierCurveTo(-90, -26 + f(2.6, 8), -64, -14 + f(2, 6), -36, -26); c.fill(); line(c, [-44, -42, -70, -40 + f(2, 5), -92, -34 + f(3, 8)], 4, hair[1]); }
  if (cut === 'braids') for (const y of [-30, -8]) for (let i = 0; i < 6; i++) { disc(c, -36 - i * 11, y + f(1 + i * 0.4, i * 1.7), 9.5 - i * 0.7, hair[0]); disc(c, -37 - i * 11, y - 2 + f(1 + i * 0.4, i * 1.7), 2.6, i === 5 ? '#e0ac3f' : hair[1]); }
  c.fillStyle = skin[2]; c.fill(art.neck);
  const g = c.createLinearGradient(36, -40, -26, 40); skin.forEach((s, i) => g.addColorStop(i / 2, s)); c.fillStyle = g; c.fill(art.face);
  c.fillStyle = 'rgb(90 30 30 / 0.2)'; c.fill(art.jaw); c.fillStyle = 'rgb(90 34 26 / 0.42)'; c.fill(art.nose);
  c.strokeStyle = 'rgb(84 26 26 / 0.85)'; c.lineWidth = 2.4; c.stroke(art.mouth);
  for (const [x, w] of [[4, 1], [30, 0.72]]) { c.save(); c.translate(x, 0); c.scale(w, 1); c.fillStyle = '#fffdf4'; c.beginPath(); c.ellipse(0, 0, 8.6, 5.6, -0.1, 0, TAU); c.fill(); disc(c, 2.4, -0.4, 4.6, '#3a2115'); disc(c, 4, -2, 1.4, '#fff'); c.strokeStyle = '#1b1016'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-9.6, 1); c.quadraticCurveTo(0, -10, 10, -2); c.stroke(); c.restore(); }
  line(c, [-11, -14, 0, -19, 11, -15], 3.6, hair[0]); line(c, [25, -16, 32, -19, 38, -17], 3.2, hair[0]);
  c.fillStyle = skin[1]; c.fill(art.ear); c.strokeStyle = skin[2]; c.lineWidth = 1.7; c.stroke(art.ear);
  if (cut === 'cap') { // A leather flying cap, strapped under the chin
    line(c, [-27, 4, -14, 34, 6, 52], 4.4, '#4a2812'); c.fillStyle = '#6b3a1b'; c.fill(CAP); line(c, [-40, -18, -20, -40, 8, -48, 34, -36], 3.2, '#a5693a'); line(c, [-12, -70, -16, -30], 2.4, '#3c1d0c'); c.fillStyle = '#5a2f15'; c.beginPath(); c.ellipse(-29, 1, 11, 16, 0.1, 0, TAU); c.fill();
  } else { c.fillStyle = hair[0]; c.fill(CAP); for (const [x, y, u, v] of [[-30, -10, -36, -38], [-22, -26, -16, -58], [-4, -42, 10, -62], [16, -44, 26, -56]]) line(c, [x, y, (x + u) / 2 - 4, (y + v) / 2, u, v], 3.4, hair[1]); }
  c.restore();
}

function paintRider(c: Ctx, turn: number, reach: number, kit?: Kit) {
  const q = (color: string) => (kit?.team === 'emerald' && EMERALD[color]) || color;
  const f = (p: number, a: number) => Math.sin(turn + p) * a;
  const ink = (d: Path2D, color: string, width: number) => { c.strokeStyle = color; c.lineWidth = width; c.stroke(d); };
  const wash = (x0: number, y0: number, x1: number, y1: number, ...stops: string[]) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  c.lineCap = c.lineJoin = 'round';
  // Far arm and far leg
  line(c, [26, -46, 42, -22, 62, -7], 10, q('#4a0810')); disc(c, 65, -6, 6, '#3a1d10');
  line(c, [-8, -4, 28, 3, 2, 19], 10, '#a3916f'); line(c, [6, 17, -20, 25, -33, 21], 10, '#26120a');
  // Scarlet robes, a size too big, with a gold lining
  const robe = (drop: number, color: string | CanvasGradient) => {
    c.fillStyle = color; c.beginPath(); c.moveTo(24, -60);
    c.bezierCurveTo(-8, -70, -40, -62 + f(0.8, 5), -74, -66 + f(1.9, 10)); c.bezierCurveTo(-98, -68 + f(2.4, 12), -118, -56 + f(3, 13), -152, -64 + f(3.6, 15));
    c.bezierCurveTo(-140, -52 + drop * 0.6 + f(3.7, 12), -144, -42 + drop + f(3.8, 12), -128, -35 + drop + f(3.7, 13)); c.bezierCurveTo(-134, -28 + drop + f(3.6, 11), -124, -20 + drop + f(3.4, 11), -110, -18 + drop + f(3.2, 12));
    c.bezierCurveTo(-86, -28 + drop + f(2.4, 9), -56, -10 + drop * 0.6 + f(1.4, 5), -18, -3); c.fill();
  };
  robe(15, wash(-140, 0, -20, 0, q('#f3c65a'), q('#a8701c'))); robe(9, q('#4a0810')); robe(0, wash(-60, -72, -70, -8, q('#e0353a'), q('#b3161f'), q('#6b0c15')));
  // Folds: a shadow with a lit ridge above it
  for (const [y, p, w, reachBack] of [[-54, 0, 5, 118], [-40, 0.7, 7, 126], [-25, 1.3, 5, 104]]) {
    const fold = (dy: number) => { c.beginPath(); c.moveTo(-6, y + dy); c.bezierCurveTo(-40, y - 6 + dy + f(1 + p, 4), -68, y + 3 + dy + f(2 + p, 8), -reachBack, y - 2 + dy + f(3 + p, 12)); };
    fold(0); c.strokeStyle = q('rgb(66 4 14 / 0.5)'); c.lineWidth = w; c.stroke(); fold(-w * 0.8); c.strokeStyle = q('rgb(255 132 108 / 0.34)'); c.lineWidth = w * 0.42; c.stroke();
  }
  // The broom: polished mahogany and neat, straight twigs
  c.fillStyle = wash(0, -8, 0, 32, '#d9a75c', '#a56f33', '#5f3a16'); c.beginPath(); c.moveTo(-58, 5); c.bezierCurveTo(-82, -9, -116, -7, -168, 9 + f(0, 2)); c.lineTo(-154, 12); c.lineTo(-172, 17 + f(1, 2)); c.lineTo(-154, 20); c.lineTo(-164, 27 + f(2, 2)); c.bezierCurveTo(-116, 33, -82, 29, -58, 15); c.fill();
  for (let i = 0; i < 9; i++) { const y = -3 + i * 3.4; line(c, [-64, 7 + i * 0.8, -104, y + 1, -150 - (i % 3) * 5, y + 5], 1.1, i % 2 ? '#5a3614' : '#f0cd8c'); }
  ink(art.handle, '#2c130a', 8.5); ink(art.handle, '#6e2f18', 6.4); ink(art.shine, '#c9764a', 1.8);
  c.fillStyle = wash(0, 0, 0, 20, '#ffe08a', '#c98f22', '#7d520e'); c.fillRect(-71, 0, 5, 20); c.fillRect(-62, 2, 4, 16);
  // Near leg: thin, with a knobbly knee
  line(c, [-15, -5, 25, 8], 14, '#e8d9b6'); line(c, [25, 9, -8, 27], 10.5, '#e8d9b6'); line(c, [-13, 0, 16, 9], 3, '#b7a27a'); disc(c, 27, 9, 9, '#6b3a1b'); disc(c, 29, 6.5, 5, '#a5693a'); line(c, [20, 3, 21, 17], 2.4, '#3c1d0c');
  line(c, [6, 20, -20, 31], 12.5, '#3f1e0e'); line(c, [-20, 31, -39, 23], 10.5, '#3f1e0e'); line(c, [4, 17, -18, 27], 2.6, '#8b5530'); line(c, [-22, 27, -36, 21], 2.2, '#8b5530'); line(c, [6, 13, 10, 25], 3.4, '#6b3a1b');
  // Body
  c.fillStyle = wash(10, -60, -6, 4, q('#df3339'), q('#a5131d'), q('#670b14')); c.fill(art.torso); c.fillStyle = q('rgb(56 3 12 / 0.4)'); c.fill(art.shade); ink(art.sash, '#3f1e0e', 6); ink(art.sash, q('#d9a13a'), 1.8);

  if (kit) paintOther(c, turn, kit); else {
  // The head: a thin face, turned a little toward us
  c.save(); c.translate(58, -89); c.rotate(-0.03 + f(0.4, 0.012)); c.scale(0.72, 0.72);
  const blown = (x: number, y: number) => { const w = Math.max(0, (-x - 18) / 34); return [x - w * 2, y + Math.sin(turn + x * 0.08 + y * 0.05) * 3.2 * w]; };
  c.fillStyle = wash(-20, 20, 10, 60, '#c98f6b', '#8f5a45'); c.fill(art.neck);
  c.fillStyle = wash(36, -40, -26, 40, '#ffe6c8', '#f6cda8', '#d79a77'); c.fill(art.face);
  c.fillStyle = 'rgb(158 78 66 / 0.26)'; c.fill(art.jaw); c.fillStyle = 'rgb(150 74 66 / 0.2)'; c.fill(art.hollow);
  c.fillStyle = 'rgb(224 104 84 / 0.2)'; c.beginPath(); c.ellipse(2, 21, 9, 5, 0.5, 0, TAU); c.ellipse(31, 19, 4, 4.5, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgb(176 96 70 / 0.5)'; c.fill(art.nose); line(c, [25, -6, 32, 14], 1.8, '#ffeed8'); line(c, [21, 17, 25, 19, 30, 17], 1.8, '#9c5640');
  ink(art.mouth, '#8a3f39', 2.3); line(c, [14, 39, 22, 37.5], 1.6, 'rgb(150 74 66 / 0.5)');
  ink(art.scar, '#a5262a', 1.7);
  // Almond eyes, very green, behind big round glasses
  for (const [x, w] of [[4, 1], [31, 0.72]]) {
    c.save(); c.translate(x, 0); c.scale(w, 1);
    disc(c, 0, 0, 15.5, 'rgb(236 246 255 / 0.2)');
    c.beginPath(); c.moveTo(-10, 2.5); c.bezierCurveTo(-5, -7.5, 5, -9.5, 11, -2); c.bezierCurveTo(6, 6, -3, 7.4, -10, 2.5); c.fillStyle = '#fffdf4'; c.fill(); c.save(); c.clip();
    disc(c, 2.6, -1, 6.4, '#0c5a35'); disc(c, 2.6, -0.4, 5.2, '#22a55a'); disc(c, 2.2, 1.4, 2.8, '#7be08f'); disc(c, 2.8, -1, 2.6, '#07130d'); disc(c, 5, -3.4, 1.7, '#fff'); c.restore();
    c.strokeStyle = '#1b1016'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-10.6, 2.6); c.bezierCurveTo(-5, -8, 5, -10, 11.8, -2.4); c.stroke();
    c.strokeStyle = '#1a1418'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 15.5, 0, TAU); c.stroke(); c.strokeStyle = 'rgb(190 200 226 / 0.75)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 15.8, -2.5, -0.9); c.stroke();
    c.strokeStyle = 'rgb(255 255 255 / 0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, 8); c.lineTo(-4, 12); c.stroke(); c.restore();
  }
  line(c, [-12, -2, -28, -5], 3, '#1a1418'); line(c, [18, -3, 21, -3], 3, '#1a1418');
  // The tape that holds them together
  c.save(); c.translate(19.6, -3); c.rotate(-0.22); c.fillStyle = '#fbf4df'; c.fillRect(-4.2, -5, 8.4, 9.6); c.strokeStyle = '#c9b98f'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-1.4, -5); c.lineTo(-1.4, 4.6); c.moveTo(1.6, -5); c.lineTo(1.6, 4.6); c.stroke(); c.restore();
  // Brows
  c.fillStyle = '#17121b'; for (const d of ['M-12-17L-2-23C5-25 11-23 15-19C9-20 2-19-10-14Z', 'M25-20C29-24 35-25 40-22C36-21 31-20 26-16Z']) c.fill(at(d));
  c.fillStyle = '#e9b48e'; c.fill(art.ear); c.strokeStyle = '#a5644a'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-32, -8); c.quadraticCurveTo(-34, 2, -27, 9); c.stroke();
  // Hair
  c.beginPath(); let [px, py] = blown(HAIR[0], HAIR[1]); c.moveTo(px, py);
  for (let i = 2; i < HAIR.length; i += 2) { const [x, y] = blown(HAIR[i], HAIR[i + 1]), out = (i / 2) % 2 ? 0.24 : -0.2; c.quadraticCurveTo((x + px) / 2 - (y - py) * out, (y + py) / 2 + (x - px) * out, x, y); px = x; py = y; }
  c.closePath(); c.fillStyle = wash(30, -90, -40, 10, '#2c2c42', '#15131d', '#0b090f'); c.fill();
  for (const [i, [x, y, u, v]] of LOCKS.entries()) {
    // Each lock is a sliver that thins out toward its tip: a body, then the light along its upper edge
    const [ex, ey] = blown(u, v), dx = ex - x, dy = ey - y, bow = i > 8 ? -1 : 1;
    const sliver = (from: number, near: number, far: number, to: number, color: string) => { c.fillStyle = color; c.beginPath(); c.moveTo(x + dx * from, y + dy * from); c.quadraticCurveTo(x + dx * 0.62 - dy * near * bow, y + dy * 0.62 + dx * near * bow, x + dx * to, y + dy * to); c.quadraticCurveTo(x + dx * 0.6 - dy * far * bow, y + dy * 0.6 + dx * far * bow, x + dx * from, y + dy * from); c.fill(); };
    sliver(0.05, 0.26, 0.02, 0.96, '#26263a'); sliver(0.2, 0.25, 0.14, 0.94, i < 5 || i > 10 ? '#5b618e' : '#393b58'); sliver(0.1, -0.08, 0.0, 0.92, '#07060b');
  }
  c.restore();
  }

  // Hood, then the near arm: a loose sleeve, a thin wrist, a leather guard and a glove
  c.fillStyle = wash(20, -70, 40, -42, q('#d92f36'), q('#7a0e18')); c.fill(art.hood); c.fillStyle = q('#e2a938'); c.fill(art.hoodIn);
  const ex = 45 + reach * 22, ey = -18 - reach * 26, hx = 78 + reach * 42, hy = -8 - reach * 42, gx = (n: number) => ex + (hx - ex) * n, gy = (n: number) => ey + (hy - ey) * n;
  line(c, [gx(0.3), gy(0.3), gx(0.9), gy(0.9)], 8.5, '#6b3a1b'); line(c, [gx(0.45), gy(0.45) - 2, gx(0.85), gy(0.85) - 2], 2, '#b27a45');
  line(c, [19, -45, ex, ey], 16, q('#750d17')); line(c, [20, -47, ex, ey - 2], 13, q('#c9222b'));
  const nx = -(hy - ey) * 0.26, ny = (hx - ex) * 0.26; c.fillStyle = wash(ex, ey - 10, ex, ey + 14, q('#d92f36'), q('#7a0e18')); c.beginPath(); c.moveTo(ex - 4 - nx * 0.7, ey - 1 - ny * 0.7); c.lineTo(gx(0.52) - nx, gy(0.52) - ny); c.lineTo(gx(0.42) + nx * 1.5, gy(0.42) + ny * 1.5 + f(1, 1.5)); c.lineTo(ex - 5 + nx * 0.6, ey + ny * 0.9); c.fill();
  line(c, [gx(0.52) - nx, gy(0.52) - ny, gx(0.42) + nx * 1.5, gy(0.42) + ny * 1.5 + f(1, 1.5)], 3, q('#eeb845')); line(c, [22, -51, ex - 2, ey - 6], 2.4, q('rgb(255 140 112 / 0.5)'));
  disc(c, hx, hy, 6.8, '#4b2512');
  if (reach > 0.3) for (const a of [-0.95, -0.45, 0.05, 0.6]) line(c, [hx + 2, hy, hx + Math.cos(a) * 14, hy + Math.sin(a) * 14], 3.8, '#4b2512'); else { line(c, [hx - 3, hy + 4, hx + 5, hy + 4], 5, '#4b2512'); line(c, [hx - 3, hy - 3, hx + 3, hy - 4], 1.8, '#9a6236'); }
  if (kit?.role === 'beat') { line(c, [hx - 6, hy + 8, hx + 20, hy - 46], 9, '#4a2510'); line(c, [hx + 6, hy - 18, hx + 21, hy - 50], 15, '#7a4522'); line(c, [hx + 4, hy - 20, hx + 17, hy - 48], 3, '#c08a55'); disc(c, hx, hy, 7.5, '#4b2512'); }
  if (kit?.role === 'keep') disc(c, hx + 5, hy, 11, '#5d3218');
}

/**
 * Someone on a broom, flying right. The middle of the body is 0,0.
 * Each pose is painted once like a pastel drawing, with light, shadow and grain, and then reused.
 */
const POSES = 12, L = -180, T = -178, WIDE = 340, HIGH = 226;
let painted = new Map<string, HTMLCanvasElement>(), paintedAt = 0;
function sprite(name: string, px: number, pose: number, poses: number, reach: number, kit?: Kit) {
  const key = `${name}${pose}`; let sheet = painted.get(key);
  if (!sheet) {
    sheet = layer(WIDE, HIGH, px, (s) => {
      s.translate(-L, -T); paintRider(s, (pose / poses) * TAU, reach, kit);
      s.globalCompositeOperation = 'source-atop';
      const lit = s.createLinearGradient(110, -170, -90, 40); lit.addColorStop(0, 'rgb(255 226 150 / 0.24)'); lit.addColorStop(0.42, 'rgb(255 226 150 / 0)'); lit.addColorStop(1, 'rgb(22 10 52 / 0.34)'); s.fillStyle = lit; s.fillRect(L, T, WIDE, HIGH);
      // Grain, kept faint on the face
      const rub = (alpha: number) => { s.save(); s.globalAlpha = alpha; s.scale(0.36, 0.36); s.fillStyle = s.createPattern(chalk(), 'repeat')!; s.fillRect(L / 0.36, T / 0.36, WIDE / 0.36, HIGH / 0.36); s.restore(); };
      rub(0.22); s.beginPath(); s.rect(L, T, WIDE, HIGH); s.ellipse(64, -84, 22, 34, 0, 0, TAU); s.clip('evenodd'); rub(0.42);
    });
    painted.set(key, sheet);
  }
  return sheet;
}
const beat = (t: number, n: number) => Math.floor((((t * 9) / TAU) % 1) * n);
export function rider(c: Ctx, t: number, reach: number, size: number) {
  const px = Math.min(Math.ceil(size * 4) / 4, 3); if (px > paintedAt) { painted = new Map(); paintedAt = px; }
  const arm = Math.round(Math.min(Math.max(reach, 0), 1) * 4);
  c.drawImage(sprite(`me${arm}-`, paintedAt, beat(t, POSES), POSES, arm / 4), L, T, WIDE, HIGH);
}
const ARM = { chase: 0.55, beat: 0.75, keep: 1, seek: 0.8 };
/** Paints one more pose ahead of time, so nothing has to be painted in the middle of a match. */
let ahead = 0;
export function warm() {
  if (!paintedAt) return; const names = Object.keys(kits) as (keyof typeof kits)[], n = ahead++ % (names.length * 6 + POSES * 5), i = n - names.length * 6;
  if (i < 0) { const who = names[Math.floor(n / 6)], kit: Kit = kits[who]; sprite(who, Math.min(Math.max(paintedAt, 1), 2), n % 6, 6, ARM[kit.role], kit); } else sprite(`me${Math.floor(i / POSES)}-`, paintedAt, i % POSES, POSES, Math.floor(i / POSES) / 4);
}
/** Anyone else, facing right (1) or left (-1). */
export function flyer(c: Ctx, who: keyof typeof kits, x: number, y: number, scale: number, facing: 1 | -1, t: number, tilt = 0) {
  const kit: Kit = kits[who], px = Math.min(Math.max(paintedAt, 1), 2);
  c.save(); c.translate(x, y); c.scale(scale * facing, scale); c.rotate(tilt);
  c.drawImage(sprite(who, px, beat(t + who.length, 6), 6, ARM[kit.role], kit), L, T, WIDE, HIGH); c.restore();
}
/** The scarlet leather ball. */
export function redBall(c: Ctx, x: number, y: number, r: number, spin: number) {
  c.save(); c.translate(x, y); const g = c.createRadialGradient(-r * 0.4, -r * 0.45, 1, 0, 0, r); g.addColorStop(0, '#ff8f78'); g.addColorStop(0.4, '#c9222b'); g.addColorStop(1, '#5c0912');
  disc(c, 0, 0, r + 2.2, '#2a0608'); disc(c, 0, 0, r, g); c.rotate(spin); c.strokeStyle = 'rgb(58 6 12 / 0.75)'; c.lineWidth = 2.2;
  for (const a of [0.3, 2.4, 4.5]) { c.beginPath(); c.arc(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15, r * 0.8, a + Math.PI - 0.95, a + Math.PI + 0.95); c.stroke(); } c.restore();
}
export function hoop(c: Ctx, x: number, y: number, r: number, H: number, near: boolean, lit: number) {
  if (!near) { c.fillStyle = '#8f641a'; c.fillRect(x - 5, y + r, 10, H - y); c.fillStyle = '#e0ac3f'; c.fillRect(x - 5, y + r, 4, H - y); }
  c.lineCap = 'butt'; c.strokeStyle = near ? '#f0bd45' : '#a87420'; c.lineWidth = 13 + lit * 6;
  c.beginPath(); c.ellipse(x, y, r * 0.3, r, 0, near ? Math.PI / 2 : -Math.PI / 2, near ? -Math.PI / 2 : Math.PI / 2); c.stroke();
  if (near) { c.strokeStyle = '#fff0c4'; c.lineWidth = 3; c.beginPath(); c.ellipse(x - 2, y, r * 0.3, r, 0, 2, 4.2); c.stroke(); }
}

export function ironBall(c: Ctx, x: number, y: number, r: number, spin: number) {
  const g = c.createRadialGradient(x - r * 0.4, y - r * 0.45, 2, x, y, r); g.addColorStop(0, '#9a8f8a'); g.addColorStop(0.35, '#4a4040'); g.addColorStop(1, '#120c0c');
  disc(c, x, y, r + 3, 'rgb(255 236 200 / 0.35)'); disc(c, x, y, r, g);
  c.save(); c.translate(x, y); c.rotate(spin); c.strokeStyle = 'rgb(0 0 0 / 0.5)'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, r * 0.35, r - 1, 0, 0, TAU); c.stroke(); for (const a of [0, 1.57, 3.14, 4.71]) disc(c, Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, 2.6, '#8a7f7a'); c.restore();
}

export function goldBall(c: Ctx, x: number, y: number, t: number, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k);
  const g = c.createRadialGradient(0, 0, 8, 0, 0, 74); g.addColorStop(0, 'rgb(255 226 130 / 0.75)'); g.addColorStop(1, 'rgb(255 226 130 / 0)'); c.fillStyle = g; c.fillRect(-74, -74, 148, 148);
  const flap = Math.sin(t * 46) * 0.55;
  for (const side of [-1, 1]) { c.save(); c.scale(side, 1); c.rotate(-0.5 + flap); c.fillStyle = 'rgb(255 250 232 / 0.92)'; c.strokeStyle = '#c9962f'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(10, -2); c.bezierCurveTo(26, -26, 50, -26, 66, -14); c.quadraticCurveTo(54, -10, 52, -6); c.quadraticCurveTo(42, -4, 40, 0); c.quadraticCurveTo(26, 2, 12, 5); c.fill(); c.stroke(); c.restore(); }
  const b = c.createRadialGradient(-5, -6, 1, 0, 0, 16); b.addColorStop(0, '#fffbe6'); b.addColorStop(0.4, '#f5c64f'); b.addColorStop(1, '#a56c12'); disc(c, 0, 0, 16, b);
  c.strokeStyle = 'rgb(120 72 8 / 0.65)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, 0, 6, 15, 0.4, 0, TAU); c.stroke(); c.restore();
}

/** Cloth on two poles. `up` runs from 0, behind the crowd, to 1. */
export function banner(c: Ctx, text: string, x: number, y: number, w: number, t: number, up: number, bad: boolean, font: string) {
  const h = 108, lift = (1 - up) * 260, wave = (p: number) => Math.sin(t * 3 + p * 5) * 5;
  c.save(); c.translate(x, y + lift);
  for (const px of [10, w - 10]) { c.fillStyle = '#5d351a'; c.fillRect(px - 5, -14, 10, 230); disc(c, px, -16, 8, '#e0ac3f'); }
  const edge = (inset: number) => { c.beginPath(); for (let i = 0; i <= 12; i++) c.lineTo(inset + (i / 12) * (w - inset * 2), inset + wave(i / 12)); for (let i = 12; i >= 0; i--) c.lineTo(inset + (i / 12) * (w - inset * 2), h - inset + wave(i / 12)); c.closePath(); };
  c.fillStyle = bad ? '#241716' : '#fbf1d6'; edge(0); c.fill(); c.strokeStyle = bad ? '#f08a6c' : '#a3161d'; c.lineWidth = 4; edge(9); c.stroke();
  c.fillStyle = bad ? '#fbe0d2' : '#7c1219'; c.textAlign = 'center'; c.textBaseline = 'middle';
  let size = 41; do { size -= 1; c.font = `700 ${size}px ${font}`; } while (c.measureText(text).width > w - 56 && size > 20);
  c.fillText(text, w / 2, h / 2 + wave(0.5) + 2); c.restore();
}
