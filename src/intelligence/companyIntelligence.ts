import type {
  CompanyFiling,
  CompanyProfileData,
  CompanyTimelineEvent,
  NewsArticle,
} from '../types/intelligence';
import { deduplicateArticles } from '../engine/aggregator';
import { sanitizeHtmlToText, sanitizeUrl } from '../parsers/rssParser';
import { fetchSecFilingsForCik } from '../providers/secEdgarProvider';
import { fetchHackerNewsArticles } from '../providers/hnProvider';
import { fetchOpenAlexResearch } from '../providers/scienceProvider';
import { fetchGdeltArticles } from '../providers/gdeltProvider';

interface WikidataEntity {
  id: string;
  labels?: { en?: { value?: string } };
  descriptions?: { en?: { value?: string } };
  claims?: Record<
    string,
    Array<{
      mainsnak?: {
        datavalue?: {
          type?: string;
          value?: unknown;
        };
      };
    }>
  >;
}

function getStringClaims(entity: WikidataEntity | undefined, prop: string): string[] {
  const claims = entity?.claims?.[prop];
  if (!claims) return [];
  const out: string[] = [];
  for (const c of claims) {
    const val = c.mainsnak?.datavalue?.value;
    if (typeof val === 'string' && val.trim()) out.push(val.trim());
  }
  return out;
}

function getEntityIdClaims(entity: WikidataEntity | undefined, prop: string): string[] {
  const claims = entity?.claims?.[prop];
  if (!claims) return [];
  const out: string[] = [];
  for (const c of claims) {
    const val = c.mainsnak?.datavalue?.value as { id?: string } | undefined;
    if (val?.id) out.push(val.id);
  }
  return out;
}

function getTimeClaimYear(entity: WikidataEntity | undefined, prop: string): string | null {
  const claims = entity?.claims?.[prop];
  if (!claims || claims.length === 0) return null;
  const val = claims[0]?.mainsnak?.datavalue?.value as { time?: string } | undefined;
  if (!val?.time) return null;
  const m = /^[+-]?(\d{4})-(\d{2})-(\d{2})/.exec(val.time);
  if (!m) return null;
  if (m[2] === '00' || m[3] === '00') return m[1];
  return `${m[1]}-${m[2]}-${m[3]}`;
}

async function resolveWikidataLabels(ids: string[], signal?: AbortSignal): Promise<Record<string, string>> {
  const unique = Array.from(new Set(ids)).filter(Boolean).slice(0, 30);
  if (unique.length === 0) return {};
  const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(
    unique.join('|')
  )}&props=labels&languages=en&format=json&origin=*`;
  const res = await fetch(url, { signal });
  if (!res.ok) return {};
  const json = (await res.json()) as { entities?: Record<string, WikidataEntity> };
  const map: Record<string, string> = {};
  for (const id of unique) {
    const label = json.entities?.[id]?.labels?.en?.value;
    if (label) map[id] = label;
  }
  return map;
}

async function fetchWikipediaSummary(query: string, signal?: AbortSignal): Promise<{
  title: string;
  extract: string;
  url: string | null;
} | null> {
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    query
  )}&srlimit=3&format=json&origin=*`;
  const searchRes = await fetch(searchUrl, { signal });
  if (!searchRes.ok) return null;
  const searchJson = (await searchRes.json()) as {
    query?: { search?: Array<{ title: string; snippet: string }> };
  };
  const first = searchJson.query?.search?.[0];
  if (!first) return null;

  const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
    first.title.replace(/ /g, '_')
  )}`;
  const sumRes = await fetch(summaryUrl, { signal });
  if (!sumRes.ok) {
    return {
      title: first.title,
      extract: sanitizeHtmlToText(first.snippet, 500),
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(first.title.replace(/ /g, '_'))}`,
    };
  }
  const sumJson = (await sumRes.json()) as {
    title?: string;
    extract?: string;
    content_urls?: { desktop?: { page?: string } };
  };
  return {
    title: sumJson.title || first.title,
    extract: sumJson.extract || sanitizeHtmlToText(first.snippet, 500),
    url: sanitizeUrl(sumJson.content_urls?.desktop?.page) || null,
  };
}

/**
 * Dynamically builds a 10-section Company Intelligence Profile for ANY queried company
 * using real Wikidata, Wikipedia, SEC EDGAR, OpenAlex, and aggregated news sources.
 * Never fabricates company profiles or financial figures.
 */
export async function buildCompanyIntelligenceProfile(
  companyQuery: string,
  existingPool: NewsArticle[],
  signal?: AbortSignal
): Promise<CompanyProfileData> {
  const cleanQuery = companyQuery.trim();
  const retrievedAt = new Date().toISOString();
  const sourceNotes: string[] = [];

  // 1. Parallel lookup: Wikipedia + Wikidata + live news/research providers
  const wikidataSearchPromise = fetch(
    `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(
      cleanQuery
    )}&language=en&limit=5&format=json&origin=*`,
    { signal }
  ).then((r) => (r.ok ? r.json() : null));

  const [wikiResult, wdSearchResult, hnResult, oaResult, gdeltResult] = await Promise.allSettled([
    fetchWikipediaSummary(cleanQuery, signal),
    wikidataSearchPromise,
    fetchHackerNewsArticles(cleanQuery, signal),
    fetchOpenAlexResearch(cleanQuery, signal),
    fetchGdeltArticles(cleanQuery, {}, signal),
  ]);

  const wiki = wikiResult.status === 'fulfilled' ? wikiResult.value : null;
  if (wiki) sourceNotes.push('Wikipedia REST Summary');

  let wdEntity: WikidataEntity | undefined;
  if (wdSearchResult.status === 'fulfilled' && wdSearchResult.value) {
    const searchHits = (wdSearchResult.value as { search?: Array<{ id: string; description?: string }> }).search || [];
    // Prefer entity whose description mentions business/company/corporation/manufacturer/enterprise
    const preferred =
      searchHits.find((h) =>
        /\b(company|corporation|enterprise|manufacturer|conglomerate|startup|organization|developer|firm|bank|automaker|tech)\b/i.test(
          h.description || ''
        )
      ) || searchHits[0];

    if (preferred?.id) {
      try {
        const entRes = await fetch(
          `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(
            preferred.id
          )}&props=labels|descriptions|claims&languages=en&format=json&origin=*`,
          { signal }
        );
        if (entRes.ok) {
          const entJson = (await entRes.json()) as { entities?: Record<string, WikidataEntity> };
          wdEntity = entJson.entities?.[preferred.id];
          if (wdEntity) sourceNotes.push(`Wikidata (${preferred.id})`);
        }
      } catch {
        // Non-fatal
      }
    }
  }

  // Extract structured Wikidata IDs to resolve labels
  const ceoIds = getEntityIdClaims(wdEntity, 'P169');
  const chairIds = getEntityIdClaims(wdEntity, 'P488');
  const founderIds = getEntityIdClaims(wdEntity, 'P112');
  const hqIds = getEntityIdClaims(wdEntity, 'P159');
  const industryIds = getEntityIdClaims(wdEntity, 'P452');
  const productIds = getEntityIdClaims(wdEntity, 'P1056');

  const labelMap = await resolveWikidataLabels(
    [...ceoIds, ...chairIds, ...founderIds, ...hqIds, ...industryIds, ...productIds],
    signal
  ).catch(() => ({} as Record<string, string>));

  const canonicalName = wdEntity?.labels?.en?.value || wiki?.title || cleanQuery;
  const officialWebsite = sanitizeUrl(getStringClaims(wdEntity, 'P856')[0]) || null;
  const founded = getTimeClaimYear(wdEntity, 'P571');
  let ticker = getStringClaims(wdEntity, 'P249')[0] || null;
  let exchange: string | null = null;
  const cikRaw = getStringClaims(wdEntity, 'P5531')[0] || null;
  const cik = cikRaw ? cikRaw.replace(/\D/g, '').padStart(10, '0') : null;

  const headquarters = hqIds.map((id) => labelMap[id]).filter(Boolean)[0] || null;
  const industries = industryIds.map((id) => labelMap[id]).filter(Boolean);
  const productsAndServices = productIds.map((id) => labelMap[id]).filter(Boolean);

  const leadership: CompanyProfileData['leadership'] = [];
  for (const id of ceoIds) {
    if (labelMap[id] && !leadership.some((l) => l.name === labelMap[id] && l.role === 'Chief Executive Officer')) {
      leadership.push({ name: labelMap[id], role: 'Chief Executive Officer', source: 'Wikidata' });
    }
  }
  for (const id of chairIds) {
    if (labelMap[id] && !leadership.some((l) => l.name === labelMap[id])) {
      leadership.push({ name: labelMap[id], role: 'Chairperson', source: 'Wikidata' });
    }
  }
  for (const id of founderIds) {
    if (labelMap[id] && !leadership.some((l) => l.name === labelMap[id])) {
      leadership.push({ name: labelMap[id], role: 'Founder / Co-Founder', source: 'Wikidata' });
    }
  }

  // 2. SEC EDGAR filings if CIK exists
  let officialFilings: CompanyFiling[] = [];
  let secArticles: NewsArticle[] = [];
  if (cik) {
    try {
      const secData = await fetchSecFilingsForCik(cik, signal);
      officialFilings = secData.filings;
      secArticles = secData.articles;
      if (!ticker && secData.tickers[0]) ticker = secData.tickers[0];
      if (secData.exchanges[0]) exchange = secData.exchanges[0];
      if (secData.sicDescription && industries.length === 0) industries.push(secData.sicDescription);
      sourceNotes.push(`SEC EDGAR (CIK ${cik})`);
    } catch {
      sourceNotes.push(`SEC EDGAR lookup attempted for CIK ${cik} (unavailable)`);
    }
  }

  // 3. Gather & filter news matching this company
  const needle = cleanQuery.toLowerCase();
  const canonicalLower = canonicalName.toLowerCase();
  const poolMatches = existingPool.filter((a) => {
    const hay = `${a.title} ${a.summary} ${a.publisher} ${a.tags.join(' ')} ${a.companies.join(' ')}`.toLowerCase();
    return hay.includes(needle) || hay.includes(canonicalLower);
  });

  const liveHn = hnResult.status === 'fulfilled' ? hnResult.value : [];
  const liveOa = oaResult.status === 'fulfilled' ? oaResult.value : [];
  const liveGdelt = gdeltResult.status === 'fulfilled' ? gdeltResult.value : [];

  if (liveHn.length > 0) sourceNotes.push('Hacker News Algolia');
  if (liveOa.length > 0) sourceNotes.push('OpenAlex Research');
  if (liveGdelt.length > 0) sourceNotes.push('GDELT DOC 2.0');

  const combined = deduplicateArticles([...secArticles, ...poolMatches, ...liveGdelt, ...liveHn, ...liveOa]).sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  const officialAnnouncements = combined.filter((a) => a.isOfficialSource);
  const latestNews = combined.filter((a) => !a.isOfficialSource && a.sourceType !== 'scientific_literature');
  const financialNews = combined.filter(
    (a) =>
      a.sourceType === 'regulatory_sec' ||
      /\b(earnings|revenue|quarter|q[1-4]|profit|margin|sec|10-k|10-q|8-k|ipo|valuation|funding|dividend|guidance|market cap|shares)\b/i.test(
        `${a.title} ${a.summary}`
      )
  );
  const technologyAndResearch = combined.filter(
    (a) =>
      a.sourceType === 'scientific_literature' ||
      /\b(ai|chip|model|architecture|patent|research|hardware|software|cloud|quantum|battery|launch|release)\b/i.test(
        `${a.title} ${a.summary}`
      )
  );

  // Industry news: pull from existingPool matching the company's industry keywords
  const industryNews =
    industries.length > 0
      ? existingPool
          .filter((a) =>
            industries.some((ind) =>
              `${a.industry} ${a.category} ${a.title}`.toLowerCase().includes(ind.toLowerCase().split(' ')[0])
            )
          )
          .slice(0, 8)
      : existingPool.filter((a) => a.category === 'Business' || a.category === 'Technology').slice(0, 6);

  // Competitors / Sector Peers from Wikidata search in same industry (never hardcoded!)
  const competitors: string[] = [];
  if (industries[0]) {
    try {
      const peerRes = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          `${industries[0]} companies`
        )}&srlimit=6&format=json&origin=*`,
        { signal }
      );
      if (peerRes.ok) {
        const peerJson = (await peerRes.json()) as { query?: { search?: Array<{ title: string }> } };
        for (const item of peerJson.query?.search || []) {
          if (
            item.title.toLowerCase() !== canonicalLower &&
            !/^list of/i.test(item.title) &&
            competitors.length < 5
          ) {
            competitors.push(item.title);
          }
        }
      }
    } catch {
      // Optional peer discovery
    }
  }

  // Timeline constructed strictly from dated facts & retrieved announcements/filings
  const timeline: CompanyTimelineEvent[] = [];
  if (founded) {
    timeline.push({
      date: founded,
      title: `${canonicalName} founded`,
      sourceLabel: 'Wikidata',
      isOfficial: false,
    });
  }
  for (const filing of officialFilings.slice(0, 5)) {
    timeline.push({
      date: filing.filingDate,
      title: `SEC Form ${filing.form}: ${filing.description}`,
      sourceLabel: 'SEC EDGAR',
      isOfficial: true,
      url: filing.url,
    });
  }
  for (const art of combined.slice(0, 6)) {
    timeline.push({
      date: art.publishedAt.slice(0, 10),
      title: art.title,
      sourceLabel: art.publisher,
      isOfficial: art.isOfficialSource,
      url: art.url,
    });
  }
  timeline.sort((a, b) => b.date.localeCompare(a.date));

  return {
    queryName: cleanQuery,
    canonicalName,
    wikidataId: wdEntity?.id || null,
    wikipediaUrl: wiki?.url || null,
    officialWebsite,
    overview:
      wiki?.extract ||
      wdEntity?.descriptions?.en?.value ||
      `No encyclopedic overview was returned for "${cleanQuery}". Below are verified retrieved filings and public news references.`,
    headquarters,
    founded,
    ticker,
    exchange,
    cik,
    industries: Array.from(new Set(industries)),
    leadership,
    productsAndServices,
    competitors,
    officialFilings,
    officialAnnouncements,
    latestNews,
    financialNews,
    industryNews,
    technologyAndResearch,
    timeline,
    retrievedAt,
    sourceNotes,
  };
}
