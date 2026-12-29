/** Everything to do with sending email: is it a person, have they sent too much, and the sending itself. */
export interface PostEnv {
  SENT: { get(key: string): Promise<string | null>; put(key: string, value: string, options: { expirationTtl: number }): Promise<void> };
  SITE: string; FROM: string; RESEND_API_KEY?: string; TURNSTILE_SECRET?: string;
}
export type Send = (body: object, status?: number) => Response;
const DAY = 86400;
/** The free plan sends 100 emails a day. This stays well under it. */
const PER_DAY = 45;

export const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
export const html = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const today = () => new Date().toISOString().slice(0, 10);
/** Letters only, so nobody can use the greeting to deliver a link or an advert. */
export const greeting = (name: string) => { const first = name.normalize('NFC').trim().split(/\s+/)[0] ?? ''; return /^[\p{L}\p{M}'’-]{1,24}$/u.test(first) ? first : ''; };
export const addressed = (email: string) => email.length <= 120 && /^[^\s@<>"',;:()[\]\\]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(email);

/** What's wrong with this visitor's check, or nothing. */
export async function human(env: PostEnv, token: unknown, ip: string, instead: string): Promise<[string, number] | null> {
  const asked = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: String(token ?? ''), remoteip: ip }) });
  const verdict = (await asked.json()) as { success?: boolean; 'error-codes'?: string[] };
  // Our own key being wrong isn't the visitor's fault, so don't blame them for it.
  if (verdict['error-codes']?.some((c) => c.endsWith('-secret'))) { console.error('Turnstile rejected TURNSTILE_SECRET'); return [`The human check isn’t set up properly yet. ${instead}`, 503]; }
  return verdict.success ? null : ['I couldn’t tell whether you’re human. Please try once more.', 403];
}

/** Counts for the day: once per address, a few per visitor, and a limit on everything together. */
export async function allowance(env: PostEnv, kind: string, email: string, ip: string, perVisitor: number) {
  const day = today(), to = `${kind}to:${await hash(email)}`, from = `${kind}ip:${day}:${await hash(ip)}`, all = `all:${day}`;
  const [had, mine, total] = await Promise.all([env.SENT.get(to), env.SENT.get(from), env.SENT.get(all)]);
  return {
    key: `${day}-${to}`, had: Boolean(had), spent: Number(mine) >= perVisitor || Number(total) >= PER_DAY,
    use: (emails = 1) => Promise.all([env.SENT.put(to, '1', { expirationTtl: DAY }), env.SENT.put(from, String(Number(mine) + 1), { expirationTtl: DAY }), env.SENT.put(all, String(Number(total) + emails), { expirationTtl: DAY })]),
  };
}

export async function mail(env: PostEnv, key: string, letter: object) {
  const res = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json', 'idempotency-key': key }, body: JSON.stringify({ from: env.FROM, ...letter }) });
  if (!res.ok) throw new Error(`Resend ${res.status} ${(await res.text()).slice(0, 200)}`);
}
export const sheet = (inside: string) => `<div style="font:16px/1.55 Helvetica,Arial,sans-serif;color:#2a1512;max-width:34rem">${inside}</div>`;
