import fs from 'node:fs';
import path from 'node:path';
import type { RagCitation } from './providers/interfaces.js';

interface CorpusChunk {
  id: string;
  topic: string;
  keywords: string[];
  title: string;
  content: string;
  sourceName: string;
  sourceUrl: string;
}

let cachedChunks: CorpusChunk[] | null = null;

function loadCorpus(): CorpusChunk[] {
  if (cachedChunks) return cachedChunks;
  const candidates = [
    path.resolve(process.cwd(), 'reference-data/rag-corpus.json'),
    path.resolve(process.cwd(), '../../reference-data/rag-corpus.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
      cachedChunks = parsed.chunks ?? [];
      return cachedChunks!;
    }
  }
  cachedChunks = [];
  return cachedChunks;
}

export function retrieveRelevantChunks(query: string, maxResults = 3): Array<CorpusChunk & { score: number }> {
  const q = query.toLowerCase();
  const tokens = q.split(/[\s,?.!।]+/).filter((t) => t.length >= 2);
  const scored = loadCorpus()
    .map((chunk) => {
      let score = 0;
      for (const kw of chunk.keywords) {
        if (q.includes(kw.toLowerCase())) score += 3;
      }
      const hay = `${chunk.title} ${chunk.content}`.toLowerCase();
      for (const t of tokens) {
        if (hay.includes(t)) score += 1;
      }
      return { ...chunk, score };
    })
    .filter((c) => c.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);

  return scored;
}

export function toCitations(chunks: CorpusChunk[]): RagCitation[] {
  return chunks.map((c) => ({
    id: c.id,
    title: c.title,
    sourceName: c.sourceName,
    sourceUrl: c.sourceUrl,
  }));
}
