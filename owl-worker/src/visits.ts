/**
 * Who's been reading the site. Every page sends one short note about a visit (see src/scripts/visits.ts), and this keeps them.
 * No cookies and no IP addresses: the address is used once, to tell two visitors apart on the same day, and never stored.
 */
import { Board } from './board';

export interface Sql { exec(query: string, ...values: unknown[]): { toArray(): Record<string, unknown>[] } }
interface State { storage: { sql: Sql } }
export interface Visit { id: string; at: number; seen: number; who: string; country: string; region: string; city: string; org: string; net: Net; device: string; browser: string; os: string; lang: string; tz: string; width: number; ref: string; tag: string; utm: string; back: number; real: number }
export interface View { id: string; visit: string; at: number; path: string; secs: number; depth: number; lcp: number; theme: string; sections: Record<string, number> }
export type Event = [view: string, sec: number, kind: string, label: string];
export interface Made { code: string; at: number; company: string; role: string; note: string; picks: string[]; tools: string[]; quote: number }
type Net = 'company' | 'school' | 'home' | 'cloud' | '';
const DAY = 86400e3, KEEP = 365 * DAY, MOST_A_DAY = 3000;

/* What kind of network is it? Only the owner's name is known, so this is a sorted guess. */
const CLOUD = /amazon|\baws\b|google|microsoft|azure|digital ?ocean|linode|akamai|\bovh|hetzner|oracle|cloudflare|fastly|vultr|choopa|constant company|m247|datacamp|leaseweb|contabo|alibaba|tencent|hosting|data ?cent(er|re)|\bservers?\b|\bcolo|vpn|zscaler|palo alto|netskope|proofpoint|mimecast|barracuda|cisco opendns|cogent|zenlayer|\bg-core|packethub|ipxo|scaleway|quadranet|psychz|private layer/i;
const SCHOOL = /universit|college|\bschool|institute of tech|academ|polytech|\bedu\b/i;
const HOME = /comcast|xfinity|charter|spectrum|verizon|at&t|\batt\b|t-?mobile|sprint|\bcox\b|centurylink|lumen|level 3|frontier|optimum|altice|cablevision|\brcn\b|astound|starry|starlink|space exploration|google fiber|windstream|mediacom|hughes|viasat|earthlink|sonic\.net|wave ?division|\bjio|airtel|bharti|vodafone|\bidea\b|bsnl|\bact\b.*fiber|atria|hathway|tata tele|tata comm|tikona|excitel|\bbt\b|british tele|sky uk|virgin media|talktalk|\bee\b|\bo2\b|telefonica|orange|\bsfr\b|bouygues|free sas|deutsche telekom|swisscom|telstra|optus|rogers|\bbell\b|telus|shaw|videotron|telecom|telekom|communications?\b|\bcable|broadband|internet|mobile|wireless|cellular|fib(er|re)|\bisp\b|\bdsl\b|telephone|telco|satellite|networks?\b|\btele\w*/i;
export const network = (org: string): Net => (!org ? '' : SCHOOL.test(org) ? 'school' : CLOUD.test(org) && !/google fiber/i.test(org) ? 'cloud' : HOME.test(org) ? 'home' : 'company');
export const BOT = /bot\b|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|python|curl|wget|java\/|go-http|axios|monitor|uptime|scan|phantom|puppeteer|playwright/i;
export function machine(ua: string) {
  const device = /ipad|tablet|(android(?!.*mobile))/i.test(ua) ? 'Tablet' : /mobi|iphone|android/i.test(ua) ? 'Phone' : 'Computer';
  const os = /iphone|ipad/i.test(ua) ? 'iOS' : /android/i.test(ua) ? 'Android' : /windows/i.test(ua) ? 'Windows' : /cros/i.test(ua) ? 'ChromeOS' : /mac os/i.test(ua) ? 'macOS' : /linux/i.test(ua) ? 'Linux' : 'Other';
  const browser = /linkedinapp/i.test(ua) ? 'LinkedIn app' : /instagram|fban|fbav/i.test(ua) ? 'Social app' : /edg(a|ios)?\//i.test(ua) ? 'Edge' : /opr\//i.test(ua) ? 'Opera' : /samsungbrowser/i.test(ua) ? 'Samsung' : /firefox|fxios/i.test(ua) ? 'Firefox' : /chrome|crios/i.test(ua) ? 'Chrome' : /safari/i.test(ua) ? 'Safari' : 'Other';
  return { device, os, browser };
}

/* Reading the note a page sends. It comes from a stranger's browser, so every field is checked and trimmed. */
const text = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, n) : '');
const whole = (v: unknown, most: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(most, Math.max(0, Math.round(v))) : 0);
const key = (v: unknown) => (typeof v === 'string' && /^[a-z0-9]{8,24}$/.test(v) ? v : '');
/** An address or a phone number typed into the chat isn't ours to keep. */
export const scrub = (s: string) => s.replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]').replace(/\+?\d[\d\s().-]{7,}\d/g, '[number]');
export const slug = (v: unknown) => text(v, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
/** What the form on the stats page sends. Only known reasons get through, so a page can't say anything the site doesn't. */
export function made(b: Record<string, unknown> | null, known: string[], quotes: number): Omit<Made, 'at'> | null {
  if (!b || typeof b !== 'object') return null;
  const strings = (v: unknown, n: number, most: number) => (Array.isArray(v) ? [...new Set(v.map((x) => text(x, n)).filter(Boolean))].slice(0, most) : []);
  const company = text(b.company, 60), picks = strings(b.picks, 20, 3).filter((k) => known.includes(k)), note = typeof b.note === 'string' ? b.note.split('\n').map((l) => text(l, 900)).filter(Boolean).join('\n').slice(0, 900) : '';
  if (!company || picks.length !== 3) return null;
  return { code: text(b.code, 40), company, role: text(b.role, 80), note, picks, tools: strings(b.tools, 40, 12), quote: Math.min(quotes - 1, whole(b.quote, 99)) };
}
export function read(raw: string) {
  let b: Record<string, unknown>;
  try { b = JSON.parse(raw); } catch { return null; }
  if (!b || typeof b !== 'object') return null;
  const visit = key(b.s), view = key(b.v), path = text(b.p, 60);
  if (!visit || !view || !/^\/[a-z0-9/-]*$/.test(path)) return null;
  const sections: Record<string, number> = {};
  if (b.se && typeof b.se === 'object') for (const [k, v] of Object.entries(b.se).slice(0, 24)) if (/^[a-z-]{2,24}$/.test(k)) sections[k] = whole(v, 7200);
  const events = (Array.isArray(b.ev) ? b.ev.slice(0, 80) : []).flatMap((e, n) => (Array.isArray(e) && /^[a-z-]{2,16}$/.test(String(e[1])) ? [{ n, sec: whole(e[0], 86400), kind: String(e[1]), label: scrub(text(e[2], 160)) }] : []));
  return { visit, view, path, sections, events, ref: text(b.r, 80), tag: slug(b.t), utm: text(b.u, 80), back: whole(b.b, 999), lang: text(b.ln, 12), tz: text(b.tz, 40), width: whole(b.w, 9999), theme: b.th === 'light' ? 'light' : 'dark', secs: whole(b.sec, 7200), depth: whole(b.dp, 100), lcp: whole(b.lcp, 60000), real: b.act === 1 ? 1 : 0 };
}

/** The demos worth mentioning, and what counts as having tried one. */
const TRY: [string, RegExp, string][] = [['demo', /^(loaded|ran)/, 'the fine-tuning demo'], ['catch', /^(loaded|tried)/, 'the animal demo'], ['sleep', / to /, 'the sleep game'], ['card', /: (?!Read the story)(See it live|Try the bot)$/, 'a live project']];

/* Why a visit might be worth a message, best reason first. */
const clean = (org: string) => org.replace(/,?\s+(inc|llc|ltd|limited|corp|corporation|company|co|plc|gmbh|llp|lp|pbc|pvt)\b\.?/gi, '').replace(/[,.\s]+$/, '').trim();
export function reasons(v: Visit, views: View[], events: Event[], made = ''): { points: number; why: string[]; org: string } {
  const has = (...kinds: string[]) => events.some((e) => kinds.includes(e[2])), secs = views.reduce((n, x) => n + x.secs, 0), org = clean(v.org), out: [number, string][] = [];
  if (!v.real) return { points: 0, why: [], org };
  if (v.tag) out.push([4, made ? `Opened the page you made for ${made}` : `Opened your “${v.tag}” link`]);
  if (has('owl-resume')) out.push([5, 'Asked the owl to email your resume']);
  if (has('call')) out.push([6, 'Asked you for a call']);
  else if (has('booking')) out.push([3, 'Picked a time for a call but didn’t send it']);
  if (has('resume')) out.push([4, 'Opened your resume']);
  if (has('email', 'phone', 'whatsapp')) out.push([4, 'Copied or clicked your contact details']);
  if (events.some((e) => e[2] === 'job' && !e[3].startsWith('other:'))) out.push([4, 'Checked a job against you with the owl']);
  const tried = TRY.filter(([kind, re]) => events.some((e) => e[2] === kind && re.test(e[3]))).map((x) => x[2]);
  if (tried.length) out.push([Math.min(2, tried.length), `Tried ${tried.length > 1 ? `${tried.slice(0, -1).join(', ')} and ${tried.at(-1)}` : tried[0]}`]);
  if (v.net === 'company') out.push([3, `On the ${org} network`]);
  if (v.net === 'school') out.push([1, `On the ${org} network`]);
  if (events.some((e) => e[2] === 'link' && e[3].includes('linkedin.com/in/'))) out.push([2, 'Went to your LinkedIn']);
  if (v.back) out.push([2, v.back === 1 ? 'Came back a second time' : `Came back, visit number ${v.back + 1}`]);
  if (secs >= 180) out.push([2, `Read for ${Math.round(secs / 60)} minutes`]);
  if (new Set(views.map((x) => x.path)).size >= 3) out.push([1, `Opened ${new Set(views.map((x) => x.path)).size} pages`]);
  out.sort((a, b) => b[0] - a[0]);
  return { points: out.reduce((n, x) => n + x[0], 0), why: out.map((x) => x[1]), org };
}
/** Enough to be worth a look. */
export const WORTH = 3;

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

/** One small database holds everything. The Worker is the only thing that can reach it. */
export class Visits {
  sql: Sql; board: Board;
  constructor(state: State) {
    this.sql = state.storage.sql; this.board = new Board(this.sql);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS visits (id TEXT PRIMARY KEY, at INTEGER, seen INTEGER, who TEXT, country TEXT, region TEXT, city TEXT, org TEXT, net TEXT, device TEXT, browser TEXT, os TEXT, lang TEXT, tz TEXT, width INTEGER, ref TEXT, tag TEXT, utm TEXT, back INTEGER, real INTEGER, mailed INTEGER DEFAULT 0) WITHOUT ROWID`);
    this.sql.exec('CREATE INDEX IF NOT EXISTS visits_at ON visits (at)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS views (visit TEXT, id TEXT, at INTEGER, path TEXT, secs INTEGER, depth INTEGER, lcp INTEGER, theme TEXT, sections TEXT, PRIMARY KEY (visit, id)) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS events (visit TEXT, view TEXT, n INTEGER, sec INTEGER, kind TEXT, label TEXT, PRIMARY KEY (visit, view, n)) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS pages (code TEXT PRIMARY KEY, at INTEGER, company TEXT, role TEXT, note TEXT, picks TEXT, tools TEXT, quote INTEGER) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS notes (k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID');
  }
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url), posted = request.method === 'POST';
    if (url.pathname === '/board') return Response.json({ top: this.board.top() });
    if (url.pathname === '/round') return Response.json({ round: this.board.start() });
    if (url.pathname === '/score') { const { body, ip, ua } = await request.json() as { body: Record<string, unknown>; ip: string; ua: string }; return Response.json(this.board.add(body, await this.who(ip, ua, Date.now()))); }
    if (url.pathname === '/slept') return Response.json(posted ? this.board.slept((await request.json() as { body: Record<string, unknown> }).body) : this.board.sleepers());
    if (url.pathname === '/unscore') { this.board.drop(Number(url.searchParams.get('id'))); return Response.json({ ok: true }); }
    if (url.pathname === '/add') return Response.json({ kept: await this.add(await request.json()) });
    if (url.pathname === '/list') return Response.json(this.list(Number(url.searchParams.get('since')) || 0));
    if (url.pathname === '/forget') { this.forget([url.searchParams.get('id') ?? '']); return Response.json({ ok: true }); }
    if (url.pathname === '/page') { const p = this.page(url.searchParams.get('code') ?? ''); return p ? Response.json(p) : new Response(null, { status: 404 }); }
    if (url.pathname === '/save') { const p = this.save(await request.json()); return p ? Response.json(p) : new Response(null, { status: 409 }); }
    if (url.pathname === '/drop') { this.sql.exec('DELETE FROM pages WHERE code = ?', url.searchParams.get('code') ?? ''); return Response.json({ ok: true }); }
    if (url.pathname === '/fresh') return Response.json(this.fresh());
    if (url.pathname === '/mailed') { for (const id of await request.json() as string[]) this.sql.exec('UPDATE visits SET mailed = 1 WHERE id = ?', id); return Response.json({ ok: true }); }
    return new Response(null, { status: 404 });
  }
  note = (k: string) => this.sql.exec('SELECT v FROM notes WHERE k = ?', k).toArray()[0]?.v as string | undefined;
  /** The same address gives a different answer every day, and yesterday's can't be worked out again. */
  async who(ip: string, ua: string, now: number) {
    const day = new Date(now).toISOString().slice(0, 10);
    let [on, salt] = (this.note('salt') ?? ' ').split(' ');
    if (on !== day) { salt = crypto.randomUUID(); this.sql.exec('INSERT OR REPLACE INTO notes VALUES (?, ?)', 'salt', `${day} ${salt}`); }
    return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}|${ip}|${ua}`))).slice(0, 12);
  }
  async add(given: { note: NonNullable<ReturnType<typeof read>>; ip: string; ua: string; place: { country: string; region: string; city: string; org: string } }) {
    const { note: b, ip, ua, place } = given, now = Date.now(), m = machine(ua), who = await this.who(ip, ua, now);
    const old = this.sql.exec('SELECT id FROM visits WHERE id = ?', b.visit).toArray()[0];
    if (old) this.sql.exec('UPDATE visits SET seen = ?, real = MAX(real, ?), tag = CASE WHEN tag = \'\' THEN ? ELSE tag END WHERE id = ?', now, b.real, b.tag, b.visit);
    else {
      if (Number(this.sql.exec('SELECT COUNT(*) AS n FROM visits WHERE at > ?', now - DAY).toArray()[0].n) >= MOST_A_DAY) return false;
      this.sql.exec(`INSERT INTO visits (id, at, seen, who, country, region, city, org, net, device, browser, os, lang, tz, width, ref, tag, utm, back, real) VALUES (${'?,'.repeat(19)}?)`,
        b.visit, now - Math.min(b.secs, 7200) * 1000, now, who, place.country, place.region, place.city, place.org, network(place.org), m.device, m.browser, m.os, b.lang, b.tz, b.width, b.ref, b.tag, b.utm, b.back, b.real);
    }
    const known = this.sql.exec('SELECT id FROM views WHERE visit = ? AND id = ?', b.visit, b.view).toArray()[0];
    if (!known && Number(this.sql.exec('SELECT COUNT(*) AS n FROM views WHERE visit = ?', b.visit).toArray()[0].n) >= 60) return false;
    // A page sends its note more than once. Each one says everything so far, and a late one can't undo a newer one.
    this.sql.exec(`INSERT INTO views VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT DO UPDATE SET secs = excluded.secs, depth = excluded.depth, lcp = MAX(lcp, excluded.lcp), theme = excluded.theme, sections = excluded.sections WHERE excluded.secs >= secs`,
      b.visit, b.view, now - b.secs * 1000, b.path, b.secs, b.depth, b.lcp, b.theme, JSON.stringify(b.sections));
    const kept = Number(this.sql.exec('SELECT COUNT(*) AS n FROM events WHERE visit = ? AND view = ?', b.visit, b.view).toArray()[0].n);
    for (const e of b.events) if (e.n >= kept) this.sql.exec('INSERT OR IGNORE INTO events VALUES (?,?,?,?,?,?)', b.visit, b.view, e.n, e.sec, e.kind, e.label);
    return true;
  }
  /* Pages made for one company. The end of the code is random, so nobody finds one by trying names. */
  open = (p: Record<string, unknown>) => ({ ...p, picks: JSON.parse(String(p.picks)), tools: JSON.parse(String(p.tools)) }) as Made;
  page(code: string): Made | null { const p = this.sql.exec('SELECT * FROM pages WHERE code = ?', code).toArray()[0]; return p ? this.open(p) : null; }
  pages = () => this.sql.exec('SELECT * FROM pages ORDER BY at DESC').toArray().map(this.open);
  save(p: Omit<Made, 'at'>): Made | null {
    const old = p.code ? this.page(p.code) : null;
    if (p.code ? !old : this.pages().length >= 500) return null;
    const code = old?.code ?? `${slug(p.company).slice(0, 30).replace(/-+$/, '') || 'you'}-${Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => 'abcdefghjkmnpqrstuvwxyz23456789'[n % 31]).join('')}`;
    this.sql.exec('INSERT OR REPLACE INTO pages VALUES (?,?,?,?,?,?,?,?)', code, old?.at ?? Date.now(), p.company, p.role, p.note, JSON.stringify(p.picks), JSON.stringify(p.tools), p.quote);
    return this.page(code);
  }
  /** Newest first, each visit with its pages, what was clicked, and why it might matter. */
  gather(where: string, ...values: unknown[]) {
    const visits = this.sql.exec(`SELECT * FROM visits WHERE ${where} ORDER BY at DESC LIMIT 4000`, ...values).toArray() as unknown as Visit[];
    const views = new Map<string, View[]>(), events = new Map<string, Event[]>(), from = visits.at(-1)?.at ?? Infinity;
    const wanted = new Set(visits.map((v) => v.id)), put = <T>(m: Map<string, T[]>, k: string, x: T) => { const l = m.get(k); if (l) l.push(x); else m.set(k, [x]); };
    if (visits.length) {
      for (const v of this.sql.exec('SELECT views.* FROM visits JOIN views ON views.visit = visits.id WHERE visits.at >= ?', from).toArray() as unknown as (View & { sections: unknown })[]) if (wanted.has(v.visit)) put(views, v.visit, { ...v, sections: JSON.parse(String(v.sections)) });
      for (const e of this.sql.exec('SELECT events.* FROM visits JOIN events ON events.visit = visits.id WHERE visits.at >= ?', from).toArray()) if (wanted.has(String(e.visit))) put(events, String(e.visit), [String(e.view), Number(e.sec), String(e.kind), String(e.label)] as Event);
    }
    const names = new Map(this.pages().map((p) => [p.code, p.company]));
    return visits.map((v) => { const made = names.get(v.tag) ?? '', a = (views.get(v.id) ?? []).sort((x, y) => x.at - y.at), b = events.get(v.id) ?? []; return { ...v, views: a.map(({ visit: _, ...x }) => x), events: b, ...reasons(v, a, b, made), made, org: v.org, name: clean(v.org) }; });
  }
  list(since: number) { return { now: Date.now(), worth: WORTH, scores: this.board.top(50), sleepers: this.board.sleepers(), pages: this.pages(), visits: this.gather('at >= ?', since) }; }
  forget(ids: string[]) { for (const id of ids) for (const [table, col] of [['events', 'visit'], ['views', 'visit'], ['visits', 'id']]) this.sql.exec(`DELETE FROM ${table} WHERE ${col} = ?`, id); }
  /** For the daily email: finished visits that haven't been in one yet. Old visits are cleared out at the same time. */
  fresh() {
    this.forget(this.sql.exec('SELECT id FROM visits WHERE at < ? LIMIT 500', Date.now() - KEEP).toArray().map((v) => String(v.id)));
    return this.gather('at > ? AND seen < ? AND real = 1 AND mailed = 0', Date.now() - 3 * DAY, Date.now() - 10 * 60e3).filter((v) => v.points >= WORTH);
  }
}
export type Kept = ReturnType<Visits['gather']>[number];
