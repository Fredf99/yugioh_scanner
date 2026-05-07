import Fuse from 'fuse.js';
import dizionarioRaw from '@/assets/public/dizionario_nomi.txt?raw';

export interface MatchResult {
  name: string;
  score: number;
}

const cardNames = dizionarioRaw
  .split('\n')
  .map((l) => l.trim())
  .filter(Boolean);

const fuse = new Fuse(cardNames, {
  includeScore: true,
  threshold: 1.0,
  distance: 200,
  minMatchCharLength: 2,
});


export function matchCardName(ocrText: string): MatchResult | null {
  const query = ocrText.trim();
  if (!query) return null;

  const results = fuse.search(query, { limit: 1 });
  if (results.length === 0) return null;

  const best = results[0];
  const score = Math.round((1 - (best.score ?? 1)) * 100);
  return { name: best.item, score };
}

export function searchCardNames(query: string, limit = 8): MatchResult[] {
  const q = query.trim();
  if (!q) return [];

  return fuse.search(q, { limit })
    .map((r) => ({ name: r.item, score: Math.round((1 - (r.score ?? 1)) * 100) }))
    .filter((r) => r.score >= 75);

}
