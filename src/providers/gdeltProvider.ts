import type { NewsArticle, SearchFilters } from '../types/intelligence';
import { classifyVerification } from '../engine/aggregator';
import { extractDomain, sanitizeHtmlToText, sanitizeUrl } from '../parsers/rssParser';
import { parseSearchQuery } from '../engine/searchEngine';

interface GdeltArticleRaw {
  url?: string;
  url_mobile?: string;
  title?: string;
  seendate?: string;
  socialimage?: string;
  domain?: string;
  language?: string;
  sourcecountry?: string;
}

interface GdeltResponse {
  articles?: GdeltArticleRaw[];
}

function parseGdeltDate(seendate?: string): { iso: string; hasExactTime: boolean } {
  if (!seendate) return { iso: new Date().toISOString(), hasExactTime: false };
  // Format: YYYYMMDDTHHMMSSZ
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z?$/.exec(seendate.trim());
  if (!m) {
    const fallback = new Date(seendate);
    return Number.isNaN(fallback.getTime())
      ? { iso: new Date().toISOString(), hasExactTime: false }
      : { iso: fallback.toISOString(), hasExactTime: true };
  }
  const iso = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`;
  return { iso, hasExactTime: true };
}

function formatGdeltDateParam(dateStr: string, endOfDay: boolean): string {
  const clean = dateStr.replace(/-/g, '');
  if (!/^\d{8}$/.test(clean)) return '';
  return `${clean}${endOfDay ? '235959' : '000000'}`;
}

export async function fetchGdeltArticles(
  query: string,
  filters: Partial<SearchFilters> = {},
  signal?: AbortSignal
): Promise<NewsArticle[]> {
  const parsed = parseSearchQuery(query);
  const terms: string[] = [];

  for (const p of parsed.exactPhrases) {
    terms.push(`"${p}"`);
  }
  for (const t of parsed.includeTerms) {
    terms.push(t);
  }
  for (const ex of parsed.excludeTerms) {
    terms.push(`-${ex}`);
  }

  let gdeltQuery = terms.join(' ').trim() || '(technology OR business OR science OR economy)';

  if (filters.language && filters.language !== 'all') {
    const langMap: Record<string, string> = {
      English: 'eng',
      Spanish: 'spa',
      French: 'fre',
      German: 'ger',
      Japanese: 'jpn',
      Hindi: 'hin',
    };
    const code = langMap[filters.language] || filters.language.toLowerCase();
    gdeltQuery += ` sourcelang:${code}`;
  }

  if (filters.country && filters.country !== 'all') {
    gdeltQuery += ` sourcecountry:${filters.country.replace(/\s+/g, '')}`;
  }

  const params = new URLSearchParams({
    query: gdeltQuery,
    mode: 'ArtList',
    maxrecords: '40',
    format: 'json',
    sort: 'DateDesc',
  });

  if (filters.timeRange === '1h') params.set('timespan', '60min');
  else if (filters.timeRange === '24h') params.set('timespan', '24h');
  else if (filters.timeRange === '7d') params.set('timespan', '7d');
  else if (filters.timeRange === '30d') params.set('timespan', '1m');
  else if (filters.timeRange === 'custom') {
    const start = filters.customStartDate ? formatGdeltDateParam(filters.customStartDate, false) : '';
    const end = filters.customEndDate ? formatGdeltDateParam(filters.customEndDate, true) : '';
    if (start) params.set('startdatetime', start);
    if (end) params.set('enddatetime', end);
  } else {
    params.set('timespan', '7d');
  }

  const url = `https://api.gdeltproject.org/api/v2/doc/doc?${params.toString()}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4500);
  if (signal) {
    signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`GDELT HTTP ${res.status}`);
    }
    const text = await res.text();
    let data: GdeltResponse;
    try {
      data = JSON.parse(text) as GdeltResponse;
    } catch {
      throw new Error(`GDELT returned non-JSON response: ${text.slice(0, 80)}`);
    }

    const retrievedAt = new Date().toISOString();
    const rawList = Array.isArray(data.articles) ? data.articles : [];
    const results: NewsArticle[] = [];

    for (let i = 0; i < rawList.length; i++) {
      const item = rawList[i];
      const safeUrl = sanitizeUrl(item.url);
      const title = sanitizeHtmlToText(item.title, 200);
      if (!safeUrl || !title) continue;

      const domain = item.domain || extractDomain(safeUrl);
      const { iso, hasExactTime } = parseGdeltDate(item.seendate);
      const imageUrl = sanitizeUrl(item.socialimage) || undefined;
      const country = item.sourcecountry || 'Global';
      const language = item.language || 'English';

      results.push({
        id: `gdelt-${i}-${domain}-${iso.slice(0, 10)}`,
        title,
        summary: `Global report indexed by GDELT DOC 2.0 from ${domain}${country !== 'Global' ? ` (${country})` : ''}.`,
        url: safeUrl,
        publisher: domain,
        publisherDomain: domain,
        publishedAt: iso,
        hasExactTime,
        retrievedAt,
        sourceType: 'gdelt',
        providerId: 'gdelt-doc-2',
        providerName: 'GDELT DOC 2.0',
        isOfficialSource: false,
        verificationClass: classifyVerification(title, '', false, 'gdelt'),
        category: country === 'India' ? 'Indian Business' : 'Global',
        country,
        language,
        industry: 'General',
        tags: [],
        companies: [],
        imageUrl,
      });
    }

    return results;
  } finally {
    clearTimeout(timeoutId);
  }
}
