/** Byte-level BPE, compatible with the SmolLM2 tokenizer. */
export interface TokenizerFile { vocab: string[]; merges: string[] }

export function makeTokenizer({ vocab, merges }: TokenizerFile) {
  const id = new Map(vocab.map((t, i) => [t, i])), rank = new Map(merges.map((m, i) => [m, i]));
  // GPT-2's printable stand-in for each byte.
  const chars: string[] = [], bytes = new Map<string, number>();
  for (let b = 0, extra = 256; b < 256; b++) {
    const plain = (b > 32 && b < 127) || (b > 160 && b < 173) || b > 173;
    chars[b] = String.fromCharCode(plain ? b : extra++);
    bytes.set(chars[b], b);
  }
  const special = /(<\|im_start\|>|<\|im_end\|>|<\|endoftext\|>)/;
  const words = /'(?:s|t|re|ve|m|ll|d)| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu;
  const enc = new TextEncoder(), cache = new Map<string, number[]>();

  function bpe(word: string) {
    const known = cache.get(word);
    if (known) return known;
    let parts = [...word];
    while (parts.length > 1) {
      let best = Infinity, at = -1;
      for (let i = 0; i < parts.length - 1; i++) {
        const r = rank.get(`${parts[i]} ${parts[i + 1]}`);
        if (r !== undefined && r < best) { best = r; at = i; }
      }
      if (at < 0) break;
      parts = [...parts.slice(0, at), parts[at] + parts[at + 1], ...parts.slice(at + 2)];
    }
    const out = parts.map((p) => id.get(p)!);
    cache.set(word, out);
    return out;
  }

  return {
    /** Special markers are only honored when asked, so typed text cannot inject them. */
    encode(text: string, allowSpecial = false): number[] {
      const out: number[] = [];
      for (const chunk of allowSpecial ? text.split(special) : [text]) {
        if (allowSpecial && special.test(chunk)) { out.push(id.get(chunk)!); continue; }
        // Digits are always split off on their own first.
        for (const piece of chunk.split(/(\p{N})/u)) for (const w of piece.match(words) ?? []) {
          out.push(...bpe([...enc.encode(w)].map((b) => chars[b]).join('')));
        }
      }
      return out;
    },
    decode(ids: number[]): string {
      const raw = ids.flatMap((i) => [...vocab[i]].map((c) => bytes.get(c) ?? 63));
      return new TextDecoder().decode(new Uint8Array(raw));
    },
  };
}
