// Runs the visit log and the private page with a database in memory. Nothing is sent or kept.
import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
const { outputFiles } = await build({ entryPoints: [new URL('src/index.ts', import.meta.url).pathname], bundle: true, format: 'esm', write: false, loader: { '.html': 'text' } });
const { default: worker, Visits } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);

let sent = [], mail = 200, pace = true, db;
globalThis.fetch = async (url, init) => { assert.match(url, /resend/); sent.push(JSON.parse(init.body)); return new Response('{}', { status: mail }); };
const fresh = () => {
  db = new DatabaseSync(':memory:'); sent = []; mail = 200; pace = true;
  const log = new Visits({ storage: { sql: { exec: (q, ...v) => { const s = db.prepare(q); const rows = /^\s*select/i.test(q) ? s.all(...v) : (s.run(...v), []); return { toArray: () => rows }; } } } });
  return { VISITS: { idFromName: (n) => n, get: () => ({ fetch: (u, i) => log.fetch(new Request(u, i)) }) }, PACE: { limit: async () => ({ success: pace }) }, VISIT_PACE: { limit: async () => ({ success: true }) }, SITE: 'https://ketankeshav.in', FROM: 'K <hello@ketankeshav.in>', STATS_URL: 'https://owl.test/stats', RESEND_API_KEY: 'x', STATS_PASSWORD: 'correct horse battery' };
};
let env = fresh();
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36';
const base = { v: 'viewaaaa1', s: 'visitaaa1', p: '/', r: 'linkedin.com', t: '', u: '', b: 0, ln: 'en-US', tz: 'America/Chicago', w: 1440, th: 'dark', sec: 20, dp: 40, lcp: 900, act: 1, se: { work: 12 }, ev: [] };
const visit = async (o = {}, { ua = CHROME, ip = '203.0.113.9', org = 'Comcast Cable', origin = 'https://ketankeshav.in' } = {}) => {
  const r = new Request('https://owl.test/visit', { method: 'POST', headers: { origin, 'user-agent': ua, 'cf-connecting-ip': ip }, body: typeof o === 'string' ? o : JSON.stringify({ ...base, ...o }) });
  Object.defineProperty(r, 'cf', { value: { country: 'US', region: 'Texas', city: 'Dallas', asOrganization: org } });
  return (await worker.fetch(r, env)).status;
};
const rows = (t) => db.prepare(`SELECT * FROM ${t}`).all();
const ask = (path, o = {}) => worker.fetch(new Request(`https://owl.test${path}`, { ...o, headers: { origin: 'https://owl.test', 'cf-connecting-ip': '1.1.1.1', ...o.headers } }), env);
const signIn = async (password) => { const r = await ask('/stats/in', { method: 'POST', body: new URLSearchParams({ password }) }); return [r.status, r.headers.get('set-cookie') ?? '']; };

/* Taking notes */
assert.equal(await visit(), 204); assert.equal(rows('visits').length, 1); assert.equal(rows('visits')[0].net, 'home'); assert.equal(rows('visits')[0].device, 'Computer');
await visit({ sec: 60, dp: 80, ev: [[30, 'resume', 'top'], [40, 'asked', 'unsure: call me on +1 (617) 555-0199 or a@b.co']] });
assert.equal(rows('visits').length, 1); assert.equal(rows('views').length, 1); assert.equal(rows('views')[0].secs, 60); assert.equal(rows('events').length, 2);
assert.equal(rows('events')[1].label, 'unsure: call me on [number] or [email]', 'contact details typed into the chat are dropped');
await visit({ sec: 10 }); assert.equal(rows('views')[0].secs, 60, 'a late note can’t undo a newer one'); assert.equal(rows('events').length, 2);
await visit({ v: 'viewbbbb2', p: '/ticketdude/' }); assert.equal(rows('views').length, 2);
assert.ok(!JSON.stringify([rows('visits'), rows('views'), rows('events'), rows('notes')]).includes('203.0.113.9'), 'the address is never stored');
const n = rows('visits').length;
for (const ua of ['Mozilla/5.0 (compatible; Googlebot/2.1)', 'curl/8', 'Mozilla/5.0 HeadlessChrome/143', '']) await visit({ s: 'robotaaaa' }, { ua });
for (const bad of ['nope', 'null', '[]', '{}', 'x'.repeat(30000)]) assert.equal(await visit(bad), 204);
await visit({ s: "x'; DROP TABLE visits" }); await visit({ s: 'visitccc3', p: 'javascript:alert(1)' });
assert.equal(rows('visits').length, n, 'robots and nonsense aren’t kept');
assert.equal(await visit({ s: 'elsewhere1' }, { origin: 'https://evil.example' }), 403); assert.equal(await visit({ s: 'elsewhere1' }, { origin: 'http://localhost:4329' }), 403);
await visit({ s: 'otherip01' }, { ip: '203.0.113.10' }); await visit({ s: 'sameagain1' }); { const v = rows('visits'), who = (id) => v.find((x) => x.id === id).who; assert.notEqual(who('otherip01'), who('visitaaa1')); assert.equal(who('sameagain1'), who('visitaaa1')); }
await visit({ s: 'crowded01', ev: Array.from({ length: 90 }, () => [1, 'link', 'x'.repeat(170)]) }); { const e = db.prepare("SELECT * FROM events WHERE visit='crowded01'").all(); assert.equal(e.length, 80); assert.equal(e[0].label.length, 160); }

/* Networks */
env = fresh();
const nets = { 'Databricks, Inc.': 'company', 'Goldman Sachs': 'company', 'Ernst & Young LLP': 'company', 'Epic Systems Corporation': 'company', 'Northeastern University': 'school', 'Comcast Cable': 'home', 'T-Mobile USA': 'home', 'AT&T Internet Services': 'home', 'Reliance Jio Infocomm Limited': 'home', 'Bharti Airtel': 'home', 'Verizon Business': 'home', 'Amazon.com': 'cloud', 'Microsoft Corporation': 'cloud', 'Google Fiber': 'home', 'Zscaler': 'cloud' };
let i = 0; for (const org of Object.keys(nets)) await visit({ s: `network${10 + i++}` }, { org });
for (const v of rows('visits')) assert.equal(v.net, nets[v.org], v.org);

/* Signing in */
assert.match(await (await ask('/stats')).text(), /data-state="out"/);
assert.equal((await ask('/stats/data')).status, 401); assert.equal((await ask('/stats/forget?id=x', { method: 'POST' })).status, 401);
assert.deepEqual(await signIn('wrong'), [401, '']); pace = false; assert.equal((await signIn('correct horse battery'))[0], 429, 'guessing is slowed down'); pace = true;
const [code, set] = await signIn('correct horse battery'), cookie = set.split(';')[0];
assert.equal(code, 303); assert.match(set, /HttpOnly; Secure; SameSite=Lax/);
assert.equal((await ask('/stats/data', { headers: { cookie } })).status, 200);
const [until, seal] = cookie.slice(6).split('.');
for (const fake of [`stats=${Number(until) + 9}.${seal}`, `stats=${until}.`, `stats=${until}.${'0'.repeat(64)}`, `stats=1.${seal}`]) assert.equal((await ask('/stats/data', { headers: { cookie: fake } })).status, 401, fake);
assert.equal((await ask('/stats/forget?id=x', { method: 'POST', headers: { cookie, origin: 'https://evil.example' } })).status, 403);
env.STATS_PASSWORD = 'a different password'; assert.equal((await ask('/stats/data', { headers: { cookie } })).status, 401, 'a new password signs everyone out');
for (const p of [undefined, '', 'short']) { env.STATS_PASSWORD = p; assert.match(await (await ask('/stats')).text(), /data-state="unset"/); assert.equal((await ask('/stats/data', { headers: { cookie } })).status, 404); assert.notEqual((await signIn(p ?? ''))[0], 303); }
env.STATS_PASSWORD = 'correct horse battery';
{ const r = await ask('/stats'); assert.match(r.headers.get('content-security-policy'), /default-src 'none'/); assert.equal(r.headers.get('cache-control'), 'no-store'); }

/* Reading them back, and the daily email */
env = fresh();
await visit({ s: 'taggedaa1', t: 'Acme Recruiter!', b: 2, ev: [[5, 'resume', 'top']] }); await visit({ s: 'officeaa1', v: 'viewcccc1' }, { org: 'Databricks, Inc.' }); await visit({ s: 'boredaaa1' }); await visit({ s: 'scanneraa', t: 'acme', act: 0 }, { org: 'Microsoft Corporation' });
const list = await (await ask('/stats/data?days=7', { headers: { cookie } })).json(), of = (id) => list.visits.find((v) => v.id === id);
assert.equal(list.visits.length, 4); assert.equal(of('taggedaa1').tag, 'acme-recruiter'); assert.deepEqual(of('taggedaa1').why, ['Opened your “acme-recruiter” link', 'Opened your resume', 'Came back, visit number 3']); assert.deepEqual(of('officeaa1').why, ['On the Databricks network']); assert.equal(of('boredaaa1').points, 0); assert.equal(of('scanneraa').points, 0, 'a link scanner isn’t a person');
const cron = () => worker.scheduled({}, env);
await cron(); assert.equal(sent.length, 0, 'someone may still be reading');
db.exec('UPDATE visits SET seen = seen - 3600000');
mail = 500; await assert.rejects(cron()); mail = 200; sent = [];
await cron(); assert.equal(sent.length, 1); assert.match(sent[0].subject, /^2 visits/); assert.match(sent[0].text, /acme-recruiter[\s\S]*Databricks/); assert.ok(!sent[0].text.includes('Microsoft'));
await cron(); assert.equal(sent.length, 1, 'each visit is mentioned once');
await ask('/stats/forget?id=taggedaa1', { method: 'POST', headers: { cookie } }); assert.ok(!rows('visits').some((v) => v.id === 'taggedaa1') && !rows('events').length);
db.exec('UPDATE visits SET at = at - 367 * 86400000'); await cron(); assert.equal(rows('visits').length + rows('views').length, 0, 'gone after a year');
console.log('Visits are good.');

/* Pages made for one company */
env = fresh();
const inside = { cookie: (await signIn('correct horse battery'))[1].split(';')[0] };
const save = (o, h = inside) => ask('/stats/page', { method: 'POST', headers: h, body: JSON.stringify({ company: 'Acme', role: 'ML Engineer', note: 'Hi.\nBye.', picks: ['llm', 'rag', 'owner'], tools: ['Python'], quote: 0, ...o }) });
const look = async (c) => { const r = await worker.fetch(new Request(`https://owl.test/for?c=${c}`, { headers: { origin: 'https://ketankeshav.in' } }), env); return [r.status, r.ok ? await r.json() : null, r.headers.get('access-control-allow-origin')]; };
assert.equal((await save({}, {})).status, 401); for (const path of ['/stats/kit', '/stats/match', '/stats/page/drop?code=x']) assert.equal((await ask(path, { method: path === '/stats/kit' ? 'GET' : 'POST' })).status, 401, path);
const page = await (await save({ company: '  Älpha & Co <b>  ' })).json(); assert.match(page.code, /^lpha-co-b-[a-z2-9]{6}$/);
assert.deepEqual(await look(page.code), [200, { company: 'Älpha & Co <b>', role: 'ML Engineer', note: 'Hi.\nBye.', picks: ['llm', 'rag', 'owner'], tools: ['Python'], quote: 0 }, 'https://ketankeshav.in']);
for (const c of ['', 'acme', 'acme-aaaaaa', "x' OR 1=1 --", '%25']) assert.equal((await look(c))[0], 404, c);
for (const bad of [{ company: '' }, { picks: ['llm'] }, { picks: ['llm', 'llm', 'rag'] }, { picks: ['llm', 'rag', 'nobel'] }]) assert.equal((await save(bad)).status, 400);
assert.equal((await save({ code: 'nothere-aaaaaa' })).status, 409);
assert.equal((await (await save({ code: page.code, company: 'Beta' })).json()).code, page.code, 'an edited page keeps its link'); assert.equal((await look(page.code))[1].company, 'Beta');
await visit({ s: 'madepage1', p: '/for/', t: page.code });
{ const all = await (await ask('/stats/data?days=7', { headers: inside })).json(); assert.equal(all.pages.length, 1); assert.deepEqual(all.visits[0].why, ['Opened the page you made for Beta']); }
const match = async (body) => (await ask('/stats/match', { method: 'POST', headers: inside, body })).json(), kit = await (await ask('/stats/kit', { headers: inside })).json();
{ const m = await match('Machine Learning Engineer\nFine-tune LLMs with PyTorch, build RAG systems, deploy on Kubernetes. Rust is a plus.'); assert.equal(m.field, 'ml'); assert.equal(m.best.length, 3); assert.ok(m.tools.includes('PyTorch')); assert.match(m.missing[0], /^Rust/); for (const id of m.best) assert.ok(kit.points.some((p) => p.id === id), id); }
assert.deepEqual((await match('Plumber\nFix pipes')).best, []);
await ask(`/stats/page/drop?code=${page.code}`, { method: 'POST', headers: inside }); assert.equal((await look(page.code))[0], 404);
{ const { outputFiles: o } = await build({ stdin: { contents: "export { points } from './src/data/points'; export { suit } from './src/owl/brain'; export { REASONS } from './src/owl/jobs';", resolveDir: new URL('..', import.meta.url).pathname }, bundle: true, format: 'esm', write: false }); const { points, REASONS } = await import(`data:text/javascript;base64,${Buffer.from(o[0].contents).toString('base64')}`); assert.deepEqual(Object.keys(points).sort(), Object.keys(REASONS).sort(), 'the page and the owl know the same reasons'); }
console.log('Company pages are good.');
