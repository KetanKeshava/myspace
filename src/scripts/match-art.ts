/** Every drawing in the match. Units are world units: the stage is always 900 or 1150 tall. */
export type Ctx = CanvasRenderingContext2D;
export interface Sky { top: string; mid: string; low: string; far: string; near: string; wood: string; window: string; night: boolean }
export const night: Sky = { top: '#0c0f26', mid: '#2b1a3f', low: '#8a3a2c', far: '#1a1430', near: '#150e22', wood: '#2c1a1c', window: '#f0bd45', night: true };
export const day: Sky = { top: '#e79a4c', mid: '#f3c077', low: '#fbe6b4', far: '#c98d58', near: '#a5683d', wood: '#7a4a2a', window: '#fff3da', night: false };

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

export interface Scene { sky: HTMLCanvasElement; castle: HTMLCanvasElement; towers: HTMLCanvasElement; rows: HTMLCanvasElement[]; rail: HTMLCanvasElement }
export const TILE = 1680, STAND = 0.76;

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
  // Tall spectator towers in each color of the crowd.
  const towers = layer(TILE, H, k, (c) => {
    const cloths = [['#7c1219', '#e0ac3f'], ['#2a3768', '#c9b58a'], ['#24432f', '#d8d2b0'], ['#7c1219', '#e0ac3f']], r = dice(31);
    cloths.forEach(([a, b], i) => {
      const x = 170 + i * 420, top = H * [0.4, 0.47, 0.37, 0.45][i], w = 126;
      c.fillStyle = s.wood; c.fillRect(x - w / 2 - 8, top + 56, w + 16, 16);
      for (let j = 0; j < 6; j++) { c.fillStyle = j % 2 ? b : a; c.fillRect(x - w / 2 + (j * w) / 6, top + 66, w / 6 + 0.5, H); }
      for (let j = 0; j < 7; j++) disc(c, x - w / 2 + 10 + j * 17.5, top + 48 - r() * 8, 8.5, ['#3b2016', '#8a5530', '#c9986a'][Math.floor(r() * 3)]);
      c.fillStyle = s.wood; c.fillRect(x - w / 2 - 2, top, 6, 60); c.fillRect(x + w / 2 - 4, top, 6, 60);
      c.fillStyle = a; c.beginPath(); c.moveTo(x - w / 2 - 16, top + 6); c.lineTo(x, top - 74); c.lineTo(x + w / 2 + 16, top + 6); c.fill();
      c.fillStyle = b; c.beginPath(); c.moveTo(x - w / 6, top + 6); c.lineTo(x, top - 74); c.lineTo(x + w / 6, top + 6); c.fill();
      c.beginPath(); c.moveTo(x, top - 112); c.lineTo(x + 40, top - 100); c.lineTo(x, top - 88); c.fill(); c.fillStyle = s.wood; c.fillRect(x - 2, top - 114, 4, 44);
    });
    // They stand in the distance, so the air takes some of their color.
    c.globalCompositeOperation = 'source-atop'; c.globalAlpha = s.night ? 0.5 : 0.36; c.fillStyle = s.night ? '#21142f' : '#f3c077'; c.fillRect(0, 0, TILE, H);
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
  return { sky, castle, towers, rows, rail };
}

/** The rider's still parts, drawn once as paths. The head is drawn at twice its size and scaled down. */
const at = (d: string) => new Path2D(d);
const art = {
  torso: at('M-30-8C-34-26-14-50 14-59C26-62 40-58 44-49C46-38 34-26 22-16C14-8 6 0-2 3C-12 4-26 2-30-8Z'),
  shade: at('M-30-8C-20-8-2-14 12-24C26-33 38-42 44-49C46-38 34-26 22-16C14-8 6 0-2 3C-12 4-26 2-30-8Z'),
  sash: at('M-31-15C-22-12-10-4-6 3'),
  collar: at('M29-61C36-52 47-49 57-53'),
  handle: at('M-62 9C-20 13 20 9 58 0C82-6 98-13 124-14'),
  shine: at('M-54 7C-18 10 20 6 58-3C82-9 98-16 122-17'),
  neck: at('M-26 14L-32 50C-16 61 2 60 16 48L18 38Z'),
  face: at('M-32-32C-35-8-32 15-21 31C-13 42-2 50 11 51C23 51 32 43 37 30C41 18 42 4 41-10C41-28 37-42 26-50L-20-50Z'),
  cheek: at('M-32-20C-33 4-29 20-21 31C-13 42-2 50 11 51C17 51 22 49 26 46C12 47-2 40-11 28C-19 17-23 0-22-20Z'),
  ear: at('M-25-5C-31-13-40-9-39 1C-38 10-34 18-28 17C-24 16-23 8-23 2Z'),
  brow: at('M-15-14C-9-20 3-22.5 15-17.5C17-16 16-12.5 14-12.5C5-16-5-15.5-13-11.5C-15-11-16-12.5-15-14Z'),
  browFar: at('M25-17C31-22 38-21 42-16C43-14 41-12.5 39.5-13.5C36-16 31-15.5 27-12.5C24-12 23.5-15 25-17Z'),
  nose: at('M27 2C29 8 33 13 32 17C31 20 26 21 23 18'),
  bridge: at('M23-8C21 2 20 10 21 17C24 21 30 21 32 17C33 13 29 8 27 2C25-2 25-6 26-9Z'),
  mouth: at('M7 30C12 33 17 32.5 20 32C24 32.5 28 31 30 28'),
  lip: at('M12 34.5C16 38 23 37.5 27 33.5C22 35 17 35.5 12 34.5Z'),
  scar: at('M20-38L16.5-31.5L20.5-31L17-24.5'),
};

/** The hair: a start point, then curves. The further back a point is, the more the wind moves it. */
const mop = [41, -22, 42, -32, 44, -46, 39, -57, 33, -71, 17, -79, 0, -79, -12, -81, -23, -78, -31, -72, -38, -74, -46, -71, -52, -65, -48, -64, -46, -62, -45, -59, -53, -57, -60, -51, -64, -42, -59, -43, -55, -42, -53, -39, -59, -32, -63, -23, -63, -13, -59, -16, -55, -17, -52, -16, -54, -6, -54, 5, -50, 15, -47, 11, -44, 9, -41, 9, -42, 17, -40, 25, -35, 31, -34, 22, -33, 12, -33, 2, -30, -4, -27, -2, -25, 11, -22, 2, -23, -8, -22, -16, -21, -21, -19, -19, -18, -12, -17, -20, -14, -28, -10, -33, -10, -27, -8, -21, -4, -16, -3, -25, 1, -33, 6, -38, 7, -31, 9, -26, 12, -22, 13, -30, 16, -38, 20, -43, 22, -40, 24, -36, 27, -30, 28, -35, 28, -39, 29, -43, 34, -39, 38, -32, 41, -22];
/** Single locks, lighter where the light catches them. */
const locks = [[24, -72, 6, -70, -6, -56, -12, -36], [8, -76, -14, -72, -28, -56, -30, -30], [-10, -76, -32, -68, -44, -50, -52, -34], [-30, -66, -44, -50, -46, -30, -54, -14], [24, -73, 16, -70, 2, -60, -6, -38], [28, -69, 22, -63, 16, -56, 13, -40], [31, -66, 36, -58, 38, -46, 38, -34], [-32, -42, -42, -26, -42, -8, -44, 6]];

/** Someone on a broom, flying right. The middle of the body is 0,0. */
export function rider(c: Ctx, t: number, reach: number) {
  const f = (p: number, a: number) => Math.sin(t * 9 + p) * a;
  const ink = (d: Path2D, color: string, width: number) => { c.strokeStyle = color; c.lineWidth = width; c.stroke(d); };
  c.lineCap = c.lineJoin = 'round';
  // Far arm and far leg
  line(c, [28, -44, 44, -20, 62, -6], 13, '#5b0b11'); disc(c, 65, -5, 7, '#4a2712');
  line(c, [-8, -2, 30, 4, 2, 20], 13, '#b9a987'); line(c, [8, 17, -20, 25, -34, 21], 12, '#33190c');
  // Robes streaming behind: gold lining, then the crimson outside
  const robe = (drop: number, color: string | CanvasGradient) => {
    c.fillStyle = color; c.beginPath(); c.moveTo(26, -60);
    c.bezierCurveTo(-8, -68, -40, -60 + f(0.8, 5), -74, -62 + f(1.9, 10)); c.bezierCurveTo(-98, -63 + f(2.4, 12), -116, -52 + f(3, 13), -146, -58 + f(3.6, 15));
    c.bezierCurveTo(-134, -48 + drop * 0.6 + f(3.7, 12), -140, -40 + drop + f(3.8, 12), -126, -33 + drop + f(3.7, 13)); c.bezierCurveTo(-130, -27 + drop + f(3.6, 11), -124, -22 + drop + f(3.4, 11), -112, -19 + drop + f(3.2, 12));
    c.bezierCurveTo(-86, -28 + drop + f(2.4, 9), -56, -10 + drop * 0.6 + f(1.4, 5), -18, -2); c.fill();
  };
  robe(13, '#e0a534'); robe(8, '#5b0b11');
  const red = c.createLinearGradient(0, -64, 0, 6); red.addColorStop(0, '#c8242d'); red.addColorStop(1, '#7c1018'); robe(0, red);
  for (const [y, p, w] of [[-50, 0, 3], [-36, 0.7, 4]]) { c.strokeStyle = 'rgb(70 6 12 / 0.55)'; c.lineWidth = w; c.beginPath(); c.moveTo(-10, y); c.bezierCurveTo(-40, y - 5 + f(1 + p, 4), -68, y + 3 + f(2 + p, 8), -104 - w * 4, y - 1 + f(3 + p, 12)); c.stroke(); }
  // Broom
  c.fillStyle = '#a8763a'; c.beginPath(); c.moveTo(-58, 5); c.bezierCurveTo(-82, -10, -116, -8, -164, 8 + f(0, 2)); c.lineTo(-150, 11); c.lineTo(-168, 17 + f(1, 2)); c.lineTo(-150, 19); c.lineTo(-160, 27 + f(2, 2)); c.bezierCurveTo(-116, 34, -82, 30, -58, 15); c.fill();
  c.fillStyle = '#cf9d55'; c.beginPath(); c.moveTo(-58, 5); c.bezierCurveTo(-82, -10, -116, -8, -164, 8 + f(0, 2)); c.bezierCurveTo(-120, 4, -86, 6, -58, 10); c.fill();
  for (const y of [-1, 6, 13, 21]) line(c, [-66, 10 + (y - 10) * 0.3, -104, y + 1, -148, y + 6], 1.6, '#6e4419');
  ink(art.handle, '#43220f', 9); ink(art.handle, '#6d3c1c', 6.5); ink(art.shine, '#a86a3a', 2);
  c.fillStyle = '#f0bd45'; c.fillRect(-71, 0, 5, 20); c.fillRect(-62, 2, 4, 16); line(c, [-6, 15, -18, 20], 3.5, '#f0bd45');
  // Near leg: cream breeches, a leather knee guard and a tall boot
  line(c, [-16, -4, 26, 11], 19, '#efe3c6'); line(c, [24, 12, -10, 28], 14, '#efe3c6'); line(c, [-12, 2, 14, 12], 4, '#cdbb92');
  line(c, [19, 7, 29, 11, 22, 17], 13, '#7a4722'); line(c, [22, 6, 31, 11], 3, '#b27a45');
  line(c, [6, 21, -20, 32], 15, '#54290f'); line(c, [-20, 32, -40, 24], 12, '#54290f'); line(c, [7, 14, 11, 26], 4, '#7a4722'); line(c, [-22, 27, -36, 21], 2.5, '#8b5530');
  // Body
  c.fillStyle = red; c.fill(art.torso); c.fillStyle = 'rgb(60 5 10 / 0.36)'; c.fill(art.shade); ink(art.sash, '#54290f', 7); ink(art.sash, '#f0bd45', 2);
  // Head, turned a little toward us
  c.save(); c.translate(62, -90); c.rotate(-0.04 + f(0.4, 0.012)); c.scale(0.7, 0.7);
  const bend = (n: number[]) => { const out: number[] = []; for (let i = 0; i < n.length; i += 2) { const w = Math.max(0, (-n[i] - 24) / 30); out.push(n[i] - w * 2, n[i + 1] + Math.sin(t * 9 + n[i] * 0.09 + n[i + 1] * 0.05) * 3.4 * w); } return out; };
  const curve = (n: number[]) => { const q = bend(n); c.beginPath(); c.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 6) c.bezierCurveTo(q[i], q[i + 1], q[i + 2], q[i + 3], q[i + 4], q[i + 5]); };
  c.fillStyle = '#d9a688'; c.fill(art.neck);
  c.fillStyle = '#f6d3ba'; c.fill(art.face); c.fillStyle = '#e6b597'; c.fill(art.cheek); c.fillStyle = 'rgb(226 128 104 / 0.13)'; c.beginPath(); c.ellipse(-2, 20, 11, 7, 0, 0, TAU); c.ellipse(35, 18, 5, 6, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgb(214 150 118 / 0.42)'; c.fill(art.bridge); ink(art.nose, '#b9775a', 2.2);
  c.fillStyle = '#d98c7c'; c.fill(art.lip); ink(art.mouth, '#93493f', 2.4);
  ink(art.scar, '#b5433a', 2.6);
  // Blue eyes behind thin wire glasses
  for (const [x, w] of [[3, 1], [33.5, 0.74]]) {
    c.save(); c.translate(x, 0); c.scale(w, 1);
    c.beginPath(); c.moveTo(-9, 1.5); c.bezierCurveTo(-5, -8, 6, -9.5, 10, 0.5); c.quadraticCurveTo(1, 8.6, -9, 1.5); c.fillStyle = '#fffdf8'; c.fill(); c.save(); c.clip();
    disc(c, 2.4, -0.6, 5.7, '#2b5d8b'); disc(c, 2.4, 0.2, 4.4, '#5ea6d6'); disc(c, 2.6, -0.4, 2.6, '#0e0b0c'); disc(c, 4.4, -2.6, 1.5, '#fff'); c.restore();
    c.strokeStyle = '#2a1a15'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-9.8, 1.4); c.bezierCurveTo(-5, -8.4, 6, -9.9, 10.8, 0.4); c.stroke(); c.strokeStyle = 'rgb(150 90 66 / 0.6)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-6, -7); c.quadraticCurveTo(1, -11.6, 8.6, -6.6); c.stroke();
    c.fillStyle = 'rgb(255 255 255 / 0.13)'; c.beginPath(); c.arc(0, 0.5, 14.2, 0, TAU); c.fill(); c.strokeStyle = '#2b2422'; c.lineWidth = 2; c.stroke(); c.restore();
  }
  c.strokeStyle = '#26201f'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(17, -2); c.quadraticCurveTo(20, -5, 23.2, -2); c.moveTo(-11, -2); c.lineTo(-30, -4); c.stroke();
  c.fillStyle = '#1f1512'; c.fill(art.brow); c.fill(art.browFar);
  curve(mop); c.fillStyle = '#1d1412'; c.fill();
  c.lineWidth = 2; for (const [i, n] of locks.entries()) { c.strokeStyle = i % 3 ? '#3d2c25' : '#33241f'; curve(n); c.stroke(); }
  c.fillStyle = '#efc3a5'; c.fill(art.ear); c.strokeStyle = '#c58c6d'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-34, -3); c.quadraticCurveTo(-36, 5, -29, 11); c.stroke();
  c.fillStyle = '#1d1412'; c.beginPath(); c.moveTo(-22, -22); c.quadraticCurveTo(-42, -20, -44, -4); c.quadraticCurveTo(-34, -9, -28, -3); c.quadraticCurveTo(-25, 2, -23, 9); c.quadraticCurveTo(-19, -6, -22, -22); c.fill();
  c.restore();
  // Collar, then the near arm: wide sleeve, gold cuff, leather guard and glove
  ink(art.collar, '#8a141c', 12); ink(at('M30-56C37-47 47-44 57-48'), '#f0bd45', 3.4);
  const ex = 46 + reach * 22, ey = -17 - reach * 26, hx = 78 + reach * 42, hy = -8 - reach * 42;
  line(c, [20, -44, ex, ey], 19, '#7c1018'); line(c, [20, -46, ex, ey - 2], 16, '#b81d27'); line(c, [ex, ey, ex + (hx - ex) * 0.42, ey + (hy - ey) * 0.42], 15, '#b81d27');
  const gx = (n: number) => ex + (hx - ex) * n, gy = (n: number) => ey + (hy - ey) * n;
  line(c, [gx(0.5), gy(0.5), gx(0.88), gy(0.88)], 12, '#7a4722'); c.lineCap = 'butt';
  for (const n of [0.42, 0.5]) line(c, [gx(n) - (hy - ey) * 0.22, gy(n) + 7, gx(n) + (hy - ey) * 0.22, gy(n) - 7], 3, '#f0bd45');
  c.lineCap = 'round'; disc(c, hx, hy, 8, '#54290f');
  if (reach > 0.3) for (const a of [-0.95, -0.45, 0.05, 0.6]) line(c, [hx + 3, hy, hx + Math.cos(a) * 15, hy + Math.sin(a) * 15], 4.6, '#54290f'); else line(c, [hx - 3, hy + 4, hx + 5, hy + 5], 6, '#54290f');
}

/** Half of a hoop. The far half is drawn before the rider and the near half after. */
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
