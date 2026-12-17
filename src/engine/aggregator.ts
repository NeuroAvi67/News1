import type {
  EventCluster,
  NewsArticle,
  SourceType,
  TrendItem,
  VerificationClass,
} from '../types/intelligence';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'over', 'after', 'about',
  'amid', 'says', 'said', 'will', 'have', 'has', 'been', 'were', 'are', 'was', 'more',
  'new', 'how', 'why', 'what', 'when', 'where', 'who', 'its', 'their', 'they', 'them',
  'than', 'then', 'could', 'would', 'should', 'under', 'first', 'year', 'years', 'week',
  'month', 'today', 'report', 'reports', 'news', 'global', 'market', 'markets', 'company',
  'companies', 'stock', 'shares', 'billion', 'million', 'percent', 'watch', 'live', 'update',
  'updates', 'makes', 'takes', 'plans', 'shows', 'finds', 'using', 'based', 'next', 'high',
]);

const KNOWN_TECH_KEYWORDS = [
  'Artificial Intelligence', 'AI', 'Quantum Computing', 'Semiconductors', 'Chips', 'GPU',
  'Electric Vehicles', 'EV', 'Cloud Computing', 'Robotics', 'Autonomous', '5G', '6G',
  'Cybersecurity', 'Blockchain', 'Biotech', 'Genomics', 'Battery', 'Solar', 'Nuclear',
  'Satellite', 'LLM', 'Machine Learning', 'Open Source', 'Photonic', 'RISC-V',
];

const KNOWN_INDUSTRY_KEYWORDS = [
  'Semiconductor', 'Automotive', 'Fintech', 'Aerospace', 'Healthcare', 'Energy',
  'Telecom', 'Banking', 'Manufacturing', 'E-Commerce', 'Defense', 'Pharmaceuticals',
  'Software', 'Cloud Infrastructure', 'Venture Capital', 'Retail',
];

/**
 * Normalizes a URL for duplicate detection by stripping tracking parameters and trailing slashes.
 */
export function normalizeUrlForDedup(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'fbclid', 'gclid', 'ocid'];
    for (const p of trackingParams) {
      u.searchParams.delete(p);
    }
    u.hash = '';
    return `${u.hostname.replace(/^www\./, '').toLowerCase()}${u.pathname.replace(/\/+$/, '')}${u.search}`;
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

function tokenizeTitle(title: string): Set<string> {
  const words = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  return new Set(words);
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Classifies an article into one of the four transparency categories:
 * - Confirmed official announcement
 * - Reported development
 * - Analysis and opinion
 * - Unverified claim
 */
export function classifyVerification(
  title: string,
  summary: string,
  isOfficialSource: boolean,
  sourceType: SourceType
): VerificationClass {
  if (isOfficialSource || sourceType === 'official_newsroom' || sourceType === 'regulatory_sec') {
    return 'official_announcement';
  }
  const text = `${title} ${summary}`.toLowerCase();
  if (/\b(rumor|rumour|unconfirmed|alleged|allegedly|unverified|speculation|leaked|reportedly claims)\b/.test(text)) {
    return 'unverified_claim';
  }
  if (/\b(opinion|editorial|analysis|commentary|column|why\s|perspective|outlook|deep dive|review)\b/.test(text)) {
    return 'analysis_opinion';
  }
  return 'reported_development';
}

const COMPANY_ENTITY_PATTERNS: Array<{ canonical: string; regex: RegExp }> = [
  { canonical: 'NVIDIA', regex: /\bNVIDIA\b/i },
  { canonical: 'OpenAI', regex: /\bOpenAI\b/i },
  { canonical: 'Google', regex: /\b(Google|Alphabet)\b/i },
  { canonical: 'Microsoft', regex: /\bMicrosoft\b/i },
  { canonical: 'Apple', regex: /\bApple\b/ },
  { canonical: 'Tesla', regex: /\bTesla\b/i },
  { canonical: 'Amazon', regex: /\bAmazon\b/ },
  { canonical: 'Meta', regex: /\bMeta\b/ },
  { canonical: 'AMD', regex: /\bAMD\b/ },
  { canonical: 'Intel', regex: /\bIntel\b/ },
  { canonical: 'Reliance Industries', regex: /\bReliance(?:\s+Industries)?\b/i },
  { canonical: 'TSMC', regex: /\bTSMC\b/ },
  { canonical: 'SpaceX', regex: /\bSpaceX\b/i },
  { canonical: 'Anthropic', regex: /\bAnthropic\b/i },
  { canonical: 'Micron', regex: /\bMicron\b/ },
  { canonical: 'TikTok', regex: /\bTikTok\b/i },
  { canonical: 'ByteDance', regex: /\bByteDance\b/i },
  { canonical: 'Infosys', regex: /\bInfosys\b/i },
  { canonical: 'Tata', regex: /\bTata\b/ },
  { canonical: 'NASA', regex: /\bNASA\b/ },
  { canonical: 'Broadcom', regex: /\bBroadcom\b/i },
  { canonical: 'Qualcomm', regex: /\bQualcomm\b/i },
  { canonical: 'Samsung', regex: /\bSamsung\b/i },
];

/**
 * Extracts entity mentions (capitalized multi-word phrases, companies, and tech/industry terms) locally from text.
 */
export function enrichArticleEntities(article: NewsArticle): NewsArticle {
  const text = `${article.title} ${article.summary}`;
  const foundCompanies = new Set<string>(article.companies);
  const foundTags = new Set<string>(article.tags);

  for (const pat of COMPANY_ENTITY_PATTERNS) {
    if (pat.regex.test(text)) {
      foundCompanies.add(pat.canonical);
    }
  }

  // Also capture multi-word corporate names ending in corporate suffixes
  const corpRegex = /\b([A-Z][a-zA-Z0-9&]{1,}(?:\s+[A-Z][a-zA-Z0-9&]{1,}){0,2}\s+(?:Inc|Corp|Corporation|Industries|Motors|Technologies|Labs|Systems))\b/g;
  let cm: RegExpExecArray | null;
  while ((cm = corpRegex.exec(article.title)) !== null) {
    foundCompanies.add(cm[1].trim());
  }

  // Detect capitalized proper nouns / organizations (2+ letters, excluding start-of-sentence noise)
  const capRegex = /\b([A-Z][a-zA-Z0-9&]{1,}(?:\s+[A-Z][a-zA-Z0-9&]{1,}){0,2})\b/g;
  let m: RegExpExecArray | null;
  while ((m = capRegex.exec(article.title)) !== null) {
    const candidate = m[1].trim();
    if (candidate.length >= 2 && !STOP_WORDS.has(candidate.toLowerCase())) {
      if (/^(The|In|On|At|For|By|To|Of|New|How|Why|What|With|From|After|Amid|Over|As|An|Is|Are)$/.test(candidate)) {
        continue;
      }
      if (candidate.length >= 3 && foundTags.size < 6) {
        foundTags.add(candidate);
      }
    }
  }

  for (const kw of KNOWN_TECH_KEYWORDS) {
    const regex = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (regex.test(text)) {
      foundTags.add(kw);
    }
  }

  let detectedIndustry = article.industry;
  if (!detectedIndustry || detectedIndustry === 'General') {
    for (const ind of KNOWN_INDUSTRY_KEYWORDS) {
      if (new RegExp(`\\b${ind}\\b`, 'i').test(text)) {
        detectedIndustry = ind;
        break;
      }
    }
  }

  return {
    ...article,
    industry: detectedIndustry || 'General',
    companies: Array.from(foundCompanies).slice(0, 5),
    tags: Array.from(foundTags).slice(0, 6),
  };
}

/**
 * Deduplicates exact/near-identical articles from multiple providers while preserving the
 * highest-authority (official first, then richer summary/image) version.
 */
export function deduplicateArticles(articles: NewsArticle[]): NewsArticle[] {
  const byUrl = new Map<string, NewsArticle>();

  for (const raw of articles) {
    const article = enrichArticleEntities(raw);
    const normUrl = normalizeUrlForDedup(article.url);
    const existing = byUrl.get(normUrl);
    if (!existing) {
      byUrl.set(normUrl, article);
    } else {
      // Prefer official source or longer summary
      const preferNew =
        (article.isOfficialSource && !existing.isOfficialSource) ||
        (article.isOfficialSource === existing.isOfficialSource && article.summary.length > existing.summary.length);
      if (preferNew) {
        byUrl.set(normUrl, article);
      }
    }
  }

  // Also collapse identical normalized titles from the same publisher
  const byPublisherTitle = new Map<string, NewsArticle>();
  for (const item of byUrl.values()) {
    const key = `${item.publisher.toLowerCase()}::${item.title.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    if (!byPublisherTitle.has(key)) {
      byPublisherTitle.set(key, item);
    }
  }

  return Array.from(byPublisherTitle.values());
}

/**
 * Groups multiple reports from different publishers covering the same underlying event
 * so users can compare coverage and official vs independent reporting.
 */
export function clusterEvents(articles: NewsArticle[]): EventCluster[] {
  const clusters: Array<{
    lead: NewsArticle;
    leadTokens: Set<string>;
    leadTime: number;
    items: NewsArticle[];
  }> = [];

  for (const article of articles) {
    const tokens = tokenizeTitle(article.title);
    const time = new Date(article.publishedAt).getTime() || 0;
    let matchedCluster: (typeof clusters)[number] | null = null;

    for (const cluster of clusters) {
      // Only cluster reports within 72 hours of each other
      if (Math.abs(time - cluster.leadTime) > 72 * 3600 * 1000) continue;
      const sim = jaccardSimilarity(tokens, cluster.leadTokens);
      if (sim >= 0.45) {
        matchedCluster = cluster;
        break;
      }
    }

    if (matchedCluster) {
      matchedCluster.items.push(article);
      // Promote official announcement or earlier lead if appropriate
      if (article.isOfficialSource && !matchedCluster.lead.isOfficialSource) {
        matchedCluster.lead = article;
      }
    } else {
      clusters.push({
        lead: article,
        leadTokens: tokens,
        leadTime: time,
        items: [article],
      });
    }
  }

  return clusters.map((c) => {
    const publishers = new Set(c.items.map((i) => i.publisher));
    const officialCount = c.items.filter((i) => i.isOfficialSource).length;
    const relatedArticles = c.items.filter((i) => i.id !== c.lead.id);
    return {
      clusterId: `cluster-${c.lead.id}`,
      leadArticle: c.lead,
      relatedArticles,
      publisherCount: publishers.size,
      officialCount,
      independentCount: c.items.length - officialCount,
    };
  });
}

/**
 * Analyzes retrieved headlines locally to identify frequently appearing companies,
 * technologies, industries, people, and topics across two time windows.
 */
export function analyzeTrends(
  articles: NewsArticle[],
  windowHours = 24,
  nowMs = Date.now()
): TrendItem[] {
  const cutoffCurrent = nowMs - windowHours * 3600 * 1000;
  const cutoffPrevious = nowMs - 2 * windowHours * 3600 * 1000;

  const counts = new Map<
    string,
    {
      term: string;
      kind: TrendItem['kind'];
      current: number;
      previous: number;
      publishers: Set<string>;
    }
  >();

  const recordTerm = (
    rawTerm: string,
    kind: TrendItem['kind'],
    bucket: 'current' | 'previous',
    publisher: string
  ) => {
    const term = rawTerm.trim();
    if (term.length < 2 || STOP_WORDS.has(term.toLowerCase())) return;
    const key = term.toLowerCase();
    let entry = counts.get(key);
    if (!entry) {
      entry = { term, kind, current: 0, previous: 0, publishers: new Set() };
      counts.set(key, entry);
    }
    if (bucket === 'current') entry.current++;
    else entry.previous++;
    entry.publishers.add(publisher);
  };

  for (const article of articles) {
    const t = new Date(article.publishedAt).getTime();
    if (Number.isNaN(t) || t < cutoffPrevious) continue;
    const bucket: 'current' | 'previous' = t >= cutoffCurrent ? 'current' : 'previous';

    for (const c of article.companies) {
      recordTerm(c, 'company', bucket, article.publisher);
    }

    const titleText = `${article.title} ${article.summary}`;
    for (const kw of KNOWN_TECH_KEYWORDS) {
      if (new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(titleText)) {
        recordTerm(kw, 'technology', bucket, article.publisher);
      }
    }

    if (article.industry && article.industry !== 'General') {
      recordTerm(article.industry, 'industry', bucket, article.publisher);
    }

    for (const tag of article.tags) {
      const kind: TrendItem['kind'] = KNOWN_TECH_KEYWORDS.some((k) => k.toLowerCase() === tag.toLowerCase())
        ? 'technology'
        : KNOWN_INDUSTRY_KEYWORDS.some((k) => k.toLowerCase() === tag.toLowerCase())
        ? 'industry'
        : /\b(Inc|Corp|AI|Labs|Motors|Industries|Systems|Group|Bank)\b/.test(tag)
        ? 'company'
        : 'topic';
      recordTerm(tag, kind, bucket, article.publisher);
    }
  }

  return Array.from(counts.values())
    .filter((entry) => entry.current + entry.previous >= 2)
    .map((entry) => {
      const delta = entry.current - entry.previous;
      const percentChange =
        entry.previous > 0 ? Math.round((delta / entry.previous) * 100) : entry.current > 0 ? null : 0;
      return {
        term: entry.term,
        kind: entry.kind,
        currentCount: entry.current,
        previousCount: entry.previous,
        delta,
        percentChange,
        samplePublishers: Array.from(entry.publishers).slice(0, 3),
      };
    })
    .sort((a, b) => b.currentCount - a.currentCount || b.delta - a.delta)
    .slice(0, 24);
}
