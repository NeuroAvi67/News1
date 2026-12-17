import React, { useMemo } from 'react';
import { ArrowRight, Bookmark, Building2, ExternalLink, Search, TrendingUp } from 'lucide-react';
import type {
  NewsArticle,
  ProviderStatus,
  SavedSearch,
  TrendItem,
} from '../types/intelligence';
import { HorizontalBarChart, VerticalBarChart, type BarDatum } from './SvgCharts';

interface DashboardViewProps {
  articles: NewsArticle[];
  trends: TrendItem[];
  bookmarks: NewsArticle[];
  recentCompanies: string[];
  savedSearches: SavedSearch[];
  providerStatuses: ProviderStatus[];
  isLoading: boolean;
  onSearchQuery: (query: string) => void;
  onOpenCompanyProfile: (company: string) => void;
  onSelectCategoryFeed: (category: string) => void;
  onOpenSection: (section: 'feed' | 'trends' | 'watchlists' | 'sources') => void;
  onRunSavedSearch: (saved: SavedSearch) => void;
}

function SectionArticleList({
  title,
  items,
  emptyLabel,
  onViewAll,
}: {
  title: string;
  items: NewsArticle[];
  emptyLabel: string;
  onViewAll: () => void;
}) {
  return (
    <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 flex flex-col">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
        >
          <span>Explore</span>
          <ArrowRight className="w-3 h-3" aria-hidden="true" />
        </button>
      </div>

      {items.length === 0 ? (
        <div className="py-8 text-xs text-slate-500 dark:text-slate-400 text-center">{emptyLabel}</div>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
          {items.slice(0, 4).map((art) => (
            <li key={art.id} className="py-2.5 first:pt-3 last:pb-0">
              <a
                href={art.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-slate-800 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 leading-snug line-clamp-2 inline-flex items-start gap-1"
              >
                <span>{art.title}</span>
                <ExternalLink className="w-3 h-3 shrink-0 mt-1 opacity-50" aria-hidden="true" />
              </a>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>{art.publisher}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {new Date(art.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </span>
                {art.isOfficialSource && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">Official</span>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  articles,
  trends,
  bookmarks,
  recentCompanies,
  savedSearches,
  providerStatuses,
  isLoading,
  onSearchQuery,
  onOpenCompanyProfile,
  onSelectCategoryFeed,
  onOpenSection,
  onRunSavedSearch,
}) => {
  const globalNews = useMemo(
    () => articles.filter((a) => a.category === 'Global').slice(0, 4),
    [articles]
  );
  const techNews = useMemo(
    () => articles.filter((a) => a.category === 'Technology' || a.category === 'Startups' || a.category === 'Science').slice(0, 4),
    [articles]
  );
  const businessNews = useMemo(
    () => articles.filter((a) => a.category === 'Business').slice(0, 4),
    [articles]
  );
  const indianBusinessNews = useMemo(
    () =>
      articles
        .filter(
          (a) =>
            a.category === 'Indian Business' ||
            a.country === 'India' ||
            /\b(India|Indian|Mumbai|Delhi|Reliance|Tata|Infosys|Rupee|Sensex|Nifty|RBI)\b/i.test(
              `${a.title} ${a.summary}`
            )
        )
        .slice(0, 4),
    [articles]
  );
  const officialAnnouncements = useMemo(
    () => articles.filter((a) => a.isOfficialSource).slice(0, 4),
    [articles]
  );

  const dayVolumeData: BarDatum[] = useMemo(() => {
    const counts = new Map<string, number>();
    const maxAllowedMs = Date.now() + 24 * 3600 * 1000;
    for (const a of articles) {
      const d = new Date(a.publishedAt);
      if (Number.isNaN(d.getTime()) || d.getTime() > maxAllowedMs) continue;
      const key = d.toISOString().slice(0, 10);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([iso, value]) => ({
        label: new Date(`${iso}T12:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        value,
      }));
  }, [articles]);

  const publisherVolumeData: BarDatum[] = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of articles) {
      counts.set(a.publisher, (counts.get(a.publisher) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value]) => ({ label, value }));
  }, [articles]);

  const categoryVolumeData: BarDatum[] = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of articles) {
      counts.set(a.category, (counts.get(a.category) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value]) => ({ label, value }));
  }, [articles]);

  const availableCount = providerStatuses.filter((p) => p.status === 'available' || p.status === 'degraded').length;
  const unavailableCount = providerStatuses.filter((p) => p.status === 'unavailable').length;

  return (
    <div className="space-y-6">
      {/* Terminal Header Summary */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Global Intelligence Overview
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Multi-source public news aggregation, official company releases, and regulatory filings executed directly in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div>
            <div className="text-slate-500 dark:text-slate-400">Retrieved Articles</div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {isLoading && articles.length === 0 ? '…' : articles.length}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" aria-hidden="true" />
          <div>
            <div className="text-slate-500 dark:text-slate-400">Active Sources</div>
            <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              {availableCount}/{providerStatuses.length}
            </div>
          </div>
          {unavailableCount > 0 && (
            <>
              <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onOpenSection('sources')}
                className="text-left hover:underline"
              >
                <div className="text-slate-500 dark:text-slate-400">Unavailable Sources</div>
                <div className="text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                  {unavailableCount}
                </div>
              </button>
            </>
          )}
        </div>
      </section>

      {/* Quick Exploration Strip (not hardcoded company limit — example starting queries) */}
      <section className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400 mr-1">Example queries:</span>
        {[
          'NVIDIA',
          'OpenAI',
          'Google',
          'Tesla',
          'Reliance Industries',
          'Artificial Intelligence',
          'Quantum Computing',
          'Semiconductor Industry',
        ].map((topic) => (
          <button
            key={topic}
            type="button"
            onClick={() => onSearchQuery(topic)}
            className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            {topic}
          </button>
        ))}
      </section>

      {/* News Coverage Volume Charts (explicitly labeled as news coverage measurements) */}
      <section className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            News Coverage Volume Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Note: Charts measure retrieved article counts across connected feeds, not business or financial performance.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <VerticalBarChart
            title="Retrieved Articles by Day"
            subtitle="News coverage volume measurement (last 7 active dates)"
            data={dayVolumeData}
          />
          <HorizontalBarChart
            title="Retrieved Articles by Publisher"
            subtitle="Coverage volume distribution across active publishers"
            data={publisherVolumeData}
            accentColor="#3B82F6"
          />
          <HorizontalBarChart
            title="Retrieved Articles by Category"
            subtitle="Coverage volume distribution across domain categories"
            data={categoryVolumeData}
            accentColor="#0EA5E9"
          />
        </div>
      </section>

      {/* Five Core Domain News Sections */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <SectionArticleList
          title="Latest Global Developments"
          items={globalNews}
          emptyLabel={isLoading ? 'Retrieving global feeds…' : 'No global developments currently cached.'}
          onViewAll={() => onSelectCategoryFeed('Global')}
        />
        <SectionArticleList
          title="Technology Developments"
          items={techNews}
          emptyLabel={isLoading ? 'Retrieving technology feeds…' : 'No technology articles currently cached.'}
          onViewAll={() => onSelectCategoryFeed('Technology')}
        />
        <SectionArticleList
          title="Business Developments"
          items={businessNews}
          emptyLabel={isLoading ? 'Retrieving business feeds…' : 'No business articles currently cached.'}
          onViewAll={() => onSelectCategoryFeed('Business')}
        />
        <SectionArticleList
          title="Indian Business News"
          items={indianBusinessNews}
          emptyLabel={isLoading ? 'Retrieving Indian business feeds…' : 'No Indian business articles currently cached.'}
          onViewAll={() => onSelectCategoryFeed('Indian Business')}
        />
        <SectionArticleList
          title="Official Company Announcements"
          items={officialAnnouncements}
          emptyLabel={isLoading ? 'Retrieving official newsrooms & SEC EDGAR…' : 'No official releases currently cached.'}
          onViewAll={() => onSelectCategoryFeed('Official Releases')}
        />

        {/* Trending Topics Local Summary */}
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-blue-500" aria-hidden="true" />
              <span>Trending Topics (Local Analysis)</span>
            </h3>
            <button
              type="button"
              onClick={() => onOpenSection('trends')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              <span>Full Analysis</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
          {trends.length === 0 ? (
            <div className="py-8 text-xs text-slate-500 dark:text-slate-400 text-center">
              Trend frequency populates as headlines are retrieved.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {trends.slice(0, 5).map((t) => (
                <li key={`${t.kind}-${t.term}`} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onSearchQuery(t.term)}
                    className="font-medium text-slate-800 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 text-left truncate"
                  >
                    {t.term}
                  </button>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                    {t.currentCount} mentions · {t.kind}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>

      {/* Personalization Strip: Recently Viewed Companies, Saved Searches, Bookmarked Articles */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <span>Recently Viewed Companies</span>
            </h3>
          </div>
          {recentCompanies.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
              Search any company and open its intelligence profile to track it here.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2 pt-3">
              {recentCompanies.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onOpenCompanyProfile(c)}
                  className="px-2.5 py-1 text-xs rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-blue-600 hover:text-white transition-colors"
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Search className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <span>Saved Searches</span>
            </h3>
            <button
              type="button"
              onClick={() => onOpenSection('watchlists')}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              Manage
            </button>
          </div>
          {savedSearches.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
              Save any query from the search bar for one-click retrieval.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 pt-1">
              {savedSearches.slice(0, 4).map((s) => (
                <li key={s.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onRunSavedSearch(s)}
                    className="font-medium text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 truncate text-left"
                  >
                    {s.query}
                  </button>
                  <span className="font-mono tabular-nums text-slate-400 shrink-0">
                    {s.filters.timeRange}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Bookmark className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <span>Bookmarked Articles</span>
            </h3>
            <button
              type="button"
              onClick={() => onOpenSection('watchlists')}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              View all ({bookmarks.length})
            </button>
          </div>
          {bookmarks.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
              Bookmark articles in the feed to preserve them locally in your browser.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 pt-1">
              {bookmarks.slice(0, 4).map((b) => (
                <li key={b.id} className="py-2 text-xs">
                  <a
                    href={b.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 line-clamp-1 block"
                  >
                    {b.title}
                  </a>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{b.publisher}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
};
