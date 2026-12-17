import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CompanyProfileData,
  CustomFeed,
  NewsArticle,
  ProviderStatus,
  SavedSearch,
  SearchFilters,
  SortMode,
  UserPreferences,
  Watchlist,
} from './types/intelligence';
import { DEFAULT_FILTERS } from './engine/filtering';
import { analyzeTrends, deduplicateArticles } from './engine/aggregator';
import {
  aggregateMultiSourceNews,
  buildAllProviderDefinitions,
} from './providers/orchestrator';
import { buildCompanyIntelligenceProfile } from './intelligence/companyIntelligence';
import {
  clearSearchHistoryStorage,
  loadBookmarks,
  loadCachedArticles,
  loadCustomFeeds,
  loadPreferences,
  loadRecentCompanies,
  loadSavedCompanies,
  loadSavedSearches,
  loadSearchHistory,
  loadSelectedFilters,
  loadWatchlists,
  saveBookmarks,
  saveCachedArticles,
  saveCustomFeeds,
  savePreferences,
  saveRecentCompanies,
  saveSavedCompanies,
  saveSavedSearches,
  saveSearchHistory,
  saveSelectedFilters,
  saveWatchlists,
} from './storage/localStorage';
import { Sidebar, type NavSection } from './components/Sidebar';
import { SearchHeader } from './components/SearchHeader';
import { DashboardView } from './components/DashboardView';
import { FeedView } from './components/FeedView';
import { CompanyProfileView } from './components/CompanyProfileView';
import { TrendsView } from './components/TrendsView';
import { WatchlistsView } from './components/WatchlistsView';
import { SourcesView } from './components/SourcesView';

export default function App() {
  const cachedInit = useMemo(() => loadCachedArticles(), []);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [articles, setArticles] = useState<NewsArticle[]>(cachedInit.articles);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(cachedInit.lastUpdatedAt);
  const [customFeeds, setCustomFeeds] = useState<CustomFeed[]>(() => loadCustomFeeds());
  const [providerStatuses, setProviderStatuses] = useState<ProviderStatus[]>(() =>
    buildAllProviderDefinitions(loadCustomFeeds())
  );

  const [queryInput, setQueryInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [filters, setFilters] = useState<SearchFilters>(() => loadSelectedFilters());
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [sortMode, setSortMode] = useState<SortMode>(() => loadPreferences().defaultSort);
  const [groupDuplicates, setGroupDuplicates] = useState<boolean>(
    () => loadPreferences().groupDuplicates
  );

  const [bookmarks, setBookmarks] = useState<NewsArticle[]>(() => loadBookmarks());
  const [searchHistory, setSearchHistory] = useState<string[]>(() => loadSearchHistory());
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>(() => loadSavedSearches());
  const [watchlists, setWatchlists] = useState<Watchlist[]>(() => loadWatchlists());
  const [recentCompanies, setRecentCompanies] = useState<string[]>(() => loadRecentCompanies());
  const [savedCompanies, setSavedCompanies] = useState<string[]>(() => loadSavedCompanies());

  const [isRefreshing, setIsRefreshing] = useState(false);

  const [companyProfile, setCompanyProfile] = useState<CompanyProfileData | null>(null);
  const [companyLoading, setCompanyLoading] = useState(false);
  const [companyError, setCompanyError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const articlesRef = useRef<NewsArticle[]>(articles);
  articlesRef.current = articles;

  // Apply light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [preferences.theme]);

  const runAggregation = useCallback(
    async (queryToRun: string, forceRefresh = false) => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      setIsRefreshing(true);
      setProviderStatuses((prev) =>
        prev.map((p) => ({ ...p, status: 'loading' as const }))
      );

      try {
        const result = await aggregateMultiSourceNews({
          query: queryToRun,
          filters,
          customFeeds,
          cachedArticles: articlesRef.current,
          forceRefresh,
          signal: controller.signal,
        });

        const merged = queryToRun.trim()
          ? deduplicateArticles([...result.articles, ...articlesRef.current])
          : result.articles.length > 0
          ? result.articles
          : articlesRef.current;

        setArticles(merged);
        setProviderStatuses(result.providerStatuses);
        setLastUpdatedAt(result.lastUpdatedAt);
        saveCachedArticles(merged, result.lastUpdatedAt);
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          // Keep existing cached articles intact on unexpected aggregation failure
        }
      } finally {
        setIsRefreshing(false);
      }
    },
    [customFeeds, filters]
  );

  // Initial load + periodic polling every 5–15 minutes
  useEffect(() => {
    runAggregation('', false);
    const intervalMs = Math.max(5, Math.min(15, preferences.autoRefreshMinutes)) * 60 * 1000;
    const timer = setInterval(() => {
      runAggregation(activeQuery, true);
    }, intervalMs);

    return () => {
      clearInterval(timer);
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferences.autoRefreshMinutes, customFeeds]);

  const handleSubmitSearch = useCallback(
    (rawQuery: string) => {
      const clean = rawQuery.trim();
      setActiveQuery(clean);
      setQueryInput(rawQuery);
      setActiveSection('feed');

      if (clean) {
        setSearchHistory((prev) => {
          const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 25);
          saveSearchHistory(next);
          return next;
        });
      }

      runAggregation(clean, false);
    },
    [runAggregation]
  );

  const handleOpenCompanyProfile = useCallback(
    async (companyName: string) => {
      const clean = companyName.trim();
      if (!clean) return;
      setActiveSection('company');
      setCompanyLoading(true);
      setCompanyError(null);

      setRecentCompanies((prev) => {
        const next = [clean, ...prev.filter((c) => c.toLowerCase() !== clean.toLowerCase())].slice(0, 12);
        saveRecentCompanies(next);
        return next;
      });

      try {
        const profile = await buildCompanyIntelligenceProfile(clean, articlesRef.current);
        setCompanyProfile(profile);
      } catch (err) {
        setCompanyError(err instanceof Error ? err.message : 'Unable to retrieve company profile.');
      } finally {
        setCompanyLoading(false);
      }
    },
    []
  );

  const handleToggleBookmark = useCallback((article: NewsArticle) => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.id === article.id);
      const next = exists ? prev.filter((b) => b.id !== article.id) : [article, ...prev];
      saveBookmarks(next);
      return next;
    });
  }, []);

  const handleSaveSearch = useCallback(() => {
    const clean = queryInput.trim();
    if (!clean) return;
    setSavedSearches((prev) => {
      if (prev.some((s) => s.query.toLowerCase() === clean.toLowerCase())) return prev;
      const next: SavedSearch[] = [
        {
          id: `saved-${Date.now().toString(36)}`,
          query: clean,
          filters: { ...filters },
          savedAt: new Date().toISOString(),
        },
        ...prev,
      ];
      saveSavedSearches(next);
      return next;
    });
  }, [queryInput, filters]);

  const handleUpdateFilters = useCallback((next: SearchFilters) => {
    setFilters(next);
    saveSelectedFilters(next);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    saveSelectedFilters(DEFAULT_FILTERS);
  }, []);

  const handleUpdatePreferences = useCallback((next: UserPreferences) => {
    setPreferences(next);
    savePreferences(next);
  }, []);

  const bookmarkIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);
  const trends = useMemo(() => analyzeTrends(articles, 24), [articles]);
  const discoveredEntities = useMemo(() => trends.map((t) => t.term), [trends]);
  const watchlistEntities = useMemo(
    () => Array.from(new Set(watchlists.flatMap((w) => w.entities))),
    [watchlists]
  );
  const availableProviderCount = useMemo(
    () => providerStatuses.filter((p) => p.status === 'available' || p.status === 'degraded').length,
    [providerStatuses]
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        bookmarkCount={bookmarks.length}
        watchlistCount={watchlists.length}
        availableProviderCount={availableProviderCount}
        totalProviderCount={providerStatuses.length}
      />

      <div className="flex-1 min-w-0 flex flex-col pb-16 lg:pb-0">
        <SearchHeader
          queryInput={queryInput}
          onQueryInputChange={setQueryInput}
          onSubmitSearch={handleSubmitSearch}
          onOpenCompanyProfile={handleOpenCompanyProfile}
          onSaveSearch={handleSaveSearch}
          recentSearches={searchHistory}
          onClearHistory={() => {
            setSearchHistory([]);
            clearSearchHistoryStorage();
          }}
          discoveredEntities={discoveredEntities}
          watchlistEntities={watchlistEntities}
          isRefreshing={isRefreshing}
          onManualRefresh={() => runAggregation(activeQuery, true)}
          lastUpdatedAt={lastUpdatedAt}
          autoRefreshMinutes={preferences.autoRefreshMinutes}
          theme={preferences.theme}
          onToggleTheme={() =>
            handleUpdatePreferences({
              ...preferences,
              theme: preferences.theme === 'dark' ? 'light' : 'dark',
            })
          }
        />

        <main className="flex-1 px-4 lg:px-6 py-5 max-w-[1440px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView
              articles={articles}
              trends={trends}
              bookmarks={bookmarks}
              recentCompanies={recentCompanies}
              savedSearches={savedSearches}
              providerStatuses={providerStatuses}
              isLoading={isRefreshing}
              onSearchQuery={(q) => handleSubmitSearch(q)}
              onOpenCompanyProfile={handleOpenCompanyProfile}
              onSelectCategoryFeed={(cat) => {
                handleUpdateFilters({ ...DEFAULT_FILTERS, category: cat });
                setActiveQuery('');
                setQueryInput('');
                setActiveSection('feed');
              }}
              onOpenSection={(sec) => setActiveSection(sec)}
              onRunSavedSearch={(saved) => {
                setQueryInput(saved.query);
                setActiveQuery(saved.query);
                handleUpdateFilters(saved.filters);
                setActiveSection('feed');
                runAggregation(saved.query, false);
              }}
            />
          )}

          {activeSection === 'feed' && (
            <FeedView
              allArticles={articles}
              activeQuery={activeQuery}
              filters={filters}
              sortMode={sortMode}
              groupDuplicates={groupDuplicates}
              bookmarkIds={bookmarkIds}
              providerStatuses={providerStatuses}
              isLoading={isRefreshing}
              onChangeFilters={handleUpdateFilters}
              onResetFilters={handleResetFilters}
              onChangeSortMode={(mode) => {
                setSortMode(mode);
                handleUpdatePreferences({ ...preferences, defaultSort: mode });
              }}
              onToggleGroupDuplicates={() => {
                const next = !groupDuplicates;
                setGroupDuplicates(next);
                handleUpdatePreferences({ ...preferences, groupDuplicates: next });
              }}
              onToggleBookmark={handleToggleBookmark}
              onOpenCompanyProfile={handleOpenCompanyProfile}
              onClearQueryAndFilters={() => {
                setQueryInput('');
                setActiveQuery('');
                handleResetFilters();
              }}
            />
          )}

          {activeSection === 'company' && (
            <CompanyProfileView
              profile={companyProfile}
              isLoading={companyLoading}
              error={companyError}
              savedCompanies={savedCompanies}
              recentCompanies={recentCompanies}
              bookmarkIds={bookmarkIds}
              onSearchCompany={handleOpenCompanyProfile}
              onToggleSaveCompany={(name) => {
                setSavedCompanies((prev) => {
                  const exists = prev.some((c) => c.toLowerCase() === name.toLowerCase());
                  const next = exists
                    ? prev.filter((c) => c.toLowerCase() !== name.toLowerCase())
                    : [name, ...prev];
                  saveSavedCompanies(next);
                  return next;
                });
              }}
              onToggleBookmark={handleToggleBookmark}
            />
          )}

          {activeSection === 'trends' && (
            <TrendsView
              articles={articles}
              onSearchTerm={(term) => handleSubmitSearch(term)}
            />
          )}

          {activeSection === 'watchlists' && (
            <WatchlistsView
              articles={articles}
              watchlists={watchlists}
              bookmarks={bookmarks}
              savedSearches={savedSearches}
              customFeeds={customFeeds}
              preferences={preferences}
              onAddWatchlist={(name, entities) => {
                setWatchlists((prev) => {
                  const next: Watchlist[] = [
                    ...prev,
                    {
                      id: `wl-${Date.now().toString(36)}`,
                      name,
                      entities,
                      createdAt: new Date().toISOString(),
                    },
                  ];
                  saveWatchlists(next);
                  return next;
                });
              }}
              onDeleteWatchlist={(id) => {
                setWatchlists((prev) => {
                  const next = prev.filter((w) => w.id !== id);
                  saveWatchlists(next);
                  return next;
                });
              }}
              onAddEntityToWatchlist={(id, entity) => {
                setWatchlists((prev) => {
                  const next = prev.map((w) =>
                    w.id === id && !w.entities.some((e) => e.toLowerCase() === entity.toLowerCase())
                      ? { ...w, entities: [...w.entities, entity] }
                      : w
                  );
                  saveWatchlists(next);
                  return next;
                });
              }}
              onToggleBookmark={handleToggleBookmark}
              onRunSavedSearch={(saved) => {
                setQueryInput(saved.query);
                setActiveQuery(saved.query);
                handleUpdateFilters(saved.filters);
                setActiveSection('feed');
                runAggregation(saved.query, false);
              }}
              onDeleteSavedSearch={(id) => {
                setSavedSearches((prev) => {
                  const next = prev.filter((s) => s.id !== id);
                  saveSavedSearches(next);
                  return next;
                });
              }}
              onAddCustomFeed={(feed) => {
                const nextFeed: CustomFeed = {
                  ...feed,
                  id: `custom-${Date.now().toString(36)}`,
                  addedAt: new Date().toISOString(),
                };
                setCustomFeeds((prev) => {
                  const next = [...prev, nextFeed];
                  saveCustomFeeds(next);
                  return next;
                });
              }}
              onDeleteCustomFeed={(id) => {
                setCustomFeeds((prev) => {
                  const next = prev.filter((f) => f.id !== id);
                  saveCustomFeeds(next);
                  return next;
                });
              }}
              onUpdatePreferences={handleUpdatePreferences}
              onOpenCompanyProfile={handleOpenCompanyProfile}
            />
          )}

          {activeSection === 'sources' && (
            <SourcesView
              providerStatuses={providerStatuses}
              lastUpdatedAt={lastUpdatedAt}
              isRefreshing={isRefreshing}
              onManualRefresh={() => runAggregation(activeQuery, true)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
