// node lab/evaluate.mjs dev|test
// Scores three setups with the same engine and files the browser uses: the untouched model,
// the untouched model with three worked examples in its prompt, and the model with the adapter on.
import { readFileSync } from 'node:fs';
import * as ort from 'onnxruntime-web/wasm';
import { makeEngine } from '../src/lib/engine.ts';
import { HEAD, LIMIT, TAIL } from '../src/lib/prompt.ts';

export const sets = JSON.parse(readFileSync(new URL('handwritten.json', import.meta.url)));
const split = process.argv[2], folder = process.env.MODEL ?? 'public/model';
const read = (f) => readFileSync(`${folder}/${f}`), info = JSON.parse(read('info.json'));
const packed = new Uint8Array(info.bytes);
info.parts.reduce((at, f) => { const b = read(f); packed.set(b, at); return at + b.length; }, 0);
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmBinary = readFileSync('node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm');
export { info };
export const engine = await makeEngine(ort, info, new Uint8Array(read('graph.onnx')), packed, JSON.parse(readFileSync('public/model/tokenizer.json')));

const KEYS = ['topic', 'urgency', 'name', 'event', 'order', 'tickets'];
const primed = HEAD + sets.examples.map(([q, a]) => q + TAIL + a + '<|im_end|>\n<|im_start|>user\n').join('');
// Be generous to the untouched model: accept JSON anywhere in the reply, and ignore case and a leading "the".
const parse = (t) => { try { const v = JSON.parse(t.match(/\{[\s\S]*\}/)?.[0]); return v && typeof v === 'object' ? v : null; } catch { return null; } };
const plain = (v) => String(v).trim().toLowerCase().replace(/^the /, '');

export async function score(rows, head, strength) {
  const s = { n: rows.length, json: 0, fields: 0, all: 0, each: Object.fromEntries(KEYS.map((k) => [k, 0])) }, misses = [], replies = [];
  for (const { message, answer } of rows) {
    const { text } = await engine.answer(head, message, TAIL, strength, LIMIT), got = parse(text);
    replies.push(text);
    const wrong = KEYS.filter((k) => !(got && k in got && plain(got[k]) === plain(answer[k])));
    s.json += !!got; s.all += !wrong.length;
    for (const k of KEYS) if (!wrong.includes(k)) { s.fields++; s.each[k]++; }
    if (wrong.length) misses.push({ message, wrong: wrong.map((k) => ({ field: k, got: got?.[k] ?? null, want: answer[k] })) });
  }
  s.fields = Math.round((100 * s.fields) / (rows.length * KEYS.length));
  return { s, misses, replies };
}

export async function compare(rows) {
  const [untrained, primedRun, tuned] = [await score(rows, HEAD, 0), await score(rows, primed, 0), await score(rows, HEAD, 1)];
  return { untrained: untrained.s, examples: primedRun.s, tuned: tuned.s, misses: tuned.misses };
}
if (sets[split]) console.log(JSON.stringify(await compare(sets[split]), null, 1));
