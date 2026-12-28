/** Everything the model may use, taken from the same data as the site. It never sees anything else. */
import { topics } from '../../src/owl/brain';
import { essays, failures, links, projects, recommendations, reimagined, roles, skills } from '../../src/data/site';

const flat = (v: unknown): string => (Array.isArray(v) ? v.map(flat).filter((s) => !/^(https?:|\/)/.test(s)).join('; ') : v && typeof v === 'object' ? flat(Object.values(v)) : String(v ?? ''));
const facts = [
  ...topics.filter((t) => !['private', 'nosy', 'owl', 'weak'].includes(t.id)).map((t) => t.text().join(' ')),
  ...roles.map((r) => `Job: ${r.title} at ${r.company}, ${r.dates}, ${r.place}. ${r.points.join(' ')} Tools: ${r.stack.join(', ')}.`),
  ...projects.map((p) => `Project: ${p.name}, ${p.line}. ${p.detail} Tools: ${p.stack.join(', ')}.`),
  ...reimagined.map((r) => `Independent concept for a Microsoft product, not Microsoft work: ${flat(r)}`),
  ...skills.map(([shelf, tools, less]) => `Tools for ${shelf}: ${tools.join(', ')}.${less?.length ? ` Used less often: ${less.join(', ')}.` : ''}`),
  ...recommendations.map((r) => `Recommendation: ${flat(r)}`),
  ...failures.map((f) => `Ketan wrote a case study on Medium: ${flat(f)}`),
  `Essays on Medium: ${flat(essays)}`,
  `Contact: ${links.email}`,
].map((f) => f.replace(/\*\*/g, ''));

const words = (s: string) => new Set(s.toLowerCase().match(/[a-z0-9+#]{3,}/g) ?? []);
const COMMON = new Set('the and for with has have did does was were his him ketan keshava what when where which who how why are you can tell about any that this from into use used he she they not'.split(' '));
const bags = facts.map(words);
const stem = (w: string) => w.replace(/(ing|ed|es|s)$/, '');
/** The facts that share the most (and the rarest) words with the question. The first is always a short introduction. */
export function relevant(question: string, limit = 9000): string {
  const asked = [...words(question)].filter((w) => !COMMON.has(w)).map(stem);
  const has = bags.map((b) => { const stems = new Set([...b].map(stem)); return asked.filter((w) => stems.has(w)); });
  const rare = (w: string) => Math.log(1 + facts.length / (1 + has.filter((h) => h.includes(w)).length));
  const order = facts.map((f, i) => ({ f, n: has[i].reduce((s, w) => s + rare(w), 0) - i * 0.001 })).slice(1).sort((a, b) => b.n - a.n);
  let out = facts[0];
  for (const { f } of order) { if (out.length + f.length > limit) break; out += `\n- ${f}`; }
  return out;
}
