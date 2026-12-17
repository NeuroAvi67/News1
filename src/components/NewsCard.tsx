import React, { useState } from 'react';
import {
  Bookmark,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Share2,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Newspaper,
} from 'lucide-react';
import type { EventCluster, NewsArticle, VerificationClass } from '../types/intelligence';

interface NewsCardProps {
  article: NewsArticle;
  cluster?: EventCluster;
  isBookmarked: boolean;
  onToggleBookmark: (article: NewsArticle) => void;
  onOpenCompany?: (companyName: string) => void;
  onFilterByPublisher?: (publisher: string) => void;
}

const VERIFICATION_META: Record<
  VerificationClass,
  { label: string; colorClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  official_announcement: {
    label: 'Confirmed Official Announcement',
    colorClass: 'text-emerald-600 dark:text-emerald-400',
    Icon: ShieldCheck,
  },
  reported_development: {
    label: 'Reported Development',
    colorClass: 'text-sky-600 dark:text-sky-400',
    Icon: Newspaper,
  },
  analysis_opinion: {
    label: 'Analysis & Opinion',
    colorClass: 'text-amber-600 dark:text-amber-400',
    Icon: FileText,
  },
  unverified_claim: {
    label: 'Unverified Claim',
    colorClass: 'text-rose-600 dark:text-rose-400',
    Icon: AlertTriangle,
  },
};

const SOURCE_TYPE_LABELS: Record<NewsArticle['sourceType'], string> = {
  gdelt: 'GDELT DOC 2.0',
  rss: 'RSS Feed',
  atom: 'Atom Feed',
  official_newsroom: 'Official Newsroom',
  regulatory_sec: 'SEC EDGAR Filing',
  tech_community: 'Tech Community',
  scientific_literature: 'Scientific Literature',
  aerospace_feed: 'Aerospace Index',
  wikinews: 'Wikinews',
};

function formatDateTime(iso: string, hasExactTime: boolean): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const datePart = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  if (!hasExactTime) return datePart;
  const timePart = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `${datePart}, ${timePart}`;
}

function formatRetrievedTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

export const NewsCard: React.FC<NewsCardProps> = ({
  article,
  cluster,
  isBookmarked,
  onToggleBookmark,
  onOpenCompany,
  onFilterByPublisher,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showTransparency, setShowTransparency] = useState(false);
  const [showCluster, setShowCluster] = useState(false);

  const verMeta = VERIFICATION_META[article.verificationClass];
  const VerIcon = verMeta.Icon;
  const relatedCount = cluster?.relatedArticles.length ?? 0;

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: article.title, url: article.url });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(article.url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      // User dismissed share sheet or clipboard restricted
    }
  };

  const detectedCompany = article.companies[0];

  return (
    <article
      className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D1322] p-4 transition-colors duration-150 hover:border-slate-300 dark:hover:border-slate-700 overflow-hidden"
      data-testid="news-card"
    >
      <div className="flex flex-col sm:flex-row gap-4 items-start">
        <div className="flex-1 min-w-0">
          {/* Quiet 1-line text attribution kicker (Zero-pill discipline) */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            {onFilterByPublisher ? (
              <button
                type="button"
                onClick={() => onFilterByPublisher(article.publisher)}
                className="font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {article.publisher}
              </button>
            ) : (
              <span className="font-semibold text-slate-700 dark:text-slate-200">{article.publisher}</span>
            )}
            <span aria-hidden="true">·</span>
            <span>{article.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatDateTime(article.publishedAt, article.hasExactTime)}</span>
            <span aria-hidden="true">·</span>
            <span className={article.isOfficialSource ? 'text-emerald-600 dark:text-emerald-400 font-medium' : ''}>
              {article.isOfficialSource ? 'Official Source' : 'Independent Reporting'}
            </span>
          </div>

          {/* Primary Headline */}
          <h3 className="text-base font-semibold leading-snug text-slate-900 dark:text-slate-50">
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors inline-flex items-baseline gap-1.5"
            >
              <span>{article.title}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-60 inline" aria-hidden="true" />
            </a>
          </h3>

          {/* Short permitted summary */}
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">
            {article.summary}
          </p>

          {/* Clean unboxed verification & tags metadata row */}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
            <span className={`inline-flex items-center gap-1 font-medium ${verMeta.colorClass}`}>
              <VerIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{verMeta.label}</span>
            </span>

            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>

            <span className="text-slate-500 dark:text-slate-400">
              {SOURCE_TYPE_LABELS[article.sourceType]}
            </span>

            {article.tags.length > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>
                <span className="text-slate-500 dark:text-slate-400 truncate max-w-xs">
                  {article.tags.slice(0, 3).join(' · ')}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Optional thumbnail (lazy loaded, hidden safely on error) */}
        {article.imageUrl && !imgFailed && (
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 w-full sm:w-32 h-24 rounded-md overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900"
            tabIndex={-1}
          >
            <img
              src={article.imageUrl}
              alt={article.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          </a>
        )}
      </div>

      {/* Action toolbar */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowTransparency((v) => !v)}
            aria-expanded={showTransparency}
            className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap"
          >
            <span>Source Details</span>
            {showTransparency ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {relatedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowCluster((v) => !v)}
              aria-expanded={showCluster}
              className="inline-flex items-center gap-1 font-medium text-blue-600 dark:text-blue-400 hover:text-blue-500 transition-colors whitespace-nowrap"
            >
              <span>Compare {relatedCount + 1} Reports</span>
              {showCluster ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}

          {detectedCompany && onOpenCompany && (
            <button
              type="button"
              onClick={() => onOpenCompany(detectedCompany)}
              className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap"
            >
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Profile: {detectedCompany}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onToggleBookmark(article)}
            aria-label={isBookmarked ? `Remove bookmark for ${article.title}` : `Bookmark ${article.title}`}
            className={`inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
              isBookmarked
                ? 'text-blue-600 dark:text-blue-400 font-medium'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
            <span>{isBookmarked ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label={`Copy link for ${article.title}`}
            className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Share</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Source Transparency Drawer */}
      {showTransparency && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs bg-slate-50 dark:bg-[#090E1A] p-3 rounded-md">
          <div>
            <div className="text-slate-500 dark:text-slate-400">Original Publisher</div>
            <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">{article.publisher}</div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Publication Timestamp</div>
            <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {formatDateTime(article.publishedAt, article.hasExactTime)}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Retrieval Timestamp</div>
            <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {formatRetrievedTime(article.retrievedAt)} ({article.providerName})
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Source URL</div>
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-blue-600 dark:text-blue-400 hover:underline block truncate mt-0.5"
            >
              {article.publisherDomain}
            </a>
          </div>
        </div>
      )}

      {/* Multi-publisher Event Comparison Drawer */}
      {showCluster && cluster && cluster.relatedArticles.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2 bg-slate-50 dark:bg-[#090E1A] p-3 rounded-md">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              Coverage Comparison ({cluster.publisherCount} publishers · {cluster.officialCount} official ·{' '}
              {cluster.independentCount} independent)
            </span>
          </div>
          <ul className="space-y-1.5">
            {cluster.relatedArticles.map((rel) => (
              <li
                key={rel.id}
                className="flex flex-wrap items-baseline justify-between gap-2 text-xs py-1 border-b border-slate-200/60 dark:border-slate-800/60 last:border-b-0"
              >
                <a
                  href={rel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 font-medium flex-1 min-w-[200px]"
                >
                  {rel.title}
                </a>
                <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums shrink-0">
                  {rel.publisher} · {formatDateTime(rel.publishedAt, rel.hasExactTime)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
};
