// Draws a film frame by frame and packs it as a video. node film/render.mjs drone [--still 1,5,9]
import { spawnSync } from 'node:child_process'; import { createServer } from 'node:http'; import { readFile, mkdir } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join, extname } from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [name, flag, list] = process.argv.slice(2), FPS = 30, dir = join(tmpdir(), `film-${name}`), root = new URL('..', import.meta.url).pathname;
const type = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const server = createServer(async (q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); try { const b = await readFile(join(root, p)); r.setHeader('content-type', type[extname(p)] ?? 'text/plain'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const url = `http://localhost:${server.address().port}/film/index.html?film=${name}`;
const browser = await chromium.launch(), open = async () => { const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', (e) => console.error(e.message)); await p.goto(url); await p.waitForFunction('window.ready'); return p; };
await mkdir(dir, { recursive: true });
const shot = async (p, t, file) => { await p.evaluate((x) => seek(x), t); await p.screenshot({ path: file, type: 'jpeg', quality: 96 }); };
if (flag === '--still') { const p = await open(); for (const t of list.split(',')) await shot(p, +t, join(dir, `still-${t}.jpg`)); console.log(dir); }
else {
  const first = await open(), total = Math.round((await first.evaluate('length_')) * FPS); let next = 0;
  const work = async (p) => { while (next < total) { const n = next++; await shot(p, n / FPS, join(dir, `${String(n).padStart(5, '0')}.jpg`)); } };
  await Promise.all([work(first), ...Array.from({ length: Number(process.env.PAGES ?? 4) - 1 }, async () => work(await open()))]);
  // Tune, then video.
  const run = (cmd, ...args) => { const r = spawnSync(cmd, args.map(String), { stdio: 'inherit' }); if (r.status) throw Error(`${cmd} failed`); };
  const put = join(root, 'public/film'), tune = join(dir, 'tune.wav'); await mkdir(put, { recursive: true });
  run('python3', join(root, 'film/music.py'), name, tune);
  run('ffmpeg', '-loglevel', 'error', '-y', '-framerate', FPS, '-i', join(dir, '%05d.jpg'), '-i', tune, '-vf', 'scale=1600:-2:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', 27, '-frames:v', total, '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', join(put, `${name}.mp4`));
  console.log(`${total} frames`);
}
await browser.close(); server.close();
