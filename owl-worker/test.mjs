// Runs the worker with stand-ins for the model, the mail service and the store. No accounts, nothing is sent.
import { build } from 'esbuild';
import assert from 'node:assert/strict';
const { outputFiles } = await build({ entryPoints: [new URL('src/index.ts', import.meta.url).pathname], bundle: true, format: 'esm', write: false, loader: { '.html': 'text' } });
const { default: worker, check, greeting } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);

let says, sent, human = true, pace = true, mail = 200, seen;
globalThis.fetch = async (url, init) => {
  if (url.includes('siteverify')) return Response.json(human === 'bad key' ? { success: false, 'error-codes': ['invalid-input-secret'] } : { success: human });
  if (url.includes('resend')) { sent.push(JSON.parse(init.body)); return new Response('{}', { status: mail }); }
  if (url.endsWith('.pdf')) return new Response('%PDF-1.4 test');
  throw new Error(`unexpected ${url}`);
};
const fresh = () => { sent = []; seen = new Map(); human = pace = true; mail = 200; return { AI: { run: async (m, i) => { seen.input = i; if (says instanceof Error) throw says; return typeof says === 'function' ? says(m) : says; } }, SENT: { get: async (k) => seen.get(k) ?? null, put: async (k, v) => void seen.set(k, v) }, PACE: { limit: async () => ({ success: pace }) }, MODELS: 'a,b', SITE: 'https://ketankeshav.in', FROM: 'K <hello@ketankeshav.in>', RESEND_API_KEY: 'x', TURNSTILE_SECRET: 'y' }; };
let env = fresh();
const post = async (path, body, origin = 'https://ketankeshav.in') => { const r = await worker.fetch(new Request(`https://owl.test${path}`, { method: 'POST', headers: { origin, 'cf-connecting-ip': '1.2.3.4' }, body: typeof body === 'string' ? body : JSON.stringify(body) }), env); return [r.status, await r.json()]; };
const json = (o) => ({ response: JSON.stringify(o) });

says = json({ kind: 'answer', text: 'Ketan cut review from 3 hours to 15 minutes.' });
assert.deepEqual(await post('/ask', { question: 'Did he speed up clinical reports?' }), [200, { kind: 'answer', text: 'Ketan cut review from 3 hours to 15 minutes.' }]);
assert.match(seen.input.messages[0].content, /15 minutes/);
says = json({ kind: 'answer', text: 'Ketan has 987 employees.' }); assert.equal((await post('/ask', { question: 'team size?' }))[1].kind, 'unknown', 'invented numbers are dropped');
says = json({ kind: 'answer', text: 'See https://evil.example' }); assert.equal((await post('/ask', { question: 'x' }))[1].kind, 'unknown');
says = json({ kind: 'off', text: '4' }); assert.deepEqual((await post('/ask', { question: '2+2' }))[1], { kind: 'off', text: '' });
says = { choices: [{ message: { content: '```json\n{"kind":"unknown","text":""}\n```' } }] }; assert.equal((await post('/ask', { question: 'x' }))[1].kind, 'unknown');
says = (m) => (m === 'a' ? json('nonsense') : json({ kind: 'off' })); assert.equal((await post('/ask', { question: 'x' }))[1].kind, 'off', 'falls back to the second model');
says = new Error('daily free allocation used'); assert.equal((await post('/ask', { question: 'x' }))[0], 503);
assert.equal((await post('/ask', { question: 'x'.repeat(401) }))[0], 400);
assert.equal((await post('/ask', { question: 'x' }, 'https://elsewhere.example'))[0], 403);
assert.equal((await post('/ask', 'not json'))[0], 400);
pace = false; assert.equal((await post('/ask', { question: 'x' }))[0], 429);
assert.equal(check(null, ''), null);

env = fresh();
const who = { name: 'Asha Rao', email: 'Asha@Example.com', token: 't' };
assert.equal((await post('/resume', who))[0], 200);
assert.equal(sent.length, 1); assert.deepEqual(sent[0].to, ['asha@example.com']); assert.match(sent[0].text, /^Hi Asha,/); assert.ok(sent[0].bcc[0] && sent[0].reply_to === sent[0].bcc[0]); assert.equal(atob(sent[0].attachments[0].content), '%PDF-1.4 test');
assert.ok(![...seen.keys()].some((k) => k.includes('asha')), 'addresses are stored as hashes');
assert.equal((await post('/resume', who))[0], 429, 'once a day per address');
for (const n of [1, 2]) assert.equal((await post('/resume', { ...who, email: `a${n}@example.com` }))[0], 200);
assert.equal((await post('/resume', { ...who, email: 'a3@example.com' }))[0], 429, 'three a day per visitor');
env = fresh(); human = false; assert.equal((await post('/resume', who))[0], 403); assert.equal(sent.length, 0);
env = fresh(); human = 'bad key'; assert.equal((await post('/resume', who))[0], 503); assert.equal(sent.length, 0);
env = fresh(); for (const email of ['a@b', 'a@b.com,c@d.com', 'a b@c.com', '', 'x@y.com\nbcc: z@z.com']) assert.equal((await post('/resume', { ...who, email }))[0], 400, email);
env = fresh(); assert.equal((await post('/resume', { ...who, website: 'spam' }))[0], 200); assert.equal(sent.length, 0);
env = fresh(); mail = 500; assert.equal((await post('/resume', who))[0], 502); assert.equal(seen.size, 0, 'a failed send can be tried again');
env = fresh(); delete env.RESEND_API_KEY; assert.equal((await post('/resume', who))[0], 503);
assert.equal(greeting('www.buy.com now'), ''); assert.equal(greeting('<b>x</b>'), ''); assert.equal(greeting('José'), 'José'); assert.equal(greeting('O’Neil'), 'O’Neil');

/* Asking for a call. Every time offered has to be one the page would offer. */
const { outputFiles: [m] } = await build({ entryPoints: [new URL('../src/data/meet.ts', import.meta.url).pathname], bundle: true, format: 'esm', write: false });
const { times, open, meet } = await import(`data:text/javascript;base64,${Buffer.from(m.contents).toString('base64')}`);
const offered = times(Date.now()), dallas = (t) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).format(t);
assert.ok(offered.length >= 80); for (const t of offered) { const [day, hour] = dallas(t).split(', '); assert.ok(!/Sat|Sun/.test(day)); assert.ok(+hour >= 15 && +hour < 20, dallas(t)); }
// The clocks change on 14 March 2027. Three in the afternoon has to stay three in the afternoon.
for (const t of times(Date.UTC(2027, 2, 10))) assert.ok(+dallas(t).split(', ')[1] >= 15 && +dallas(t).split(', ')[1] < 20);
const call = { name: 'Priya Shah', email: 'priya@example.com', about: 'An ML role <b>on my team</b>', times: [offered[3], offered[20]], tz: 'Asia/Kolkata', token: 't' };
env = fresh(); assert.equal((await post('/meet', call))[0], 200); assert.equal(sent.length, 2);
assert.equal(sent[0].reply_to, 'priya@example.com'); assert.match(sent[0].text, /calendar\.google\.com/); assert.match(sent[0].text, /add=priya%40example\.com/); assert.ok(!sent[0].html.includes('<b>on')); assert.match(sent[0].text, /For them: .*(GMT\+5:30|IST)/);
assert.deepEqual(sent[1].to, ['priya@example.com']); assert.ok(!JSON.stringify(sent[1]).includes('on my team'), 'their copy carries none of what was typed'); assert.match(sent[1].text, /^Hi Priya,/);
assert.equal((await post('/meet', call))[0], 429); assert.equal(sent.length, 2);
for (const bad of [{ times: [] }, { times: [offered[0] + 60000] }, { times: [Date.now() - 864e5] }, { times: ['x'] }, { times: [offered.at(-1) + 90 * 864e5] }, { name: '' }, { email: 'no' }]) { env = fresh(); assert.equal((await post('/meet', { ...call, ...bad }))[0], 400, JSON.stringify(bad)); assert.equal(sent.length, 0); }
env = fresh(); assert.equal((await post('/meet', { ...call, tz: 'Nowhere/Real' }))[0], 200);
env = fresh(); human = false; assert.equal((await post('/meet', call))[0], 403); assert.equal(sent.length, 0);
env = fresh(); assert.equal((await post('/meet', { ...call, website: 'spam' }))[0], 200); assert.equal(sent.length, 0);
env = fresh(); mail = 500; assert.equal((await post('/meet', call))[0], 502); assert.equal(seen.size, 0);
env = fresh(); assert.equal((await post('/meet', call))[0], 200); assert.equal((await post('/resume', { ...who, email: call.email }))[0], 200, 'a call and a resume don’t block each other');
console.log('All good.');
