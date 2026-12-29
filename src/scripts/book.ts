/** Asking for a call: days, then times, then who's asking. Times are shown in the visitor's own time zone. */
import { meet, times } from '../data/meet';
import { api, canSend, human } from './human';
import { note } from './note';
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const form = $<HTMLFormElement>('#book'), days = $('#days'), slots = $('#times'), list = $('#picked'), wrong = $('#wrong'), send = form.querySelector<HTMLButtonElement>('[type=submit]')!;
const say = (at: number, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', o).format(at);
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || meet.zone, dayOf = (at: number) => new Date(at).toDateString();
const clock = (at: number) => say(at, { hour: 'numeric', minute: '2-digit' }), full = (at: number) => `${say(at, { weekday: 'short', month: 'short', day: 'numeric' })}, ${clock(at)}`;
const make = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
const byDay = Map.groupBy ? Map.groupBy(times(Date.now()), dayOf) : times(Date.now()).reduce((m, t) => m.set(dayOf(t), [...(m.get(dayOf(t)) ?? []), t]), new Map<string, number[]>());
const picked = new Set<number>();
const same = new Date().toLocaleTimeString('en-US') === new Date().toLocaleTimeString('en-US', { timeZone: meet.zone });
$('#zone').textContent = same ? `${meet.city} time` : `in your time. I’m in ${meet.city}.`;

[...byDay].forEach(([key, [first]], i) => {
  const label = make('label'), input = document.createElement('input');
  Object.assign(input, { type: 'radio', name: 'day', value: key, checked: !i });
  const face = make('span'); face.append(make('small', '', say(first, { weekday: 'short' })), make('b', '', say(first, { day: 'numeric' })), make('small', '', say(first, { month: 'short' })));
  label.append(input, face); days.append(label);
});
function draw() {
  const day = form.querySelector<HTMLInputElement>('[name=day]:checked')?.value ?? '', groups: [string, number[]][] = [['Morning', []], ['Afternoon', []], ['Evening', []]];
  for (const t of byDay.get(day) ?? []) { const h = new Date(t).getHours(); groups[h >= 4 && h < 12 ? 0 : h >= 12 && h < 17 ? 1 : 2][1].push(t); }
  slots.replaceChildren(...groups.filter(([, l]) => l.length).map(([name, l]) => {
    const group = make('div', 'group'); group.append(make('p', '', name));
    const row = make('div', 'row');
    for (const t of l) {
      const label = make('label'), input = document.createElement('input');
      Object.assign(input, { type: 'checkbox', name: 'time', value: String(t), checked: picked.has(t) });
      label.append(input, make('span', '', clock(t))); row.append(label);
    }
    group.append(row); return group;
  }));
  full3();
}
let begun = false;
/** Three is plenty. The rest switch off until one is taken back. */
function full3() { for (const i of slots.querySelectorAll('input')) i.disabled = picked.size >= meet.most && !i.checked; }
function chosen(): number[] { return [...picked].sort((a, b) => a - b); }
function tell() {
  list.replaceChildren(...(picked.size ? chosen().map((t) => {
    const b = make('button', '', full(t)) as HTMLButtonElement; b.type = 'button'; b.setAttribute('aria-label', `Take back ${full(t)}`); b.append(make('span', 'x', '×'));
    b.addEventListener('click', () => { picked.delete(t); draw(); tell(); }); return b;
  }) : [make('span', 'soft', 'Nothing picked yet')]));
}
days.addEventListener('change', draw);
slots.addEventListener('change', (e) => { const i = e.target as HTMLInputElement, t = Number(i.value); if (i.checked) picked.add(t); else picked.delete(t); wrong.textContent = ''; full3(); tell(); if (picked.size && !begun) { begun = true; note('booking', 'picked a time'); } });

/* The fields only complain once someone has had a chance to fill them in. */
const fields = [...form.querySelectorAll<HTMLInputElement>('[data-error]')];
const check = (f: HTMLInputElement, bad = !f.validity.valid) => { f.setAttribute('aria-invalid', String(bad)); if (bad) f.setAttribute('aria-describedby', f.dataset.error!); else f.removeAttribute('aria-describedby'); return !bad; };
for (const f of fields) { f.addEventListener('blur', () => { if (f.value) check(f); }); f.addEventListener('input', () => { if (f.validity.valid) check(f); }); }

let guard: ReturnType<typeof human> | undefined;
// The robot check loads when somebody starts, and not for everyone who looks.
const start = () => { guard ??= human(form.querySelector<HTMLElement>('.check')!); };
form.addEventListener('pointerdown', start, { once: true }); form.addEventListener('focusin', start, { once: true });
const byEmail = () => `mailto:${form.dataset.email}?subject=${encodeURIComponent('A 15 minute call')}&body=${encodeURIComponent(`Hi Ketan,\n\nCould we talk? These times work for me (${tz}):\n${chosen().map(full).join('\n')}\n\n${$<HTMLTextAreaElement>('#b-about').value}`)}`;

form.addEventListener('submit', async (e) => {
  e.preventDefault(); wrong.textContent = '';
  if (!picked.size) { wrong.textContent = 'Please pick at least one time.'; form.querySelector<HTMLElement>('[name=day]:checked')?.focus(); return; }
  const bad = fields.filter((f) => !check(f)); if (bad[0]) { bad[0].focus(); return; }
  send.disabled = true; send.textContent = 'Sending…';
  const problem = (text: string) => { wrong.textContent = text; send.disabled = false; send.textContent = 'Ask for a call'; };
  if (!(await canSend())) { location.href = byEmail(); problem(`This form can’t send right now, so your email app should have opened. If it didn’t, write to ${form.dataset.email}.`); return; }
  const data = new FormData(form), token = String(data.get('cf-turnstile-response') ?? '');
  if (!token) { start(); problem('One moment, still checking you’re not a robot. Tick the box if there is one, then try again.'); return; }
  try {
    const res = await api('/meet', { name: data.get('name'), email: data.get('email'), about: data.get('about'), website: data.get('website'), times: chosen(), tz, token });
    if (res.ok) {
      note('call', `${picked.size} times`);
      $('#sent-times').replaceChildren(...chosen().map((t) => make('li', '', full(t))));
      form.hidden = true; $('#sent').hidden = false; $('#sent h2').focus(); return;
    }
    problem(((await res.json()) as { error?: string }).error ?? `That didn’t send. Please write to ${form.dataset.email}.`);
  } catch { problem(`That didn’t send. Please write to ${form.dataset.email}.`); }
  guard?.again();
});
draw(); tell();
