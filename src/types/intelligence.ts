export type SourceType =
  | 'gdelt'
  | 'rss'
  | 'atom'
  | 'official_newsroom'
  | 'regulatory_sec'
  | 'tech_community'
  | 'scientific_literature'
  | 'aerospace_feed'
  | 'wikinews';

export type VerificationClass =
  | 'official_announcement'
  | 'reported_development'
  | 'analysis_opinion'
  | 'unverified_claim';

export type ArticleCategory =
  | 'Global'
  | 'Technology'
  | 'Business'
  | 'Indian Business'
  | 'Science'
  | 'Startups'
  | 'Official Releases'
  | 'Regulatory';

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  url: string;
  publisher: string;
  publisherDomain: string;
  publishedAt: string;
  hasExactTime: boolean;
  retrievedAt: string;
  sourceType: SourceType;
  providerId: string;
  providerName: string;
  isOfficialSource: boolean;
  verificationClass: VerificationClass;
  category: ArticleCategory;
  country: string;
  language: string;
  industry: string;
  tags: string[];
  companies: string[];
  imageUrl?: string;
  relevanceScore?: number;
  filingType?: string;
}

export interface EventCluster {
  clusterId: string;
  leadArticle: NewsArticle;
  relatedArticles: NewsArticle[];
  publisherCount: number;
  officialCount: number;
  independentCount: number;
}

export interface ProviderStatus {
  id: string;
  name: string;
  category: ArticleCategory;
  sourceType: SourceType;
  isOfficial: boolean;
  status: 'idle' | 'loading' | 'available' | 'degraded' | 'unavailable';
  lastUpdatedAt: string | null;
  lastError: string | null;
  articleCount: number;
  rateLimitSeconds: number;
  endpointUrl: string;
}

export interface SearchQueryParsed {
  raw: string;
  exactPhrases: string[];
  includeTerms: string[];
  excludeTerms: string[];
}

export interface SearchFilters {
  timeRange: 'all' | '1h' | '24h' | '7d' | '30d' | 'custom';
  customStartDate: string;
  customEndDate: string;
  country: string;
  publisher: string;
  language: string;
  industry: string;
  category: string;
  company: string;
  verificationClass: string;
  officialOnly: boolean;
}

export type SortMode = 'latest' | 'relevance';

export interface Watchlist {
  id: string;
  name: string;
  entities: string[];
  createdAt: string;
}

export interface SavedSearch {
  id: string;
  query: string;
  filters: SearchFilters;
  savedAt: string;
}

export interface CustomFeed {
  id: string;
  name: string;
  url: string;
  category: ArticleCategory;
  country: string;
  isOfficial: boolean;
  addedAt: string;
}

export interface TrendItem {
  term: string;
  kind: 'company' | 'technology' | 'industry' | 'person' | 'topic';
  currentCount: number;
  previousCount: number;
  delta: number;
  percentChange: number | null;
  samplePublishers: string[];
}

export interface CompanyTimelineEvent {
  date: string;
  title: string;
  sourceLabel: string;
  isOfficial: boolean;
  url?: string;
}

export interface CompanyFiling {
  form: string;
  filingDate: string;
  reportDate: string;
  accessionNumber: string;
  primaryDocument: string;
  description: string;
  url: string;
}

export interface CompanyProfileData {
  queryName: string;
  canonicalName: string;
  wikidataId: string | null;
  wikipediaUrl: string | null;
  officialWebsite: string | null;
  overview: string;
  headquarters: string | null;
  founded: string | null;
  ticker: string | null;
  exchange: string | null;
  cik: string | null;
  industries: string[];
  leadership: Array<{ name: string; role: string; source: string }>;
  productsAndServices: string[];
  competitors: string[];
  officialFilings: CompanyFiling[];
  officialAnnouncements: NewsArticle[];
  latestNews: NewsArticle[];
  financialNews: NewsArticle[];
  industryNews: NewsArticle[];
  technologyAndResearch: NewsArticle[];
  timeline: CompanyTimelineEvent[];
  retrievedAt: string;
  sourceNotes: string[];
}

export interface UserPreferences {
  autoRefreshMinutes: number;
  theme: 'dark' | 'light';
  defaultSort: SortMode;
  groupDuplicates: boolean;
}
