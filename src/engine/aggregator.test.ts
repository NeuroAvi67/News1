import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeTrends,
  classifyVerification,
  clusterEvents,
  deduplicateArticles,
  normalizeUrlForDedup,
} from './aggregator';
import type { NewsArticle } from '../types/intelligence';

function makeArticle(overrides: Partial<NewsArticle>): NewsArticle {
  return {
    id: 'id-1',
    title: 'Reliance Industries Announces Clean Energy Expansion in Gujarat',
    summary: 'Company outlines solar manufacturing capacity targets.',
    url: 'https://example.com/reliance-solar',
    publisher: 'Moneycontrol',
    publisherDomain: 'moneycontrol.com',
    publishedAt: '2026-12-17T04:00:00Z',
    hasExactTime: true,
    retrievedAt: '2026-12-17T05:00:00Z',
    sourceType: 'rss',
    providerId: 'rss-mc',
    providerName: 'Moneycontrol',
    isOfficialSource: false,
    verificationClass: 'reported_development',
    category: 'Indian Business',
    country: 'India',
    language: 'English',
    industry: 'Energy',
    tags: ['Solar'],
    companies: ['Reliance Industries'],
    ...overrides,
  };
}

test('normalizeUrlForDedup strips tracking parameters and trailing slashes', () => {
  const u1 = normalizeUrlForDedup('https://www.example.com/news/ai/?utm_source=rss&utm_medium=feed');
  const u2 = normalizeUrlForDedup('https://example.com/news/ai');
  assert.equal(u1, u2);
});

test('deduplicateArticles prefers official source when URLs match', () => {
  const a1 = makeArticle({
    id: 'ind',
    url: 'https://nvidianews.nvidia.com/release-1?utm_source=gdelt',
    isOfficialSource: false,
    summary: 'Short summary',
  });
  const a2 = makeArticle({
    id: 'off',
    url: 'https://nvidianews.nvidia.com/release-1',
    isOfficialSource: true,
    summary: 'Full official press release summary from newsroom.',
  });
  const deduped = deduplicateArticles([a1, a2]);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].id, 'off');
});

test('clusterEvents groups reports from different publishers covering the same event', () => {
  const a1 = makeArticle({
    id: 'c1',
    title: 'Reliance Industries announces massive solar manufacturing expansion in Gujarat',
    publisher: 'Moneycontrol',
    url: 'https://moneycontrol.com/1',
  });
  const a2 = makeArticle({
    id: 'c2',
    title: 'Reliance Industries announces solar manufacturing expansion across Gujarat',
    publisher: 'News18 Business',
    url: 'https://news18.com/2',
  });
  const a3 = makeArticle({
    id: 'c3',
    title: 'Quantum computing breakthrough demonstrated in photonic chips',
    publisher: 'NYTimes Science',
    url: 'https://nytimes.com/3',
    companies: [],
  });
  const clusters = clusterEvents([a1, a2, a3]);
  assert.equal(clusters.length, 2);
  assert.equal(clusters[0].publisherCount, 2);
  assert.equal(clusters[0].relatedArticles.length, 1);
});

test('classifyVerification distinguishes official, reported, analysis, and unverified claims', () => {
  assert.equal(classifyVerification('Q4 Filing', '', true, 'regulatory_sec'), 'official_announcement');
  assert.equal(classifyVerification('Opinion: Why AI chips face margin pressure', '', false, 'rss'), 'analysis_opinion');
  assert.equal(classifyVerification('Unconfirmed rumor of merger talks', '', false, 'rss'), 'unverified_claim');
  assert.equal(classifyVerification('Company opens new semiconductor fab', '', false, 'rss'), 'reported_development');
});

test('analyzeTrends counts entity mentions across current and previous windows', () => {
  const now = new Date('2026-12-17T06:00:00Z').getTime();
  const articles = [
    makeArticle({ id: 't1', publishedAt: '2026-12-17T02:00:00Z', companies: ['NVIDIA'], tags: ['Artificial Intelligence'] }),
    makeArticle({ id: 't2', publishedAt: '2026-12-17T03:00:00Z', companies: ['NVIDIA'], tags: ['Artificial Intelligence'] }),
    makeArticle({ id: 't3', publishedAt: '2026-12-15T18:00:00Z', companies: ['NVIDIA'], tags: ['Semiconductors'] }),
  ];
  const trends = analyzeTrends(articles, 24, now);
  const nv = trends.find((t) => t.term === 'NVIDIA');
  assert.ok(nv);
  assert.equal(nv.currentCount, 2);
  assert.equal(nv.previousCount, 1);
  assert.equal(nv.delta, 1);
});
