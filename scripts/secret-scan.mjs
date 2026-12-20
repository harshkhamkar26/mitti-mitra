import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', 'storage']);
const IGNORE_FILES = new Set(['secret-scan.mjs', '.gitleaks.toml', '.env.example', 'package-lock.json']);
const PATTERNS = [
  { name: 'Google/Gemini API key', regex: /AIza[0-9A-Za-z\-_]{35}/ },
  { name: 'OpenAI-style key', regex: /sk-[0-9A-Za-z]{32,}/ },
  { name: 'AWS Access Key ID', regex: /AKIA[0-9A-Z]{16}/ },
  { name: 'Private key block', regex: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
];

const findings = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (!IGNORE_FILES.has(entry.name)) {
      if (/\.(png|jpg|jpeg|webp|ico|woff2?|ttf|pdf|zip)$/i.test(entry.name)) continue;
      const text = fs.readFileSync(full, 'utf8');
      const lines = text.split(/\r?\n/);
      lines.forEach((line, i) => {
        for (const p of PATTERNS) {
          if (p.regex.test(line)) {
            findings.push(`${path.relative(ROOT, full)}:${i + 1} [${p.name}] (value redacted)`);
          }
        }
      });
    }
  }
}

walk(ROOT);
if (findings.length > 0) {
  console.error('SECRET SCAN FAILED:');
  for (const f of findings) console.error('  -', f);
  process.exit(1);
}
console.log('Secret scan passed: 0 potential secrets found.');
