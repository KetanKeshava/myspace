// Small drawing kit for the explainer films. Every picture is a function of time, so a frame always comes out the same.
export const W = 1920, H = 1080;
export const C = { cream: '#f6e9cc', paper: '#fbf1d6', ink: '#35160f', red: '#7c1219', bright: '#b3202a', gold: '#f0bd45', navy: '#1d2549', blue: '#2a3768', green: '#24432f', leaf: '#3f7350', tan: '#cdb587', kraft: '#b98a5a', brown: '#8f5c33', dark: '#4a2b1a' };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const io = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
export const out = (p) => 1 - (1 - p) ** 3;
export const pop = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2);
export const mix = (a, b, p) => a + (b - a) * p;
/** Moves through [time, ...values] stops, easing between each. */
export const keys = (t, stops, ease = io) => {
  if (t <= stops[0][0]) return stops[0].slice(1);
  for (let i = 1; i < stops.length; i++) if (t < stops[i][0]) { const p = ease(seg(t, stops[i - 1][0], stops[i][0])); return stops[i].slice(1).map((v, k) => mix(stops[i - 1][k + 1], v, p)); }
  return stops.at(-1).slice(1);
};
export const random = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const g = (x, y, inner, s = 1, r = 0, o = 1) => (o <= 0 || s <= 0 ? '' : `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${r.toFixed(2)}) scale(${typeof s === 'number' ? s.toFixed(4) : s.map((v) => v.toFixed(4)).join(' ')})"${o < 1 ? ` opacity="${o.toFixed(3)}"` : ''}>${inner}</g>`);
export const box = (x, y, w, h, fill, r = 0, more = '') => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" rx="${r}" fill="${fill}" ${more}/>`;
export const dot = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${Math.max(0, r)}" fill="${fill}" ${more}/>`;
export const line = (d, stroke, w = 8, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const shape = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
export const say = (x, y, t, size, fill, { font = 'sans', weight = 640, anchor = 'start', space = -0.01, o = 1 } = {}) => `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${font === 'fell' ? 400 : weight}" text-anchor="${anchor}" letter-spacing="${space}em" fill="${fill}" opacity="${o}">${t}</text>`;
export const tick = (x, y, r, p, bg = C.leaf, fg = '#fff') => g(x, y, dot(0, 0, r, bg) + line(`M${-r * 0.45} ${r * 0.02}l${r * 0.32} ${r * 0.34} ${r * 0.58}-${r * 0.66}`, fg, r * 0.24), pop(p));

/** Words arrive one after another, then the line leaves together. */
export function caption(t, list, fill = C.ink, size = 88) {
  for (const [a, b, text, color] of list) if (t >= a && t < b) {
    const gone = seg(t, b - 0.35, b);
    return text.split('\n').map((row, i, all) => {
      let n = all.slice(0, i).join(' ').split(' ').filter(Boolean).length;
      return `<text x="110" y="${148 + i * size * 1.06 - gone * 16}" font-family="fell" font-size="${size}" letter-spacing="-0.012em" fill="${color ?? fill}">${row.split(' ').map((w) => { const p = out(seg(t, a + n * 0.085, a + n++ * 0.085 + 0.4)); return `<tspan opacity="${(p * (1 - gone)).toFixed(3)}">${w} </tspan>`; }).join('')}</text>`;
    }).join('');
  }
  return '';
}

/** A person, feet at 0,0 and about 300 tall. Angles are in degrees, 0 hanging down. */
export function person({ shirt = C.red, legs = C.navy, skin = '#c98d63', hair = '#2a1512', walk = null, left = 12, right = -12, bendL = 0, bendR = 0, cap = '', held = '', long = false, face = 1 }) {
  const s = walk === null ? 0 : Math.sin(walk) * 24, lift = walk === null ? 0 : Math.abs(Math.cos(walk)) * 6;
  const arm = (x, a, b, thing = '') => g(x, -196, `<path d="M0 0v58" stroke="${shirt}" stroke-width="27" stroke-linecap="round"/>` + g(0, 58, `<path d="M0 0v50" stroke="${skin}" stroke-width="20" stroke-linecap="round"/>${g(0, 58, thing)}`, 1, b), 1, a);
  const leg = (x, a) => g(x, -104, `<path d="M0 0v88" stroke="${legs}" stroke-width="31" stroke-linecap="round"/><path d="M2 98h20" stroke="${C.ink}" stroke-width="17" stroke-linecap="round"/>`, 1, a);
  return g(0, -lift, arm(-38, left + s, bendL) + leg(-17, -s) + leg(17, s)
    + `<path d="M-41-196q0-26 26-26h30q26 0 26 26l5 100h-92z" fill="${shirt}"/>`
    + (long ? shape('M-38-262q-6 62 6 66h62q14-6 8-66z', hair) : '') + `<path d="M0-226v14" stroke="${skin}" stroke-width="22"/>` + dot(0, -262, 34, skin)
    + dot(2, -260, 4.500, C.ink) + dot(22, -260, 4.500, C.ink) + line('M4-245q8 7 16 0', C.ink, 3.500)
    + (cap ? shape('M-37-268a37 37 0 0 1 74 0z', cap) + box(face > 0 ? 6 : -56, -275, 50, 10, cap, 5) : shape(`M-37-258q-4-42 37-42t37 38q-20 4-34-12-14 16-40 16z`, hair))
    + arm(38, right - s, bendR, held), [face, 1]);
}
export function qr(x, y, size, fill, seed = 7) {
  const r = random(seed), n = 13, u = size / n; let d = '';
  const eye = (i, j) => (i < 4 && j < 4) || (i > 8 && j < 4) || (i < 4 && j > 8);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!eye(i, j) && r() > 0.5) d += `M${(x + i * u).toFixed(1)} ${(y + j * u).toFixed(1)}h${u.toFixed(1)}v${u.toFixed(1)}h-${u.toFixed(1)}z`;
  const e = (i, j) => `<rect x="${x + (i + 0.4) * u}" y="${y + (j + 0.4) * u}" width="${u * 2.7}" height="${u * 2.7}" fill="none" stroke="${fill}" stroke-width="${u * 0.8}"/>` + box(x + (i + 1.2) * u, y + (j + 1.2) * u, u * 1.1, u * 1.1, fill);
  return shape(d, fill) + e(0, 0) + e(9.2, 0) + e(0, 9.2);
}
