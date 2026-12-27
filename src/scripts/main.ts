const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel);

/* Theme */
const themeButton = $<HTMLButtonElement>('#theme')!;
const labelTheme = () => themeButton.setAttribute('aria-label', root.dataset.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
labelTheme();
themeButton.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('theme', root.dataset.theme); } catch { /* private mode */ }
  labelTheme();
});

/* How long do you have? Folds the page down to fit. */
const picker = $<HTMLFieldSetElement>('#time');
const setTime = (t: string) => {
  if (t === 'all') delete root.dataset.time; else root.dataset.time = t;
  const url = new URL(location.href);
  if (t === 'all') url.searchParams.delete('time'); else url.searchParams.set('time', t);
  url.hash = '';
  history.replaceState(null, '', url);
  const radio = picker?.querySelector<HTMLInputElement>(`[value="${t}"]`);
  if (radio) radio.checked = true;
};
if (picker) {
  setTimeout(() => { const r = picker.querySelector<HTMLInputElement>(`[value="${root.dataset.time ?? 'all'}"]`); if (r) r.checked = true; });
  picker.addEventListener('change', (e) => setTime((e.target as HTMLInputElement).value));
  $('#start')!.addEventListener('click', () => {
    const next = $(root.dataset.time === '1' ? '#summary' : '#work')!;
    next.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
    next.focus({ preventScroll: true });
  });
  // The shortest version has no sections to jump to, so a menu link brings them back.
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest?.<HTMLElement>('a[href^="#"], [data-all]');
    if (!a) return;
    if (a.dataset.all !== undefined) { setTime('all'); $('#work')!.scrollIntoView(); }
    else if (root.dataset.time === '1' && !/^#(top|contact|main)$/.test(a.getAttribute('href')!)) setTime('all');
  }, true);
}

/* Menu highlight */
const menu = [...document.querySelectorAll<HTMLAnchorElement>('.menu a')];
if (picker) {
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) for (const a of menu) {
      if (a.hash === `#${(e.target as HTMLElement).dataset.nav}`) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -50%' });
  document.querySelectorAll('main > section').forEach((el) => spy.observe(el));
}

/* Copy buttons */
document.addEventListener('click', async (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-copy]');
  if (!button) return;
  const value = button.dataset.copy!.startsWith('#') ? $(button.dataset.copy!)!.innerText : button.dataset.copy!;
  const label = button.dataset.label ??= button.textContent!;
  try { await navigator.clipboard.writeText(value); button.textContent = 'Copied'; } catch { button.textContent = 'Couldn’t copy'; }
  setTimeout(() => { button.textContent = label; }, 1800);
});

/* Sideways rail with a ruler that shows where you are */
document.querySelectorAll<HTMLElement>('.rail').forEach((rail) => {
  const box = rail.parentElement!, needle = box.querySelector<HTMLElement>('.needle')!;
  const buttons = [...box.querySelectorAll<HTMLButtonElement>('[data-step]')];
  const update = () => {
    const max = rail.scrollWidth - rail.clientWidth;
    const at = max > 1 ? Math.min(Math.max(rail.scrollLeft / max, 0), 1) : 0;
    needle.style.left = `${at * 100}%`;
    box.classList.toggle('fits', max <= 1);
    buttons.forEach((b) => { b.disabled = +b.dataset.step! < 0 ? at < 0.01 : at > 0.99; });
  };
  rail.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(rail);
  buttons.forEach((b) => b.addEventListener('click', () => {
    rail.scrollBy({ left: +b.dataset.step! * rail.firstElementChild!.getBoundingClientRect().width, behavior: calm.matches ? 'auto' : 'smooth' });
  }));
});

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
      if (state(i) === 'merged') oss.querySelector(`[data-repo="${CSS.escape(i.repository_url.split('/repos/')[1])}"]`)?.setAttribute('data-merged', '');
      const tag = oss.querySelector<HTMLElement>(`a[href="${CSS.escape(i.html_url)}"] .state`);
      if (tag) { tag.dataset.state = state(i); tag.textContent = tag.dataset.state === 'open' ? 'In review' : tag.dataset.state === 'merged' ? 'Merged' : 'Closed'; }
    }
  } catch { /* the snapshot stays */ }
}, { rootMargin: '400px' }).observe(oss);
