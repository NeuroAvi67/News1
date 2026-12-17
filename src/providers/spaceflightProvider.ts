import type { NewsArticle } from '../types/intelligence';
import { classifyVerification } from '../engine/aggregator';
import { extractDomain, sanitizeHtmlToText, sanitizeUrl } from '../parsers/rssParser';
import { parseSearchQuery, toProviderQueryString } from '../engine/searchEngine';

interface SpaceflightArticle {
  id: number;
  title?: string;
  url?: string;
  image_url?: string;
  news_site?: string;
  summary?: string;
  published_at?: string;
}

interface SpaceflightResponse {
  results?: SpaceflightArticle[];
}

export async function fetchSpaceflightNews(
  query: string,
  signal?: AbortSignal
): Promise<NewsArticle[]> {
  const parsed = parseSearchQuery(query);
  const cleanQuery = toProviderQueryString(parsed);
  const params = new URLSearchParams({ limit: '15' });
  if (cleanQuery) params.set('search', cleanQuery);

  const url = `https://api.spaceflightnewsapi.net/v4/articles/?${params.toString()}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);
  if (signal) {
    signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Spaceflight API HTTP ${res.status}`);
    const data = (await res.json()) as SpaceflightResponse;
    const retrievedAt = new Date().toISOString();
    const list = Array.isArray(data.results) ? data.results : [];
    const articles: NewsArticle[] = [];

    for (const item of list) {
      const title = sanitizeHtmlToText(item.title, 200);
      const safeUrl = sanitizeUrl(item.url);
      if (!title || !safeUrl) continue;

      const summary = sanitizeHtmlToText(item.summary, 240);
      const publisher = sanitizeHtmlToText(item.news_site || extractDomain(safeUrl), 60);
      const publishedAt = item.published_at ? new Date(item.published_at).toISOString() : retrievedAt;
      const imageUrl = sanitizeUrl(item.image_url) || undefined;

      articles.push({
        id: `snapi-${item.id}`,
        title,
        summary: summary || `Aerospace coverage from ${publisher}.`,
        url: safeUrl,
        publisher,
        publisherDomain: extractDomain(safeUrl),
        publishedAt,
        hasExactTime: true,
        retrievedAt,
        sourceType: 'aerospace_feed',
        providerId: 'spaceflight-news',
        providerName: 'Spaceflight News API',
        isOfficialSource: false,
        verificationClass: classifyVerification(title, summary, false, 'aerospace_feed'),
        category: 'Science',
        country: 'Global',
        language: 'English',
        industry: 'Aerospace',
        tags: ['Aerospace'],
        companies: [],
        imageUrl,
      });
    }

    return articles;
  } finally {
    clearTimeout(timeoutId);
  }
}
