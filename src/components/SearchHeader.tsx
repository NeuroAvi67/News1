import React, { useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Building2,
  Clock,
  RefreshCw,
  Search,
  Sun,
  Moon,
  Trash2,
  X,
} from 'lucide-react';
import { buildSearchSuggestions } from '../engine/searchEngine';

interface SearchHeaderProps {
  queryInput: string;
  onQueryInputChange: (val: string) => void;
  onSubmitSearch: (query: string) => void;
  onOpenCompanyProfile: (company: string) => void;
  onSaveSearch: () => void;
  recentSearches: string[];
  onClearHistory: () => void;
  discoveredEntities: string[];
  watchlistEntities: string[];
  isRefreshing: boolean;
  onManualRefresh: () => void;
  lastUpdatedAt: string | null;
  autoRefreshMinutes: number;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const SearchHeader: React.FC<SearchHeaderProps> = ({
  queryInput,
  onQueryInputChange,
  onSubmitSearch,
  onOpenCompanyProfile,
  onSaveSearch,
  recentSearches,
  onClearHistory,
  discoveredEntities,
  watchlistEntities,
  isRefreshing,
  onManualRefresh,
  lastUpdatedAt,
  autoRefreshMinutes,
  theme,
  onToggleTheme,
}) => {
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(
    () => buildSearchSuggestions(queryInput, recentSearches, discoveredEntities, watchlistEntities),
    [queryInput, recentSearches, discoveredEntities, watchlistEntities]
  );

  const showDropdown = focused && (suggestions.length > 0 || recentSearches.length > 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFocused(false);
    onSubmitSearch(queryInput);
  };

  const formattedUpdated = useMemo(() => {
    if (!lastUpdatedAt) return 'Not yet synced';
    const d = new Date(lastUpdatedAt);
    if (Number.isNaN(d.getTime())) return lastUpdatedAt;
    return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }, [lastUpdatedAt]);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#0A0F1C]/95 backdrop-blur-sm px-4 lg:px-6 py-3">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Universal Search Form */}
        <div ref={containerRef} className="relative flex-1 max-w-3xl">
          <form onSubmit={handleSubmit} className="flex items-center gap-2" role="search">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={queryInput}
                onFocus={() => setFocused(true)}
                onBlur={() => setTimeout(() => setFocused(false), 180)}
                onChange={(e) => onQueryInputChange(e.target.value)}
                placeholder='Search any company, person, topic, "exact phrase", or -exclude...'
                aria-label="Universal search across news and companies"
                className="w-full pl-9 pr-8 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              {queryInput && (
                <button
                  type="button"
                  onClick={() => {
                    onQueryInputChange('');
                    onSubmitSearch('');
                  }}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-md bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              Search News
            </button>

            {queryInput.trim() && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setFocused(false);
                    onOpenCompanyProfile(queryInput.trim());
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Company Profile</span>
                </button>

                <button
                  type="button"
                  onClick={onSaveSearch}
                  aria-label="Save current search"
                  title="Save current search"
                  className="p-2 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                >
                  <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            )}
          </form>

          {/* Suggestions & Recent Searches Dropdown */}
          {showDropdown && (
            <div className="absolute left-0 right-0 mt-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1322] shadow-xl z-40 overflow-hidden">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>Suggestions & Search History (supports "exact" and -exclude)</span>
                {recentSearches.length > 0 && (
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onClearHistory();
                    }}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>Clear History</span>
                  </button>
                )}
              </div>

              <ul className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
                {suggestions.map((item) => (
                  <li key={`${item.source}-${item.label}`} className="flex items-center justify-between px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onQueryInputChange(item.label);
                        onSubmitSearch(item.label);
                        setFocused(false);
                      }}
                      className="flex-1 text-left flex items-center gap-2 text-xs text-slate-800 dark:text-slate-100"
                    >
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      <span className="truncate font-medium">{item.label}</span>
                      <span className="text-[11px] text-slate-400">
                        · {item.source === 'recent' ? 'Recent search' : item.source === 'watchlist' ? 'Watchlist' : 'Discovered topic'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onOpenCompanyProfile(item.label);
                        setFocused(false);
                      }}
                      className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline px-2 py-0.5 shrink-0"
                    >
                      Profile
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Refresh & Utility Controls */}
        <div className="flex items-center justify-between md:justify-end gap-3 text-xs shrink-0">
          <div className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span className="font-mono tabular-nums whitespace-nowrap">
              Updated {formattedUpdated}
            </span>
            <span aria-hidden="true" className="hidden xl:inline">·</span>
            <span className="hidden xl:inline whitespace-nowrap">
              Poll {autoRefreshMinutes}m
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onManualRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{isRefreshing ? 'Refreshing' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
