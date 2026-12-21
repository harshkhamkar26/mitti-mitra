import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const BUDGET_BYTES = 200 * 1024;
const distDir = path.resolve(process.cwd(), 'apps/web/dist');
const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const matches = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map((m) => m[1]);
const unique = [...new Set(matches)];

if (unique.length === 0) {
  console.error('No initial JS chunks found in apps/web/dist/index.html');
  process.exit(1);
}

let totalGz = 0;
for (const file of unique) {
  const gz = zlib.gzipSync(fs.readFileSync(path.join(distDir, file))).byteLength;
  totalGz += gz;
  console.log(`Initial chunk: ${file} — ${(gz / 1024).toFixed(2)} KB gzip`);
}

console.log(`TOTAL INITIAL JS GZIP: ${(totalGz / 1024).toFixed(2)} KB (budget: 200 KB)`);
if (totalGz > BUDGET_BYTES) {
  console.error('BUDGET EXCEEDED!');
  process.exit(1);
}
