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

/** The Seeker, facing right. The origin sits on the broom, between the hands and the hips. */
export function rider(c: Ctx, t: number, reach: number) {
  const f = (p: number, a: number) => Math.sin(t * 9 + p) * a;
  // Cloak
  c.fillStyle = '#5b0b11'; c.beginPath(); c.moveTo(24, -52); c.bezierCurveTo(-20, -58, -62, -46 + f(1, 6), -118, -30 + f(2.4, 13)); c.bezierCurveTo(-112, -12 + f(2.8, 8), -120, 2 + f(3.2, 8), -108, 14 + f(3.4, 12)); c.bezierCurveTo(-70, 6 + f(2, 6), -40, 4, -8, 2); c.fill();
  c.fillStyle = '#a3161d'; c.beginPath(); c.moveTo(26, -52); c.bezierCurveTo(-20, -60, -62, -48 + f(1, 6), -118, -32 + f(2.4, 13)); c.bezierCurveTo(-108, -20 + f(2.6, 9), -108, -14 + f(2.8, 9), -104, -4 + f(3, 11)); c.bezierCurveTo(-66, -8 + f(2, 6), -34, -8, 0, -6); c.fill();
  c.strokeStyle = '#f0bd45'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-118, -31 + f(2.4, 13)); c.bezierCurveTo(-108, -20 + f(2.6, 9), -108, -14 + f(2.8, 9), -104, -4 + f(3, 11)); c.stroke();
  // Broom
  c.fillStyle = '#b98a4a'; c.beginPath(); c.moveTo(-58, 3); c.bezierCurveTo(-84, -12, -112, -12, -150, -4 + f(0, 2)); c.lineTo(-140, 6); c.lineTo(-154, 12 + f(1, 2)); c.lineTo(-138, 18); c.lineTo(-146, 28 + f(2, 2)); c.bezierCurveTo(-108, 30, -80, 26, -58, 14); c.fill();
  for (const y of [-2, 6, 14, 21]) line(c, [-64, 8 + (y - 8) * 0.25, -138, y + 2], 1.6, '#7d5423');
  c.fillStyle = '#e0ac3f'; c.fillRect(-66, 0, 5, 17); c.fillRect(-57, 1, 4, 15);
  c.strokeStyle = '#5d351a'; c.lineWidth = 8; c.beginPath(); c.moveTo(-60, 8); c.quadraticCurveTo(30, 6, 112, -8); c.stroke();
  c.strokeStyle = '#8f5c33'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-50, 6); c.quadraticCurveTo(30, 3.6, 110, -10); c.stroke();
  // Leg, body, arm
  line(c, [-14, -6, 20, 12, -12, 30], 15, '#e9ddc0'); line(c, [8, 19, -14, 31], 16, '#4a2712'); line(c, [-14, 31, -30, 26], 12, '#4a2712');
  line(c, [-12, -12, 22, -40], 32, '#8a141c');
  c.strokeStyle = '#f0bd45'; c.lineWidth = 4; c.beginPath(); c.moveTo(-24, -24); c.lineTo(-2, 2); c.stroke();
  const hx = 70 + reach * 44, hy = -8 - reach * 34;
  line(c, [22, -40, 46 + reach * 18, -20 - reach * 16, hx, hy], 13, '#a3161d'); line(c, [hx - 9, hy - 1, hx - 2, hy], 14, '#74431f'); disc(c, hx + 5, hy, 7, '#c58a5e');
  // Scarf
  for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, y = (p: number) => -54 - p * 14 + Math.sin(t * 9 + p * 5) * 9 * p; line(c, [28 - a * 74, y(a), 28 - b * 74, y(b)], 11, i % 2 ? '#f0bd45' : '#8a141c'); }
  line(c, [26, -53, 42, -47], 12, '#f0bd45');
  // Head
  disc(c, 46, -68, 18, '#c58a5e'); disc(c, 63, -65, 4, '#c58a5e'); disc(c, 40, -66, 4.5, '#b0764c');
  c.fillStyle = '#23120d'; c.beginPath(); c.moveTo(61, -78); c.bezierCurveTo(56, -94, 34, -94, 27, -78); c.bezierCurveTo(18, -80 + f(1, 2), 12, -76 + f(2, 3), 8, -70 + f(3, 3)); c.bezierCurveTo(18, -68, 24, -62, 30, -58); c.bezierCurveTo(34, -66, 36, -74, 44, -78); c.bezierCurveTo(50, -80, 56, -80, 61, -78); c.fill();
  line(c, [30, -74, 50, -72], 4, '#74431f'); disc(c, 55, -71, 8, '#74431f'); disc(c, 55.5, -71, 5.4, '#f7dd98'); disc(c, 57, -73, 1.8, '#fffaf0');
  c.strokeStyle = '#6b3a22'; c.lineWidth = 2.2; c.beginPath(); c.arc(54, -61, 5, 0.3, 1.7); c.stroke();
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
