import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseRssOrAtomXml,
  parseSafeDate,
  sanitizeHtmlToText,
  sanitizeUrl,
  type RssFeedConfig,
} from './rssParser';

const dummyConfig: RssFeedConfig = {
  id: 'test-rss',
  name: 'Test Feed',
  url: 'https://example.com/rss.xml',
  category: 'Technology',
  country: 'Global',
  language: 'English',
  industry: 'Technology',
  isOfficial: false,
  sourceType: 'rss',
};

test('sanitizeUrl allows http/https and rejects javascript/data protocols', () => {
  assert.equal(sanitizeUrl('https://example.com/news'), 'https://example.com/news');
  assert.equal(sanitizeUrl('http://example.com/feed'), 'http://example.com/feed');
  assert.equal(sanitizeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeUrl('not-a-url'), null);
});

test('sanitizeHtmlToText removes script tags, HTML markup, and truncates safely', () => {
  const dirty = '<p>Hello <b>World</b></p><script>evil()</script> &amp; more text here.';
  const clean = sanitizeHtmlToText(dirty, 100);
  assert.equal(clean, 'Hello World & more text here.');
  assert.ok(!clean.includes('<script>'));
});

test('parseSafeDate preserves exact time flag accurately', () => {
  const withTime = parseSafeDate('Thu, 17 Dec 2026 06:00:00 GMT');
  assert.equal(withTime.hasExactTime, true);
  const dateOnly = parseSafeDate('2026-12-17');
  assert.equal(dateOnly.hasExactTime, false);
  const invalid = parseSafeDate('not-a-date');
  assert.equal(invalid.hasExactTime, false);
});

test('parseRssOrAtomXml handles empty payload gracefully without throwing', () => {
  const res = parseRssOrAtomXml('', dummyConfig);
  assert.equal(res.articles.length, 0);
  assert.equal(res.format, 'unknown');
  assert.ok(res.warning);
});
