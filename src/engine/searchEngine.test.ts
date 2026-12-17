import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSearchSuggestions,
  parseSearchQuery,
  scoreArticleAgainstQuery,
} from './searchEngine';
import { filterAndSortArticles, DEFAULT_FILTERS } from './filtering';
import type { NewsArticle } from '../types/intelligence';

const sampleArticles: NewsArticle[] = [
  {
    id: 'a1',
    title: 'NVIDIA Unveils Blackwell Ultra AI Accelerator',
    summary: 'Official announcement detailing next-generation data center GPU architecture.',
    url: 'https://nvidianews.nvidia.com/releases/blackwell',
    publisher: 'NVIDIA Official Newsroom',
    publisherDomain: 'nvidianews.nvidia.com',
    publishedAt: '2026-12-16T10:00:00Z',
    hasExactTime: true,
    retrievedAt: '2026-12-17T05:00:00Z',
    sourceType: 'official_newsroom',
    providerId: 'official-nvidia-newsroom',
    providerName: 'NVIDIA Official Newsroom',
    isOfficialSource: true,
    verificationClass: 'official_announcement',
    category: 'Official Releases',
    country: 'United States',
    language: 'English',
    industry: 'Semiconductors',
    tags: ['AI', 'GPU'],
    companies: ['NVIDIA'],
  },
  {
    id: 'a2',
    title: 'Crypto mining demand impacts GPU supply',
    summary: 'Analysis of secondary GPU pricing trends.',
    url: 'https://example.com/crypto-gpu',
    publisher: 'Tech Daily',
    publisherDomain: 'example.com',
    publishedAt: '2026-12-15T09:00:00Z',
    hasExactTime: true,
    retrievedAt: '2026-12-17T05:00:00Z',
    sourceType: 'rss',
    providerId: 'rss-tech',
    providerName: 'Tech Daily',
    isOfficialSource: false,
    verificationClass: 'analysis_opinion',
    category: 'Technology',
    country: 'United States',
    language: 'English',
    industry: 'Semiconductors',
    tags: ['GPU'],
    companies: [],
  },
];

test('parseSearchQuery handles exact phrases, multiple keywords, and exclusions', () => {
  const parsed = parseSearchQuery('NVIDIA "data center" -crypto -"meme stock"');
  assert.deepEqual(parsed.exactPhrases, ['data center']);
  assert.deepEqual(parsed.includeTerms, ['nvidia']);
  assert.deepEqual(parsed.excludeTerms, ['crypto', 'meme stock']);
});

test('scoreArticleAgainstQuery respects exact phrase and exclusion filters', () => {
  const parsed = parseSearchQuery('"data center" GPU -crypto');
  assert.ok(scoreArticleAgainstQuery(sampleArticles[0], parsed) > 0);
  assert.equal(scoreArticleAgainstQuery(sampleArticles[1], parsed), 0);
});

test('filterAndSortArticles applies simultaneous filters and sorts by latest or relevance', () => {
  const filtered = filterAndSortArticles(
    sampleArticles,
    'GPU',
    { ...DEFAULT_FILTERS, officialOnly: true, country: 'United States' },
    'latest'
  );
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'a1');
});

test('buildSearchSuggestions deduplicates across history, watchlist, and discovered entities', () => {
  const suggestions = buildSearchSuggestions('nv', ['NVIDIA'], ['NVIDIA', 'NVLink'], ['NVIDIA', 'OpenAI']);
  assert.equal(suggestions.length, 2);
  assert.equal(suggestions[0].label, 'NVIDIA');
  assert.equal(suggestions[1].label, 'NVLink');
});
