import type { CompanyFiling, NewsArticle } from '../types/intelligence';
import { sanitizeUrl } from '../parsers/rssParser';

interface WikidataSearchItem {
  id: string;
  label?: string;
  description?: string;
}

interface WikidataEntityResponse {
  entities?: Record<
    string,
    {
      claims?: Record<
        string,
        Array<{
          mainsnak?: {
            datavalue?: {
              value?: unknown;
            };
          };
        }>
      >;
    }
  >;
}

interface SecSubmissionsResponse {
  cik?: string;
  name?: string;
  tickers?: string[];
  exchanges?: string[];
  sicDescription?: string;
  filings?: {
    recent?: {
      accessionNumber?: string[];
      filingDate?: string[];
      reportDate?: string[];
      form?: string[];
      primaryDocument?: string[];
      primaryDocDescription?: string[];
    };
  };
}

/**
 * Dynamically looks up a company's SEC CIK via Wikidata property P5531 (no hardcoded lookup table).
 */
export async function resolveSecCikFromQuery(
  companyQuery: string,
  signal?: AbortSignal
): Promise<{ cik: string; entityName: string; wikidataId: string } | null> {
  const clean = companyQuery.trim();
  if (!clean) return null;

  const searchUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(
    clean
  )}&language=en&limit=5&format=json&origin=*`;

  const searchRes = await fetch(searchUrl, { signal });
  if (!searchRes.ok) return null;
  const searchJson = (await searchRes.json()) as { search?: WikidataSearchItem[] };
  const candidates = searchJson.search || [];
  if (candidates.length === 0) return null;

  const ids = candidates.map((c) => c.id).join('|');
  const entityUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(
    ids
  )}&props=claims&format=json&origin=*`;

  const entityRes = await fetch(entityUrl, { signal });
  if (!entityRes.ok) return null;
  const entityJson = (await entityRes.json()) as WikidataEntityResponse;

  for (const candidate of candidates) {
    const claims = entityJson.entities?.[candidate.id]?.claims;
    const cikClaim = claims?.P5531?.[0]?.mainsnak?.datavalue?.value;
    if (typeof cikClaim === 'string' && /^\d+$/.test(cikClaim.trim())) {
      return {
        cik: cikClaim.trim().padStart(10, '0'),
        entityName: candidate.label || clean,
        wikidataId: candidate.id,
      };
    }
  }

  return null;
}

export async function fetchSecFilingsForCik(
  cik10: string,
  signal?: AbortSignal
): Promise<{
  companyName: string;
  tickers: string[];
  exchanges: string[];
  sicDescription: string;
  filings: CompanyFiling[];
  articles: NewsArticle[];
}> {
  const padded = cik10.replace(/\D/g, '').padStart(10, '0');
  const numericCik = String(Number(padded));
  const url = `https://data.sec.gov/submissions/CIK${padded}.json`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  if (signal) {
    signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`SEC EDGAR HTTP ${res.status}`);
    const data = (await res.json()) as SecSubmissionsResponse;

    const companyName = data.name || `CIK ${padded}`;
    const tickers = Array.isArray(data.tickers) ? data.tickers : [];
    const exchanges = Array.isArray(data.exchanges) ? data.exchanges : [];
    const sicDescription = data.sicDescription || 'Public Filings';
    const recent = data.filings?.recent;

    const forms = recent?.form || [];
    const dates = recent?.filingDate || [];
    const reportDates = recent?.reportDate || [];
    const accessions = recent?.accessionNumber || [];
    const docs = recent?.primaryDocument || [];
    const descs = recent?.primaryDocDescription || [];

    const filings: CompanyFiling[] = [];
    const articles: NewsArticle[] = [];
    const retrievedAt = new Date().toISOString();

    const importantForms = new Set(['10-K', '10-Q', '8-K', 'S-1', '20-F', '6-K', 'DEF 14A', '4']);

    for (let i = 0; i < forms.length && filings.length < 18; i++) {
      const form = forms[i] || '';
      if (!importantForms.has(form) && filings.length >= 6) continue;

      const accession = accessions[i] || '';
      const filingDate = dates[i] || '';
      const primaryDoc = docs[i] || '';
      if (!accession || !primaryDoc) continue;

      const accNoDashes = accession.replace(/-/g, '');
      const filingUrl = sanitizeUrl(
        `https://www.sec.gov/Archives/edgar/data/${numericCik}/${accNoDashes}/${primaryDoc}`
      );
      if (!filingUrl) continue;

      const description = descs[i] || `SEC Form ${form} regulatory submission`;

      filings.push({
        form,
        filingDate,
        reportDate: reportDates[i] || filingDate,
        accessionNumber: accession,
        primaryDocument: primaryDoc,
        description,
        url: filingUrl,
      });

      if (['10-K', '10-Q', '8-K', 'S-1', '20-F', '6-K'].includes(form) && articles.length < 10) {
        const tickerSuffix = tickers[0] ? ` (${tickers[0]})` : '';
        articles.push({
          id: `sec-${padded}-${accession}`,
          title: `${companyName}${tickerSuffix} filed SEC Form ${form}: ${description}`,
          summary: `Official U.S. SEC EDGAR regulatory filing (${form}) filed on ${filingDate}. Accession ${accession}. Sector: ${sicDescription}.`,
          url: filingUrl,
          publisher: 'SEC EDGAR',
          publisherDomain: 'sec.gov',
          publishedAt: filingDate ? new Date(`${filingDate}T16:00:00Z`).toISOString() : retrievedAt,
          hasExactTime: false,
          retrievedAt,
          sourceType: 'regulatory_sec',
          providerId: 'sec-edgar',
          providerName: 'SEC EDGAR Submissions',
          isOfficialSource: true,
          verificationClass: 'official_announcement',
          category: 'Regulatory',
          country: 'United States',
          language: 'English',
          industry: sicDescription,
          tags: [`Form ${form}`, ...tickers],
          companies: [companyName],
          filingType: form,
        });
      }
    }

    return { companyName, tickers, exchanges, sicDescription, filings, articles };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function fetchSecRegulatoryNewsForQuery(
  query: string,
  signal?: AbortSignal
): Promise<NewsArticle[]> {
  if (!query.trim()) {
    // Default notable public benchmark CIKs only when browsing general regulatory feed without a query
    const res = await fetchSecFilingsForCik('0001045810', signal);
    return res.articles.slice(0, 4);
  }
  const resolved = await resolveSecCikFromQuery(query, signal);
  if (!resolved) return [];
  const data = await fetchSecFilingsForCik(resolved.cik, signal);
  return data.articles;
}
