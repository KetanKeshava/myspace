/** The owl's side of the conversation: the window, the messages and the resume form. What it says is in owl/brain.ts. */
import { alone, mentionsHim, RESUME, sass, START, think, unsure, type Memory, type Reply } from '../owl/brain';
import { owl } from '../data/owl';
import { links } from '../data/site';
import { note } from './note';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const PDF = `${base}/Ketan_Keshava_Resume.pdf`;
const $ = <T extends Element>(s: string, root: ParentNode = document) => root.querySelector<T>(s)!;
const button = $<HTMLButtonElement>('#ask-owl'), chat = $<HTMLDialogElement>('#owl-chat'), log = $<HTMLElement>('.log', chat), form = $<HTMLFormElement>('.ask', chat), box = $<HTMLTextAreaElement>('#owl-q');
const phone = matchMedia('(max-width: 40rem), (max-height: 30rem)');
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const api = (path: string, body: object) => fetch(owl.api + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });

type Line = { you: string } | { owl: Reply & { ai?: boolean } };
interface Saved { lines: Line[]; memory: Memory; answers: number; offered: boolean; open: boolean }
let state: Saved = { lines: [], memory: {}, answers: 0, offered: false, open: false };
try { const old = JSON.parse(sessionStorage.getItem('owl') ?? 'null'); if (old?.lines) state = old; } catch { /* private window */ }
const save = () => { try { state.lines = state.lines.slice(-40); sessionStorage.setItem('owl', JSON.stringify(state)); } catch { /* private window */ } };

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
/** Text only, apart from **bold**. Nothing the owl says is ever treated as HTML. */
const paragraph = (text: string) => { const p = make('p'); text.split('**').forEach((part, i) => p.append(i % 2 ? make('strong', '', part) : part)); return p; };
const address = (href: string) => (/^(https?:|mailto:|#|\/)/.test(href) ? href : `${base}/${href}`);

function show(line: Line) {
  if ('you' in line) { log.append(make('p', 'you', line.you)); return; }
  const { owl: reply } = line, el = make('div', 'them');
  for (const t of reply.text) el.append(paragraph(t));
  if (reply.ai) el.append(make('p', 'written', 'Written by AI from this site. Check anything important with Ketan.'));
  if (reply.links?.length) {
    const p = make('p', 'leads');
    for (const [label, href] of reply.links) { const a = make('a', '', label); a.href = address(href); if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; } p.append(a); }
    el.append(p);
  }
  if (reply.chips?.length) { const p = make('div', 'picks'); for (const c of reply.chips) { const b = make('button', '', c); b.type = 'button'; p.append(b); } el.append(p); }
  log.append(el);
  return el;
}
/** Bring the start of a long answer into view rather than its end. */
const follow = (el?: HTMLElement) => { const last = el ?? (log.lastElementChild as HTMLElement); log.scrollTop = last.offsetHeight > log.clientHeight - 60 ? last.offsetTop - log.offsetTop - 12 : log.scrollHeight; };
const say = (reply: Reply & { ai?: boolean }) => {
  for (const old of log.querySelectorAll('.picks')) old.remove();
  for (const l of state.lines) if ('owl' in l) delete l.owl.chips;
  const line = { owl: reply };
  state.lines.push(line); save();
  chat.dataset.mood = reply.kind === 'sass' ? 'sass' : '';
  const el = show(line); follow(el); return el!;
};

const hello: Reply = { kind: 'answer', text: ['Hoo there. I’m Ketan’s owl.', 'Ask me about his work, projects or skills. I can check him against a job description too, or get you his resume.'], chips: [...START, RESUME] };

/* The resume: by email when there's a helper to send it, and as a download either way. */
let ready: Promise<boolean> | undefined;
/** Only offer to send email when the helper says it can. */
const canSend = () => (ready ??= !owl.turnstile || !owl.api ? Promise.resolve(false) : fetch(`${owl.api}/`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()).then((r: { email?: boolean }) => r.email === true).catch(() => false));
async function resume() {
  if (!(await canSend())) { say({ kind: 'resume', text: ['Here it is. No feathers attached.'], links: [['Download the resume', PDF], ['Email Ketan', `mailto:${links.email}?subject=${encodeURIComponent('I saw your resume')}`]] }); return; }
  const el = say({ kind: 'resume', text: ['I’ll fly it over. Where to?'], links: [['Or download it now', PDF]] });
  const f = ($<HTMLTemplateElement>('#owl-form').content.cloneNode(true) as DocumentFragment).querySelector('form')!, oops = $<HTMLElement>('.oops', f), send = $<HTMLButtonElement>('button', f);
  let widget: string | undefined;
  el.append(f); follow(); f.querySelector('input')!.focus({ preventScroll: true });
  void turnstile().then((t) => { widget = t?.render($<HTMLElement>('.check', f), { sitekey: owl.turnstile, theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', size: 'flexible', appearance: 'interaction-only' }); });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(f), email = String(data.get('email')).trim(), token = String(data.get('cf-turnstile-response') ?? '');
    oops.textContent = '';
    if (!token) { oops.textContent = 'I need to know you’re human first. Tick the box if there is one, or give it a second and try again.'; return; }
    send.disabled = true; send.textContent = 'Sending…';
    let problem = 'That didn’t send. You can download the resume above instead.';
    try {
      const res = await api('/resume', { name: String(data.get('name')).trim(), email, website: data.get('website'), token });
      if (res.ok) { note('owl-resume'); f.remove(); say({ kind: 'answer', text: [`Off it goes to ${email}. If it hasn’t landed in a few minutes, look in spam.`, 'Reply to that email and it goes straight to Ketan.'], chips: ['Why hire Ketan?', 'What has Ketan built?'] }); return; }
      problem = ((await res.json()) as { error?: string }).error ?? problem;
    } catch { /* keep the message above */ }
    oops.textContent = problem; send.disabled = false; send.textContent = 'Email me the resume';
    (window as { turnstile?: Turnstile }).turnstile?.reset(widget);
  });
}
interface Turnstile { render(el: HTMLElement, options: object): string; reset(id?: string): void }
let loading: Promise<Turnstile | undefined> | undefined;
const turnstile = () => (loading ??= new Promise((done) => {
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true;
  s.onload = () => done((window as { turnstile?: Turnstile }).turnstile); s.onerror = () => done(undefined);
  document.head.append(s);
}));

let busy = false;
async function ask(q: string) {
  q = q.trim();
  if (!q || busy) return;
  busy = true;
  state.lines.push({ you: q }); show({ you: q }); follow(); save();
  chat.dataset.mood = 'think';
  const dots = make('p', 'them wait'); dots.setAttribute('aria-hidden', 'true'); dots.append(make('i'), make('i'), make('i')); log.append(dots); follow();
  const started = performance.now();
  let reply: (Reply & { ai?: boolean }) | null = think(q, state.memory);
  if ((!reply || reply.loose) && owl.api && q.length <= 400) {
    const own = reply;
    try {
      const res = await api('/ask', { question: q });
      const { kind, text } = (await res.json()) as { kind?: string; text?: string };
      if (res.ok && (!own || kind === 'answer')) reply = kind === 'answer' && text ? { kind: 'answer', text: text.split(/\n+/), ai: true, topic: own?.topic, links: own?.links ?? [['Email Ketan', `mailto:${links.email}`]], chips: own?.chips } : kind === 'off' && !mentionsHim(q) ? sass() : unsure();
      else if (res.ok && own && kind === 'unknown') reply = { ...own, text: ['That exact detail isn’t on his site, but here’s what is.', ...own.text] };
    } catch { /* the owl copes alone */ }
  }
  reply ??= alone(q);
  // A pasted job description stays here. Only the fact that there was one is counted.
  if (reply.job) note('job', `${reply.job}: ${q.length > 160 ? 'pasted a job description' : q}`); else note('asked', `${reply.kind}: ${q.length > 200 ? 'a long message' : q}`);
  await wait(Math.max(0, 420 - (performance.now() - started)));
  dots.remove(); busy = false;
  state.memory = { topic: reply.topic ?? state.memory.topic, job: reply.kind === 'job' };
  if (reply.kind === 'resume') { state.offered = true; await resume(); return; }
  if (reply.kind === 'answer' && reply.topic && ++state.answers >= 3 && !state.offered) { state.offered = true; reply = { ...reply, text: [...reply.text, (await canSend()) ? 'By the way, I can email you his resume if that’s useful.' : 'By the way, I have his resume if that’s useful.'], chips: [RESUME, ...(reply.chips ?? []).filter((c) => c !== RESUME)] }; }
  say(reply);
}

/* The window */
const fit = () => { const v = window.visualViewport; if (!v || !chat.open || !phone.matches) { chat.style.removeProperty('--seen'); chat.style.removeProperty('--seen-top'); return; } chat.style.setProperty('--seen', `${v.height}px`); chat.style.setProperty('--seen-top', `${v.offsetTop}px`); };
function open(focus = true) {
  if (chat.open) return;
  if (phone.matches) chat.showModal(); else chat.show();
  button.setAttribute('aria-expanded', 'true'); state.open = true;
  if (!state.lines.length) say(hello); else { save(); follow(); }
  fit();
  // On a touch screen, don't throw the keyboard up over the greeting.
  if (focus) (matchMedia('(pointer: coarse)').matches ? $<HTMLElement>('.shut', chat) : box).focus({ preventScroll: true });
}
chat.addEventListener('close', () => { button.setAttribute('aria-expanded', 'false'); state.open = false; save(); button.focus({ preventScroll: true }); });
chat.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); chat.close(); } });
button.addEventListener('click', () => { note('owl', 'opened'); open(); });
$('.shut', chat).addEventListener('click', () => chat.close());
window.visualViewport?.addEventListener('resize', () => { fit(); if (chat.open) follow(); });
window.visualViewport?.addEventListener('scroll', fit);
phone.addEventListener('change', () => { if (chat.open) { chat.close(); open(false); } });

log.addEventListener('click', (e) => {
  const t = e.target as HTMLElement, pick = t.closest<HTMLButtonElement>('.picks button'), a = t.closest('a');
  if (pick) { const q = pick.textContent!; if (!matchMedia('(pointer: coarse)').matches) box.focus({ preventScroll: true }); else log.focus({ preventScroll: true }); void ask(q); }
  else if (a?.getAttribute('href')?.startsWith('#') && phone.matches) chat.close();
});
form.addEventListener('submit', (e) => { e.preventDefault(); if (busy) return; const q = box.value; box.value = ''; void ask(q); });
box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });

for (const line of state.lines) show(line);
button.hidden = false;
let hush = 0;
const arrive = () => {
  const away = scrollY < 80 && innerWidth <= 640;
  button.classList.toggle('away', away);
  if (!away && !hush) hush = window.setTimeout(() => button.classList.add('quiet'), 7000);
};
arrive(); addEventListener('scroll', arrive, { passive: true });
// Following a link to another page and coming back shouldn't lose the conversation.
if (state.open && !phone.matches) open(false);
