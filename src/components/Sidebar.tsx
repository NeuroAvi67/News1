import React from 'react';
import {
  Bookmark,
  Building2,
  Compass,
  LayoutDashboard,
  Newspaper,
  Radio,
  TrendingUp,
} from 'lucide-react';

export type NavSection = 'dashboard' | 'feed' | 'company' | 'trends' | 'watchlists' | 'sources';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  bookmarkCount: number;
  watchlistCount: number;
  availableProviderCount: number;
  totalProviderCount: number;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'feed', label: 'News Feed', Icon: Newspaper },
  { id: 'company', label: 'Company Profile', Icon: Building2 },
  { id: 'trends', label: 'Trend Discovery', Icon: TrendingUp },
  { id: 'watchlists', label: 'Watchlists', Icon: Bookmark },
  { id: 'sources', label: 'Sources', Icon: Radio },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  bookmarkCount,
  watchlistCount,
  availableProviderCount,
  totalProviderCount,
}) => {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0A0F1C] min-h-screen sticky top-0 h-screen"
        aria-label="Primary Navigation"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800/90 flex items-center gap-2.5">
          <Compass className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
          <span className="font-display font-bold text-sm tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            ORBIT INTELLIGENCE
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeSection === id;
            const badge =
              id === 'watchlists' && (bookmarkCount > 0 || watchlistCount > 0)
                ? `${watchlistCount} / ${bookmarkCount}`
                : id === 'sources' && totalProviderCount > 0
                ? `${availableProviderCount}/${totalProviderCount}`
                : null;

            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectSection(id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-600/12 text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </span>
                {badge && (
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800/90 text-xs text-slate-500 dark:text-slate-400 space-y-1">
          <div className="font-medium text-slate-700 dark:text-slate-300">Client-Side Aggregation</div>
          <div>Public feeds, GDELT DOC 2.0, Wikidata & SEC EDGAR. Zero backend.</div>
        </div>
      </aside>

      {/* Mobile Compact Bottom Navigation (<= 15% mobile height) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0A0F1C]/95 backdrop-blur-sm grid grid-cols-6"
        aria-label="Mobile Navigation"
      >
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectSection(id)}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center py-2 px-1 text-[10px] font-medium min-h-[52px] ${
                active
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" aria-hidden="true" />
              <span className="truncate max-w-full">{label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
