import React, { useMemo, useState } from 'react';
import { AlertCircle, Building2, Layers, SlidersHorizontal } from 'lucide-react';
import type {
  NewsArticle,
  ProviderStatus,
  SearchFilters,
  SortMode,
} from '../types/intelligence';
import { clusterEvents } from '../engine/aggregator';
import { extractFilterFacets, filterAndSortArticles, isFiltersActive } from '../engine/filtering';
import { FilterPanel } from './FilterPanel';
import { NewsCard } from './NewsCard';

interface FeedViewProps {
  allArticles: NewsArticle[];
  activeQuery: string;
  filters: SearchFilters;
  sortMode: SortMode;
  groupDuplicates: boolean;
  bookmarkIds: Set<string>;
  providerStatuses: ProviderStatus[];
  isLoading: boolean;
  onChangeFilters: (next: SearchFilters) => void;
  onResetFilters: () => void;
  onChangeSortMode: (mode: SortMode) => void;
  onToggleGroupDuplicates: () => void;
  onToggleBookmark: (article: NewsArticle) => void;
  onOpenCompanyProfile: (company: string) => void;
  onClearQueryAndFilters: () => void;
}

const PAGE_SIZE = 20;

export const FeedView: React.FC<FeedViewProps> = ({
  allArticles,
  activeQuery,
  filters,
  sortMode,
  groupDuplicates,
  bookmarkIds,
  providerStatuses,
  isLoading,
  onChangeFilters,
  onResetFilters,
  onChangeSortMode,
  onToggleGroupDuplicates,
  onToggleBookmark,
  onOpenCompanyProfile,
  onClearQueryAndFilters,
}) => {
  const [showFilters, setShowFilters] = useState(true);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const facets = useMemo(() => extractFilterFacets(allArticles), [allArticles]);

  const filteredArticles = useMemo(
    () => filterAndSortArticles(allArticles, activeQuery, filters, sortMode),
    [allArticles, activeQuery, filters, sortMode]
  );

  const clusters = useMemo(
    () => (groupDuplicates ? clusterEvents(filteredArticles) : null),
    [filteredArticles, groupDuplicates]
  );

  const unavailableProviders = providerStatuses.filter((p) => p.status === 'unavailable');

  const displayCount = clusters ? clusters.length : filteredArticles.length;
  const hasMore = visibleCount < displayCount;

  return (
    <div className="space-y-4">
      {/* Feed Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {activeQuery ? `Results for "${activeQuery}"` : 'Aggregated News Feed'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
            {filteredArticles.length} matching articles
            {clusters ? ` across ${clusters.length} event clusters` : ''}
            {isFiltersActive(filters) ? ' · Filters active' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeQuery.trim() && (
            <button
              type="button"
              onClick={() => onOpenCompanyProfile(activeQuery.trim())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600/12 text-blue-600 dark:text-blue-400 hover:bg-blue-600/20 transition-colors whitespace-nowrap"
            >
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open Company Profile: {activeQuery.trim()}</span>
            </button>
          )}

          {/* Sort Mode Segmented Control */}
          <div className="inline-flex rounded-md border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-[#0D1322]">
            <button
              type="button"
              onClick={() => onChangeSortMode('latest')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                sortMode === 'latest'
                  ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Latest First
            </button>
            <button
              type="button"
              onClick={() => onChangeSortMode('relevance')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                sortMode === 'relevance'
                  ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Relevance
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleGroupDuplicates}
            aria-pressed={groupDuplicates}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
              groupDuplicates
                ? 'border-blue-500/60 bg-blue-600/10 text-blue-600 dark:text-blue-400'
                : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{groupDuplicates ? 'Event Grouping On' : 'Event Grouping Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showFilters ? 'Hide Filters' : 'Filters'}</span>
          </button>
        </div>
      </div>

      {/* Honest Provider Availability Notice */}
      {unavailableProviders.length > 0 && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/8 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="font-semibold">Unavailable sources ({unavailableProviders.length}): </span>
            <span>
              {unavailableProviders.map((p) => p.name).join(', ')}. Results below continue from all available providers.
            </span>
          </div>
        </div>
      )}

      {showFilters && (
        <FilterPanel
          filters={filters}
          facets={facets}
          onChange={onChangeFilters}
          onReset={onResetFilters}
        />
      )}

      {/* Loading Skeleton */}
      {isLoading && filteredArticles.length === 0 && (
        <div className="space-y-3" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-2 animate-pulse"
            >
              <div className="h-3 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/60 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Empty Search / Filter State */}
      {!isLoading && filteredArticles.length === 0 && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-8 text-center space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            No matching articles found
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            No retrieved articles matched your current query and filter combination. Try broadening the timeframe, removing exclusion keywords, or resetting active filters.
          </p>
          <button
            type="button"
            onClick={onClearQueryAndFilters}
            className="px-4 py-2 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-500 transition-colors"
          >
            Reset Search & Filters
          </button>
        </div>
      )}

      {/* Article Feed List */}
      <div className="space-y-3">
        {clusters
          ? clusters.slice(0, visibleCount).map((cluster) => (
              <NewsCard
                key={cluster.clusterId}
                article={cluster.leadArticle}
                cluster={cluster}
                isBookmarked={bookmarkIds.has(cluster.leadArticle.id)}
                onToggleBookmark={onToggleBookmark}
                onOpenCompany={onOpenCompanyProfile}
                onFilterByPublisher={(pub) => onChangeFilters({ ...filters, publisher: pub })}
              />
            ))
          : filteredArticles.slice(0, visibleCount).map((article) => (
              <NewsCard
                key={article.id}
                article={article}
                isBookmarked={bookmarkIds.has(article.id)}
                onToggleBookmark={onToggleBookmark}
                onOpenCompany={onOpenCompanyProfile}
                onFilterByPublisher={(pub) => onChangeFilters({ ...filters, publisher: pub })}
              />
            ))}
      </div>

      {/* Pagination / Load More */}
      {hasMore && (
        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="px-5 py-2 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1322] text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Load More Articles ({displayCount - visibleCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
};
