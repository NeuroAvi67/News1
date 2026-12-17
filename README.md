# ORBIT INTELLIGENCE

**ORBIT INTELLIGENCE** is a universal, browser-native news discovery and company intelligence terminal. All search parsing, multi-source news aggregation, RSS/Atom `DOMParser` ingestion, deduplication, event clustering, local trend discovery, SVG visualization, and `localStorage` personalization execute strictly in the browser with **no backend, no API keys, no authentication, and no paid external services**.

- Repository: `https://github.com/NeuroAvi67/News1`
- Live GitHub Pages URL: `https://neuroavi67.github.io/News1/`

## Architecture

- `src/engine/searchEngine.ts` — Universal query parser supporting exact `"phrases"`, multiple keywords, `-exclusions`, relevance scoring, and dynamic search suggestions.
- `src/engine/filtering.ts` — Multi-facet simultaneous filtering (timeframe, custom dates, country, publisher, language, industry, category, company, verification class, official-only) and sorting.
- `src/engine/aggregator.ts` — URL/title deduplication, multi-publisher event clustering, verification classification (`official_announcement`, `reported_development`, `analysis_opinion`, `unverified_claim`), and local headline trend analysis.
- `src/parsers/rssParser.ts` — Browser `DOMParser` RSS 2.0 and Atom XML parser with HTML stripping, `http:`/`https:` URL validation, and malformed-feed resilience.
- `src/providers/` — Independent provider adapters orchestrated via `Promise.allSettled` (`gdeltProvider.ts`, `rssProvider.ts`, `hnProvider.ts`, `scienceProvider.ts`, `spaceflightProvider.ts`, `secEdgarProvider.ts`, `orchestrator.ts`).
- `src/intelligence/companyIntelligence.ts` — Dynamic 10-section company profile builder powered by Wikipedia, Wikidata (`origin=*`), SEC EDGAR (`data.sec.gov/submissions`), and retrieved news.
- `src/storage/localStorage.ts` — Persistence for watchlists, bookmarks, search history, saved searches, custom RSS feeds, polling preferences, and cached articles.
- `src/components/` — Modular terminal UI views and declarative SVG coverage charts.

## GitHub Pages Deployment (`NeuroAvi67/News1`)

This repository includes an automated GitHub Actions deployment workflow (`.github/workflows/deploy.yml`) and uses relative asset paths (`base: './'` in `vite.config.ts`).

1. Push the repository to `https://github.com/NeuroAvi67/News1` (branch `main`).
2. In GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The workflow builds `dist/` and deploys directly to `https://neuroavi67.github.io/News1/`.
4. No server process, environment variables, or API secrets are required.
