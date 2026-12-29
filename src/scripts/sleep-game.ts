/** Beat my sleep model: draw a night's sleep stages from heart rate and movement, then compare with the model and the lab. */
import data from '../data/nights.json';
import { owl } from '../data/owl';
import { note } from './note';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const [WAKE, LIGHT, DEEP, REM] = [0, 1, 2, 3], ROWS = [WAKE, REM, LIGHT, DEEP], KEYS = ['wake', 'light', 'deep', 'rem'], NAMES = ['awake', 'light', 'deep', 'REM'];
const BLOCK = 10; // half minutes in five minutes: the smallest thing you can draw
const paint = $('#paint'), chart = $('#chart'), cross = $('#cross'), undo = $<HTMLButtonElement>('#undo'), result = $('#result');
const sent = new Set<string>();
let night = data.nights[0], drawn: number[] = [], past: number[][] = [], at = 0, done = false, last: { col: number; stage: number } | null = null;

const clock = (block: number) => { const m = block * 5; return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
const digits = (s: string) => [...s].map((c) => (c === '-' ? -1 : Number(c)));
const row = (stage: number) => ROWS.indexOf(stage);

/** One bar for each stretch of the same stage, with thin joins between rows. Pale bars are where it disagrees with the lab. */
function stages(svg: SVGElement, each: number[], right?: boolean[]) {
  svg.setAttribute('viewBox', `0 0 ${each.length} 4`);
  let bars = '', joins = '';
  for (let i = 0; i < each.length;) {
    let j = i + 1; while (j < each.length && each[j] === each[i] && right?.[j] === right?.[i]) j++;
    if (each[i] >= 0) bars += `<rect class="${KEYS[each[i]]}${right && !right[i] ? ' off' : ''}" x="${i}" y="${row(each[i]) + 0.14}" width="${j - i}" height="0.72"/>`;
    if (j < each.length && each[j] !== each[i] && each[i] >= 0 && each[j] >= 0) joins += `M${j} ${row(each[i]) + 0.5}V${row(each[j]) + 0.5}`;
    i = j;
  }
  svg.innerHTML = `<path class="joins" d="${joins}"/>${bars}`;
}
const wide = (blocks: number[]) => blocks.flatMap((s) => Array<number>(BLOCK).fill(s));

function draw() {
  if (!done) stages(paint.querySelector('svg')!, drawn);
  undo.disabled = !past.length;
  paint.setAttribute('aria-valuenow', String(at + 1));
  paint.setAttribute('aria-valuetext', `${clock(at)} in, ${NAMES[drawn[at]]}. Heart rate ${beat(at)}, ${moving(at)}.`);
}
const beat = (b: number) => Math.round(night.heart.slice(b * 5, b * 5 + 5).reduce((a, v) => a + v, 0) / 5);
const moving = (b: number) => { const m = Math.max(...night.move.slice(b * 5, b * 5 + 5)); return m < 0 ? 'no movement signal' : m > 55 ? 'moving a lot' : m > 22 ? 'moving a little' : 'still'; };

function point(b: number | null) {
  cross.hidden = b === null; if (b === null) return;
  const box = paint.getBoundingClientRect(), c = chart.getBoundingClientRect();
  cross.style.left = `${box.left - c.left + ((b + 0.5) / drawn.length) * box.width}px`;
  $('#read').innerHTML = `<b>${clock(b)}</b> in · heart rate <b>${beat(b)}</b> · ${moving(b)} · you say <b>${NAMES[drawn[b]]}</b>`;
}

function open(id: string) {
  night = data.nights.find((n) => n.id === id) ?? data.nights[0];
  drawn = Array<number>(night.model.length).fill(LIGHT); past = []; at = 0; done = false; last = null;
  $('#which').textContent = night.id; $('#how').hidden = $('#keys').hidden = $('#doing').hidden = false; result.hidden = true;
  chart.classList.remove('done'); document.querySelectorAll<HTMLElement>('.after').forEach((e) => { e.hidden = true; });
  paint.setAttribute('aria-valuemax', String(drawn.length)); paint.setAttribute('aria-disabled', 'false');
  $('#read').textContent = 'Move over the chart to read it';
  const low = Math.min(...night.heart), high = Math.max(...night.heart), n = night.heart.length;
  $('#beats').textContent = `${low} to ${high}`;
  const heart = $<SVGElement>('#heart'), move = $<SVGElement>('#move');
  heart.setAttribute('viewBox', `0 0 ${n} 100`); heart.firstElementChild!.setAttribute('d', `M${night.heart.map((v, i) => `${i + 0.5} ${(96 - ((v - low) / (high - low)) * 92).toFixed(1)}`).join('L')}`);
  move.setAttribute('viewBox', `0 0 ${n} 100`); move.firstElementChild!.setAttribute('d', night.move.map((v, i) => v < 0 ? '' : `M${i + 0.5} 100V${100 - Math.max(v, 1)}`).join(''));
  $('#hours').replaceChildren(...Array.from({ length: Math.floor(n / 60) }, (_, i) => { const s = document.createElement('span'); s.textContent = `${i + 1}h`; s.style.left = `${((i + 1) * 6000) / n}%`; return s; }));
  cross.hidden = true; draw();
}

/* Drawing. The row under the pointer is the stage, so one sweep can draw a whole night. */
const under = (e: PointerEvent) => { const b = paint.getBoundingClientRect(), clamp = (v: number, most: number) => Math.max(0, Math.min(most, Math.floor(v))); return { col: clamp(((e.clientX - b.left) / b.width) * drawn.length, drawn.length - 1), stage: ROWS[clamp(((e.clientY - b.top) / b.height) * 4, 3)] }; };
let begun = false;
const keep = () => { if (!begun) { begun = true; note('sleep', 'started drawing'); } past.push([...drawn]); if (past.length > 60) past.shift(); };
paint.addEventListener('pointerdown', (e) => { if (done || e.button) return; keep(); paint.setPointerCapture(e.pointerId); last = null; stroke(e); });
function stroke(e: PointerEvent) {
  const p = under(e), from = last?.col ?? p.col, step = Math.sign(p.col - from);
  // A quick sweep skips columns, so fill the ones in between.
  for (let c = from; ; c += step) { drawn[c] = c === from && last ? drawn[c] : p.stage; if (c === p.col) break; }
  drawn[p.col] = p.stage; last = p; at = p.col; draw(); point(p.col);
}
paint.addEventListener('pointermove', (e) => { if (paint.hasPointerCapture(e.pointerId)) for (const m of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) stroke(m); });
paint.addEventListener('lostpointercapture', () => { last = null; });
chart.addEventListener('pointermove', (e) => { const b = paint.getBoundingClientRect(); point(e.clientX < b.left || e.clientX > b.right ? null : under(e).col); });
chart.addEventListener('pointerleave', () => point(null));
paint.addEventListener('keydown', (e) => {
  const side = { ArrowLeft: -1, ArrowRight: 1, PageUp: 12, PageDown: -12, Home: -999, End: 999 }[e.key], level = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (side === undefined && level === undefined) return; e.preventDefault();
  if (level !== undefined) { if (done) return; const to = ROWS[row(drawn[at]) + level]; if (to === undefined) return; keep(); drawn[at] = to; }
  else { const stage = drawn[at], to = Math.max(0, Math.min(drawn.length - 1, at + side!)); if (e.shiftKey && !done && to !== at) { keep(); for (let c = Math.min(at, to); c <= Math.max(at, to); c++) drawn[c] = stage; } at = to; }
  draw(); point(at);
});
paint.addEventListener('blur', () => point(null));
undo.addEventListener('click', () => { const was = past.pop(); if (was) { drawn = was; draw(); $('#said').textContent = 'Undone.'; } if (!past.length) paint.focus({ preventScroll: true }); });

/* Marking. Both answers are in five-minute blocks and both are marked against every half minute the lab scored. */
$('#check').addEventListener('click', () => {
  const lab = digits(night.lab), model = wide(digits(night.model)), mine = wide(drawn), scored = lab.filter((s) => s >= 0).length;
  const right = (who: number[]) => lab.map((s, i) => s < 0 || s === who[i]), mark = (who: number[]) => Math.round((lab.reduce((n, s, i) => n + Number(s >= 0 && s === who[i]), 0) / scored) * 100);
  if (!past.length) { $('#how').textContent = 'You haven’t drawn anything yet. Try the busiest part of the movement row first: drag along “Awake”, just below it.'; $('#how').classList.add('nudge'); $('#said').textContent = $('#how').textContent!; return; }
  const you = mark(mine), it = mark(model), lazy = mark(lab.map(() => LIGHT)); done = true;
  chart.classList.add('done'); paint.setAttribute('aria-disabled', 'true'); point(null); $('#read').textContent = 'Solid where it matches the lab, pale where it doesn’t';
  stages(paint.querySelector('svg')!, mine, right(mine));
  for (const el of document.querySelectorAll<HTMLElement>('.after')) { el.hidden = false; const lines = el.dataset.who === 'lab' ? lab : model; stages(el.querySelector('svg')!, lines, el.dataset.who === 'lab' ? undefined : right(model)); }
  $('#verdict').textContent = you > it ? 'You beat it' : you === it ? 'A dead heat' : it - you <= 5 ? 'So close' : 'The model wins this one';
  $('#you').textContent = `${you}%`; $('#it').textContent = `${it}%`; result.classList.toggle('won', you > it);
  $('#why').textContent = you > it ? `That’s ${you - it} ${you - it === 1 ? 'point' : 'points'} better, from the same two lines.` : you <= lazy ? `Saying “light” all night would have scored ${lazy}% here. That’s why a single score never tells you enough.` : `You did better than saying “light” all night, which would have scored ${lazy}%.`;
  const share = (s: number, who: number[]) => { const n = lab.filter((v) => v === s).length; return n ? `${Math.round((lab.reduce((t, v, i) => t + Number(v === s && who[i] === s), 0) / n) * 100)}%` : 'None'; };
  for (const tr of result.querySelectorAll<HTMLElement>('tbody tr')) { const s = KEYS.indexOf(tr.dataset.stage!), min = Math.round(lab.filter((v) => v === s).length / 2), cells = tr.querySelectorAll('td'); cells[0].textContent = min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`; cells[1].textContent = share(s, mine); cells[2].textContent = share(s, model); }
  $('#how').hidden = $('#keys').hidden = $('#doing').hidden = true; result.hidden = false; $('#verdict').focus({ preventScroll: true });
  if (result.getBoundingClientRect().top > innerHeight * 0.7) chart.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  if (!sent.has(night.id)) { sent.add(night.id); note('sleep', `${night.id}: ${you}% to ${it}%`); void tell(you, it); }
});

/** Adds the two scores, and nothing else, to everyone's total. Skipped for anyone who has asked not to be counted. */
async function tell(mine: number, model: number) {
  let quiet = navigator.doNotTrack === '1' || Boolean((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl);
  try { quiet ||= localStorage.getItem('uncounted') === '1'; } catch { /* private window */ }
  if (!owl.api) return;
  try {
    const r = await fetch(`${owl.api}/slept`, quiet ? { signal: AbortSignal.timeout(8000) } : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ night: night.id, mine, model }), signal: AbortSignal.timeout(8000) });
    const { n, won } = await r.json() as { n: number; won: number };
    if (r.ok && n >= 10) { $('#everyone').textContent = `So far, people have beaten the model in ${won} of ${n} tries.`; $('#everyone').hidden = false; }
  } catch { /* the total can wait */ }
}
const restart = (id: string) => { open(id); $('#how').classList.remove('nudge'); $('#how').textContent = 'Drag across the four rows to draw the night. It all starts as light sleep.'; $('#play-t').focus({ preventScroll: true }); $('#play').scrollIntoView({ block: 'start', behavior: 'instant' }); };
$('#another').addEventListener('click', () => restart(data.nights[(data.nights.indexOf(night) + 1) % data.nights.length].id));
$('#again').addEventListener('click', () => restart(night.id));
open(data.nights[0].id);
