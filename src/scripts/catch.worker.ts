import * as ort from 'onnxruntime-web/wasm';
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { CUT, GRID, NAME, aim, call, choose, follow, pixels, tidy, warm, type Names, type Spot } from './catch-core';

let namer: ort.InferenceSession, eye: ort.InferenceSession, cutter: ort.InferenceSession, names: Names;
let seen: ort.Tensor, w = 0, h = 0, last: Float32Array | undefined, queue = Promise.resolve();

async function load(root: string, version: string, sizes: Record<string, number>) {
  const store = await caches.open('catch-model').catch(() => null);
  for (const old of (await store?.keys()) ?? []) if (!old.url.endsWith(version)) await store!.delete(old);
  const total = Object.values(sizes).reduce((a, b) => a + b), got: Record<string, number> = {};
  const get = async (name: string) => {
    const url = name === 'wasm' ? new URL(wasm, location.href).href : `${root}${name}?v=${version}`, hit = name === 'wasm' ? undefined : await store?.match(url), res = hit ?? await fetch(url);
    if (!res.ok) throw new Error(`the download failed (${res.status})`);
    const bits: Uint8Array<ArrayBuffer>[] = [], reader = res.body!.getReader();
    for (let r = await reader.read(); !r.done; r = await reader.read()) {
      bits.push(r.value); got[name] = Math.min((got[name] ?? 0) + r.value.length, sizes[name]);
      postMessage({ type: 'progress', done: Object.values(got).reduce((a, b) => a + b) / total });
    }
    const file = new Uint8Array(await new Blob(bits).arrayBuffer());
    if (file.length !== sizes[name]) throw new Error('the download was incomplete');
    if (!hit && name !== 'wasm') await store?.put(url, new Response(file)).catch(() => {});
    return file;
  };
  const [engine, words, ...models] = await Promise.all(['wasm', 'names.json', 'name.onnx', 'look.onnx', 'cut.onnx'].map(get));
  postMessage({ type: 'starting' });
  names = JSON.parse(new TextDecoder().decode(words));
  ort.env.wasm.wasmBinary = engine.buffer; ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';
  const start = (m: Uint8Array) => ort.InferenceSession.create(m, { executionProviders: ['wasm'] });
  namer = await start(models[0]); eye = await start(models[1]); cutter = await start(models[2]);
  postMessage({ type: 'ready' });
}

const image = (rgba: Uint8ClampedArray, z: number) => new ort.Tensor('float32', pixels(rgba, z), [1, 3, z, z]);
async function name(square: Uint8ClampedArray) {
  const out = await namer.run({ pixels: image(square, NAME) });
  return { heat: out.heat.data as Float32Array, animal: (out.sure.data as Float32Array)[0] > 0, ...call(out.animals.data as Float32Array, names) };
}
async function cut(spots: Spot[]) {
  const k = CUT / GRID, xy = new Float32Array(spots.flatMap((s) => [s.x * k, s.y * k]));
  const out = await cutter.run({ points: new ort.Tensor('float32', xy, [1, 1, spots.length, 2]), labels: new ort.Tensor('int64', BigInt64Array.from(spots, (s) => BigInt(+s.on)), [1, 1, spots.length]), embedding: seen });
  const all = out.masks.data as Float32Array;
  const cuts = [0, 1, 2].map((n) => { const m = new Float32Array(w * h); for (let y = 0; y < h; y++) m.set(all.subarray((n * GRID + y) * GRID, (n * GRID + y) * GRID + w), y * w); return m; });
  return { cuts, scores: out.scores.data as Float32Array };
}
const send = (id: number, spots: Spot[], mask: Float32Array) => { last = tidy(mask, w, spots); postMessage({ type: 'cut', id, mask: last, w, h, spots }); };

const jobs: Record<string, (d: any) => Promise<void>> = {
  load: (d) => load(d.root, d.version, d.sizes),
  async photo({ id, square, corner, size }) {
    [w, h] = size; last = undefined;
    const { heat, ...found } = await name(square);
    postMessage({ type: 'name', id, ...found });
    seen = (await eye.run({ pixels: image(corner, CUT) })).embedding;
    if (!found.animal) { postMessage({ type: 'empty', id }); return; }
    const map = warm(heat, w, h), spots = aim(map), { cuts, scores } = await cut(spots);
    send(id, spots, choose(cuts, scores, map));
  },
  async tap({ id, spots }) { const { cuts, scores } = await cut(spots); send(id, spots, follow(cuts, scores, spots, w, spots.length > 1 ? last : undefined)); },
  async rename({ id, square }) { const { heat: _, ...found } = await name(square); postMessage({ type: 'name', id, ...found }); },
};
onmessage = ({ data }) => { queue = queue.then(() => jobs[data.type](data)).catch((e: unknown) => postMessage({ type: 'error', message: e instanceof Error ? e.message : String(e) })); };
