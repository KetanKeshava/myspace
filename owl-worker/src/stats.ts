/** The private side: signing in, the stats page and the daily email. */
import { points } from '../../src/data/points';
import { links, recommendations } from '../../src/data/site';
import { suit } from '../../src/owl/brain';
import page from './stats.html';
import { BOT, made, read, type Kept } from './visits';

export interface StatsEnv {
  VISITS: { idFromName(name: string): unknown; get(id: unknown): { fetch(url: string, init?: object): Promise<Response> } };
  PACE: { limit(o: { key: string }): Promise<{ success: boolean }> };
  VISIT_PACE: { limit(o: { key: string }): Promise<{ success: boolean }> };
  SITE: string; FROM: string; STATS_URL: string; RESEND_API_KEY?: string; STATS_PASSWORD?: string;
}
const LEAST = 12, STAY = 30 * 86400;
const store = (env: StatsEnv, path: string, body?: unknown) => env.VISITS.get(env.VISITS.idFromName('log')).fetch(`https://log${path}`, body === undefined ? undefined : { method: 'POST', body: JSON.stringify(body) });

/* A page's note about a visit. The answer is always the same, so nothing can be learned from it. */
export async function visit(request: Request, env: StatsEnv, headers: Record<string, string>): Promise<Response> {
  const done = new Response(null, { status: 204, headers }), ua = request.headers.get('user-agent') ?? '', ip = request.headers.get('cf-connecting-ip') ?? '';
  if (!ua || BOT.test(ua) || !(await env.VISIT_PACE.limit({ key: ip })).success) return done;
  const raw = await request.text(), note = raw.length < 20000 ? read(raw) : null;
  if (!note) return done;
  const cf = ((request as { cf?: Record<string, unknown> }).cf ?? {}), s = (k: string) => (typeof cf[k] === 'string' ? (cf[k] as string).slice(0, 80) : '');
  await store(env, '/add', { note, ip, ua, place: { country: s('country'), region: s('region'), city: s('city'), org: s('asOrganization') } });
  return done;
}

/* A page made for one company, for anyone who has its link. */
export async function forOne(request: Request, env: StatsEnv, code: string, headers: Record<string, string>): Promise<Response> {
  const h = { ...headers, 'cache-control': 'no-store' };
  if (!(await env.VISIT_PACE.limit({ key: `for${request.headers.get('cf-connecting-ip') ?? ''}` })).success) return new Response(null, { status: 429, headers: h });
  const r = /^[a-z0-9-]{8,40}$/.test(code) ? await store(env, `/page?code=${code}`) : null;
  if (!r?.ok) return new Response(null, { status: 404, headers: h });
  const { company, role, note, picks, tools, quote } = await r.json() as Record<string, unknown>;
  return Response.json({ company, role, note, picks, tools, quote }, { headers: h });
}

/* The game's leaderboard and the sleep model's record. Anyone can read them. */
export async function play(request: Request, env: StatsEnv, path: string, reply: (body: object, status?: number) => Response): Promise<Response> {
  const ip = request.headers.get('cf-connecting-ip') ?? '', posting = request.method === 'POST';
  if (!posting && (request.method !== 'GET' || !['/board', '/slept'].includes(path))) return reply({ error: 'Nothing here but feathers.' }, 404);
  if (!(await (path === '/score' ? env.PACE : env.VISIT_PACE).limit({ key: path + ip })).success) return reply({ error: 'Slow down a little. Try again in a minute.' }, 429);
  let body: unknown;
  if (posting) try { const raw = await request.text(); body = raw ? JSON.parse(raw.slice(0, 2000)) : {}; if (!body || typeof body !== 'object') throw 0; } catch { return reply({ error: 'That didn’t arrive in one piece.' }, 400); }
  const r = await store(env, path, posting ? { body, ip, ua: request.headers.get('user-agent') ?? '' } : undefined), said = await r.json() as object;
  return reply(said, 'error' in said ? 400 : 200);
}

/* Signing in */
const bytes = (s: string) => new TextEncoder().encode(s);
async function sign(secret: string, message: string) {
  const k = await crypto.subtle.importKey('raw', bytes(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, bytes(message)))].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const same = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; };
async function signedIn(request: Request, secret: string) {
  const [until, seal] = (request.headers.get('cookie')?.match(/(?:^|;\s*)stats=([^;]+)/)?.[1] ?? '').split('.');
  return Boolean(seal) && Number(until) > Date.now() / 1000 && same(seal, await sign(secret, `in ${until}`));
}
const cookie = (value: string, age: number) => `stats=${value}; Path=/stats; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
function show(state: 'in' | 'out' | 'unset', message = '', status = 200) {
  const nonce = crypto.randomUUID().replace(/-/g, '');
  return new Response(page.replaceAll('__NONCE__', nonce).replace('__STATE__', state).replace('__MESSAGE__', message), { status, headers: {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'same-origin', 'x-content-type-options': 'nosniff',
    'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src data:; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
  } });
}
export async function stats(request: Request, env: StatsEnv, path: string): Promise<Response> {
  const secret = env.STATS_PASSWORD?.trim() ?? '', url = new URL(request.url), go = (extra: Record<string, string>) => new Response(null, { status: 303, headers: { location: '/stats', 'cache-control': 'no-store', ...extra } });
  if (secret.length < LEAST) return path === '/stats' ? show('unset', secret ? `The password needs at least ${LEAST} characters.` : '') : new Response(null, { status: 404 });
  if (request.method === 'POST' && request.headers.get('origin') !== url.origin) return new Response(null, { status: 403 });
  if (path === '/stats/in' && request.method === 'POST') {
    const ip = request.headers.get('cf-connecting-ip') ?? '';
    if (!(await env.PACE.limit({ key: `in${ip}` })).success) return show('out', 'Too many tries. Wait a minute.', 429);
    const given = String((await request.formData()).get('password') ?? '').trim();
    // Comparing the seals rather than the passwords gives nothing away about how close a guess was.
    if (!same(await sign(secret, `try ${given}`), await sign(secret, `try ${secret}`))) return show('out', 'That isn’t the password.', 401);
    const until = Math.floor(Date.now() / 1000) + STAY;
    return go({ 'set-cookie': cookie(`${until}.${await sign(secret, `in ${until}`)}`, STAY) });
  }
  const ok = await signedIn(request, secret);
  if (path === '/stats' && request.method === 'GET') return show(ok ? 'in' : 'out');
  if (!ok) return new Response(null, { status: 401 });
  if (path === '/stats/out' && request.method === 'POST') return go({ 'set-cookie': cookie('', 0) });
  const reply = async (r: Promise<Response>) => new Response((await r).body, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  if (path === '/stats/data' && request.method === 'GET') { const days = Math.min(365, Math.max(1, Number(url.searchParams.get('days')) || 30)); return reply(store(env, `/list?since=${Date.now() - days * 2 * 86400e3}`)); }
  if (path === '/stats/kit' && request.method === 'GET') return Response.json({ points: Object.entries(points).map(([id, p]) => ({ id, claim: p.claim, proof: `${p.big} ${p.under}. ${p.proof}` })), quotes: recommendations.map((r) => ({ name: r.name, pull: r.pull })) }, { headers: { 'cache-control': 'no-store' } });
  // The job description is read here and forgotten.
  if (path === '/stats/match' && request.method === 'POST') return Response.json(suit((await request.text()).slice(0, 12000)), { headers: { 'cache-control': 'no-store' } });
  if (path === '/stats/page' && request.method === 'POST') {
    let b: Record<string, unknown> | null = null;
    try { b = JSON.parse((await request.text()).slice(0, 12000)); } catch { /* answered below */ }
    const p = made(b, Object.keys(points), recommendations.length);
    if (!p) return new Response(null, { status: 400 });
    const r = await store(env, '/save', p);
    return new Response(r.body, { status: r.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
  if (path === '/stats/page/drop' && request.method === 'POST') return reply(store(env, `/drop?code=${encodeURIComponent(url.searchParams.get('code') ?? '')}`, {}));
  if (path === '/stats/score/drop' && request.method === 'POST') return reply(store(env, `/unscore?id=${Number(url.searchParams.get('id')) || 0}`, {}));
  if (path === '/stats/forget' && request.method === 'POST') return reply(store(env, `/forget?id=${encodeURIComponent(url.searchParams.get('id') ?? '')}`, {}));
  return new Response(null, { status: 404 });
}

/* The daily email. Nothing worth saying, no email. */
const html = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const place = (v: Kept) => [v.city, v.region !== v.city && v.region, v.country].filter(Boolean).join(', ') || 'Somewhere unknown';
export async function digest(env: StatsEnv): Promise<number> {
  const found = await (await store(env, '/fresh')).json() as Kept[];
  if (!found.length || !env.RESEND_API_KEY) return 0;
  const best = [...found].sort((a, b) => b.points - a.points).slice(0, 10), n = found.length, title = n === 1 ? 'Someone worth a look visited your site' : `${n} visits to your site worth a look`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json', 'idempotency-key': `stats-${best[0].id}-${n}` },
    body: JSON.stringify({
      from: env.FROM, to: [links.email], subject: title,
      text: [title, ...best.map((v) => `${place(v)}\n${v.why.join('. ')}.`), `See everything: ${env.STATS_URL}`].join('\n\n'),
      html: `<div style="font:16px/1.5 Helvetica,Arial,sans-serif;color:#2a1512;max-width:34rem"><h1 style="font:400 26px/1.2 Georgia,serif">${title}</h1>${best.map((v) => `<p style="border-top:1px solid #e3d3b4;padding-top:14px"><b>${html(place(v))}</b><br>${v.why.map(html).join('<br>')}</p>`).join('')}<p style="border-top:1px solid #e3d3b4;padding-top:14px"><a href="${env.STATS_URL}" style="color:#8a1119">See everything</a></p></div>`,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status} ${(await res.text()).slice(0, 200)}`);
  await store(env, '/mailed', found.map((v) => v.id));
  return n;
}
