const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel);
const store = { get(k: string) { try { return localStorage.getItem(k); } catch { return null; } }, set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

type Stage = ReturnType<typeof import('./stage')['createStage']>;
let stage: Stage | undefined;
const theme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');

/* Theme */
const themeButton = $<HTMLButtonElement>('#theme')!;
const labelTheme = () => themeButton.setAttribute('aria-label', theme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
labelTheme();
themeButton.addEventListener('click', () => {
  const apply = () => { root.dataset.theme = theme() === 'dark' ? 'light' : 'dark'; store.set('theme', theme()); labelTheme(); stage?.setTheme(theme()); };
  if (!reduced && 'startViewTransition' in document) document.startViewTransition(apply); else apply();
});

/* Motion */
const motionButton = $<HTMLButtonElement>('#motion')!;
let still = store.get('motion') === 'off';
const labelMotion = () => { motionButton.textContent = still ? 'Play motion' : 'Pause motion'; };
labelMotion();
motionButton.addEventListener('click', () => { still = !still; store.set('motion', still ? 'off' : 'on'); labelMotion(); stage?.setPaused(still); });

/* Hero name: letters widen near the pointer */
const letters = [...document.querySelectorAll<HTMLElement>('.name i')];
if (letters.length && !reduced) {
  const width = letters.map(() => 100);
  let x = -1e4, y = -1e4, raf = 0, intro = still ? 1 : 0, started = 0;
  const tick = (now: number) => {
    raf = 0;
    started ||= now;
    if (intro < 1) intro = Math.min((now - started) / 1500, 1);
    let moving = intro < 1;
    // Read every box before writing any style.
    const boxes = letters.map((l) => l.getBoundingClientRect());
    boxes.forEach((r, i) => {
      const d = Math.hypot(r.left + r.width / 2 - x, (r.top + r.height / 2 - y) * 0.7);
      const wave = intro < 1 ? Math.exp(-(((i / letters.length) * 1.5 - 0.25 - intro * 1.5) ** 2) / 0.03) : 0;
      const goal = 100 + 25 * Math.max(Math.exp(-(d * d) / (r.height * r.height * 1.6)), wave);
      width[i] += (goal - width[i]) * 0.16;
      if (Math.abs(goal - width[i]) > 0.1) moving = true;
    });
    letters.forEach((l, i) => { l.style.fontStretch = `${width[i].toFixed(1)}%`; });
    if (moving) raf = requestAnimationFrame(tick);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const hero = $('.hero')!;
  hero.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { x = e.clientX; y = e.clientY; go(); } }, { passive: true });
  hero.addEventListener('pointerleave', () => { x = y = -1e4; go(); });
  go();
}

/* Navigation highlight */
const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('.nav nav a')];
const spy = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) for (const a of navLinks) {
    if (a.hash === `#${(e.target as HTMLElement).dataset.nav}`) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }
}, { rootMargin: '-45% 0px -50%' });
if (navLinks.some((a) => a.getAttribute('href')!.startsWith('#'))) document.querySelectorAll('main section').forEach((el) => spy.observe(el));

/* The header takes the color of whatever sheet is under it */
const sheets = [...document.querySelectorAll<HTMLElement>('.sheet')];
const under = new Set<HTMLElement>();
const strip = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) under.add(e.target as HTMLElement); else under.delete(e.target as HTMLElement);
  const top = [...under].pop();
  if (top) root.dataset.over = top.classList.contains('alt') ? 'alt' : 'sheet'; else delete root.dataset.over;
}, { rootMargin: `-32px 0px ${33 - innerHeight}px 0px` });
sheets.forEach((el) => strip.observe(el));

/* Copy buttons */
document.addEventListener('click', async (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-copy]');
  if (!button) return;
  const value = button.dataset.copy!.startsWith('#') ? $(button.dataset.copy!)!.innerText : button.dataset.copy!;
  const label = button.dataset.label ??= button.textContent!;
  try { await navigator.clipboard.writeText(value); button.textContent = 'Copied'; } catch { button.textContent = 'Couldn’t copy'; }
  setTimeout(() => { button.textContent = label; }, 1800);
});

/* Short version */
const brief = $<HTMLDialogElement>('#brief')!;
document.querySelectorAll('[data-brief]').forEach((b) => b.addEventListener('click', () => brief.showModal()));
brief.addEventListener('click', (e) => { if (e.target === brief || (e.target as HTMLElement).closest('[data-close]')) brief.close(); });

/* Say something in blocks (home page only) */
let phrase = 'KK';
const say = $<HTMLFormElement>('#say');
if (say) {
  const input = say.querySelector('input')!, share = $<HTMLButtonElement>('#share')!;
  const clean = (v: string) => v.replace(/[^\p{L}\p{N} .!?&+\-]/gu, '').slice(0, 18);
  const setShare = (v: string) => { share.hidden = !v; share.dataset.copy = `${location.origin}${location.pathname}?say=${encodeURIComponent(v)}#contact`; };
  const shared = clean(new URLSearchParams(location.search).get('say') ?? '');
  if (shared) { phrase = input.value = shared; setShare(shared); }
  let typing = 0;
  const write = () => { const v = clean(input.value); setShare(v.trim()); stage?.write(v || 'KK'); };
  input.addEventListener('input', () => { clearTimeout(typing); typing = window.setTimeout(write, 350); });
  say.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(typing); write(); });
}

/* Live pull request status, on top of the snapshot from the last build */
const oss = $('#open-source');
if (oss) new IntersectionObserver(async (entries, io) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  io.disconnect();
  try {
    const q = 'author:KetanKeshava+type:pr+-user:KetanKeshava+-user:KetanKeshav+-org:Ketan-Keshava-CSYE6225';
    const res = await fetch(`https://api.github.com/search/issues?q=${q}&per_page=100`);
    if (!res.ok) return;
    const { items } = await res.json() as { items: { html_url: string; state: string; repository_url: string; pull_request: { merged_at: string | null } }[] };
    if (!items?.length) return;
    const state = (i: (typeof items)[number]) => (i.pull_request.merged_at ? 'merged' : i.state === 'open' ? 'open' : 'closed');
    const set = (k: string, v: number) => { const el = oss.querySelector(`[data-count="${k}"]`); if (el) el.textContent = String(v); };
    set('prs', items.length);
    set('projects', new Set(items.map((i) => i.repository_url)).size);
    set('merged', items.filter((i) => state(i) === 'merged').length);
    set('open', items.filter((i) => state(i) === 'open').length);
    for (const i of items) {
      const tag = oss.querySelector<HTMLElement>(`a[href="${CSS.escape(i.html_url)}"] .state`);
      if (tag) { tag.dataset.state = state(i); tag.textContent = tag.dataset.state === 'open' ? 'In review' : tag.dataset.state === 'merged' ? 'Merged' : 'Closed'; }
    }
  } catch { /* the snapshot stays */ }
}, { rootMargin: '400px' }).observe(oss);

/* 3D, once the page itself is ready */
const boot = async () => {
  try {
    const [{ createStage }] = await Promise.all([import('./stage'), document.fonts.load('800 100px "Archivo Variable"')]);
    const canvas = $<HTMLCanvasElement>('#stage')!;
    stage = createStage({
      canvas, reduced, phrase,
      sections: [...document.querySelectorAll<HTMLElement>('[data-shape]')],
      towers: JSON.parse($('#towers')?.textContent ?? '[]'),
    });
    stage.setTheme(theme());
    stage.setPaused(still || reduced);
    root.classList.add('has-3d');
  } catch (err) {
    console.warn('3D is unavailable, showing the page without it.', err);
    root.classList.add('no-3d');
  }
};
if ('requestIdleCallback' in window) requestIdleCallback(() => void boot(), { timeout: 1200 }); else setTimeout(boot, 200);
