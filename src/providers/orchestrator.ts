import type {
  CustomFeed,
  NewsArticle,
  ProviderStatus,
  SearchFilters,
} from '../types/intelligence';
import { deduplicateArticles } from '../engine/aggregator';
import { DEFAULT_RSS_FEEDS, fetchRssFeed } from './rssProvider';
import { fetchGdeltArticles } from './gdeltProvider';
import { fetchHackerNewsArticles } from './hnProvider';
import { fetchOpenAlexResearch } from './scienceProvider';
import { fetchSpaceflightNews } from './spaceflightProvider';
import { fetchSecRegulatoryNewsForQuery } from './secEdgarProvider';
import type { RssFeedConfig } from '../parsers/rssParser';

export interface AggregationResult {
  articles: NewsArticle[];
  providerStatuses: ProviderStatus[];
  lastUpdatedAt: string;
  usedCache: boolean;
}

const providerLastFetchMap = new Map<string, number>();

export function buildAllProviderDefinitions(customFeeds: CustomFeed[]): ProviderStatus[] {
  const rssDefs: ProviderStatus[] = [
    ...DEFAULT_RSS_FEEDS.map((f) => ({
      id: f.id,
      name: f.name,
      category: f.category,
      sourceType: f.sourceType,
      isOfficial: f.isOfficial,
      status: 'idle' as const,
      lastUpdatedAt: null,
      lastError: null,
      articleCount: 0,
      rateLimitSeconds: 300,
      endpointUrl: f.url,
    })),
    ...customFeeds.map((cf) => ({
      id: cf.id,
      name: cf.name,
      category: cf.category,
      sourceType: 'rss' as const,
      isOfficial: cf.isOfficial,
      status: 'idle' as const,
      lastUpdatedAt: null,
      lastError: null,
      articleCount: 0,
      rateLimitSeconds: 300,
      endpointUrl: cf.url,
    })),
  ];

  const apiDefs: ProviderStatus[] = [
    {
      id: 'gdelt-doc-2',
      name: 'GDELT DOC 2.0',
      category: 'Global',
      sourceType: 'gdelt',
      isOfficial: false,
      status: 'idle',
      lastUpdatedAt: null,
      lastError: null,
      articleCount: 0,
      rateLimitSeconds: 60,
      endpointUrl: 'https://api.gdeltproject.org/api/v2/doc/doc',
    },
    {
      id: 'hn-algolia',
      name: 'Hacker News Algolia',
      category: 'Technology',
      sourceType: 'tech_community',
      isOfficial: false,
      status: 'idle',
      lastUpdatedAt: null,
      lastError: null,
      articleCount: 0,
      rateLimitSeconds: 60,
      endpointUrl: 'https://hn.algolia.com/api/v1/search',
    },
    {
      id: 'openalex-science',
      name: 'OpenAlex Scientific Literature',
      category: 'Science',
      sourceType: 'scientific_literature',
      isOfficial: false,
      status: 'idle',
      lastUpdatedAt: null,
      lastError: null,
      articleCount: 0,
      rateLimitSeconds: 120,
      endpointUrl: 'https://api.openalex.org/works',
    },
    {
      id: 'spaceflight-news',
      name: 'Spaceflight News API',
      category: 'Science',
      sourceType: 'aerospace_feed',
      isOfficial: false,
      status: 'idle',
      lastUpdatedAt: null,
      lastError: null,
      articleCount: 0,
      rateLimitSeconds: 120,
      endpointUrl: 'https://api.spaceflightnewsapi.net/v4/articles/',
    },
    {
      id: 'sec-edgar',
      name: 'SEC EDGAR Submissions',
      category: 'Regulatory',
      sourceType: 'regulatory_sec',
      isOfficial: true,
      status: 'idle',
      lastUpdatedAt: null,
      lastError: null,
      articleCount: 0,
      rateLimitSeconds: 120,
      endpointUrl: 'https://data.sec.gov/submissions/',
    },
  ];

  return [...apiDefs, ...rssDefs];
}

/**
 * Runs all independent provider adapters in parallel using Promise.allSettled.
 * Respects per-provider rate limits, preserves previous successful cached articles
 * for providers that fail, and reports honest per-provider availability status.
 */
export async function aggregateMultiSourceNews(options: {
  query: string;
  filters?: Partial<SearchFilters>;
  customFeeds?: CustomFeed[];
  cachedArticles?: NewsArticle[];
  forceRefresh?: boolean;
  signal?: AbortSignal;
}): Promise<AggregationResult> {
  const {
    query,
    filters = {},
    customFeeds = [],
    cachedArticles = [],
    forceRefresh = false,
    signal,
  } = options;

  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const allRssConfigs: RssFeedConfig[] = [
    ...DEFAULT_RSS_FEEDS,
    ...customFeeds.map((cf) => ({
      id: cf.id,
      name: cf.name,
      url: cf.url,
      category: cf.category,
      country: cf.country,
      language: 'English',
      industry: cf.category,
      isOfficial: cf.isOfficial,
      sourceType: 'rss' as const,
    })),
  ];

  const definitions = buildAllProviderDefinitions(customFeeds);
  const statusMap = new Map<string, ProviderStatus>(definitions.map((d) => [d.id, d]));

  // Cache RSS results for 5 minutes unless forceRefresh is pressed (respecting rate limits)
  const rssCachedByProvider = new Map<string, NewsArticle[]>();
  for (const art of cachedArticles) {
    const list = rssCachedByProvider.get(art.providerId) || [];
    list.push(art);
    rssCachedByProvider.set(art.providerId, list);
  }

  interface TaskEntry {
    providerId: string;
    promise: Promise<NewsArticle[]>;
  }

  const tasks: TaskEntry[] = [
    {
      providerId: 'gdelt-doc-2',
      promise: fetchGdeltArticles(query, filters, signal),
    },
    {
      providerId: 'hn-algolia',
      promise: fetchHackerNewsArticles(query, signal),
    },
    {
      providerId: 'openalex-science',
      promise: fetchOpenAlexResearch(query, signal),
    },
    {
      providerId: 'spaceflight-news',
      promise: fetchSpaceflightNews(query, signal),
    },
    {
      providerId: 'sec-edgar',
      promise: fetchSecRegulatoryNewsForQuery(query, signal),
    },
  ];

  for (const feed of allRssConfigs) {
    const lastFetched = providerLastFetchMap.get(feed.id) || 0;
    const cachedForFeed = rssCachedByProvider.get(feed.id) || [];
    const withinRateLimit = !forceRefresh && now - lastFetched < 5 * 60 * 1000 && cachedForFeed.length > 0;

    if (withinRateLimit) {
      tasks.push({
        providerId: feed.id,
        promise: Promise.resolve(cachedForFeed),
      });
    } else {
      tasks.push({
        providerId: feed.id,
        promise: fetchRssFeed(feed, signal).then((res) => {
          providerLastFetchMap.set(feed.id, Date.now());
          return res.articles;
        }),
      });
    }
  }

  const settled = await Promise.allSettled(tasks.map((t) => t.promise));
  const freshArticles: NewsArticle[] = [];
  let usedCache = false;

  for (let i = 0; i < tasks.length; i++) {
    const { providerId } = tasks[i];
    const outcome = settled[i];
    const statusObj = statusMap.get(providerId);
    if (!statusObj) continue;

    if (outcome.status === 'fulfilled') {
      const articles = outcome.value;
      freshArticles.push(...articles);
      statusObj.status = 'available';
      statusObj.lastUpdatedAt = nowIso;
      statusObj.lastError = null;
      statusObj.articleCount = articles.length;
    } else {
      const reason =
        outcome.reason instanceof Error
          ? outcome.reason.message
          : typeof outcome.reason === 'string'
          ? outcome.reason
          : 'Provider unavailable';

      const fallbackCached = rssCachedByProvider.get(providerId) || [];
      if (fallbackCached.length > 0 && !query.trim()) {
        freshArticles.push(...fallbackCached);
        usedCache = true;
        statusObj.status = 'degraded';
        statusObj.lastError = `${reason} (showing cached results)`;
        statusObj.articleCount = fallbackCached.length;
      } else {
        statusObj.status = 'unavailable';
        statusObj.lastError = reason;
        statusObj.articleCount = 0;
      }
    }
  }

  // Merge fresh query results with cached RSS items when searching so local filtering still sees broad feeds
  const combined = query.trim()
    ? [...freshArticles, ...cachedArticles.filter((a) => a.sourceType === 'rss' || a.sourceType === 'atom' || a.sourceType === 'official_newsroom')]
    : freshArticles;

  const deduplicated = deduplicateArticles(combined);

  return {
    articles: deduplicated,
    providerStatuses: Array.from(statusMap.values()),
    lastUpdatedAt: nowIso,
    usedCache,
  };
}
