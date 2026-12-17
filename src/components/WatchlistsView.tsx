import React, { useMemo, useState } from 'react';
import { Bookmark, Eye, Plus, Rss, Search, Trash2 } from 'lucide-react';
import type {
  ArticleCategory,
  CustomFeed,
  NewsArticle,
  SavedSearch,
  UserPreferences,
  Watchlist,
} from '../types/intelligence';
import { sanitizeUrl } from '../parsers/rssParser';
import { NewsCard } from './NewsCard';

interface WatchlistsViewProps {
  articles: NewsArticle[];
  watchlists: Watchlist[];
  bookmarks: NewsArticle[];
  savedSearches: SavedSearch[];
  customFeeds: CustomFeed[];
  preferences: UserPreferences;
  onAddWatchlist: (name: string, entities: string[]) => void;
  onDeleteWatchlist: (id: string) => void;
  onAddEntityToWatchlist: (id: string, entity: string) => void;
  onToggleBookmark: (article: NewsArticle) => void;
  onRunSavedSearch: (saved: SavedSearch) => void;
  onDeleteSavedSearch: (id: string) => void;
  onAddCustomFeed: (feed: Omit<CustomFeed, 'id' | 'addedAt'>) => void;
  onDeleteCustomFeed: (id: string) => void;
  onUpdatePreferences: (next: UserPreferences) => void;
  onOpenCompanyProfile: (company: string) => void;
}

export const WatchlistsView: React.FC<WatchlistsViewProps> = ({
  articles,
  watchlists,
  bookmarks,
  savedSearches,
  customFeeds,
  preferences,
  onAddWatchlist,
  onDeleteWatchlist,
  onAddEntityToWatchlist,
  onToggleBookmark,
  onRunSavedSearch,
  onDeleteSavedSearch,
  onAddCustomFeed,
  onDeleteCustomFeed,
  onUpdatePreferences,
  onOpenCompanyProfile,
}) => {
  const [selectedWatchlistId, setSelectedWatchlistId] = useState<string>(watchlists[0]?.id || '');
  const [newWlName, setNewWlName] = useState('');
  const [newWlEntities, setNewWlEntities] = useState('');
  const [newEntityInput, setNewEntityInput] = useState('');

  const [feedName, setFeedName] = useState('');
  const [feedUrl, setFeedUrl] = useState('');
  const [feedCategory, setFeedCategory] = useState<ArticleCategory>('Business');
  const [feedError, setFeedError] = useState<string | null>(null);

  const activeWatchlist = watchlists.find((w) => w.id === selectedWatchlistId) || watchlists[0] || null;

  const matchingDevelopments = useMemo(() => {
    if (!activeWatchlist) return [];
    const needles = activeWatchlist.entities.map((e) => e.toLowerCase()).filter(Boolean);
    if (needles.length === 0) return [];
    return articles
      .filter((a) => {
        const hay = `${a.title} ${a.summary} ${a.publisher} ${a.tags.join(' ')} ${a.companies.join(' ')}`.toLowerCase();
        return needles.some((n) => hay.includes(n));
      })
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  }, [activeWatchlist, articles]);

  const bookmarkIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);

  const handleCreateWatchlist = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newWlName.trim();
    const entities = newWlEntities
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!name || entities.length === 0) return;
    onAddWatchlist(name, entities);
    setNewWlName('');
    setNewWlEntities('');
  };

  const handleAddCustomFeedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedError(null);
    const cleanUrl = sanitizeUrl(feedUrl);
    if (!cleanUrl) {
      setFeedError('Please enter a valid http:// or https:// RSS/Atom feed URL.');
      return;
    }
    if (!feedName.trim()) {
      setFeedError('Please enter a publisher or feed name.');
      return;
    }
    onAddCustomFeed({
      name: feedName.trim(),
      url: cleanUrl,
      category: feedCategory,
      country: 'Global',
      isOfficial: feedCategory === 'Official Releases',
    });
    setFeedName('');
    setFeedUrl('');
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Watchlists, Bookmarks & Personalization
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          All watchlists, saved articles, custom RSS feeds, and polling preferences persist in browser LocalStorage.
        </p>
      </div>

      {/* Watchlists Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-blue-500" aria-hidden="true" />
            <span>Custom Watchlists</span>
          </h2>

          <div className="space-y-2">
            {watchlists.map((wl) => {
              const isSelected = activeWatchlist?.id === wl.id;
              return (
                <div
                  key={wl.id}
                  className={`rounded-md border p-3 transition-colors ${
                    isSelected
                      ? 'border-blue-500 bg-blue-600/8'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090E1A]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedWatchlistId(wl.id)}
                      className="text-sm font-semibold text-slate-900 dark:text-white hover:text-blue-500 text-left"
                    >
                      {wl.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteWatchlist(wl.id)}
                      aria-label={`Delete watchlist ${wl.name}`}
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                    {wl.entities.map((ent) => (
                      <button
                        key={ent}
                        type="button"
                        onClick={() => onOpenCompanyProfile(ent)}
                        className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500"
                      >
                        {ent}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {activeWatchlist && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newEntityInput.trim()) {
                  onAddEntityToWatchlist(activeWatchlist.id, newEntityInput.trim());
                  setNewEntityInput('');
                }
              }}
              className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
            >
              <input
                type="text"
                value={newEntityInput}
                onChange={(e) => setNewEntityInput(e.target.value)}
                placeholder={`Add entity to ${activeWatchlist.name}…`}
                aria-label="Add entity to active watchlist"
                className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B14] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Add
              </button>
            </form>
          )}

          {/* Create New Watchlist Form */}
          <form onSubmit={handleCreateWatchlist} className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">Create New Watchlist</div>
            <input
              type="text"
              value={newWlName}
              onChange={(e) => setNewWlName(e.target.value)}
              placeholder="Watchlist name (e.g. Semiconductor Supply Chain)"
              aria-label="New watchlist name"
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B14] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={newWlEntities}
              onChange={(e) => setNewWlEntities(e.target.value)}
              placeholder="Comma-separated entities (e.g. TSMC, ASML, Intel)"
              aria-label="Watchlist entities"
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B14] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-500"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Create Watchlist</span>
            </button>
          </form>
        </section>

        {/* Matching Watchlist Developments */}
        <section className="xl:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {activeWatchlist
                ? `Matching Developments: ${activeWatchlist.name} (${matchingDevelopments.length})`
                : 'Select a watchlist'}
            </h2>
          </div>

          {matchingDevelopments.length === 0 ? (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No retrieved articles currently match the entities in this watchlist. Click Refresh to poll connected feeds.
            </div>
          ) : (
            <div className="space-y-3">
              {matchingDevelopments.slice(0, 10).map((art) => (
                <NewsCard
                  key={art.id}
                  article={art}
                  isBookmarked={bookmarkIds.has(art.id)}
                  onToggleBookmark={onToggleBookmark}
                  onOpenCompany={onOpenCompanyProfile}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bookmarks & Saved Searches */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Bookmark className="w-4 h-4 text-blue-500" aria-hidden="true" />
            <span>Bookmarked News ({bookmarks.length})</span>
          </h2>
          {bookmarks.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
              No bookmarked articles yet. Use Save on any news card to keep it here.
            </p>
          ) : (
            <div className="space-y-3">
              {bookmarks.map((b) => (
                <NewsCard
                  key={b.id}
                  article={b}
                  isBookmarked={true}
                  onToggleBookmark={onToggleBookmark}
                  onOpenCompany={onOpenCompanyProfile}
                />
              ))}
            </div>
          )}
        </section>

        <div className="space-y-6">
          {/* Saved Searches */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Search className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <span>Saved Searches ({savedSearches.length})</span>
            </h2>
            {savedSearches.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No saved searches yet. Click the bookmark-plus icon next to the search bar to save a query.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                {savedSearches.map((s) => (
                  <li key={s.id} className="py-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onRunSavedSearch(s)}
                      className="font-medium text-slate-800 dark:text-slate-200 hover:text-blue-500 text-left truncate"
                    >
                      {s.query}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedSearch(s.id)}
                      aria-label={`Delete saved search ${s.query}`}
                      className="text-slate-400 hover:text-rose-500 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Custom RSS/Atom Feeds + Preferences */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Rss className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <span>Custom RSS / Atom Feeds & Polling Preferences</span>
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
              <span className="text-slate-600 dark:text-slate-300">Automatic Background Polling Interval</span>
              <select
                value={preferences.autoRefreshMinutes}
                onChange={(e) =>
                  onUpdatePreferences({ ...preferences, autoRefreshMinutes: Number(e.target.value) })
                }
                aria-label="Automatic polling interval in minutes"
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B14] px-2.5 py-1 text-xs font-mono"
              >
                <option value={5}>Every 5 minutes</option>
                <option value={10}>Every 10 minutes</option>
                <option value={15}>Every 15 minutes</option>
              </select>
            </div>

            <form onSubmit={handleAddCustomFeedSubmit} className="space-y-2 text-xs">
              <div className="font-medium text-slate-700 dark:text-slate-200">Add Custom CORS-Enabled RSS/Atom Feed</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={feedName}
                  onChange={(e) => setFeedName(e.target.value)}
                  placeholder="Publisher name"
                  aria-label="Custom feed name"
                  className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B14] px-2.5 py-1.5"
                />
                <select
                  value={feedCategory}
                  onChange={(e) => setFeedCategory(e.target.value as ArticleCategory)}
                  aria-label="Custom feed category"
                  className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B14] px-2.5 py-1.5"
                >
                  <option value="Business">Business</option>
                  <option value="Technology">Technology</option>
                  <option value="Science">Science</option>
                  <option value="Indian Business">Indian Business</option>
                  <option value="Global">Global</option>
                  <option value="Official Releases">Official Releases</option>
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={feedUrl}
                  onChange={(e) => setFeedUrl(e.target.value)}
                  placeholder="https://example.com/feed.xml"
                  aria-label="Custom feed URL"
                  className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B14] px-2.5 py-1.5 font-mono"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-500 whitespace-nowrap"
                >
                  Add Feed
                </button>
              </div>
              {feedError && <p className="text-rose-500">{feedError}</p>}
            </form>

            {customFeeds.length > 0 && (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs pt-1">
                {customFeeds.map((cf) => (
                  <li key={cf.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium text-slate-800 dark:text-slate-200">{cf.name}</div>
                      <div className="font-mono text-slate-500 truncate">{cf.url}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomFeed(cf.id)}
                      aria-label={`Remove feed ${cf.name}`}
                      className="text-slate-400 hover:text-rose-500 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
