import React from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import type { ProviderStatus } from '../types/intelligence';

interface SourcesViewProps {
  providerStatuses: ProviderStatus[];
  lastUpdatedAt: string | null;
  isRefreshing: boolean;
  onManualRefresh: () => void;
}

export const SourcesView: React.FC<SourcesViewProps> = ({
  providerStatuses,
  lastUpdatedAt,
  isRefreshing,
  onManualRefresh,
}) => {
  const available = providerStatuses.filter((p) => p.status === 'available').length;
  const degraded = providerStatuses.filter((p) => p.status === 'degraded').length;
  const unavailable = providerStatuses.filter((p) => p.status === 'unavailable').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Source Transparency & Provider Health
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            All providers execute via Promise.allSettled in the browser. Polling refreshes every 5–15 minutes while respecting rate limits and CORS rules.
          </p>
        </div>

        <button
          type="button"
          onClick={onManualRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{isRefreshing ? 'Polling Sources…' : 'Poll All Sources Now'}</span>
        </button>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Available</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {available}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Cached Fallback</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {degraded}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Unavailable</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1">
            {unavailable}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Last Successful Sync</div>
          <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-2">
            {lastUpdatedAt ? new Date(lastUpdatedAt).toLocaleTimeString() : 'Pending'}
          </div>
        </div>
      </div>

      {/* Provider Table */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="px-4 py-2.5 font-medium">Provider</th>
                <th className="px-4 py-2.5 font-medium">Category</th>
                <th className="px-4 py-2.5 font-medium">Authority</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium text-right">Retrieved</th>
                <th className="px-4 py-2.5 font-medium">Diagnostic / Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {providerStatuses.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-2.5">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{p.name}</div>
                    <div className="font-mono text-[11px] text-slate-400 truncate max-w-[240px]">
                      {p.endpointUrl}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{p.category}</td>
                  <td className="px-4 py-2.5">
                    {p.isOfficial ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Official</span>
                      </span>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400">Independent</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    {p.status === 'available' && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Available</span>
                      </span>
                    )}
                    {p.status === 'degraded' && (
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cached</span>
                      </span>
                    )}
                    {p.status === 'unavailable' && (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Unavailable</span>
                      </span>
                    )}
                    {(p.status === 'idle' || p.status === 'loading') && (
                      <span className="text-slate-500">{p.status === 'loading' ? 'Polling…' : 'Idle'}</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {p.articleCount}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 max-w-xs truncate">
                    {p.lastError || (p.lastUpdatedAt ? `Synced ${new Date(p.lastUpdatedAt).toLocaleTimeString()}` : 'Ready')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verification Taxonomy Reference */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Verification & Attribution Standards
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-300">
          <div>
            <div className="font-semibold text-emerald-600 dark:text-emerald-400">Confirmed Official Announcement</div>
            <p className="mt-0.5">
              Primary releases directly from verified company newsrooms (e.g., NVIDIA Newsroom, Google Blog, NASA) or regulatory submissions from SEC EDGAR.
            </p>
          </div>
          <div>
            <div className="font-semibold text-sky-600 dark:text-sky-400">Reported Development</div>
            <p className="mt-0.5">
              Journalistic reporting from independent news organizations, GDELT DOC 2.0 indexed publishers, and peer-reviewed literature.
            </p>
          </div>
          <div>
            <div className="font-semibold text-amber-600 dark:text-amber-400">Analysis & Opinion</div>
            <p className="mt-0.5">
              Commentary, market outlook, or editorial analysis pieces identified by headline and feed metadata.
            </p>
          </div>
          <div>
            <div className="font-semibold text-rose-600 dark:text-rose-400">Unverified Claim</div>
            <p className="mt-0.5">
              Reports explicitly citing rumors, leaks, or unconfirmed allegations. Never presented as established fact.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
