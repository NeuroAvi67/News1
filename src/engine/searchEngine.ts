import type { NewsArticle, SearchQueryParsed } from '../types/intelligence';

/**
 * Parses a universal search query supporting:
 * - Exact phrases in double quotes: "quantum computing"
 * - Exclusion keywords prefixed with minus: -crypto -"meme stock"
 * - Multiple positive keywords: nvidia blackwell ai
 */
export function parseSearchQuery(rawQuery: string): SearchQueryParsed {
  const raw = rawQuery.trim();
  const exactPhrases: string[] = [];
  const includeTerms: string[] = [];
  const excludeTerms: string[] = [];

  if (!raw) {
    return { raw, exactPhrases, includeTerms, excludeTerms };
  }

  // Match -"phrase", "phrase", -word, or word
  const tokenRegex = /(-?"[^"]+"|\S+)/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(raw)) !== null) {
    const token = match[1];
    if (token.startsWith('-"') && token.endsWith('"') && token.length > 3) {
      excludeTerms.push(token.slice(2, -1).toLowerCase());
    } else if (token.startsWith('"') && token.endsWith('"') && token.length > 2) {
      exactPhrases.push(token.slice(1, -1).toLowerCase());
    } else if (token.startsWith('-') && token.length > 1) {
      excludeTerms.push(token.slice(1).toLowerCase());
    } else {
      const cleaned = token.replace(/^["']+|["']+$/g, '').toLowerCase();
      if (cleaned) includeTerms.push(cleaned);
    }
  }

  return { raw, exactPhrases, includeTerms, excludeTerms };
}

/**
 * Computes how well an article matches a parsed search query.
 * Returns 0 if excluded or unmatched; >0 with higher score for title/exact matches.
 */
export function scoreArticleAgainstQuery(article: NewsArticle, parsed: SearchQueryParsed): number {
  if (!parsed.raw) return 1;

  const titleLower = article.title.toLowerCase();
  const summaryLower = article.summary.toLowerCase();
  const metaLower = `${article.publisher} ${article.category} ${article.industry} ${article.tags.join(' ')} ${article.companies.join(' ')}`.toLowerCase();
  const fullText = `${titleLower} ${summaryLower} ${metaLower}`;

  for (const excluded of parsed.excludeTerms) {
    if (fullText.includes(excluded)) {
      return 0;
    }
  }

  for (const phrase of parsed.exactPhrases) {
    if (!fullText.includes(phrase)) {
      return 0;
    }
  }

  let score = 0;
  for (const phrase of parsed.exactPhrases) {
    if (titleLower.includes(phrase)) score += 30;
    else if (summaryLower.includes(phrase)) score += 16;
    else score += 8;
  }

  if (parsed.includeTerms.length > 0) {
    let matchedTerms = 0;
    for (const term of parsed.includeTerms) {
      let termScore = 0;
      if (titleLower.includes(term)) termScore += 14;
      if (summaryLower.includes(term)) termScore += 6;
      if (metaLower.includes(term)) termScore += 5;
      if (termScore > 0) {
        matchedTerms++;
        score += termScore;
      }
    }
    // Require at least all terms when 2 terms, or >= 50% when 3+ terms
    const minRequired = parsed.includeTerms.length <= 2 ? parsed.includeTerms.length : Math.ceil(parsed.includeTerms.length * 0.6);
    if (matchedTerms < minRequired) {
      return 0;
    }
  }

  // Slight boost for official primary sources when relevant
  if (score > 0 && article.isOfficialSource) {
    score += 3;
  }

  return score;
}

/**
 * Generates dynamic search suggestions from user's search history, watchlist entities,
 * and currently discovered entities in retrieved articles (never a hardcoded static company list).
 */
export function buildSearchSuggestions(
  input: string,
  recentSearches: string[],
  discoveredEntities: string[],
  watchlistEntities: string[]
): Array<{ label: string; source: 'recent' | 'watchlist' | 'discovered' }> {
  const q = input.trim().toLowerCase();
  const seen = new Set<string>();
  const results: Array<{ label: string; source: 'recent' | 'watchlist' | 'discovered' }> = [];

  const add = (label: string, source: 'recent' | 'watchlist' | 'discovered') => {
    const clean = label.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    if (q && !key.includes(q)) return;
    seen.add(key);
    results.push({ label: clean, source });
  };

  for (const r of recentSearches) add(r, 'recent');
  for (const w of watchlistEntities) add(w, 'watchlist');
  for (const d of discoveredEntities) add(d, 'discovered');

  return results.slice(0, 8);
}

/**
 * Extracts a clean API query string suitable for GDELT/HN/OpenAlex from parsed query.
 */
export function toProviderQueryString(parsed: SearchQueryParsed): string {
  const parts: string[] = [];
  for (const p of parsed.exactPhrases) parts.push(`"${p}"`);
  for (const t of parsed.includeTerms) parts.push(t);
  return parts.join(' ').trim();
}
