/** The check that keeps robots out of the forms that send email. It loads only when a form is on screen. */
import { owl } from '../data/owl';
interface Turnstile { render(el: HTMLElement, options: object): string; reset(id?: string): void }
const there = () => (window as { turnstile?: Turnstile }).turnstile;
let loading: Promise<Turnstile | undefined> | undefined, ready: Promise<boolean> | undefined;
const load = () => (loading ??= new Promise((done) => {
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true;
  s.onload = () => done(there()); s.onerror = () => done(undefined);
  document.head.append(s);
}));
/** Shows the check inside an element. The answer lands in the form as cf-turnstile-response. */
export function human(el: HTMLElement) {
  let widget: string | undefined;
  void load().then((t) => { widget = t?.render(el, { sitekey: owl.turnstile, theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', size: 'flexible', appearance: 'interaction-only' }); });
  return { again: () => there()?.reset(widget) };
}
/** Only offer to send email when the helper says it can. */
export const canSend = () => (ready ??= !owl.turnstile || !owl.api ? Promise.resolve(false) : fetch(`${owl.api}/`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()).then((r: { email?: boolean }) => r.email === true).catch(() => false));
/** Sends something to the helper. */
export const api = (path: string, body: object) => fetch(owl.api + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
