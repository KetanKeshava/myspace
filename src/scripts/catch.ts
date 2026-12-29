import data from '../data/catch.json';
import { note } from './note';
import { CUT, GRID, NAME, shrink, type Named, type Spot } from './catch-core';

const $ = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#catch-${id}`)!;
const box = document.querySelector<HTMLElement>('#catch')!, root = new URL(box.dataset.root!, location.href).href;
const photo = $<HTMLCanvasElement>('photo'), lift = $<HTMLCanvasElement>('lift'), stage = $('stage'), aim = $<HTMLButtonElement>('aim'), mark = aim.firstElementChild as HTMLElement;
const title = $('name'), said = $('said'), start = $<HTMLButtonElement>('start'), bar = $<HTMLProgressElement>('bar'), keep = $<HTMLButtonElement>('keep');
const samples = [...document.querySelectorAll<HTMLButtonElement>('[data-sample]')], still = matchMedia('(prefers-reduced-motion: reduce)');
type Found = Named & { animal: boolean };
type Catch = { id?: number; name: string; kind: string; points: number; at: number; sticker: Blob };

let worker: Worker | null = null, ready = false, job = 0, picked = false;
let found: Found | null = null, spots: Spot[] = [], cut: { mask: Float32Array; w: number; h: number } | null = null, sticker: Blob | null = null, points = 0, began = 0, took = 0, named = '';

const upper = (s: string) => s[0].toUpperCase() + s.slice(1);
const a = (s: string) => (/^(some|a |an )/.test(s) ? s : `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}`);
const ctx = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;
const make = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
function say(state: string, head: string, text: string) { box.dataset.state = state; title.textContent = head; said.textContent = text; }

/* ---------- The photo ---------- */
// Which sort of photo was tried, never what's in it.
let theirs = false; const told = new Set<string>();
function put(img: CanvasImageSource, w: number, h: number, credit?: (typeof data.samples)[number]) {
  const k = Math.min(1, 1024 / Math.max(w, h));
  photo.width = lift.width = Math.max(1, Math.round(w * k)); photo.height = lift.height = Math.max(1, Math.round(h * k));
  const c = ctx(photo); c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, photo.width, photo.height);
  stage.style.setProperty('--w', String(photo.width)); stage.style.setProperty('--h', String(photo.height));
  $('first').hidden = true; theirs = !credit;
  $('credit').replaceChildren(...(credit ? ['Photo by ', Object.assign(document.createElement('a'), { href: credit.url, textContent: credit.by }), ', public domain, from iNaturalist.'] : ['Your photo. It stays on this device.']));
  reset();
  if (ready) look(); else say('new', credit ? (credit.id === 'sunflower' ? 'A trick one' : `Start with the ${credit.id}`) : 'Your photo is ready', worker ? said.textContent! : 'Everything runs on your device, so your photos never leave it.');
}
function reset() {
  job++; busy = false; found = null; cut = null; sticker = null; spots = []; named = ''; aim.disabled = true; mark.hidden = true;
  for (const id of ['score', 'doing', 'fix']) $(id).hidden = true;
  keep.disabled = false; keep.textContent = 'Add to my Biodex';
  document.querySelector<HTMLInputElement>('[name=catch-mode][value=add]')!.checked = true;
}
let turn = 0;
async function sample(i: number) {
  const mine = ++turn, s = data.samples[i], img = new Image();
  samples.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
  img.src = `${root}${s.id}.webp`;
  try { await img.decode(); } catch { if (mine === turn) said.textContent = 'That photo didn’t load. Try another one.'; return; }
  if (mine === turn) put(img, img.naturalWidth, img.naturalHeight, s);
}
async function own(file?: File | null) {
  if (!file) return;
  const mine = ++turn, img = new Image(), url = URL.createObjectURL(file);
  img.src = url;
  try {
    await img.decode();
    if (mine !== turn) return;
    samples.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    put(img, img.naturalWidth, img.naturalHeight);
    if (!ready && !worker) start.focus({ preventScroll: true });
    stage.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
  } catch { if (mine === turn) said.textContent = 'This browser can’t open that file. A JPEG or PNG will work.'; } finally { URL.revokeObjectURL(url); }
}
samples.forEach((b, i) => b.addEventListener('click', () => { picked = true; sample(i); }));
for (const id of ['file', 'camera']) $<HTMLInputElement>(id).addEventListener('change', (e) => { const el = e.target as HTMLInputElement; picked = true; own(el.files?.[0]); el.value = ''; });
stage.addEventListener('dragover', (e) => { e.preventDefault(); });
stage.addEventListener('drop', (e) => { e.preventDefault(); picked = true; own([...(e.dataTransfer?.files ?? [])].find((f) => f.type.startsWith('image/'))); });

/* ---------- The models ---------- */
function load() {
  start.disabled = true; start.textContent = 'Downloading'; bar.hidden = false; bar.value = 0; said.textContent = 'It downloads once. After that it’s saved on your device.';
  worker = new Worker(new URL('./catch.worker.ts', import.meta.url), { type: 'module' });
  worker.onerror = (e) => fail(e.message || 'your browser blocked it');
  worker.onmessage = ({ data: d }) => {
    if (d.type === 'progress') { bar.value = d.done; start.textContent = `Downloading, ${Math.floor(d.done * 100)}%`; }
    if (d.type === 'starting') { bar.removeAttribute('value'); start.textContent = 'Getting ready'; }
    if (d.type === 'ready') { ready = true; bar.hidden = true; start.hidden = true; if (document.activeElement === document.body) title.focus({ preventScroll: true }); look(); }
    if (d.type === 'error') fail(d.message);
    if (d.id !== job) return;
    if (d.type === 'name') hear(d);
    if (d.type === 'cut') { cut = d; spots = d.spots; took = performance.now() - began; reveal(); }
    if (d.type === 'empty') { aim.disabled = false; say('empty', 'No animal here', 'At least, none that I can see. If I’ve missed one, tap it on the photo.'); }
  };
  worker.postMessage({ type: 'load', root, version: data.version, sizes: data.sizes });
}
function fail(message: string) {
  note('catch', 'couldn’t start');
  worker?.terminate(); worker = null; ready = false; bar.hidden = true; reset();
  start.hidden = false; start.disabled = false; start.textContent = 'Try again'; say('new', 'That didn’t work', `The models couldn’t start: ${message}.`);
}
function look() {
  const what = theirs ? 'tried their own photo' : 'tried a sample photo';
  if (!told.has(what)) { told.add(what); note('catch', what); }
  const { width: w, height: h } = photo, k = GRID / Math.max(w, h), id = ++job;
  began = performance.now(); say('looking', 'Looking…', 'Working out what this is.');
  const all = ctx(photo).getImageData(0, 0, w, h);
  worker!.postMessage({ type: 'photo', id, square: shrink(all, 0, 0, w, h, NAME, true), corner: shrink(all, 0, 0, w, h, CUT, false), size: [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))] });
}
function describe() {
  if (!found) return '';
  const { sure, next } = found, tail = next.length ? ` Next guess${next.length > 1 ? 'es' : ''}: ${next.join(', ')}.` : '';
  return sure ? `${sure >= 0.995 ? 'More than 99' : Math.round(sure * 100)}% sure.${tail}` : `I can’t settle on which one.${tail}`;
}
function hear(d: Found) {
  found = d; if (!d.animal && !cut) return;
  named = d.animal ? d.name : 'mystery catch';
  if (cut) { title.textContent = upper(named); said.textContent = d.animal ? describe() : 'I don’t think this is an animal, but it’s a fine sticker.'; $('score').hidden = $('keep').hidden = !d.animal; }
  else say('looking', upper(a(d.name)), 'Cutting it out…');
}

/* ---------- The sticker ---------- */
const STICKER = '#fff8e6';
/** Paints the cut animal, with a sticker border, onto a canvas the size of the photo. */
function paint() {
  const { mask, w, h } = cut!, W = photo.width, H = photo.height, small = make(w, h), s = ctx(small), im = s.createImageData(w, h);
  // Stretch the raw mask first and only then sharpen it, so edges stay smooth.
  for (let i = 0; i < mask.length; i++) { im.data[i * 4 + 3] = 255; im.data[i * 4] = Math.max(0, Math.min(255, 128 + mask[i] * 40)); }
  s.putImageData(im, 0, 0);
  const big = make(W, H), b = ctx(big); b.imageSmoothingQuality = 'high'; b.drawImage(small, 0, 0, W, H);
  const m = b.getImageData(0, 0, W, H), px = ctx(photo).getImageData(0, 0, W, H), grey = new Float32Array(W * H);
  let x0 = W, y0 = H, x1 = 0, y1 = 0, n = 0, sx = 0, sy = 0;
  for (let i = 0; i < W * H; i++) {
    const v = Math.max(0, Math.min(1, ((m.data[i * 4] - 128) / 40 + 0.3) / 0.36)), x = i % W, y = (i / W) | 0;
    grey[i] = 0.3 * px.data[i * 4] + 0.59 * px.data[i * 4 + 1] + 0.11 * px.data[i * 4 + 2];
    px.data[i * 4 + 3] = v * 255;
    if (v > 0.5) { n++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (!n) return null;
  const body = make(W, H); ctx(body).putImageData(px, 0, 0);
  const rim = make(W, H), r = ctx(rim), edge = Math.max(4, Math.min(Math.max(x1 - x0, y1 - y0) * 0.022, Math.max(W, H) * 0.014)), pad = Math.ceil(edge + 6);
  const out = make(x1 - x0 + 2 * pad, y1 - y0 + 2 * pad);
  const trace = (t: CanvasRenderingContext2D, dx: number, dy: number) => {
    const c = make(t.canvas.width, t.canvas.height), q = ctx(c);
    for (let k = 0; k < 28; k++) q.drawImage(body, dx + Math.cos((k * Math.PI) / 14) * edge, dy + Math.sin((k * Math.PI) / 14) * edge);
    q.globalCompositeOperation = 'source-in'; q.fillStyle = STICKER; q.fillRect(0, 0, c.width, c.height);
    t.drawImage(c, 0, 0); t.drawImage(body, dx, dy);
  };
  trace(r, 0, 0); trace(ctx(out), pad - x0, pad - y0);
  const l = ctx(lift); l.clearRect(0, 0, W, H); l.drawImage(rim, 0, 0);
  lift.style.transformOrigin = `${((x0 + x1) / 2 / W) * 100}% ${((y0 + y1) / 2 / H) * 100}%`;
  return { out, box: [x0, y0, x1 - x0 + 1, y1 - y0 + 1] as const, marks: grade(grey, px.data, W, H, n, sx / n, sy / n) };
}
/** Points for a sharp, close, centered shot. */
function grade(grey: Float32Array, px: Uint8ClampedArray, W: number, H: number, n: number, cx: number, cy: number) {
  let e = 0, m = 0, q = 0, c = 0;
  for (let y = 2; y < H - 2; y += 1) for (let x = 2; x < W - 2; x += 1) {
    const i = y * W + x; if (px[i * 4 + 3] < 250) continue;
    const d = 4 * grey[i] - grey[i - 1] - grey[i + 1] - grey[i - W] - grey[i + W];
    e += d * d; m += grey[i]; q += grey[i] * grey[i]; c++;
  }
  // Fine detail compared with the overall contrast, so a dark animal isn't marked down for being dark.
  const detail = c ? Math.sqrt(e / c) / (Math.sqrt(Math.max(1, q / c - (m / c) ** 2)) + 12) : 0, off = Math.hypot(cx / W - 0.5, cy / H - 0.5), t = (v: number) => Math.max(0, Math.min(1, v));
  return { clear: Math.round(40 * t(detail / 0.55)), large: Math.round(30 * t(Math.sqrt(n / (W * H)) / 0.5)), centred: Math.round(30 * t(1.12 - off / 0.38)) };
}
function meter(marks: Record<string, number>) {
  points = 0;
  document.querySelectorAll<HTMLElement>('[data-part]').forEach((el) => {
    const v = marks[el.dataset.part!], max = +el.dataset.max!; points += v;
    el.querySelector('i')!.style.setProperty('--v', String(v / max)); el.querySelector('span')!.textContent = `${v} of ${max}`;
  });
  $('points').textContent = String(points);
}
function reveal() {
  busy = false;
  const got = paint();
  if (!got) { aim.disabled = false; say('empty', 'I couldn’t cut that out', 'Tap the middle of the animal and I’ll try again.'); return; }
  meter(got.marks);
  const fresh = box.dataset.state !== 'caught', known = found?.animal;
  if (!known) named = 'mystery catch';
  say('caught', upper(named), known ? `${describe()} Done in ${(took / 1000).toFixed(1)} seconds on your device.` : 'I don’t think this is an animal, but it’s a fine sticker.');
  $('score').hidden = keep.hidden = !known; $('doing').hidden = $('fix').hidden = false; aim.disabled = false; mark.hidden = true;
  keep.disabled = false; keep.textContent = 'Add to my Biodex';
  if (fresh && !still.matches) lift.animate([{ transform: 'none', filter: 'none', opacity: 0 }, { transform: 'none', filter: 'none', opacity: 1, offset: 0.25 }, { transform: 'scale(1.09) rotate(-3deg)', offset: 0.65 }, {}], { duration: 900, easing: 'cubic-bezier(.3,.9,.3,1)' });
  const mine = job; sticker = null;
  got.out.toBlob((b) => {
    if (!b || mine !== job) return;
    sticker = b;
    let can = false; try { can = navigator.canShare?.({ files: [file()] }) ?? false; } catch { /* sharing isn't available */ }
    $('share').hidden = !can;
  }, 'image/png');
  if (box.dataset.rename) {
    delete box.dataset.rename;
    const [x, y, w, h] = got.box, p = Math.round(0.12 * Math.max(w, h) + 4), l = Math.max(0, x - p), t = Math.max(0, y - p);
    worker!.postMessage({ type: 'rename', id: job, square: shrink(ctx(photo).getImageData(0, 0, photo.width, photo.height), l, t, Math.min(photo.width, x + w + p) - l, Math.min(photo.height, y + h + p) - t, NAME, true) });
  }
}
const file = () => new File([sticker!], `${named.replace(/\W+/g, '-').toLowerCase()}-sticker.png`, { type: 'image/png' });

/* ---------- Fixing the cut ---------- */
let at = { x: 0.5, y: 0.5 }, busy = false;
function tap(x: number, y: number) {
  if (!ready || aim.disabled || busy) return;
  const k = GRID / Math.max(photo.width, photo.height), mode = document.querySelector<HTMLInputElement>('[name=catch-mode]:checked')!.value, w = Math.round(photo.width * k), h = Math.round(photo.height * k);
  const spot = { x: Math.min(w - 0.5, Math.max(0.5, x * w)), y: Math.min(h - 0.5, Math.max(0.5, y * h)), on: mode !== 'drop' }, fresh = mode === 'fresh' || !cut;
  at = { x, y }; mark.hidden = false; mark.style.left = `${x * 100}%`; mark.style.top = `${y * 100}%`; mark.dataset.off = String(!spot.on);
  if (fresh) box.dataset.rename = '1';
  busy = true; began = performance.now(); said.textContent = 'Cutting again…';
  worker!.postMessage({ type: 'tap', id: ++job, spots: fresh ? [spot] : [...spots, spot] });
}
aim.addEventListener('click', (e) => {
  // A real tap says where it landed. Enter and Space use the marker.
  if (e.detail === 0) { tap(at.x, at.y); return; }
  const r = aim.getBoundingClientRect(); tap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
});
aim.addEventListener('keydown', (e) => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return;
  e.preventDefault(); const s = e.shiftKey ? 0.08 : 0.02;
  at = { x: Math.min(0.99, Math.max(0.01, at.x + d[0] * s)), y: Math.min(0.99, Math.max(0.01, at.y + d[1] * s)) };
  mark.hidden = false; mark.style.left = `${at.x * 100}%`; mark.style.top = `${at.y * 100}%`;
});

/* ---------- The Biodex ---------- */
const wait = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const shelf = async (mode: IDBTransactionMode) => {
  const o = indexedDB.open('biodex', 1); o.onupgradeneeded = () => o.result.createObjectStore('catches', { keyPath: 'id', autoIncrement: true });
  return (await wait(o)).transaction('catches', mode).objectStore('catches');
};
let urls: string[] = [];
async function dex(now?: IDBValidKey) {
  const all = (await wait((await shelf('readonly')).getAll()) as Catch[]).reverse();
  urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
  $('dex').hidden = !all.length;
  const kinds = new Set(all.map((c) => c.name)).size;
  $('sum').textContent = `${kinds} ${kinds === 1 ? 'kind' : 'kinds'}, ${all.reduce((n, c) => n + c.points, 0)} points`;
  $('cards').replaceChildren(...all.map((c) => {
    const li = document.createElement('li'), img = new Image(), url = URL.createObjectURL(c.sticker), text = document.createElement('p'), b = document.createElement('b'), out = document.createElement('button');
    urls.push(url); img.src = url; img.alt = ''; b.textContent = upper(c.name); text.append(b, `${c.points} points`);
    Object.assign(out, { type: 'button', textContent: 'Remove' }); out.setAttribute('aria-label', `Remove ${a(c.name)}, ${c.points} points`);
    out.addEventListener('click', async () => { await wait((await shelf('readwrite')).delete(c.id!)); await dex(); said.textContent = `Removed ${a(c.name)}.`; ($('cards').querySelector('button') ?? title).focus(); });
    if (c.id === now) li.className = 'fresh';
    li.append(img, text, out); return li;
  }));
}
keep.addEventListener('click', async () => {
  if (!sticker) return;
  keep.disabled = true;
  try {
    const id = await wait((await shelf('readwrite')).add({ name: named, kind: found!.kind, points, at: Date.now(), sticker } satisfies Catch));
    keep.textContent = 'In your Biodex'; await dex(id); said.textContent = `${upper(a(named))} is in your Biodex, below.`; note('catch', 'kept one');
  } catch { keep.disabled = false; said.textContent = 'This browser won’t let me save it. Private windows often don’t. You can still save the sticker.'; }
});
$('clear').addEventListener('click', async () => { if (!confirm('Empty your Biodex? This removes every sticker in it.')) return; await wait((await shelf('readwrite')).clear()); await dex(); said.textContent = 'Your Biodex is empty.'; title.focus(); });
$('save').addEventListener('click', () => {
  if (!sticker) return;
  const url = URL.createObjectURL(sticker), link = Object.assign(document.createElement('a'), { href: url, download: file().name });
  link.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000); note('catch', 'saved a sticker');
});
$('share').addEventListener('click', () => { if (sticker) navigator.share({ files: [file()] }).then(() => note('catch', 'shared a sticker'), () => {}); });

start.addEventListener('click', () => { note('catch', 'loaded the models'); load(); });
dex().catch(() => {});
// Swap the plain picture for the canvas once it's close to view.
new IntersectionObserver((seen, eye) => { if (seen.some((s) => s.isIntersecting)) { eye.disconnect(); if (!picked) sample(0); } }, { rootMargin: '400px' }).observe(stage);
