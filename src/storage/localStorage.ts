import type {
  CustomFeed,
  NewsArticle,
  SavedSearch,
  SearchFilters,
  UserPreferences,
  Watchlist,
} from '../types/intelligence';
import { DEFAULT_FILTERS } from '../engine/filtering';

const STORAGE_KEYS = {
  BOOKMARKS: 'orbit_intel_bookmarks_v1',
  SEARCH_HISTORY: 'orbit_intel_search_history_v1',
  SAVED_SEARCHES: 'orbit_intel_saved_searches_v1',
  WATCHLISTS: 'orbit_intel_watchlists_v1',
  RECENT_COMPANIES: 'orbit_intel_recent_companies_v1',
  SAVED_COMPANIES: 'orbit_intel_saved_companies_v1',
  FAVORITE_TOPICS: 'orbit_intel_favorite_topics_v1',
  SELECTED_FILTERS: 'orbit_intel_selected_filters_v1',
  CUSTOM_FEEDS: 'orbit_intel_custom_feeds_v1',
  PREFERENCES: 'orbit_intel_preferences_v1',
  CACHED_ARTICLES: 'orbit_intel_cached_articles_v1',
  LAST_UPDATED: 'orbit_intel_last_updated_v1',
} as const;

export const DEFAULT_WATCHLISTS: Watchlist[] = [
  {
    id: 'wl-ai-industry',
    name: 'AI Industry',
    entities: ['NVIDIA', 'OpenAI', 'Google', 'AMD', 'Microsoft'],
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

export const DEFAULT_PREFERENCES: UserPreferences = {
  autoRefreshMinutes: 10,
  theme: 'dark',
  defaultSort: 'latest',
  groupDuplicates: true,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Handle storage quota exceeded gracefully
  }
}

export function loadBookmarks(): NewsArticle[] {
  return readJson<NewsArticle[]>(STORAGE_KEYS.BOOKMARKS, []);
}

export function saveBookmarks(articles: NewsArticle[]): void {
  writeJson(STORAGE_KEYS.BOOKMARKS, articles);
}

export function loadSearchHistory(): string[] {
  return readJson<string[]>(STORAGE_KEYS.SEARCH_HISTORY, []);
}

export function saveSearchHistory(history: string[]): void {
  writeJson(STORAGE_KEYS.SEARCH_HISTORY, history.slice(0, 25));
}

export function clearSearchHistoryStorage(): void {
  writeJson(STORAGE_KEYS.SEARCH_HISTORY, []);
}

export function loadSavedSearches(): SavedSearch[] {
  return readJson<SavedSearch[]>(STORAGE_KEYS.SAVED_SEARCHES, []);
}

export function saveSavedSearches(items: SavedSearch[]): void {
  writeJson(STORAGE_KEYS.SAVED_SEARCHES, items);
}

export function loadWatchlists(): Watchlist[] {
  return readJson<Watchlist[]>(STORAGE_KEYS.WATCHLISTS, DEFAULT_WATCHLISTS);
}

export function saveWatchlists(watchlists: Watchlist[]): void {
  writeJson(STORAGE_KEYS.WATCHLISTS, watchlists);
}

export function loadRecentCompanies(): string[] {
  return readJson<string[]>(STORAGE_KEYS.RECENT_COMPANIES, []);
}

export function saveRecentCompanies(companies: string[]): void {
  writeJson(STORAGE_KEYS.RECENT_COMPANIES, companies.slice(0, 12));
}

export function loadSavedCompanies(): string[] {
  return readJson<string[]>(STORAGE_KEYS.SAVED_COMPANIES, []);
}

export function saveSavedCompanies(companies: string[]): void {
  writeJson(STORAGE_KEYS.SAVED_COMPANIES, companies);
}

export function loadFavoriteTopics(): string[] {
  return readJson<string[]>(STORAGE_KEYS.FAVORITE_TOPICS, ['Artificial Intelligence', 'Semiconductors', 'Quantum Computing']);
}

export function saveFavoriteTopics(topics: string[]): void {
  writeJson(STORAGE_KEYS.FAVORITE_TOPICS, topics);
}

export function loadSelectedFilters(): SearchFilters {
  return { ...DEFAULT_FILTERS, ...readJson<Partial<SearchFilters>>(STORAGE_KEYS.SELECTED_FILTERS, {}) };
}

export function saveSelectedFilters(filters: SearchFilters): void {
  writeJson(STORAGE_KEYS.SELECTED_FILTERS, filters);
}

export function loadCustomFeeds(): CustomFeed[] {
  return readJson<CustomFeed[]>(STORAGE_KEYS.CUSTOM_FEEDS, []);
}

export function saveCustomFeeds(feeds: CustomFeed[]): void {
  writeJson(STORAGE_KEYS.CUSTOM_FEEDS, feeds);
}

export function loadPreferences(): UserPreferences {
  return { ...DEFAULT_PREFERENCES, ...readJson<Partial<UserPreferences>>(STORAGE_KEYS.PREFERENCES, {}) };
}

export function savePreferences(prefs: UserPreferences): void {
  writeJson(STORAGE_KEYS.PREFERENCES, prefs);
}

export function loadCachedArticles(): { articles: NewsArticle[]; lastUpdatedAt: string | null } {
  return {
    articles: readJson<NewsArticle[]>(STORAGE_KEYS.CACHED_ARTICLES, []),
    lastUpdatedAt: readJson<string | null>(STORAGE_KEYS.LAST_UPDATED, null),
  };
}

export function saveCachedArticles(articles: NewsArticle[], lastUpdatedAt: string): void {
  // Store up to 200 most recent articles in LocalStorage to stay safely under quota
  writeJson(STORAGE_KEYS.CACHED_ARTICLES, articles.slice(0, 200));
  writeJson(STORAGE_KEYS.LAST_UPDATED, lastUpdatedAt);
}
