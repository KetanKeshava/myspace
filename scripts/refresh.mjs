// Refreshes the Substack and open source snapshots used at build time.
// Each source is independent: if one is unreachable, its last snapshot is kept.
import { readFile, writeFile } from 'node:fs/promises';

const file = (name) => new URL(`../src/data/${name}.json`, import.meta.url);
const get = async (url, headers = {}) => {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res;
};
const decode = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();

async function posts() {
  const xml = await (await get('https://ketanbuilds.substack.com/feed')).text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
    const tag = (t) => decode(item.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1] ?? '');
    return { title: tag('title'), subtitle: tag('description'), url: tag('link'), date: new Date(tag('pubDate')).toISOString().slice(0, 10) };
  });
  if (!items.length) throw new Error('feed had no items');
  await writeFile(file('posts'), JSON.stringify(items.slice(0, 20), null, 2) + '\n');
  console.log(`posts: ${items.length}`);
}

async function contributions() {
  const headers = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  const previous = JSON.parse(await readFile(file('contributions'), 'utf8').catch(() => '{"repos":{}}'));
  // Only work on other people's projects counts.
  const q = 'author:KetanKeshava+type:pr+-user:KetanKeshava+-user:KetanKeshav+-org:Ketan-Keshava-CSYE6225';
  const data = await (await get(`https://api.github.com/search/issues?q=${q}&per_page=100&sort=created`, headers)).json();
  const prs = data.items.map((i) => ({
    repo: i.repository_url.split('/repos/')[1], number: i.number, title: i.title, url: i.html_url, date: i.created_at.slice(0, 10),
    state: i.pull_request.merged_at ? 'merged' : i.state === 'open' ? 'open' : 'closed',
  }));
  if (!prs.length) throw new Error('no pull requests returned');
  // Some projects, curl among them, commit an accepted change by hand, so GitHub calls the pull request closed.
  // It counts as merged when the project's main branch has a commit by me that names it.
  for (const p of prs.filter((p) => p.state === 'closed')) {
    const landed = await get(`https://api.github.com/search/commits?q=repo:${p.repo}+author:KetanKeshava+${p.number}`, headers).then((r) => r.json())
      .then((r) => r.items.some((c) => new RegExp(`(#|/pull/)${p.number}\\b`).test(c.commit.message)))
      .catch(() => previous.prs?.some((o) => o.url === p.url && o.state === 'merged'));
    if (landed) p.state = 'merged';
  }
  const names = [...new Set(prs.map((p) => p.repo))];
  const repos = { ...previous.repos };
  for (let i = 0; i < names.length; i += 6) {
    const query = names.slice(i, i + 6).map((n) => `repo:${n}`).join('+');
    const found = await (await get(`https://api.github.com/search/repositories?q=${query}&per_page=100`, headers)).json();
    for (const r of found.items) repos[r.full_name] = { stars: r.stargazers_count, language: r.language };
  }
  const kept = Object.fromEntries(names.map((n) => [n, repos[n] ?? { stars: 0, language: null }]));
  await writeFile(file('contributions'), JSON.stringify({ updated: new Date().toISOString().slice(0, 10), repos: kept, prs }, null, 2) + '\n');
  console.log(`contributions: ${prs.length} pull requests, ${names.length} projects`);
}

for (const job of [posts, contributions]) await job().catch((e) => console.warn(`${job.name}: kept last snapshot (${e.message})`));
