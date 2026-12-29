/* Runs the page's own models and code over a folder of photos.
   node animago/check.mjs photos.json [part] [parts] > results.json
   photos.json is a list of { file, truth }, where truth is the list of names that count as right, or [] for "no animal". */
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import * as ort from 'onnxruntime-web';
import { CUT, GRID, NAME, aim, call, choose, pixels, shrink, tidy, warm } from '../src/scripts/catch-core.ts';
const here = new URL('../public/catch/', import.meta.url), [list, part = 0, parts = 1] = process.argv.slice(2);
ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';
const [namer, eye, cutter] = await Promise.all(['name', 'look', 'cut'].map((f) => ort.InferenceSession.create(readFileSync(new URL(`${f}.onnx`, here)), { executionProviders: ['wasm'] })));
const names = JSON.parse(readFileSync(new URL('names.json', here), 'utf8'));
const load = async (file) => { const { data, info } = await sharp(file).rotate().resize(1024, 1024, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, width: info.width, height: info.height }; };
const tensor = (d, z) => new ort.Tensor('float32', pixels(d, z), [1, 3, z, z]);
const out = [];
for (const [i, { file, truth, cutout }] of JSON.parse(readFileSync(list, 'utf8')).entries()) {
  if (i % parts !== +part) continue;
  const im = await load(file), { width, height } = im, k = GRID / Math.max(width, height), w = Math.round(width * k), h = Math.round(height * k);
  const a = await namer.run({ pixels: tensor(shrink(im, 0, 0, width, height, NAME, true), NAME) });
  const animal = a.sure.data[0] > 0, got = call(a.animals.data, names), row = { file, animal, name: got.name, sure: +got.sure.toFixed(2), right: truth.length ? animal && truth.includes(got.name) : !animal };
  if (cutout && animal) {
    const embedding = (await eye.run({ pixels: tensor(shrink(im, 0, 0, width, height, CUT, false), CUT) })).embedding, map = warm(a.heat.data, w, h), spots = aim(map);
    const o = await cutter.run({ points: new ort.Tensor('float32', new Float32Array(spots.flatMap((s) => [s.x * 4, s.y * 4])), [1, 1, 2, 2]), labels: new ort.Tensor('int64', BigInt64Array.from([1n, 1n]), [1, 1, 2]), embedding });
    const cuts = [0, 1, 2].map((n) => Float32Array.from({ length: w * h }, (_, j) => o.masks.data[(n * GRID + ((j / w) | 0)) * GRID + (j % w)]));
    const m = tidy(choose(cuts, o.scores.data, map), w, spots), size = await sharp(file).resize(300, 300, { fit: 'inside' }).toBuffer({ resolveWithObject: true });
    const mask = await sharp(Buffer.from(Uint8Array.from(m, (x) => 255 * Math.min(1, Math.max(0, (x + 0.3) / 0.36)))), { raw: { width: w, height: h, channels: 1 } }).resize(size.info.width, size.info.height, { fit: 'fill' }).toColourspace('b-w').raw().toBuffer();
    const sticker = await sharp(size.data).joinChannel(mask, { raw: { width: size.info.width, height: size.info.height, channels: 1 } }).png().toBuffer();
    await sharp(sticker).flatten({ background: '#24432f' }).png().toFile(cutout);
    row.area = +(m.filter((x) => x > 0).length / m.length).toFixed(3);
  }
  out.push(row);
}
console.log(JSON.stringify(out));
