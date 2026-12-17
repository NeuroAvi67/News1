import type { NewsArticle, SearchFilters, SortMode } from '../types/intelligence';
import { parseSearchQuery, scoreArticleAgainstQuery } from './searchEngine';

export const DEFAULT_FILTERS: SearchFilters = {
  timeRange: 'all',
  customStartDate: '',
  customEndDate: '',
  country: 'all',
  publisher: 'all',
  language: 'all',
  industry: 'all',
  category: 'all',
  company: 'all',
  verificationClass: 'all',
  officialOnly: false,
};

export function isFiltersActive(filters: SearchFilters): boolean {
  return (
    filters.timeRange !== 'all' ||
    filters.country !== 'all' ||
    filters.publisher !== 'all' ||
    filters.language !== 'all' ||
    filters.industry !== 'all' ||
    filters.category !== 'all' ||
    filters.company !== 'all' ||
    filters.verificationClass !== 'all' ||
    filters.officialOnly
  );
}

export function getTimeCutoffMs(filters: SearchFilters, nowMs = Date.now()): { minMs: number | null; maxMs: number | null } {
  const hour = 3600 * 1000;
  switch (filters.timeRange) {
    case '1h':
      return { minMs: nowMs - hour, maxMs: null };
    case '24h':
      return { minMs: nowMs - 24 * hour, maxMs: null };
    case '7d':
      return { minMs: nowMs - 7 * 24 * hour, maxMs: null };
    case '30d':
      return { minMs: nowMs - 30 * 24 * hour, maxMs: null };
    case 'custom': {
      const start = filters.customStartDate ? new Date(`${filters.customStartDate}T00:00:00`).getTime() : null;
      const end = filters.customEndDate ? new Date(`${filters.customEndDate}T23:59:59.999`).getTime() : null;
      return {
        minMs: start && !Number.isNaN(start) ? start : null,
        maxMs: end && !Number.isNaN(end) ? end : null,
      };
    }
    default:
      return { minMs: null, maxMs: null };
  }
}

export function filterAndSortArticles(
  articles: NewsArticle[],
  query: string,
  filters: SearchFilters,
  sortMode: SortMode,
  nowMs = Date.now()
): NewsArticle[] {
  const parsed = parseSearchQuery(query);
  const { minMs, maxMs } = getTimeCutoffMs(filters, nowMs);

  const scored: Array<{ article: NewsArticle; score: number; timeMs: number }> = [];

  for (const article of articles) {
    const timeMs = new Date(article.publishedAt).getTime();
    if (minMs !== null && !Number.isNaN(timeMs) && timeMs < minMs) continue;
    if (maxMs !== null && !Number.isNaN(timeMs) && timeMs > maxMs) continue;

    if (filters.country !== 'all' && article.country.toLowerCase() !== filters.country.toLowerCase()) continue;
    if (filters.publisher !== 'all' && article.publisher.toLowerCase() !== filters.publisher.toLowerCase()) continue;
    if (filters.language !== 'all' && article.language.toLowerCase() !== filters.language.toLowerCase()) continue;
    if (filters.industry !== 'all' && article.industry.toLowerCase() !== filters.industry.toLowerCase()) continue;
    if (filters.category !== 'all' && article.category.toLowerCase() !== filters.category.toLowerCase()) continue;
    if (filters.verificationClass !== 'all' && article.verificationClass !== filters.verificationClass) continue;
    if (filters.officialOnly && !article.isOfficialSource) continue;

    if (filters.company !== 'all') {
      const target = filters.company.toLowerCase();
      const inCompanies = article.companies.some((c) => c.toLowerCase() === target);
      const inText = article.title.toLowerCase().includes(target) || article.summary.toLowerCase().includes(target);
      if (!inCompanies && !inText) continue;
    }

    const score = parsed.raw ? scoreArticleAgainstQuery(article, parsed) : 1;
    if (parsed.raw && score <= 0) continue;

    scored.push({
      article: { ...article, relevanceScore: score },
      score,
      timeMs: Number.isNaN(timeMs) ? 0 : timeMs,
    });
  }

  scored.sort((a, b) => {
    if (sortMode === 'relevance' && parsed.raw) {
      if (b.score !== a.score) return b.score - a.score;
    }
    return b.timeMs - a.timeMs;
  });

  return scored.map((item) => item.article);
}

export function extractFilterFacets(articles: NewsArticle[]) {
  const countries = new Set<string>();
  const publishers = new Set<string>();
  const languages = new Set<string>();
  const industries = new Set<string>();
  const categories = new Set<string>();
  const companies = new Set<string>();

  for (const a of articles) {
    if (a.country) countries.add(a.country);
    if (a.publisher) publishers.add(a.publisher);
    if (a.language) languages.add(a.language);
    if (a.industry) industries.add(a.industry);
    if (a.category) categories.add(a.category);
    for (const c of a.companies) {
      if (c) companies.add(c);
    }
  }

  const sortAlpha = (set: Set<string>) => Array.from(set).sort((x, y) => x.localeCompare(y));
  return {
    countries: sortAlpha(countries),
    publishers: sortAlpha(publishers),
    languages: sortAlpha(languages),
    industries: sortAlpha(industries),
    categories: sortAlpha(categories),
    companies: sortAlpha(companies),
  };
}
