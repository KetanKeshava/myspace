/**
 * Tells the owl's helper that someone read this page: how long, how far, and what they clicked. No cookies.
 * What it records is described on /privacy/, where it can be switched off. Keep the two in step.
 */
import { owl } from '../data/owl';

const read = (k: string, s: Storage) => { try { return s.getItem(k); } catch { return null; } };
const save = (k: string, v: string, s: Storage) => { try { s.setItem(k, v); } catch { /* private window */ } };
const query = new URLSearchParams(location.search), base = import.meta.env.BASE_URL.replace(/\/$/, '');
const trial = Boolean(import.meta.env.PUBLIC_VISITS), site = trial || /(^|\.)ketankeshav\.in$/.test(location.hostname);
if (query.get('count') === 'no') save('uncounted', '1', localStorage);

/* A link made for one person or place: ketankeshav.in/?from=acme. It's noted, then taken out of the address bar so a shared link stays clean. */
// A page made for one company carries its code instead: ketankeshav.in/for/?acme-x7k2mp
const made = location.pathname.endsWith('/for/') ? [...query.keys()].find((k) => /^[a-z0-9-]+-[a-z0-9]{6}$/.test(k)) : '';
const tagged = (made || query.get('from') || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40), utm = ['utm_source', 'utm_medium', 'utm_campaign'].map((k) => query.get(k)).filter(Boolean).join(' / ');
if ([...query.keys()].some((k) => /^(from|count|utm_\w+)$/.test(k))) {
  const url = new URL(location.href);
  for (const k of [...url.searchParams.keys()]) if (/^(from|count|utm_\w+)$/.test(k)) url.searchParams.delete(k);
  history.replaceState(history.state, '', url);
}

const signal = navigator as Navigator & { globalPrivacyControl?: boolean };
if (site && owl.api && !read('uncounted', localStorage) && !signal.globalPrivacyControl && navigator.doNotTrack !== '1' && (trial || !navigator.webdriver)) count();

function count() {
  const id = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => (n % 36).toString(36)).join('');
  const now = Date.now(), today = new Date().toDateString(), tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  // One visit lasts until the tab is closed or left alone for half an hour.
  let visit: { s: string; t: string; b: number; u: string; r: string; at: number } | null = null;
  try { visit = JSON.parse(read('visit', sessionStorage) ?? 'null'); } catch { /* start again */ }
  if (!visit?.s || now - visit.at > 18e5 || (tagged && tagged !== visit.t)) {
    // How many days this browser has been here before. Not kept in Europe, where that needs asking first.
    let been: { n: number; day: string; t: string; at: number } = { n: 0, day: '', t: '', at: 0 };
    const europe = /^(Europe|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe))/.test(tz);
    if (!europe) try { been = { ...been, ...JSON.parse(read('been', localStorage) ?? '{}') }; } catch { /* first time */ }
    const back = been.day === today ? Math.max(0, been.n - 1) : been.n, t = tagged || (now - been.at < 90 * 864e5 ? been.t : '');
    if (!europe) save('been', JSON.stringify({ n: been.day === today ? been.n : been.n + 1, day: today, t, at: now }), localStorage);
    let from = '';
    try { const u = new URL(document.referrer); if (u.host !== location.host) from = u.host.replace(/^www\./, ''); } catch { /* typed in, or hidden */ }
    visit = { s: id(), t, b: back, u: utm, r: from, at: now };
  }
  const keep = () => { visit!.at = Date.now(); save('visit', JSON.stringify(visit), sessionStorage); };
  keep();

  const path = location.pathname.slice(base.length) || '/', sections: Record<string, number> = {}, events: [number, string, string][] = [];
  const parts = [...document.querySelectorAll<HTMLElement>('main > section, #rest > section, main > .trail, .contact')].filter((s) => s.id || s.dataset.secret);
  let secs = 0, depth = 0, lcp = 0, act = 0, stirred = performance.now(), sent = '';
  const body = () => JSON.stringify({ v: view, s: visit!.s, p: path, r: visit!.r, t: visit!.t, u: visit!.u, b: visit!.b, ln: navigator.language, tz, w: innerWidth, th: document.documentElement.dataset.theme, sec: secs, dp: depth, lcp: Math.round(lcp), act, se: sections, ev: events });
  const view = id();

  /* The browser holds the latest note and sends it when the reader leaves. Closing a private window throws held notes
     away, so one also goes out a few seconds in, every so often after that, and when the reader looks at another tab. */
  type Later = (url: string, init: RequestInit & { activateAfter?: number }) => { readonly activated: boolean };
  const later: Later = (globalThis as { fetchLater?: Later }).fetchLater ?? ((url, init) => {
    let timer = 0, gone = false;
    const drop = () => { document.removeEventListener('visibilitychange', send); clearTimeout(timer); };
    function send() { if (!init.signal?.aborted) { gone = true; void fetch(url, { ...init, keepalive: true }).catch(() => {}); } drop(); }
    if (document.visibilityState === 'hidden') queueMicrotask(send); else { document.addEventListener('visibilitychange', send); timer = window.setTimeout(send, init.activateAfter); }
    init.signal?.addEventListener('abort', drop);
    return { get activated() { return gone; } };
  });
  let held: AbortController | null = null, note: { readonly activated: boolean } | null = null, due = 0, off = false;
  addEventListener('site-uncounted', () => { off = true; held?.abort(); });
  function queue(now = false) {
    const text = body();
    if (off || (text === sent && (!now || note?.activated))) return;
    // One that's already on its way is left alone. One that's waiting is replaced, but keeps its turn.
    if (note?.activated || !due) due = performance.now() + (secs < 10 ? 4000 : 15000); else held?.abort();
    if (now) due = 0;
    held = new AbortController(); sent = text; keep();
    // Plain text, so the browser needn't ask permission first while the page is closing.
    try { note = later(`${owl.api}/visit`, { method: 'POST', body: text, credentials: 'omit', signal: held.signal, activateAfter: Math.max(0, due - performance.now()) }); } catch { note = null; /* over the browser's limit: the next one will do */ }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) queue(true); });

  /* Time only counts while the page is in front and someone has touched it in the last minute. */
  setInterval(() => {
    if (document.hidden || performance.now() - stirred > 60000) return;
    secs++;
    const middle = innerHeight / 2, room = document.documentElement.scrollHeight, at = parts.find((s) => { const r = s.getBoundingClientRect(); return r.height && r.top <= middle && r.bottom > middle; });
    depth = Math.max(depth, Math.min(100, Math.round((100 * (scrollY + innerHeight)) / room)));
    if (at) { const k = at.id || at.dataset.secret!; sections[k] = (sections[k] ?? 0) + 1; }
    if (secs % (secs < 20 ? 2 : 5) === 0) queue();
  }, 1000);
  for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(e, (ev) => { stirred = performance.now(); if (ev.isTrusted && !act) { act = 1; queue(); } }, { passive: true, capture: true });
  try { new PerformanceObserver((l) => { lcp = l.getEntries().at(-1)?.startTime ?? lcp; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch { /* not in this browser */ }

  const add = (kind: string, label = '') => { if (events.length < 80) events.push([secs, kind, label.slice(0, 160)]); queue(); };
  addEventListener('site-note', (e) => add(...((e as CustomEvent<[string, string]>).detail)));
  document.addEventListener('click', (e) => {
    const el = e.target as Element, a = el.closest?.<HTMLAnchorElement>('a[href]'), b = el.closest?.<HTMLElement>('button');
    if (a) {
      // On the projects: which card, and whether they read about it or tried it.
      const card = a.closest('.cover');
      if (card) add('card', `${card.querySelector('h3')!.textContent!.replace(/\u2060/g, '').trim()}: ${a.matches('.play') ? a.textContent!.trim() : 'Read the story'}`);
      const u = new URL(a.href, location.href);
      if (u.pathname.endsWith('.pdf')) add('resume', el.closest('.owl-chat') ? 'from the owl' : (a.closest<HTMLElement>('section')?.id || 'page'));
      else if (u.protocol === 'mailto:') add('email', 'opened an email');
      else if (u.protocol === 'tel:') add('phone');
      else if (/(^|\.)(wa\.me|whatsapp\.com)$/.test(u.host)) add('whatsapp');
      else if (/^http/.test(u.protocol) && u.host !== location.host) add('link', (u.host.replace(/^www\./, '') + u.pathname).replace(/\/$/, ''));
    } else if (b?.dataset.copy) add(b.dataset.copy.includes('@') ? 'email' : 'copied', b.dataset.copy.includes('@') ? 'copied the address' : b.dataset.copy);
    else if (b?.dataset.map !== undefined) add('map');
    else if (b?.dataset.letter) add('letter', b.dataset.letter.replace('letter-', ''));
    else if (b?.id === 'theme') setTimeout(() => add('theme', document.documentElement.dataset.theme), 700);
  }, true);
  document.querySelector('#time')?.addEventListener('change', (e) => add('time', (e.target as HTMLInputElement).value));
  queue();
}
