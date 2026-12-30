// Draws a film frame by frame and packs it as a video. node film/render.mjs drone [--still 1,5,9 | --bare 1,5,9]
import { spawnSync } from 'node:child_process'; import { createServer } from 'node:http'; import { readFile, mkdir, writeFile } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join, extname } from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [name, flag, list] = process.argv.slice(2), FPS = 12, dir = join(tmpdir(), `film-${name}`), root = new URL('..', import.meta.url).pathname;
const type = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const server = createServer(async (q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); try { const b = await readFile(join(root, p)); r.setHeader('content-type', type[extname(p)] ?? 'text/plain'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const url = `http://localhost:${server.address().port}/film/index.html?film=${name}`;
const browser = await chromium.launch(), open = async () => { const p = await browser.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', (e) => console.error(e.message)); await p.goto(url); await p.waitForFunction('window.ready'); return p; };
await mkdir(dir, { recursive: true });
const shot = async (p, t, file) => { const u = await p.evaluate(([n, bare]) => { seek(n, bare); return document.querySelector('canvas').toDataURL('image/jpeg', 0.95); }, [t, flag === '--bare']); await writeFile(file, Buffer.from(u.split(',')[1], 'base64')); };
if (flag) { const p = await open(); for (const t of list.split(',')) await shot(p, Math.round(t * FPS), join(dir, `${flag.slice(2)}-${t}.jpg`)); console.log(dir); }
else {
  const first = await open(), total = Math.round((await first.evaluate('film.length')) * FPS); let next = 0;
  const work = async (p) => { while (next < total) { const n = next++; await shot(p, n, join(dir, `${String(n).padStart(5, '0')}.jpg`)); } };
  await Promise.all([work(first), ...Array.from({ length: Number(process.env.PAGES ?? 4) - 1 }, async () => work(await open()))]);
  // Tune, then video.
  const run = (cmd, ...args) => { const r = spawnSync(cmd, args.map(String), { stdio: 'inherit' }); if (r.status) throw Error(`${cmd} failed`); };
  const put = join(root, 'public/film'), tune = join(dir, 'tune.wav'), { length, cues } = await first.evaluate('film'); await writeFile(join(dir, 'cues.json'), JSON.stringify({ length, cues })); await mkdir(put, { recursive: true });
  run('python3', join(root, 'film/music.py'), name, join(dir, 'cues.json'), tune);
  run('ffmpeg', '-loglevel', 'error', '-y', '-framerate', FPS, '-i', join(dir, '%05d.jpg'), '-i', tune, '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', 28, '-r', 24, '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', join(put, `${name}.mp4`));
  console.log(`${total} frames`);
}
await browser.close(); server.close();
