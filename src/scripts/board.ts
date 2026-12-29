/** The leaderboard. The helper gives each match a number when it starts and checks the score when it ends (owl-worker/src/board.ts). */
import { owl } from '../data/owl';
import { note } from './note';
interface Score { id: number; name: string; score: number; time: number }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const stage = $('#match'), form = $<HTMLFormElement>('#sign-up'), field = $<HTMLInputElement>('#flyer'), says = $('#sign-says'), add = form.querySelector('button')!, wall = $('#leaderboard'), hint = says.textContent!;
const ask = async (path: string, body?: object) => { const r = await fetch(owl.api + path, { method: body ? 'POST' : 'GET', headers: body ? { 'content-type': 'application/json' } : undefined, body: body && JSON.stringify(body), signal: AbortSignal.timeout(9000) }); return [r.ok, await r.json()] as const; };
const cell = (tag: string, text: string) => { const e = document.createElement(tag); e.textContent = text; return e; };
const place = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
let round: Promise<string> = Promise.resolve(''), result = { score: 0, time: 0, streak: 0, hoops: 0 };

function draw(top: Score[], mine = 0) {
  wall.hidden = false; wall.classList.toggle('empty', !top.length);
  $('#flyers-say').textContent = top.length ? `Beat ${top[0].score} points to take first place.` : 'Nobody’s on it yet. The first name up takes the top spot.';
  $('#to-beat').hidden = !top.length || !$('#dare').hidden; if (top.length) $('#to-beat').textContent = `To beat: ${top[0].score} points, by ${top[0].name}.`;
  wall.querySelector('tbody')!.replaceChildren(...top.map((s, i) => { const row = document.createElement('tr'); if (s.id === mine) row.className = 'mine'; const who = cell('th', s.name); who.setAttribute('scope', 'row'); row.append(cell('td', String(i + 1)), who, cell('td', String(s.score)), cell('td', `${s.time.toFixed(1)} s`)); return row; }));
}
if (owl.api) ask('/board').then(([ok, r]) => { if (ok) draw(r.top); }).catch(() => { /* no board today */ });
$('#have-a-go').addEventListener('click', () => { scrollTo({ top: 0, behavior: 'instant' }); $('#play').click(); });

stage.addEventListener('match-start', () => { form.hidden = true; round = owl.api ? ask('/round', {}).then(([ok, r]) => (ok ? r.round : '')).catch(() => '') : Promise.resolve(''); });
stage.addEventListener('match-end', async (e) => {
  result = (e as CustomEvent<typeof result>).detail;
  says.textContent = hint; form.classList.remove('done'); add.disabled = false; field.setAttribute('aria-invalid', 'false');
  try { field.value ||= localStorage.getItem('flyer') ?? ''; } catch { /* private window */ }
  form.hidden = !(await round);
});
field.addEventListener('input', () => { field.setAttribute('aria-invalid', 'false'); });
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = field.value.trim(); if (name.length < 2) { says.textContent = 'Please use at least two letters.'; field.setAttribute('aria-invalid', 'true'); field.focus(); return; }
  add.disabled = true; says.textContent = 'Adding you…';
  try {
    const [ok, r] = await ask('/score', { ...result, time: Math.round(result.time * 10) / 10, name, round: await round });
    if (!ok) { says.textContent = r.error ?? 'That didn’t work. Try once more.'; add.disabled = false; return; }
    try { localStorage.setItem('flyer', name); } catch { /* private window */ }
    note('board', `${place(r.place)} with ${result.score}`);
    form.classList.add('done'); draw(r.top, r.id);
    says.textContent = r.place === 1 ? 'You’re in first place. The whole board is under the match.' : `You’re in ${place(r.place)} place.${r.place <= 10 ? ' The board is under the match.' : ' The top ten are under the match.'}`;
  } catch { says.textContent = 'The board isn’t answering. Try once more.'; add.disabled = false; }
});
