import type { NewsArticle } from '../types/intelligence';
import { sanitizeHtmlToText, sanitizeUrl, extractDomain } from '../parsers/rssParser';
import { parseSearchQuery, toProviderQueryString } from '../engine/searchEngine';

interface OpenAlexWork {
  id?: string;
  title?: string;
  publication_date?: string;
  doi?: string;
  primary_location?: {
    landing_page_url?: string;
    source?: {
      display_name?: string;
    };
  };
  concepts?: Array<{ display_name?: string }>;
  authorships?: Array<{ author?: { display_name?: string } }>;
}

interface OpenAlexResponse {
  results?: OpenAlexWork[];
}

export async function fetchOpenAlexResearch(
  query: string,
  signal?: AbortSignal
): Promise<NewsArticle[]> {
  const parsed = parseSearchQuery(query);
  const cleanQuery = toProviderQueryString(parsed) || 'artificial intelligence semiconductor quantum';
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(cleanQuery)}&sort=publication_date:desc&per-page=15`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  if (signal) {
    signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`OpenAlex HTTP ${res.status}`);
    const data = (await res.json()) as OpenAlexResponse;
    const retrievedAt = new Date().toISOString();
    const works = Array.isArray(data.results) ? data.results : [];
    const articles: NewsArticle[] = [];

    for (const work of works) {
      const title = sanitizeHtmlToText(work.title, 200);
      const rawUrl = work.primary_location?.landing_page_url || work.doi || work.id;
      const safeUrl = sanitizeUrl(rawUrl);
      if (!title || !safeUrl) continue;

      const sourceName = sanitizeHtmlToText(work.primary_location?.source?.display_name || 'OpenAlex Research', 60);
      const authors = (work.authorships || [])
        .map((a) => a.author?.display_name)
        .filter((n): n is string => Boolean(n))
        .slice(0, 3);
      const concepts = (work.concepts || [])
        .map((c) => c.display_name)
        .filter((c): c is string => Boolean(c))
        .slice(0, 4);

      const parsedPub = work.publication_date ? new Date(`${work.publication_date}T12:00:00Z`) : null;
      const pubDate =
        parsedPub && !Number.isNaN(parsedPub.getTime()) && parsedPub.getTime() <= Date.now() + 12 * 3600 * 1000
          ? parsedPub.toISOString()
          : retrievedAt;
      const summary = [
        authors.length > 0 ? `Authors: ${authors.join(', ')}.` : null,
        concepts.length > 0 ? `Research fields: ${concepts.join(', ')}.` : null,
      ]
        .filter(Boolean)
        .join(' ') || `Indexed scientific publication in ${sourceName}.`;

      articles.push({
        id: `oa-${work.id?.split('/').pop() || title.slice(0, 12)}`,
        title,
        summary,
        url: safeUrl,
        publisher: sourceName,
        publisherDomain: extractDomain(safeUrl),
        publishedAt: pubDate,
        hasExactTime: false,
        retrievedAt,
        sourceType: 'scientific_literature',
        providerId: 'openalex-science',
        providerName: 'OpenAlex Scientific Literature',
        isOfficialSource: false,
        verificationClass: 'reported_development',
        category: 'Science',
        country: 'Global',
        language: 'English',
        industry: 'Science & R&D',
        tags: concepts,
        companies: [],
      });
    }

    return articles;
  } finally {
    clearTimeout(timeoutId);
  }
}
