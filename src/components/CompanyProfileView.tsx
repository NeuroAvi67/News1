import React, { useState } from 'react';
import {
  Bookmark,
  Building2,
  Calendar,
  ExternalLink,
  FileText,
  Globe,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { CompanyProfileData, NewsArticle } from '../types/intelligence';
import { NewsCard } from './NewsCard';

interface CompanyProfileViewProps {
  profile: CompanyProfileData | null;
  isLoading: boolean;
  error: string | null;
  savedCompanies: string[];
  recentCompanies: string[];
  bookmarkIds: Set<string>;
  onSearchCompany: (name: string) => void;
  onToggleSaveCompany: (name: string) => void;
  onToggleBookmark: (article: NewsArticle) => void;
}

export const CompanyProfileView: React.FC<CompanyProfileViewProps> = ({
  profile,
  isLoading,
  error,
  savedCompanies,
  recentCompanies,
  bookmarkIds,
  onSearchCompany,
  onToggleSaveCompany,
  onToggleBookmark,
}) => {
  const [companyInput, setCompanyInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (companyInput.trim()) {
      onSearchCompany(companyInput.trim());
    }
  };

  const isSaved = profile ? savedCompanies.some((c) => c.toLowerCase() === profile.canonicalName.toLowerCase()) : false;

  return (
    <div className="space-y-6">
      {/* Company Lookup Header */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>Company Intelligence Research</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Dynamically assembled from Wikipedia, Wikidata, SEC EDGAR filings, official newsrooms, and independent reporting.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full md:w-96">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={companyInput}
              onChange={(e) => setCompanyInput(e.target.value)}
              placeholder="Enter any company (e.g. NVIDIA, Reliance Industries)..."
              aria-label="Research any company"
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
          >
            Research
          </button>
        </form>
      </section>

      {/* Recent or Starter Companies Bar */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400">Quick research:</span>
        {Array.from(
          new Set([...recentCompanies, 'NVIDIA', 'OpenAI', 'Google', 'Tesla', 'Reliance Industries', 'AMD'])
        )
          .slice(0, 8)
          .map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => onSearchCompany(name)}
              className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              {name}
            </button>
          ))}
      </div>

      {isLoading && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-8 text-center space-y-2" aria-busy="true">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Retrieving multi-source company intelligence…
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Querying Wikipedia, Wikidata structured registry, SEC EDGAR submissions, and live news feeds.
          </p>
        </div>
      )}

      {!isLoading && error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {!isLoading && !profile && !error && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-10 text-center space-y-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Select or search any company to generate its intelligence dossier
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
            Profiles are built dynamically from live public sources with zero fabricated figures or static company lists.
          </p>
        </div>
      )}

      {!isLoading && profile && (
        <div className="space-y-6" data-testid="company-profile-content">
          {/* Identity Banner */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {profile.ticker && (
                    <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                      {profile.exchange ? `${profile.exchange}: ${profile.ticker}` : profile.ticker}
                    </span>
                  )}
                  {profile.cik && (
                    <>
                      {profile.ticker && <span aria-hidden="true">·</span>}
                      <span className="font-mono tabular-nums">SEC CIK {profile.cik}</span>
                    </>
                  )}
                  {profile.wikidataId && (
                    <>
                      {(profile.ticker || profile.cik) && <span aria-hidden="true">·</span>}
                      <span className="font-mono">{profile.wikidataId}</span>
                    </>
                  )}
                </div>

                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{profile.canonicalName}</h2>
                {profile.industries.length > 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {profile.industries.join(' · ')}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleSaveCompany(profile.canonicalName)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                    isSaved
                      ? 'border-blue-500 bg-blue-600/12 text-blue-600 dark:text-blue-400'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
                  <span>{isSaved ? 'Saved Company' : 'Save Company'}</span>
                </button>

                {profile.officialWebsite && (
                  <a
                    href={profile.officialWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Official Site</span>
                    <ExternalLink className="w-3 h-3 opacity-60" aria-hidden="true" />
                  </a>
                )}

                {profile.wikipediaUrl && (
                  <a
                    href={profile.wikipediaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <span>Wikipedia</span>
                    <ExternalLink className="w-3 h-3 opacity-60" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            {/* Key Verified Facts Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Headquarters</div>
                <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {profile.headquarters || 'Not listed in Wikidata'}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Founded</div>
                <div className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {profile.founded || 'Not listed in Wikidata'}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Retrieved Sources</div>
                <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {profile.sourceNotes.length > 0 ? profile.sourceNotes.join(', ') : 'Public index'}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Profile Retrieved</div>
                <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                  {new Date(profile.retrievedAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          </section>

          {/* 1. Company Overview */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-2">
              01. Company Overview
            </h3>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 max-w-4xl">
              {profile.overview}
            </p>
          </section>

          {/* 2. Latest News vs 3. Official Announcements (Explicitly Separated) */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  02. Latest News (Third-Party Reporting)
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {profile.latestNews.length} articles
                </span>
              </div>
              {profile.latestNews.length === 0 ? (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-6 text-xs text-slate-500 dark:text-slate-400">
                  No recent independent third-party articles were retrieved for this query.
                </div>
              ) : (
                <div className="space-y-3">
                  {profile.latestNews.slice(0, 5).map((art) => (
                    <NewsCard
                      key={art.id}
                      article={art}
                      isBookmarked={bookmarkIds.has(art.id)}
                      onToggleBookmark={onToggleBookmark}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>03. Official Announcements & Filings</span>
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {profile.officialAnnouncements.length} verified items
                </span>
              </div>
              {profile.officialAnnouncements.length === 0 ? (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-6 text-xs text-slate-500 dark:text-slate-400">
                  No verified official newsroom releases or SEC EDGAR filings were retrieved for this company.
                </div>
              ) : (
                <div className="space-y-3">
                  {profile.officialAnnouncements.slice(0, 5).map((art) => (
                    <NewsCard
                      key={art.id}
                      article={art}
                      isBookmarked={bookmarkIds.has(art.id)}
                      onToggleBookmark={onToggleBookmark}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* 4. Products & Services + 5. Leadership + 7. Competitors */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2.5">
                04. Products and Services
              </h3>
              {profile.productsAndServices.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No structured product entries returned by Wikidata for this entity. Refer to official announcements above.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {profile.productsAndServices.map((p) => (
                    <li key={p} className="py-1 border-b border-slate-100 dark:border-slate-800/70 last:border-b-0">
                      {p}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2.5 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-slate-400" aria-hidden="true" />
                <span>05. Leadership & Founders</span>
              </h3>
              {profile.leadership.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No executive or founder records returned by Wikidata.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {profile.leadership.map((leader, idx) => (
                    <li
                      key={`${leader.name}-${leader.role}-${idx}`}
                      className="py-1 border-b border-slate-100 dark:border-slate-800/70 last:border-b-0"
                    >
                      <div className="font-medium text-slate-900 dark:text-slate-100">{leader.name}</div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {leader.role} · Source: {leader.source}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2.5">
                07. Sector Peers & Competitors
              </h3>
              {profile.competitors.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No sector peer entities discovered for this company.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {profile.competitors.map((comp) => (
                    <li
                      key={comp}
                      className="py-1 border-b border-slate-100 dark:border-slate-800/70 last:border-b-0 flex items-center justify-between gap-2"
                    >
                      <span className="text-slate-800 dark:text-slate-200 truncate">{comp}</span>
                      <button
                        type="button"
                        onClick={() => onSearchCompany(comp)}
                        className="text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                      >
                        Inspect
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* 6. Financial Developments (SEC EDGAR Filings Table + Financial Reporting) */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-500" aria-hidden="true" />
                <span>06. Financial Developments & Regulatory Filings</span>
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Verified regulatory submissions only — no estimated financial figures.
              </span>
            </div>

            {profile.officialFilings.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-3 font-medium">Form</th>
                      <th className="py-2 pr-3 font-medium">Filing Date</th>
                      <th className="py-2 pr-3 font-medium">Description</th>
                      <th className="py-2 text-right font-medium">SEC EDGAR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {profile.officialFilings.slice(0, 8).map((f) => (
                      <tr key={f.accessionNumber} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2 pr-3 font-mono font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {f.form}
                        </td>
                        <td className="py-2 pr-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {f.filingDate}
                        </td>
                        <td className="py-2 pr-3 text-slate-800 dark:text-slate-200">{f.description}</td>
                        <td className="py-2 text-right whitespace-nowrap">
                          <a
                            href={f.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            <span>View Filing</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No U.S. SEC EDGAR CIK filings matched this entity (private, non-U.S., or non-SEC registered).
              </p>
            )}

            {profile.financialNews.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Related Financial Reporting
                </h4>
                <ul className="space-y-1.5 text-xs">
                  {profile.financialNews.slice(0, 5).map((art) => (
                    <li key={art.id} className="flex flex-wrap items-baseline justify-between gap-2">
                      <a
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400"
                      >
                        {art.title}
                      </a>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {art.publisher} · {art.publishedAt.slice(0, 10)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* 8. Industry Developments & 9. Technology & Innovation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                08. Industry Developments
              </h3>
              {profile.industryNews.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No sector-specific developments retrieved in current session.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                  {profile.industryNews.slice(0, 5).map((art) => (
                    <li key={art.id} className="py-2">
                      <a
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 block"
                      >
                        {art.title}
                      </a>
                      <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {art.publisher} · {art.publishedAt.slice(0, 10)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                09. Technology and Innovation
              </h3>
              {profile.technologyAndResearch.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No OpenAlex research or technical announcements retrieved for this query.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                  {profile.technologyAndResearch.slice(0, 5).map((art) => (
                    <li key={art.id} className="py-2">
                      <a
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 block"
                      >
                        {art.title}
                      </a>
                      <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {art.publisher} · {art.publishedAt.slice(0, 10)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* 10. Historical Timeline */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <span>10. Historical Timeline</span>
            </h3>
            {profile.timeline.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No dated timeline events retrieved.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                {profile.timeline.map((ev, idx) => (
                  <li key={`${ev.date}-${idx}`} className="py-2.5 flex flex-col sm:flex-row sm:items-baseline gap-2">
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 w-28 shrink-0">
                      {ev.date}
                    </span>
                    <div className="flex-1 min-w-0">
                      {ev.url ? (
                        <a
                          href={ev.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400"
                        >
                          {ev.title}
                        </a>
                      ) : (
                        <span className="font-medium text-slate-800 dark:text-slate-200">{ev.title}</span>
                      )}
                      <span className="ml-2 text-slate-500 dark:text-slate-400">
                        · {ev.sourceLabel}
                        {ev.isOfficial ? ' (Official)' : ''}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
