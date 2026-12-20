import fs from 'node:fs';
import path from 'node:path';

const evalPath = path.resolve(process.cwd(), 'docs/eval/baburao-questions.jsonl');
if (!fs.existsSync(evalPath)) {
  console.error('Eval set missing:', evalPath);
  process.exit(1);
}

const corpus = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'reference-data/rag-corpus.json'), 'utf8')
).chunks;

const lines = fs.readFileSync(evalPath, 'utf8').trim().split(/\r?\n/);
let passed = 0;
const failures = [];

for (const line of lines) {
  const item = JSON.parse(line);
  const q = item.question.toLowerCase();
  const matched = corpus.filter((c) => c.keywords.some((k) => q.includes(k.toLowerCase())));
  const hitExpected = !item.expectedSourceId || matched.some((m) => m.id === item.expectedSourceId);
  if (hitExpected) {
    passed++;
  } else {
    failures.push({ id: item.id, question: item.question, expected: item.expectedSourceId });
  }
}

console.log(`Baburao Retrieval Eval (status=unreviewed): ${passed}/${lines.length} passed`);
if (failures.length > 0) {
  console.log('Misses (first 10):');
  for (const f of failures.slice(0, 10)) console.log('  -', f.id, f.expected, '|', f.question);
}
