import type * as Ort from 'onnxruntime-web';
import { makeTokenizer, type TokenizerFile } from './tokenizer.ts';

const DIM = 576, LAYERS = 30, KV = 3, WIDTH = 64, BLOCK = 32, END = new Set([0, 2]);
interface Weight { in: number; out: number; bits: number; q: number; s: number; z?: number; w: number; k: number }
export interface Info { version: string; graph: number; bytes: number; expanded: number; parts: string[]; balance: number[]; weights: Weight[] }
type State = { past: Record<string, Ort.Tensor>; seen: number; next: number };

const half = (h: number) => {
  const e = (h >> 10) & 31, f = h & 1023;
  return (h >> 15 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024));
};

/** Turn the downloaded 4-bit blocks into 8-bit columns with one scale per output. */
export function expand(packed: Uint8Array<ArrayBuffer>, info: Info) {
  const all = new ArrayBuffer(info.expanded);
  for (const t of info.weights) {
    const W = new Int8Array(all, t.w, t.in * t.out), K = new Float32Array(all, t.k, t.out);
    if (t.bits === 8) {
      const q = new Int8Array(packed.buffer, t.q, t.in * t.out);
      K.set(new Float32Array(packed.buffer, t.s, t.out));
      for (let n = 0; n < t.out; n++) for (let i = 0, a = n * t.in; i < t.in; i++) W[i * t.out + n] = q[a + i];
      continue;
    }
    const blocks = t.in / BLOCK, s = new Uint16Array(packed.buffer, t.s, t.out * blocks), row = new Float32Array(t.in);
    for (let n = 0; n < t.out; n++) {
      let max = 1e-9;
      for (let b = 0; b < blocks; b++) {
        const scale = half(s[n * blocks + b]), zero = packed[t.z! + n * blocks + b], at = t.q + (n * blocks + b) * (BLOCK / 2);
        for (let j = 0; j < BLOCK / 2; j++) {
          const byte = packed[at + j], lo = ((byte & 15) - zero) * scale, hi = ((byte >> 4) - zero) * scale;
          row[b * BLOCK + 2 * j] = lo; row[b * BLOCK + 2 * j + 1] = hi;
          max = Math.max(max, Math.abs(lo), Math.abs(hi));
        }
      }
      K[n] = max / 127;
      for (let i = 0; i < t.in; i++) W[i * t.out + n] = Math.round((row[i] * 127) / max);
    }
  }
  return new Uint8Array(all);
}

export async function makeEngine(ort: typeof Ort, info: Info, graph: Uint8Array, packed: Uint8Array<ArrayBuffer>, words: TokenizerFile) {
  const tok = makeTokenizer(words), last = info.weights[info.weights.length - 1];
  // Embedding rows are looked up here, so the graph does not need a second copy.
  // They are stored as the output layer needs them; dividing by the balance recovers the originals.
  const rows = new Int8Array(packed.buffer.slice(last.q, last.q + last.in * last.out)), scale = new Float32Array(packed.buffer.slice(last.s, last.s + last.out * 4));
  const session = await ort.InferenceSession.create(graph, { executionProviders: ['wasm'], externalData: [{ path: 'weights', data: expand(packed, info) }] });

  async function feed(ids: number[], strength: number, from: State): Promise<State> {
    const total = from.seen + ids.length, x = new Float32Array(ids.length * DIM);
    ids.forEach((id, i) => { for (let j = 0; j < DIM; j++) x[i * DIM + j] = (rows[id * DIM + j] * scale[id]) / info.balance[j]; });
    const out = await session.run({
      embeds: new ort.Tensor('float32', x, [1, ids.length, DIM]), strength: new ort.Tensor('float32', [strength], []),
      seqlens_k: new ort.Tensor('int32', [total - 1], [1]), total: new ort.Tensor('int32', [total], []), ...from.past,
    });
    const past: State['past'] = {}, logits = out.logits.data as Float32Array;
    for (let i = 0; i < LAYERS; i++) for (const c of 'kv') past[`past_${c}${i}`] = out[`new_${c}${i}`];
    let next = 0;
    for (let i = 1; i < logits.length; i++) if (logits[i] > logits[next]) next = i;
    return { past, seen: total, next };
  }

  /** Read the unchanging instructions once for each strength. */
  const read = new Map<string, State>();
  async function start(head: string, strength: number) {
    const key = `${strength}|${head}`;
    if (!read.has(key)) {
      const past: State['past'] = {};
      for (let i = 0; i < LAYERS; i++) for (const c of 'kv') past[`past_${c}${i}`] = new ort.Tensor('float32', new Float32Array(0), [1, KV, 0, WIDTH]);
      // The first token has extreme values that would coarsen the rounding of all the others, so it goes alone.
      const [first, ...rest] = tok.encode(head, true);
      read.set(key, await feed(rest, strength, await feed([first], strength, { past, seen: 0, next: 0 })));
    }
    return read.get(key)!;
  }

  /** Greedy decoding. `watch` sees the text so far and returns false to stop. */
  async function answer(head: string, message: string, tail: string, strength: number, limit: number, watch?: (text: string) => Promise<boolean>) {
    const out: number[] = [];
    let s = await feed([...tok.encode(message), ...tok.encode(tail, true)], strength, await start(head, strength));
    while (!END.has(s.next) && out.length < limit) {
      out.push(s.next);
      if (watch && !(await watch(tok.decode(out)))) return null;
      s = await feed([s.next], strength, s);
    }
    return { text: tok.decode(out), tokens: out.length, cut: out.length >= limit };
  }
  return { answer };
}
