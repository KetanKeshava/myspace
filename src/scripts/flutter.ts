/** The golden snitch that keeps visitors company. See Flutter.astro for what it's for. */
import { covers } from './clear';
import { note as tell } from './note';
import { GOAL, secrets } from '../data/secrets';

const ball = document.querySelector<HTMLElement>('.flutter'), note = document.querySelector<HTMLElement>('.secret');
const nest = document.querySelector<HTMLButtonElement>('.nest'), phone = matchMedia('(max-width: 40rem)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const read = (k: string, s: Storage) => { try { return s.getItem(k); } catch { return null; } };
const save = (k: string, v: string, s: Storage) => { try { s.setItem(k, v); } catch { /* private mode */ } };
const rand = (a: number, b: number) => a + Math.random() * (b - a), clamp = (n: number, a: number, b: number) => Math.min(Math.max(n, a), b);

if (ball && note && nest) {
  const page = ball.dataset.page!, tag = ball.querySelector('span')!;
  const p = { x: -80, y: innerHeight * 0.3, vx: 0, vy: 0 }, goal = { x: 0, y: 0 };
  let caught: string[] = (read('ball-caught', localStorage) ?? '').split(' ').filter((k) => k in secrets);
  let perch: { el: Element; dx: number; dy: number } | null = null;
  let raf = 0, last = 0, t = 0, sparkAt = 0, pull = 30, tired = 0, dodges = 0, lastY = scrollY, side = 1, scrolling = false, pointer = { x: -999, y: -999, at: 0 }, visited = 0;
  let settle = 0, wander = 0, hide = 0, asleep = read('ball', localStorage) === 'rest', homing = false;
  const home = () => { const r = nest.querySelector('.disc')!.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

  /* Where to sit: just past the end of a heading, wherever the page is empty there. */
  const top = () => 76, low = () => innerHeight - (innerWidth <= 1120 ? 92 : 40);
  const roomAt = (x: number, y: number) => x > 34 && x < innerWidth - 34 && y > top() + 14 && y < low() && [[0, 0], [-22, 0], [22, 0], [0, 14]].every(([dx, dy]) => {
    const el = document.elementsFromPoint(x + dx, y + dy).find((e) => !ball.contains(e) && !note.contains(e));
    return el && !el.closest('a, button, input, textarea, label, summary, p, li, table, dl, blockquote, .top, .menu, dialog, [data-clear]');
  });
  function perches() {
    const out: { el: Element; x: number; y: number }[] = [];
    for (const el of document.querySelectorAll('main h1, main h2, main h3, .contact h2')) {
      const box = el.getBoundingClientRect(); if (!box.width || box.bottom < 60 || box.top > innerHeight) continue;
      const range = document.createRange(); range.selectNodeContents(el);
      const lines = [...range.getClientRects()].filter((r) => r.width > 4), end = lines.at(-1); if (!end) continue;
      const first = lines[0];
      for (const [x, y] of [[end.right + 52, end.top + end.height * 0.5], [first.right + 52, first.top + first.height * 0.45], [end.right - 20, box.top - 20]]) if (roomAt(x, y)) out.push({ el, x, y });
    }
    return out;
  }
  function choose(away?: { x: number; y: number }) {
    let spots = perches().filter((s) => !away || Math.hypot(s.x - away.x, s.y - away.y) > 200);
    const fresh = spots.filter((s) => s.el !== perch?.el); if (fresh.length) spots = fresh;
    const s = spots[Math.floor(Math.random() * spots.length)];
    if (s && !away) { const r = s.el.getBoundingClientRect(); perch = { el: s.el, dx: s.x - r.left, dy: s.y - r.top }; goal.x = s.x; goal.y = s.y; }
    else {
      // Nothing free to sit on, so it hovers in the margin.
      perch = null; let best = -1;
      for (let i = 0; i < 12; i++) {
        const x = away ? rand(50, innerWidth - 50) : innerWidth - rand(62, 80), y = rand(top() + 30, Math.max(low() - 210, top() + 60)), far = away ? Math.min(Math.hypot(x - away.x, y - away.y), 420) + (roomAt(x, y) ? 160 : 0) : Math.random();
        if (far > best) { best = far; goal.x = x; goal.y = y; }
      }
    }
  }

  /* Flying */
  const place = () => { ball.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${clamp(p.vx / 40, -24, 24)}deg)`; ball.classList.toggle('shy', !homing && covers(p.x - 40, p.y - 28, p.x + 40, p.y + 28)); };
  const wake = () => { if (!raf && !ball.hidden) { last = 0; ball.classList.remove('still'); raf = requestAnimationFrame(fly); } };
  function spark(n = 1, wide = 14) {
    if (calm.matches) return;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'); s.className = 'mote'; document.body.append(s);
      const x = p.x + rand(-6, 6), y = p.y + rand(-6, 6);
      s.animate([{ transform: `translate(${x}px, ${y}px) scale(${rand(0.6, 1.3)})`, opacity: 1 }, { transform: `translate(${x + rand(-wide, wide)}px, ${y + rand(-wide, wide) + 18}px) scale(0)`, opacity: 0 }], { duration: rand(500, 1000), easing: 'ease-out' }).finished.finally(() => s.remove());
    }
  }
  function fly(now: number) {
    raf = 0; const dt = Math.min((now - (last || now - 16)) / 1000, 0.033); last = now; t += dt;
    if (homing) Object.assign(goal, home());
    if (perch && !scrolling) { const r = perch.el.getBoundingClientRect(); goal.x = r.left + perch.dx; goal.y = r.top + perch.dy; }
    const far = Math.hypot(goal.x - p.x, goal.y - p.y), sway = homing ? 0 : clamp(far / 90, scrolling || !perch ? 0.35 : 0, 1);
    const gx = goal.x + Math.sin(t * 5.1) * 26 * sway, gy = goal.y + Math.sin(t * 7.3 + 1) * 34 * sway;
    p.vx += ((gx - p.x) * pull - p.vx * 8.5) * dt; p.vy += ((gy - p.y) * pull - p.vy * 8.5) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const speed = Math.hypot(p.vx, p.vy);
    if (homing && far < 16) { land(); return; }
    if (speed > 420 && now - sparkAt > 60) { sparkAt = now; spark(); }
    if (perch && !scrolling && far < 1.5 && speed < 12) { p.x = goal.x; p.y = goal.y; p.vx = p.vy = 0; pull = 30; place(); ball!.classList.add('still'); return; }
    place(); raf = requestAnimationFrame(fly);
  }
  function move(away?: { x: number; y: number }) {
    if (ball!.hidden || homing) return;
    choose(away);
    // With reduced motion it doesn't fly. It's simply there when the page comes to rest.
    if (calm.matches) { if (!perch) { ball!.style.opacity = '0'; return; } p.x = goal.x; p.y = goal.y; p.vx = 0; ball!.style.opacity = '1'; ball!.classList.add('still'); place(); return; }
    wake(); clearTimeout(wander); wander = window.setTimeout(roam, rand(9000, 15000));
  }
  /* Now and then it moves on, or comes over to see what an idle pointer is doing. */
  function roam() {
    if (document.hidden || document.querySelector('dialog[open]') || !note!.hidden) { wander = window.setTimeout(roam, 6000); return; }
    const idle = performance.now() - pointer.at;
    if (pointer.at && idle > 9000 && performance.now() - visited > 45000 && pointer.y > 120 && pointer.y < innerHeight - 60) {
      visited = performance.now(); perch = null; pull = 16; goal.x = clamp(pointer.x + (pointer.x > innerWidth / 2 ? -130 : 130), 50, innerWidth - 50); goal.y = clamp(pointer.y - 60, top() + 30, low());
      wake(); wander = window.setTimeout(() => { pull = 30; move(); }, 3200); return;
    }
    move();
  }

  addEventListener('scroll', () => {
    if (ball.hidden || homing) return;
    const y = scrollY, step = y - lastY; lastY = y; clearTimeout(settle); settle = window.setTimeout(() => { scrolling = false; move(); }, 420);
    if (calm.matches) { ball.style.opacity = '0'; return; }
    if (!scrolling) { if (Math.abs(step) < 2) return; scrolling = true; side = p.x < innerWidth * 0.3 ? -1 : 1; perch = null; }
    // It keeps to the edge while the page is moving, a little ahead of the reader.
    pull = 34; goal.x = side > 0 ? innerWidth - Math.min(innerWidth * 0.07, 90) : Math.min(innerWidth * 0.07, 90); goal.y = clamp(innerHeight * (step > 0 ? 0.62 : 0.3), top() + 30, low()); wake();
  }, { passive: true });
  addEventListener('resize', () => { clearTimeout(settle); settle = window.setTimeout(() => move(), 300); });

  /* It sees a mouse coming. Three dodges and it needs a breather. */
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer = { x: e.clientX, y: e.clientY, at: performance.now() };
    if (ball.hidden || homing || calm.matches || scrolling || !note.hidden || performance.now() < tired) return;
    if (Math.hypot(p.x - e.clientX, p.y - e.clientY) > 82) return;
    if (++dodges > 3) { dodges = 0; tired = performance.now() + 3500; goal.x = p.x; goal.y = p.y; perch = null; ball.classList.add('tired'); setTimeout(() => ball.classList.remove('tired'), 3500); return; }
    pull = 70; move({ x: e.clientX, y: e.clientY }); tired = performance.now() + 420;
  }, { passive: true });

  /* Caught */
  const here = () => {
    if (page) return page in secrets ? page : 'top';
    let id = 'top';
    for (const s of document.querySelectorAll<HTMLElement>('main > section, .contact')) if (s.offsetParent !== null || s.getClientRects().length) { const r = s.getBoundingClientRect(); if (r.top <= p.y && r.bottom > p.y) id = s.dataset.secret ?? s.id; }
    return id in secrets ? id : 'top';
  };
  const close = () => { note.hidden = true; clearTimeout(hide); };
  function show() {
    const key = here(), known = caught.includes(key), before = caught.length;
    if (!known) { caught.push(key); tell('snitch', `caught number ${caught.length}`); save('ball-caught', caught.join(' '), localStorage); }
    const n = Math.min(caught.length, GOAL), won = n === GOAL, now = won && before < GOAL;
    const text = (sel: string, s: string) => { note!.querySelector(sel)!.textContent = s; };
    text('.told', known && !won ? 'You’ve already had the secret from here.' : secrets[key]);
    text('.more', now ? 'That’s all seven. You look closely, and those are the people I like working with. Come and say hello?' : won ? (known ? 'You’ve caught me here before. Ready for a harder one?' : '') : known ? 'Try another part of the site.' : n === 1 ? 'I carry a different one in every part of the site. Seven of them earn you something.' : '');
    text('.haul b', won ? 'All seven caught' : `${n} of ${GOAL} caught`);
    note!.querySelectorAll('.haul i').forEach((el, i) => el.classList.toggle('on', i < n));
    note!.querySelector<HTMLElement>('.actions')!.hidden = !won; note!.classList.toggle('won-all', won);
    note!.querySelector<HTMLAnchorElement>('[data-tell]')!.href = `mailto:${note!.dataset.mail}?subject=${encodeURIComponent('I caught the golden snitch seven times')}&body=${encodeURIComponent('Hi Ketan,\n\nI caught the golden snitch in seven places on your site. ')}`;
    note!.hidden = false;
    const w = note!.offsetWidth, h = note!.offsetHeight, under = p.y + 34 + h < low() + 20;
    note!.style.left = `${clamp(p.x - w / 2, 14, innerWidth - w - 14)}px`; note!.style.top = `${clamp(under ? p.y + 34 : p.y - 34 - h, 72, Math.max(low() + 20 - h, 72))}px`;
    clearTimeout(hide); if (!now) hide = window.setTimeout(close, won ? 14000 : 10000);
    spark(now ? 60 : 22, now ? 190 : 80);
  }
  ball.addEventListener('click', () => { if (homing) return; dodges = 0; tag.hidden = true; ball.classList.remove('tired'); show(); if (!calm.matches) { perch = null; goal.x = p.x; goal.y = p.y; wake(); clearTimeout(wander); wander = window.setTimeout(roam, 7000); } });
  note.querySelector('.shut')!.addEventListener('click', () => { close(); move(); });
  for (const e of ['pointerenter', 'focusin']) note.addEventListener(e, () => clearTimeout(hide));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !note.hidden) close(); });

  /* The button above the owl: the ball flies out of it, and goes back to it for a rest */
  let hush = 0, begun = false;
  const say = (ms: number) => { nest.classList.add('saying'); clearTimeout(hush); hush = window.setTimeout(() => nest.classList.remove('saying'), ms); };
  const label = () => { nest.dataset.state = asleep ? 'rest' : 'fly'; nest.querySelector('.say')!.textContent = asleep ? 'Let the golden snitch fly' : 'Pause the golden snitch'; };
  function land() { homing = false; ball!.hidden = true; ball!.classList.remove('homing'); cancelAnimationFrame(raf); raf = 0; if (!calm.matches) nest!.querySelector('.disc')!.animate([{ scale: 1.16 }, { scale: 1 }], 260); }
  function start(delay: number) {
    begun = true;
    window.setTimeout(() => {
      if (asleep) return; homing = false; ball!.classList.remove('homing'); ball!.hidden = false; tag.hidden = true; place(); move();
      if (!caught.length && !read('ball-met', sessionStorage)) { save('ball-met', '1', sessionStorage); setTimeout(() => { if (!caught.length && !asleep) tag.hidden = false; setTimeout(() => { tag.hidden = true; }, 5000); }, 2200); if (!phone.matches) say(7000); }
    }, delay);
  }
  nest.addEventListener('click', () => {
    asleep = !asleep; save('ball', asleep ? 'rest' : 'awake', localStorage); label(); say(2600);
    if (!asleep) { if (ball.hidden) Object.assign(p, home(), { vx: 0, vy: -500 }); start(0); return; }
    close(); clearTimeout(wander); clearTimeout(settle); scrolling = false; perch = null; tag.hidden = true;
    if (ball.hidden || calm.matches) land(); else { homing = true; pull = 46; ball.classList.add('homing'); wake(); }
  });
  const from = read('ball-at', sessionStorage)?.split(' ').map(Number);
  if (from?.length === 2) { p.x = from[0] * innerWidth; p.y = from[1] * innerHeight; }
  addEventListener('pagehide', () => { if (!ball.hidden) save('ball-at', `${(p.x / innerWidth).toFixed(3)} ${(p.y / innerHeight).toFixed(3)}`, sessionStorage); });
  label(); nest.hidden = false;
  // On a phone the first screen is Ketan's, so the ball and its button wait for the first scroll, like the owl.
  const arrive = () => {
    const away = phone.matches && !page && scrollY < 80; nest.classList.toggle('away', away);
    if (!away && !begun) { if (!from) Object.assign(p, home()); start(from ? 250 : phone.matches ? 600 : 3200); }
  };
  arrive(); addEventListener('scroll', arrive, { passive: true });
}
