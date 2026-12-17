import type { ArticleCategory, NewsArticle, SourceType } from '../types/intelligence';
import { classifyVerification } from '../engine/aggregator';

export interface RssFeedConfig {
  id: string;
  name: string;
  url: string;
  category: ArticleCategory;
  country: string;
  language: string;
  industry: string;
  isOfficial: boolean;
  sourceType: SourceType;
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

/**
 * Validates that a URL uses http: or https: and strips dangerous schemes (javascript:, data:, vbscript:).
 */
export function sanitizeUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Extracts domain hostname cleanly from a URL.
 */
export function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return 'unknown';
  }
}

/**
 * Strips all HTML tags, scripts, styles, and entities into clean plain text,
 * capping output at maxLen so copyrighted article bodies are never reproduced.
 */
export function sanitizeHtmlToText(raw: string | null | undefined, maxLen = 260): string {
  if (!raw) return '';
  let text = raw
    // Remove script/style blocks completely before stripping tags
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    // Strip remaining HTML/XML tags
    .replace(/<[^>]+>/g, ' ')
    // Decode common XML/HTML entities safely
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const n = parseInt(hex, 16);
      return Number.isFinite(n) && n >= 32 && n < 127 ? String.fromCharCode(n) : ' ';
    })
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n >= 32 && n < 127 ? String.fromCharCode(n) : ' ';
    })
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length > maxLen) {
    text = text.slice(0, maxLen - 1).trimEnd() + '…';
  }
  return text;
}

/**
 * Parses arbitrary RSS/Atom date strings safely into ISO timestamps.
 */
export function parseSafeDate(rawDate: string | null | undefined): { iso: string; hasExactTime: boolean } {
  if (!rawDate || !rawDate.trim()) {
    return { iso: new Date().toISOString(), hasExactTime: false };
  }
  const trimmed = rawDate.trim();
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return { iso: new Date().toISOString(), hasExactTime: false };
  }
  const hasExactTime = /\d{1,2}:\d{2}/.test(trimmed);
  return { iso: parsed.toISOString(), hasExactTime };
}

function getChildText(parent: Element, tagNames: string[]): string {
  for (const name of tagNames) {
    const els = parent.getElementsByTagName(name);
    if (els.length > 0 && els[0]?.textContent) {
      return els[0].textContent.trim();
    }
    // Also check localName for namespaced elements like media:content, dc:creator
    const parts = name.split(':');
    if (parts.length === 2) {
      const byNs = parent.getElementsByTagNameNS('*', parts[1]);
      if (byNs.length > 0 && byNs[0]?.textContent) {
        return byNs[0].textContent.trim();
      }
    }
  }
  return '';
}

function extractImageFromElement(parent: Element): string | undefined {
  const mediaEls = parent.getElementsByTagNameNS('*', 'content');
  for (let i = 0; i < mediaEls.length; i++) {
    const url = mediaEls[i]?.getAttribute('url');
    const type = mediaEls[i]?.getAttribute('type') || '';
    const medium = mediaEls[i]?.getAttribute('medium') || '';
    if (url && (medium === 'image' || type.startsWith('image/') || /\.(jpg|jpeg|png|webp)(\?|$)/i.test(url))) {
      const safe = sanitizeUrl(url);
      if (safe) return safe;
    }
  }
  const thumbEls = parent.getElementsByTagNameNS('*', 'thumbnail');
  for (let i = 0; i < thumbEls.length; i++) {
    const safe = sanitizeUrl(thumbEls[i]?.getAttribute('url'));
    if (safe) return safe;
  }
  const enclosure = parent.getElementsByTagName('enclosure')[0];
  if (enclosure) {
    const type = enclosure.getAttribute('type') || '';
    if (type.startsWith('image/')) {
      const safe = sanitizeUrl(enclosure.getAttribute('url'));
      if (safe) return safe;
    }
  }
  return undefined;
}

function extractAtomLink(entry: Element): string | null {
  const links = entry.getElementsByTagName('link');
  let fallbackHref: string | null = null;
  for (let i = 0; i < links.length; i++) {
    const el = links[i];
    const rel = el.getAttribute('rel');
    const href = el.getAttribute('href') || el.textContent;
    if (!href) continue;
    if (!rel || rel === 'alternate') {
      const safe = sanitizeUrl(href);
      if (safe) return safe;
    }
    if (!fallbackHref) {
      fallbackHref = sanitizeUrl(href);
    }
  }
  return fallbackHref;
}

function hashId(prefix: string, str: string): string {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${prefix}-${(hash >>> 0).toString(36)}`;
}

/**
 * Parses an RSS 2.0 or Atom XML string using the browser's DOMParser (or injected parser for tests).
 * Handles malformed XML gracefully without throwing.
 */
export function parseRssOrAtomXml(
  xmlText: string,
  config: RssFeedConfig,
  domParserFactory?: () => DOMParser
): { articles: NewsArticle[]; format: 'rss' | 'atom' | 'unknown'; warning: string | null } {
  if (!xmlText || !xmlText.trim()) {
    return { articles: [], format: 'unknown', warning: 'Empty feed response' };
  }

  let doc: Document;
  try {
    const parser = domParserFactory ? domParserFactory() : new DOMParser();
    doc = parser.parseFromString(xmlText, 'text/xml');
  } catch (err) {
    return {
      articles: [],
      format: 'unknown',
      warning: err instanceof Error ? err.message : 'XML parser failed',
    };
  }

  const parserErrors = doc.getElementsByTagName('parsererror');
  if (parserErrors.length > 0 && doc.getElementsByTagName('item').length === 0 && doc.getElementsByTagName('entry').length === 0) {
    return {
      articles: [],
      format: 'unknown',
      warning: 'Malformed RSS/Atom XML payload',
    };
  }

  const retrievedAt = new Date().toISOString();
  const articles: NewsArticle[] = [];

  const rssItems = doc.getElementsByTagName('item');
  if (rssItems.length > 0) {
    const channelTitle = sanitizeHtmlToText(
      doc.querySelector('channel > title')?.textContent || config.name,
      80
    );
    for (let i = 0; i < rssItems.length; i++) {
      const item = rssItems[i];
      const rawTitle = getChildText(item, ['title']);
      const rawLink = getChildText(item, ['link', 'guid']);
      const safeUrl = sanitizeUrl(rawLink);
      const title = sanitizeHtmlToText(rawTitle, 200);
      if (!title || !safeUrl) continue;

      const rawDesc = getChildText(item, ['description', 'content:encoded', 'summary']);
      const summary = sanitizeHtmlToText(rawDesc, 240);
      const rawDate = getChildText(item, ['pubDate', 'dc:date', 'published', 'updated']);
      const { iso, hasExactTime } = parseSafeDate(rawDate);

      const catEls = item.getElementsByTagName('category');
      const tags: string[] = [];
      for (let c = 0; c < Math.min(catEls.length, 4); c++) {
        const tag = sanitizeHtmlToText(catEls[c]?.textContent, 36);
        if (tag) tags.push(tag);
      }

      articles.push({
        id: hashId(config.id, safeUrl),
        title,
        summary: summary || `Reported by ${config.name}. Follow link to read full coverage at original publisher.`,
        url: safeUrl,
        publisher: config.name || channelTitle,
        publisherDomain: extractDomain(safeUrl),
        publishedAt: iso,
        hasExactTime,
        retrievedAt,
        sourceType: config.sourceType,
        providerId: config.id,
        providerName: config.name,
        isOfficialSource: config.isOfficial,
        verificationClass: classifyVerification(title, summary, config.isOfficial, config.sourceType),
        category: config.category,
        country: config.country,
        language: config.language,
        industry: config.industry,
        tags,
        companies: [],
        imageUrl: extractImageFromElement(item),
      });
    }
    return { articles, format: 'rss', warning: null };
  }

  const atomEntries = doc.getElementsByTagName('entry');
  if (atomEntries.length > 0) {
    for (let i = 0; i < atomEntries.length; i++) {
      const entry = atomEntries[i];
      const title = sanitizeHtmlToText(getChildText(entry, ['title']), 200);
      const safeUrl = extractAtomLink(entry);
      if (!title || !safeUrl) continue;

      const rawSummary = getChildText(entry, ['summary', 'content']);
      const summary = sanitizeHtmlToText(rawSummary, 240);
      const rawDate = getChildText(entry, ['updated', 'published']);
      const { iso, hasExactTime } = parseSafeDate(rawDate);

      const catEls = entry.getElementsByTagName('category');
      const tags: string[] = [];
      for (let c = 0; c < Math.min(catEls.length, 4); c++) {
        const term = sanitizeHtmlToText(catEls[c]?.getAttribute('term') || catEls[c]?.textContent, 36);
        if (term) tags.push(term);
      }

      articles.push({
        id: hashId(config.id, safeUrl),
        title,
        summary: summary || `Published via ${config.name}.`,
        url: safeUrl,
        publisher: config.name,
        publisherDomain: extractDomain(safeUrl),
        publishedAt: iso,
        hasExactTime,
        retrievedAt,
        sourceType: config.sourceType === 'rss' ? 'atom' : config.sourceType,
        providerId: config.id,
        providerName: config.name,
        isOfficialSource: config.isOfficial,
        verificationClass: classifyVerification(title, summary, config.isOfficial, config.sourceType),
        category: config.category,
        country: config.country,
        language: config.language,
        industry: config.industry,
        tags,
        companies: [],
        imageUrl: extractImageFromElement(entry),
      });
    }
    return { articles, format: 'atom', warning: null };
  }

  return { articles: [], format: 'unknown', warning: 'No RSS <item> or Atom <entry> elements found' };
}
