import React, { useMemo, useState } from 'react';
import { Info, TrendingUp } from 'lucide-react';
import type { NewsArticle, TrendItem } from '../types/intelligence';
import { analyzeTrends } from '../engine/aggregator';
import { HorizontalBarChart } from './SvgCharts';

interface TrendsViewProps {
  articles: NewsArticle[];
  onSearchTerm: (term: string) => void;
}

export const TrendsView: React.FC<TrendsViewProps> = ({ articles, onSearchTerm }) => {
  const [windowHours, setWindowHours] = useState<number>(24);
  const [kindFilter, setKindFilter] = useState<'all' | TrendItem['kind']>('all');

  const trends = useMemo(() => analyzeTrends(articles, windowHours), [articles, windowHours]);

  const filtered = useMemo(
    () => (kindFilter === 'all' ? trends : trends.filter((t) => t.kind === kindFilter)),
    [trends, kindFilter]
  );

  const chartData = useMemo(
    () => filtered.slice(0, 8).map((t) => ({ label: t.term, value: t.currentCount })),
    [filtered]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>Local Trend Discovery</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Analyzes retrieved headlines locally in your browser across {articles.length} cached articles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {([24, 72, 168] as const).map((hrs) => (
            <button
              key={hrs}
              type="button"
              onClick={() => setWindowHours(hrs)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                windowHours === hrs
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {hrs === 24 ? '24h vs Prior 24h' : hrs === 72 ? '3d vs Prior 3d' : '7d vs Prior 7d'}
            </button>
          ))}
        </div>
      </div>

      {/* Methodological Disclaimer */}
      <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1322] px-4 py-3 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong>Coverage Measurement Notice:</strong> Frequency counts measure how often terms appear in currently retrieved headlines. Higher news coverage volume does not indicate that a company, technology, or topic is becoming more successful, valuable, or important.
        </p>
      </div>

      {/* Entity Kind Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: 'All Entities' },
            { id: 'company', label: 'Companies' },
            { id: 'technology', label: 'Technologies' },
            { id: 'industry', label: 'Industries' },
            { id: 'topic', label: 'Topics & People' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setKindFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              kindFilter === tab.id
                ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400 border border-blue-500/40'
                : 'border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Headline Mention Frequency ({filtered.length} terms)
            </h2>
          </div>

          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No recurring entities detected in the selected window yet. Try switching to 7d vs Prior 7d or refreshing sources.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5 font-medium">Term / Entity</th>
                    <th className="px-4 py-2.5 font-medium">Classification</th>
                    <th className="px-4 py-2.5 font-medium text-right">Current Window</th>
                    <th className="px-4 py-2.5 font-medium text-right">Prior Window</th>
                    <th className="px-4 py-2.5 font-medium text-right">Change</th>
                    <th className="px-4 py-2.5 font-medium">Sample Publishers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {filtered.map((item) => (
                    <tr key={`${item.kind}-${item.term}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => onSearchTerm(item.term)}
                          className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 text-left"
                        >
                          {item.term}
                        </button>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 capitalize">{item.kind}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {item.currentCount}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {item.previousCount}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right font-mono tabular-nums ${
                          item.delta > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : item.delta < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {item.delta > 0 ? `+${item.delta}` : item.delta}
                        {item.percentChange !== null ? ` (${item.percentChange > 0 ? '+' : ''}${item.percentChange}%)` : ''}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">
                        {item.samplePublishers.join(', ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <HorizontalBarChart
          title="Top Mentioned Terms"
          subtitle="Retrieved headline count (not a business metric)"
          data={chartData}
          accentColor="#3B82F6"
        />
      </div>
    </div>
  );
};
