// node lab/record.mjs <training minutes> <training messages>
// Scores the test set, records an answer for each sample on the page, and writes src/data/lab.json.
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { compare, engine, info, sets } from './evaluate.mjs';
import { HEAD, LIMIT, TAIL } from '../src/lib/prompt.ts';
const file = 'src/data/lab.json', old = JSON.parse(readFileSync(file)), samples = [];
for (const { label, message } of old.samples) {
  const [before, after] = [await engine.answer(HEAD, message, TAIL, 0, LIMIT), await engine.answer(HEAD, message, TAIL, 1, LIMIT)];
  samples.push({ label, message, before: before.text, after: after.text });
}
const bytes = info.bytes + info.graph + statSync('public/model/tokenizer.json').size;
writeFileSync(file, JSON.stringify({ bytes, trained: 921600, total: 134515008, seen: +process.argv[3], minutes: +process.argv[2], samples, test: await compare(sets.test) }, null, 1) + '\n');
