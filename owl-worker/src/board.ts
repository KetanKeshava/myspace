/** The game's leaderboard, and how people do against the sleep model. Both live in the same small database as the visits. */
import type { Sql } from './visits';

export interface Score { id: number; at: number; name: string; score: number; time: number; hoops: number; streak: number }
const HOUR = 3600e3, TOP = 10;
const RUDE = /fuck|fuk(?!u)|shit(?!al)|cunt|bitch|nigg|fagg?ot|\bfag\b|retard|\brap(e|ist)\b|\bnazi\b|hitler|penis|vagina|pussy|\bdick\b|\bcocks?\b|\bsluts?\b|whore|porn|\bcum\b|\btits?\b|bastard|\bwank(er)?\b|\bkkk\b|chutiya|madarchod|bhenchod|\bass(hole)?\b|\bsexy?\b/i;
const plain = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[@4]/g, 'a').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/0/g, 'o').replace(/[$5]/g, 's').replace(/7/g, 't');
/** A name for the board, or nothing if it isn't one we'd show. */
export function called(v: unknown): string {
  const name = String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .'’-]{1,17}$/u.test(name) || !/\p{L}/u.test(name) || /\.\p{L}{2,}/u.test(name)) return '';
  return [name, plain(name), plain(name).replace(/[^a-z]/gi, '')].some((s) => RUDE.test(s)) ? '' : name;
}
const whole = (v: unknown, most: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= most ? v : -1);

export class Board {
  constructor(private sql: Sql) {
    sql.exec('CREATE TABLE IF NOT EXISTS rounds (id TEXT PRIMARY KEY, at INTEGER) WITHOUT ROWID');
    sql.exec('CREATE TABLE IF NOT EXISTS scores (id INTEGER PRIMARY KEY, at INTEGER, name TEXT, score INTEGER, time REAL, hoops INTEGER, streak INTEGER, who TEXT)');
    sql.exec('CREATE TABLE IF NOT EXISTS nights (night TEXT, mine INTEGER, model INTEGER, n INTEGER, PRIMARY KEY (night, mine, model)) WITHOUT ROWID');
  }
  private count = (q: string, ...v: unknown[]) => Number(this.sql.exec(q, ...v).toArray()[0].n);
  /** A match gets a number when it starts. A score has to come with one, and each works once. */
  start(now = Date.now()) {
    this.sql.exec('DELETE FROM rounds WHERE at < ?', now - 2 * HOUR);
    if (this.count('SELECT COUNT(*) AS n FROM rounds') > 5000) return '';
    const id = crypto.randomUUID(); this.sql.exec('INSERT INTO rounds VALUES (?, ?)', id, now); return id;
  }
  /** Could this have happened? The match itself runs in the player's browser, so this can only rule out the impossible. */
  add(b: Record<string, unknown>, who: string, now = Date.now()): { error: string } | { id: number; place: number; top: Score[] } {
    const name = called(b.name), score = whole(b.score, 20000), time = whole(b.time, 600), hoops = whole(b.hoops, 600), streak = whole(b.streak, 600), round = String(b.round ?? '');
    if (!name) return { error: 'Please use 2 to 18 letters or numbers, and keep it friendly.' };
    const began = this.sql.exec('SELECT at FROM rounds WHERE id = ?', round).toArray()[0]?.at as number | undefined;
    if (began === undefined) return { error: 'That match is too old to add. Play another and try again.' };
    const took = (now - began) / 1000, tidy = [score, hoops, streak].every(Number.isInteger);
    if (!tidy || score < 0 || time < 1 || hoops < 0 || streak < 0 || streak > hoops || took < 45 + time || hoops > took || score > hoops * 55 + 150 + took * 3) return { error: 'That score doesn’t add up, so it can’t go on the board.' };
    if (this.count('SELECT COUNT(*) AS n FROM scores WHERE who = ? AND at > ?', who, now - 24 * HOUR) >= 20) return { error: 'That’s plenty for one day. Come back tomorrow.' };
    this.sql.exec('DELETE FROM rounds WHERE id = ?', round);
    this.sql.exec('INSERT INTO scores (at, name, score, time, hoops, streak, who) VALUES (?,?,?,?,?,?,?)', now, name, score, Math.round(time * 10) / 10, hoops, streak, who);
    const id = this.count('SELECT MAX(id) AS n FROM scores');
    // The board only ever shows the best, so the rest can go.
    this.sql.exec('DELETE FROM scores WHERE id NOT IN (SELECT id FROM scores ORDER BY score DESC LIMIT 500) AND id <> ?', id);
    return { id, place: this.count('SELECT COUNT(DISTINCT lower(name)) AS n FROM scores WHERE score > ? AND lower(name) <> lower(?)', score, name) + 1, top: this.top() };
  }
  /** Each name once, with its best score. */
  top(most = TOP) {
    const seen = new Set<string>();
    return (this.sql.exec('SELECT id, at, name, score, time, hoops, streak FROM scores ORDER BY score DESC, at ASC').toArray() as unknown as Score[]).filter((s) => { const k = s.name.toLowerCase(); return seen.has(k) ? false : seen.add(k); }).slice(0, most);
  }
  drop(id: number) { const name = this.sql.exec('SELECT name FROM scores WHERE id = ?', id).toArray()[0]?.name; if (name !== undefined) this.sql.exec('DELETE FROM scores WHERE lower(name) = lower(?)', name); }
  /** One finished sleep chart: which night, and both scores out of a hundred. Nothing about the person. */
  slept(b: Record<string, unknown>) {
    const night = String(b.night ?? ''), mine = whole(b.mine, 100), model = whole(b.model, 100);
    if (/^[a-z]{2,12}$/.test(night) && Number.isInteger(mine) && Number.isInteger(model) && mine >= 0 && model >= 0 && this.count('SELECT COUNT(*) AS n FROM nights') < 5000) this.sql.exec('INSERT INTO nights VALUES (?,?,?,1) ON CONFLICT DO UPDATE SET n = n + 1', night, mine, model);
    return this.sleepers();
  }
  sleepers() { const [r] = this.sql.exec('SELECT COALESCE(SUM(n), 0) AS n, COALESCE(SUM(CASE WHEN mine > model THEN n ELSE 0 END), 0) AS won FROM nights').toArray(); return { n: Number(r.n), won: Number(r.won) }; }
}
