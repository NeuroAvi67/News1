import React from 'react';
import { RotateCcw } from 'lucide-react';
import type { SearchFilters } from '../types/intelligence';
import { isFiltersActive } from '../engine/filtering';

interface FilterPanelProps {
  filters: SearchFilters;
  facets: {
    countries: string[];
    publishers: string[];
    languages: string[];
    industries: string[];
    categories: string[];
    companies: string[];
  };
  onChange: (next: SearchFilters) => void;
  onReset: () => void;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({ filters, facets, onChange, onReset }) => {
  const active = isFiltersActive(filters);

  const update = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <section
      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-4"
      aria-label="Search Filters"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Advanced Filters</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Combine timeframe, region, publisher, industry, and verification filters simultaneously.
          </p>
        </div>
        {active && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Filters</span>
          </button>
        )}
      </div>

      {/* Timeframe segmented selector */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: 'All Time' },
            { id: '1h', label: 'Last Hour' },
            { id: '24h', label: 'Last 24 Hours' },
            { id: '7d', label: 'Last 7 Days' },
            { id: '30d', label: 'Last 30 Days' },
            { id: 'custom', label: 'Custom Range' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => update('timeRange', item.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              filters.timeRange === item.id
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filters.timeRange === 'custom' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <label className="block text-xs">
            <span className="text-slate-600 dark:text-slate-400 block mb-1">Start Date</span>
            <input
              type="date"
              value={filters.customStartDate}
              onChange={(e) => update('customStartDate', e.target.value)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090E1A] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-mono"
            />
          </label>
          <label className="block text-xs">
            <span className="text-slate-600 dark:text-slate-400 block mb-1">End Date</span>
            <input
              type="date"
              value={filters.customEndDate}
              onChange={(e) => update('customEndDate', e.target.value)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090E1A] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-mono"
            />
          </label>
        </div>
      )}

      {/* Multi-facet dropdowns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="block text-xs">
          <span className="text-slate-600 dark:text-slate-400 block mb-1">Category</span>
          <select
            value={filters.category}
            onChange={(e) => update('category', e.target.value)}
            className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090E1A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Categories</option>
            {facets.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs">
          <span className="text-slate-600 dark:text-slate-400 block mb-1">Publisher</span>
          <select
            value={filters.publisher}
            onChange={(e) => update('publisher', e.target.value)}
            className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090E1A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Publishers</option>
            {facets.publishers.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs">
          <span className="text-slate-600 dark:text-slate-400 block mb-1">Country / Region</span>
          <select
            value={filters.country}
            onChange={(e) => update('country', e.target.value)}
            className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090E1A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Countries</option>
            {facets.countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs">
          <span className="text-slate-600 dark:text-slate-400 block mb-1">Industry</span>
          <select
            value={filters.industry}
            onChange={(e) => update('industry', e.target.value)}
            className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090E1A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Industries</option>
            {facets.industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs">
          <span className="text-slate-600 dark:text-slate-400 block mb-1">Language</span>
          <select
            value={filters.language}
            onChange={(e) => update('language', e.target.value)}
            className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090E1A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Languages</option>
            {facets.languages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs">
          <span className="text-slate-600 dark:text-slate-400 block mb-1">Company Mention</span>
          <select
            value={filters.company}
            onChange={(e) => update('company', e.target.value)}
            className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090E1A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">Any Company</option>
            {facets.companies.map((comp) => (
              <option key={comp} value={comp}>
                {comp}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs">
          <span className="text-slate-600 dark:text-slate-400 block mb-1">Verification Class</span>
          <select
            value={filters.verificationClass}
            onChange={(e) => update('verificationClass', e.target.value)}
            className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090E1A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Classifications</option>
            <option value="official_announcement">Confirmed Official Announcement</option>
            <option value="reported_development">Reported Development</option>
            <option value="analysis_opinion">Analysis & Opinion</option>
            <option value="unverified_claim">Unverified Claim</option>
          </select>
        </label>

        <div className="flex items-end pb-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.officialOnly}
              onChange={(e) => update('officialOnly', e.target.checked)}
              className="rounded border-slate-400 text-blue-600 focus:ring-blue-500"
            />
            <span>Official & SEC sources only</span>
          </label>
        </div>
      </div>
    </section>
  );
};
