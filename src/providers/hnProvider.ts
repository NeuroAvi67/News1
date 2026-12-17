import type { NewsArticle } from '../types/intelligence';
import { classifyVerification } from '../engine/aggregator';
import { extractDomain, sanitizeHtmlToText, sanitizeUrl } from '../parsers/rssParser';
import { parseSearchQuery, toProviderQueryString } from '../engine/searchEngine';

interface HnHit {
  objectID: string;
  title?: string;
  story_title?: string;
  url?: string;
  story_url?: string;
  author?: string;
  created_at?: string;
  points?: number;
  num_comments?: number;
  story_text?: string;
}

interface HnResponse {
  hits?: HnHit[];
}

export async function fetchHackerNewsArticles(
  query: string,
  signal?: AbortSignal
): Promise<NewsArticle[]> {
  const parsed = parseSearchQuery(query);
  const cleanQuery = toProviderQueryString(parsed);
  const endpoint = cleanQuery
    ? `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(cleanQuery)}&tags=story&hitsPerPage=30`
    : `https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=25&numericFilters=points>25`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);
  if (signal) {
    signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  try {
    const res = await fetch(endpoint, { signal: controller.signal });
    if (!res.ok) throw new Error(`HN Algolia HTTP ${res.status}`);
    const data = (await res.json()) as HnResponse;
    const retrievedAt = new Date().toISOString();
    const hits = Array.isArray(data.hits) ? data.hits : [];
    const articles: NewsArticle[] = [];

    for (const hit of hits) {
      const rawUrl = hit.url || hit.story_url || `https://news.ycombinator.com/item?id=${hit.objectID}`;
      const safeUrl = sanitizeUrl(rawUrl);
      const title = sanitizeHtmlToText(hit.title || hit.story_title, 200);
      if (!safeUrl || !title) continue;

      const domain = extractDomain(safeUrl);
      const publishedAt = hit.created_at ? new Date(hit.created_at).toISOString() : retrievedAt;
      const summaryText = hit.story_text
        ? sanitizeHtmlToText(hit.story_text, 220)
        : `Discussed on Hacker News (${hit.points ?? 0} points, ${hit.num_comments ?? 0} comments). Source domain: ${domain}.`;

      const isStartupOrFunding = /\b(seed|series [a-d]|funding|yc|y combinator|startup|raises|valuation|launch)\b/i.test(title);

      articles.push({
        id: `hn-${hit.objectID}`,
        title,
        summary: summaryText,
        url: safeUrl,
        publisher: domain === 'news.ycombinator.com' ? 'Hacker News' : `${domain} (via HN)`,
        publisherDomain: domain,
        publishedAt,
        hasExactTime: true,
        retrievedAt,
        sourceType: 'tech_community',
        providerId: 'hn-algolia',
        providerName: 'Hacker News Algolia',
        isOfficialSource: false,
        verificationClass: classifyVerification(title, summaryText, false, 'tech_community'),
        category: isStartupOrFunding ? 'Startups' : 'Technology',
        country: 'Global',
        language: 'English',
        industry: 'Technology',
        tags: [],
        companies: [],
      });
    }

    return articles;
  } finally {
    clearTimeout(timeoutId);
  }
}
