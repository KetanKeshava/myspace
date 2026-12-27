import * as ort from 'onnxruntime-web/wasm';
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { makeEngine, type Info } from '../lib/engine';
import { HEAD, LIMIT, TAIL } from '../lib/prompt';

let engine: Awaited<ReturnType<typeof makeEngine>>, job = 0, queue = Promise.resolve();

async function load(root: string) {
  const get = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(`download failed (${r.status})`); return r; };
  const info: Info = await (await get(`${root}info.json`)).json();
  const store = await caches.open('lab-model').catch(() => null);
  for (const old of (await store?.keys()) ?? []) if (!old.url.includes(info.version)) await store!.delete(old);
  const packed = new Uint8Array(info.bytes);
  let at = 0;
  for (const part of info.parts) {
    const url = `${root}${part}?v=${info.version}`, hit = await store?.match(url), res = hit ?? await get(url);
    const start = at, reader = res.body!.getReader();
    for (let r = await reader.read(); !r.done; r = await reader.read()) {
      packed.set(r.value, at);
      at += r.value.length;
      postMessage({ type: 'progress', done: at, total: info.bytes });
    }
    if (!hit) await store?.put(url, new Response(packed.slice(start, at))).catch(() => {});
  }
  if (at !== info.bytes) throw new Error('the download was incomplete');
  postMessage({ type: 'starting' });
  const [graph, words] = await Promise.all([get(`${root}graph.onnx?v=${info.version}`).then((r) => r.arrayBuffer()), get(`${root}tokenizer.json?v=${info.version}`).then((r) => r.json())]);
  ort.env.wasm.wasmPaths = { wasm };
  ort.env.wasm.numThreads = 1;
  engine = await makeEngine(ort, info, new Uint8Array(graph), packed, words);
  postMessage({ type: 'ready' });
}

async function run(message: string, strength: number, side: string, mine: number) {
  const t0 = performance.now();
  const done = await engine.answer(HEAD, message, TAIL, strength, LIMIT, async (text) => {
    postMessage({ type: 'text', side, text });
    // Yield, so a newer request can cancel this one.
    await new Promise((r) => setTimeout(r));
    return mine === job;
  });
  if (done) postMessage({ type: 'done', side, ...done, seconds: (performance.now() - t0) / 1000 });
}

const fail = (e: unknown) => postMessage({ type: 'error', message: e instanceof Error ? e.message : String(e) });
onmessage = ({ data }) => {
  if (data.type === 'load') load(data.root).catch(fail);
  if (data.type === 'run') {
    const mine = ++job;
    queue = queue.then(async () => { for (const r of data.runs) if (mine === job) await run(data.text, r.strength, r.side, mine); }).catch(fail);
  }
};
