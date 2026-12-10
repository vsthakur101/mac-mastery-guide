import { sqlite } from "./client";

export type SearchResult = {
  slug: string;
  title: string;
  summary: string;
  difficulty: string;
  categoryTitle: string;
};

// FTS5 query syntax treats bare words as an operator language (AND/OR/NOT,
// parens, etc.), which a free-typed search box can accidentally trigger —
// so each word is quoted (doubling embedded quotes) and given a trailing
// `*` for prefix matching, then joined with implicit AND.
function toFtsQuery(input: string): string | null {
  const terms = input
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((term) => `"${term.replace(/"/g, '""')}"*`);
  return terms.length ? terms.join(" ") : null;
}

const searchStmt = sqlite.prepare(`
  SELECT g.slug, g.title, g.summary, g.difficulty, c.title AS categoryTitle
  FROM guides_fts f
  JOIN guides g ON g.id = f.guide_id
  JOIN categories c ON c.id = g.category_id
  WHERE f MATCH ? AND g.status = 'published'
  ORDER BY rank
  LIMIT ?
`);

export function searchGuides(query: string, limit = 20): SearchResult[] {
  const ftsQuery = toFtsQuery(query);
  if (!ftsQuery) return [];
  try {
    return searchStmt.all(ftsQuery, limit) as SearchResult[];
  } catch {
    // A pathological query (unbalanced quotes some input could still
    // produce) fails closed with no results rather than a 500.
    return [];
  }
}
