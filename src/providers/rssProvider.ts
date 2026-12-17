import type { NewsArticle } from '../types/intelligence';
import { parseRssOrAtomXml, type RssFeedConfig } from '../parsers/rssParser';

export const DEFAULT_RSS_FEEDS: RssFeedConfig[] = [
  {
    id: 'rss-cnbc-business',
    name: 'CNBC Business',
    url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html',
    category: 'Business',
    country: 'United States',
    language: 'English',
    industry: 'Finance & Markets',
    isOfficial: false,
    sourceType: 'rss',
  },
  {
    id: 'rss-cnbc-tech',
    name: 'CNBC Technology',
    url: 'https://www.cnbc.com/id/19854910/device/rss/rss.html',
    category: 'Technology',
    country: 'United States',
    language: 'English',
    industry: 'Technology',
    isOfficial: false,
    sourceType: 'rss',
  },
  {
    id: 'rss-cnbc-world',
    name: 'CNBC World',
    url: 'https://www.cnbc.com/id/100727362/device/rss/rss.html',
    category: 'Global',
    country: 'Global',
    language: 'English',
    industry: 'Macroeconomics',
    isOfficial: false,
    sourceType: 'rss',
  },
  {
    id: 'rss-cnbc-asia',
    name: 'CNBC Asia',
    url: 'https://www.cnbc.com/id/19832390/device/rss/rss.html',
    category: 'Global',
    country: 'Asia-Pacific',
    language: 'English',
    industry: 'Global Markets',
    isOfficial: false,
    sourceType: 'rss',
  },
  {
    id: 'rss-nyt-business',
    name: 'NYTimes Business',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Business.xml',
    category: 'Business',
    country: 'United States',
    language: 'English',
    industry: 'Business',
    isOfficial: false,
    sourceType: 'rss',
  },
  {
    id: 'rss-nyt-tech',
    name: 'NYTimes Technology',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml',
    category: 'Technology',
    country: 'United States',
    language: 'English',
    industry: 'Technology',
    isOfficial: false,
    sourceType: 'rss',
  },
  {
    id: 'rss-nyt-science',
    name: 'NYTimes Science',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Science.xml',
    category: 'Science',
    country: 'United States',
    language: 'English',
    industry: 'Science & R&D',
    isOfficial: false,
    sourceType: 'rss',
  },
  {
    id: 'rss-moneycontrol-india',
    name: 'Moneycontrol Business',
    url: 'https://www.moneycontrol.com/rss/business.xml',
    category: 'Indian Business',
    country: 'India',
    language: 'English',
    industry: 'Indian Markets',
    isOfficial: false,
    sourceType: 'rss',
  },
  {
    id: 'rss-news18-india',
    name: 'News18 Business India',
    url: 'https://www.news18.com/commonfeeds/v1/eng/rss/business.xml',
    category: 'Indian Business',
    country: 'India',
    language: 'English',
    industry: 'Indian Business',
    isOfficial: false,
    sourceType: 'rss',
  },
  {
    id: 'official-nvidia-newsroom',
    name: 'NVIDIA Official Newsroom',
    url: 'https://nvidianews.nvidia.com/releases.xml',
    category: 'Official Releases',
    country: 'United States',
    language: 'English',
    industry: 'Semiconductors',
    isOfficial: true,
    sourceType: 'official_newsroom',
  },
  {
    id: 'official-google-blog',
    name: 'Google Official Blog',
    url: 'https://blog.google/rss/',
    category: 'Official Releases',
    country: 'United States',
    language: 'English',
    industry: 'Technology',
    isOfficial: true,
    sourceType: 'official_newsroom',
  },
  {
    id: 'official-nasa-releases',
    name: 'NASA Official Releases',
    url: 'https://www.nasa.gov/news-release/feed/',
    category: 'Science',
    country: 'United States',
    language: 'English',
    industry: 'Aerospace',
    isOfficial: true,
    sourceType: 'official_newsroom',
  },
  {
    id: 'rss-devto-tech',
    name: 'DEV Engineering Feed',
    url: 'https://dev.to/feed',
    category: 'Startups',
    country: 'Global',
    language: 'English',
    industry: 'Software Engineering',
    isOfficial: false,
    sourceType: 'rss',
  },
];

export async function fetchRssFeed(
  feed: RssFeedConfig,
  signal?: AbortSignal
): Promise<{ articles: NewsArticle[]; warning: string | null }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  if (signal) {
    signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  try {
    const res = await fetch(feed.url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${feed.name}`);
    }
    const xml = await res.text();
    const parsed = parseRssOrAtomXml(xml, feed);
    if (parsed.articles.length === 0 && parsed.warning) {
      throw new Error(parsed.warning);
    }
    return { articles: parsed.articles, warning: parsed.warning };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Feed fetch error';
    if (/failed to fetch|networkerror|cors/i.test(message)) {
      throw new Error(`Unavailable in browser (CORS or network restriction): ${feed.name}`);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}
