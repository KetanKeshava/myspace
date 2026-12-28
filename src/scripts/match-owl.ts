/** The scorecard: the message to Ketan, the challenge link and the sound buttons. */
import { sound } from './match-sound';
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const stage = $('#match'), form = $<HTMLFormElement>('#owl'), text = $<HTMLTextAreaElement>('#owl-text'), state = $('#owl-state');
let result = { score: 0, rival: 0, time: 0, streak: 0, goals: 0 }, edited = false;

const topic = () => new FormData(form).get('topic') as string;
const SUBJECT: Record<string, string> = { role: 'An owl from your portfolio, about a role', project: 'An owl from your portfolio, about a project', hello: 'An owl from your portfolio' };
const ENDING: Record<string, string> = { role: 'I’m hiring for a role you might like: ', project: 'I have a project I’d like to talk about: ', hello: 'I just wanted to say hi. ' };
const write = () => { if (!edited) text.value = `Hi Ketan,\n\nI caught the golden ball in ${result.time.toFixed(1)} seconds, and Scarlet won ${result.score} to ${result.rival}. ${ENDING[topic()]}`; };
text.addEventListener('input', () => { edited = true; });
form.addEventListener('change', (e) => { if ((e.target as HTMLElement).matches('[name=topic]')) write(); });

const fly = () => { form.classList.remove('sent'); void form.offsetWidth; form.classList.add('sent'); };
const copy = async (value: string) => { try { await navigator.clipboard.writeText(value); return true; } catch { return false; } };
form.addEventListener('submit', (e) => {
  e.preventDefault(); fly();
  location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(SUBJECT[topic()])}&body=${encodeURIComponent(text.value)}`;
  state.textContent = `Your email app should be open. If it isn’t, write to ${form.dataset.email}.`;
});
$('#owl-whatsapp').addEventListener('click', () => { fly(); open(`${form.dataset.whatsapp}?text=${encodeURIComponent(text.value)}`, '_blank', 'noopener'); });
$('#owl-copy').addEventListener('click', async () => { state.textContent = (await copy(text.value)) ? `Copied. Send it to ${form.dataset.email}.` : `Couldn’t copy. Write to ${form.dataset.email}.`; });

stage.addEventListener('match-end', (e) => {
  result = (e as CustomEvent<typeof result>).detail;
  $('#end-time').textContent = result.time.toFixed(1); $('#end-score').textContent = `${result.score}–${result.rival}`; $('#end-hoops').textContent = String(result.goals); $('#end-streak').textContent = String(result.streak);
  let best = 0; try { best = Number(localStorage.getItem('match-best-2')) || 0; if (result.score > best) localStorage.setItem('match-best-2', String(result.score)); } catch { /* private mode */ }
  const beaten = dare && (result.score > dare || (result.score === dare && within > 0 && result.time < within));
  $('#end-best').textContent = dare ? (beaten ? `You beat the ${dare} you were sent. Send it back.` : result.score < dare ? `The challenge was ${dare} points. ${dare - result.score} to go.` : 'Level on points, but they caught it faster.') : !best ? '' : result.score > best ? `A new personal best. The last one was ${best}.` : `Your best so far is ${best}.`;
  form.classList.remove('sent'); state.textContent = 'Opens your email app with this message ready to send.'; write();
});

/* A challenge is just a link with the score to beat. */
const dare = Math.min(Math.max(Math.floor(Number(new URLSearchParams(location.search).get('beat'))) || 0, 0), 99999);
const within = Number(new URLSearchParams(location.search).get('in')) || 0;
if (dare) { const p = $('#dare'); p.hidden = false; p.textContent = `Someone scored ${dare} points and thinks you can’t beat it.`; }
$('#challenge').addEventListener('click', async (e) => {
  const button = e.currentTarget as HTMLElement, url = `${location.origin}${location.pathname}?beat=${result.score}&in=${result.time.toFixed(1)}`, line = `I scored ${result.score} in The Seeker’s Match. Beat that:`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text: line, url }); } catch { /* closed */ } return; }
  button.textContent = (await copy(`${line} ${url}`)) ? 'Link copied' : 'Couldn’t copy the link';
  setTimeout(() => { button.textContent = 'Challenge a colleague'; }, 2200);
});

const buttons = stage.querySelectorAll<HTMLElement>('[data-sound]');
const label = () => buttons.forEach((b) => { const w = b.querySelector('[data-word]'); if (w) w.textContent = sound.on ? 'on' : 'off'; b.setAttribute('aria-pressed', String(sound.on)); });
buttons.forEach((b) => b.addEventListener('click', () => { sound.toggle(); label(); b.blur(); }));
label();
