import express from 'express';
import fs from 'fs';
import path from 'path';
import Parser from 'rss-parser';
import {fileURLToPath} from 'url';
import type {
  ArticlePreviewResponse,
  CorroboratingSource,
  DeskCategory,
  EditionResponse,
  NewsArticle,
} from './src/types/news.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const CACHE_TTL_MS = 3 * 60 * 1000;

interface FeedConfig {
  url: string;
  source: string;
  desk: DeskCategory;
  authorityWeight: number;
}

const FEEDS: FeedConfig[] = [
  {
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    source: 'BBC News',
    desk: 'world',
    authorityWeight: 1.15,
  },
  {
    url: 'https://www.theguardian.com/world/rss',
    source: 'The Guardian',
    desk: 'world',
    authorityWeight: 1.12,
  },
  {
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    source: 'Al Jazeera',
    desk: 'world',
    authorityWeight: 1.08,
  },
  {
    url: 'https://feeds.npr.org/1001/rss.xml',
    source: 'NPR',
    desk: 'world',
    authorityWeight: 1.12,
  },
  {
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml',
    source: 'The New York Times',
    desk: 'world',
    authorityWeight: 1.15,
  },
  {
    url: 'https://feeds.bbci.co.uk/news/business/rss.xml',
    source: 'BBC Business',
    desk: 'economy',
    authorityWeight: 1.1,
  },
  {
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Business.xml',
    source: 'NYT Business',
    desk: 'economy',
    authorityWeight: 1.12,
  },
  {
    url: 'https://feeds.bbci.co.uk/news/technology/rss.xml',
    source: 'BBC Tech',
    desk: 'technology',
    authorityWeight: 1.08,
  },
  {
    url: 'https://feeds.arstechnica.com/arstechnica/index',
    source: 'Ars Technica',
    desk: 'technology',
    authorityWeight: 1.1,
  },
  {
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml',
    source: 'NYT Tech',
    desk: 'technology',
    authorityWeight: 1.1,
  },
  {
    url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml',
    source: 'BBC Science',
    desk: 'science',
    authorityWeight: 1.12,
  },
  {
    url: 'https://feeds.npr.org/1007/rss.xml',
    source: 'NPR Science',
    desk: 'science',
    authorityWeight: 1.1,
  },
  {
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Science.xml',
    source: 'NYT Science',
    desk: 'science',
    authorityWeight: 1.12,
  },
  {
    url: 'https://www.theguardian.com/culture/rss',
    source: 'The Guardian Culture',
    desk: 'culture',
    authorityWeight: 1.05,
  },
];

const ALLOWED_PREVIEW_HOSTS = new Set([
  'www.bbc.co.uk',
  'www.bbc.com',
  'bbc.co.uk',
  'bbc.com',
  'www.theguardian.com',
  'www.npr.org',
  'www.nytimes.com',
  'arstechnica.com',
  'www.aljazeera.com',
]);

const STOPWORDS = new Set([
  'about', 'after', 'against', 'amid', 'among', 'around', 'because', 'before',
  'behind', 'being', 'between', 'beyond', 'could', 'during', 'every', 'first',
  'found', 'from', 'have', 'having', 'into', 'just', 'latest', 'make', 'makes',
  'more', 'most', 'much', 'near', 'news', 'over', 'people', 'report', 'reports',
  'said', 'says', 'should', 'since', 'some', 'still', 'study', 'than', 'that',
  'their', 'them', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
  'today', 'under', 'until', 'what', 'when', 'where', 'which', 'while', 'with',
  'world', 'would', 'year', 'years', 'your',
]);

const CRUCIAL_TERMS = [
  'summit', 'treaty', 'ceasefire', 'election', 'parliament', 'president', 'prime minister',
  'central bank', 'federal reserve', 'inflation', 'tariff', 'sanctions', 'market', 'economy',
  'climate', 'energy', 'grid', 'nuclear', 'court', 'ruling', 'security', 'conflict',
  'trade', 'crisis', 'agreement', 'policy', 'regulation', 'emergency', 'diplomatic',
  'semiconductor', 'infrastructure', 'supply chain', 'budget', 'debt',
];

const ATTRACTING_TERMS = [
  'discovery', 'breakthrough', 'ancient', 'telescope', 'space', 'ocean', 'deep',
  'species', 'quantum', 'robot', 'brain', 'memory', 'mystery', 'secret', 'century',
  'architecture', 'museum', 'lost', 'rare', 'remarkable', 'planet', 'moon', 'mars',
  'genome', 'evolution', 'fossil', 'art', 'cinema', 'design', 'future', 'unprecedented',
  'scientists', 'astronomers', 'archaeologists', 'researchers', 'experiment',
];

interface CustomRssItem {
  title?: string;
  link?: string;
  pubDate?: string;
  isoDate?: string;
  creator?: string;
  author?: string;
  contentSnippet?: string;
  content?: string;
  summary?: string;
  enclosure?: {url?: string; type?: string};
  mediaContent?: unknown;
  mediaThumbnail?: unknown;
  'media:content'?: unknown;
  'media:thumbnail'?: unknown;
  'dc:creator'?: string;
  'content:encoded'?: string;
}

const parser = new Parser<Record<string, unknown>, CustomRssItem>({
  timeout: 6000,
  customFields: {
    item: [
      ['media:content', 'mediaContent', {keepArray: true}],
      ['media:thumbnail', 'mediaThumbnail', {keepArray: true}],
      ['dc:creator', 'dc:creator'],
      ['content:encoded', 'content:encoded'],
    ],
  },
});

let cachedEdition: EditionResponse | null = null;
let cacheTimestamp = 0;
let inflightRefresh: Promise<EditionResponse> | null = null;

function decodeHtmlEntities(input: string): string {
  const named: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
    '&mdash;': '—',
    '&ndash;': '–',
    '&lsquo;': '‘',
    '&rsquo;': '’',
    '&ldquo;': '“',
    '&rdquo;': '”',
    '&hellip;': '…',
  };
  let out = input.replace(
    /&(amp|lt|gt|quot|apos|nbsp|mdash|ndash|lsquo|rsquo|ldquo|rdquo|hellip|#39);/g,
    (m) => named[m] ?? m,
  );
  out = out.replace(/&#(\d+);/g, (_, num) => {
    const code = Number.parseInt(num, 10);
    return Number.isFinite(code) && code > 31 && code < 127000 ? String.fromCodePoint(code) : '';
  });
  out = out.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
    const code = Number.parseInt(hex, 16);
    return Number.isFinite(code) && code > 31 && code < 127000 ? String.fromCodePoint(code) : '';
  });
  return out;
}

function cleanPlainText(raw: string | undefined): string {
  if (!raw) return '';
  const withoutTags = raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(withoutTags).replace(/\s+/g, ' ').trim();
}

function extractImageUrl(item: CustomRssItem): string | undefined {
  const candidates: Array<{url: string; width: number}> = [];

  const collectMedia = (entry: unknown) => {
    if (!entry) return;
    const list = Array.isArray(entry) ? entry : [entry];
    for (const node of list) {
      if (!node || typeof node !== 'object') continue;
      const attrs = (node as {$?: Record<string, string>; url?: string}).$ ?? (node as Record<string, string>);
      const url = attrs?.url;
      if (typeof url === 'string' && url.startsWith('http')) {
        const w = Number.parseInt(attrs.width ?? '0', 10) || 400;
        candidates.push({url, width: w});
      }
    }
  };

  collectMedia(item.mediaContent);
  collectMedia(item.mediaThumbnail);
  collectMedia(item['media:content']);
  collectMedia(item['media:thumbnail']);

  if (item.enclosure?.url && item.enclosure.url.startsWith('http')) {
    if (!item.enclosure.type || item.enclosure.type.startsWith('image/')) {
      candidates.push({url: item.enclosure.url, width: 600});
    }
  }

  const htmlBlob = item['content:encoded'] ?? item.content ?? '';
  const imgMatch = htmlBlob.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
  if (imgMatch?.[1]) {
    candidates.push({url: imgMatch[1], width: 500});
  }

  const filtered = candidates
    .filter((c) => !/pixel|tracker|1x1|sprite|icon|logo/i.test(c.url))
    .sort((a, b) => b.width - a.width);

  if (filtered.length === 0) return undefined;
  return filtered[0].url.replace(/^http:\/\//i, 'https://');
}

function tokenizeHeadline(title: string): string[] {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 4 && !STOPWORDS.has(word));
}

function createId(url: string, title: string): string {
  let hash = 2166136261;
  const seed = `${url}|${title}`;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `art_${(hash >>> 0).toString(36)}`;
}

function countTermHits(haystack: string, terms: string[]): number {
  const lower = haystack.toLowerCase();
  let count = 0;
  for (const term of terms) {
    if (lower.includes(term)) count += 1;
  }
  return count;
}

function inferDesk(feedDesk: DeskCategory, title: string, summary: string): DeskCategory {
  const text = `${title} ${summary}`.toLowerCase();
  if (feedDesk !== 'world') return feedDesk;
  if (/\b(inflation|central bank|gdp|tariff|interest rate|stock|market|recession|economy|trade deal)\b/.test(text)) {
    return 'economy';
  }
  if (/\b(artificial intelligence|ai model|semiconductor|cyber|software|chipmaker|tech giant|robotics|quantum)\b/.test(text)) {
    return 'technology';
  }
  if (/\b(nasa|spacecraft|telescope|climate|fossil|species|scientist|researcher|genome|archaeolog)\b/.test(text)) {
    return 'science';
  }
  if (/\b(museum|exhibition|film|cinema|novel|architecture|orchestra|symphony|festival|theatre)\b/.test(text)) {
    return 'culture';
  }
  return feedDesk;
}

async function fetchSingleFeed(feed: FeedConfig): Promise<NewsArticle[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MeridianDispatch/1.0 (+https://meridian.news)',
        Accept: 'application/rss+xml, application/xml, text/xml, */*',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const xml = await res.text();
    const parsed = await parser.parseString(xml);
    const items = (parsed.items ?? []).slice(0, 14);
    const now = Date.now();

    const articles: NewsArticle[] = [];
    for (const item of items) {
      const title = cleanPlainText(item.title);
      const url = (item.link ?? '').trim();
      if (!title || !url || !url.startsWith('http')) continue;

      const rawSummary = cleanPlainText(item.contentSnippet ?? item.summary ?? item.content);
      const summary =
        rawSummary.length > 280
          ? `${rawSummary.slice(0, 277).replace(/\s+\S*$/, '')}…`
          : rawSummary || 'Full report available via the primary newsroom dispatch.';

      const parsedDate = Date.parse(item.isoDate ?? item.pubDate ?? '');
      const publishedMs = Number.isFinite(parsedDate) ? Math.min(parsedDate, now) : now - 3600_000;
      const ageHours = Math.max(0.1, (now - publishedMs) / 3600_000);
      if (ageHours > 96) continue;

      const desk = inferDesk(feed.desk, title, summary);
      const imageUrl = extractImageUrl(item);
      const author = cleanPlainText(item['dc:creator'] ?? item.creator ?? item.author) || undefined;
      const wordEstimate = Math.max(2, Math.min(9, Math.round((rawSummary.length || 300) / 110) + 2));

      const combinedText = `${title} ${summary}`;
      const crucialHits = countTermHits(combinedText, CRUCIAL_TERMS);
      const attractHits = countTermHits(combinedText, ATTRACTING_TERMS);

      const recencyBoost = Math.max(0, 40 - ageHours * 1.4);
      const baseCrucial = (recencyBoost + crucialHits * 11) * feed.authorityWeight;
      const baseAttract =
        recencyBoost * 0.65 +
        attractHits * 14 +
        (imageUrl ? 12 : 0) +
        (summary.length > 130 ? 8 : 0) +
        (desk === 'science' || desk === 'culture' || desk === 'technology' ? 10 : 0);

      articles.push({
        id: createId(url, title),
        title,
        summary,
        url,
        source: feed.source,
        desk,
        publishedAt: new Date(publishedMs).toISOString(),
        author,
        imageUrl,
        readingMinutes: wordEstimate,
        crucialScore: Math.round(baseCrucial),
        attractScore: Math.round(baseAttract),
        corroboratedBy: [],
        editorialLabel: 'Wire Report',
      });
    }
    return articles;
  } catch {
    return [];
  }
}

function clusterAndRankArticles(rawArticles: NewsArticle[]): NewsArticle[] {
  // Deduplicate identical URLs or near-identical titles
  const seenUrls = new Set<string>();
  const unique: NewsArticle[] = [];
  for (const art of rawArticles) {
    const cleanUrl = art.url.split('?')[0];
    if (seenUrls.has(cleanUrl)) continue;
    seenUrls.add(cleanUrl);
    unique.push(art);
  }

  const tokenList = unique.map((a) => new Set(tokenizeHeadline(a.title)));

  for (let i = 0; i < unique.length; i += 1) {
    const tokensA = tokenList[i];
    if (tokensA.size < 2) continue;
    const matches: CorroboratingSource[] = [];
    const seenSources = new Set<string>([unique[i].source]);

    for (let j = 0; j < unique.length; j += 1) {
      if (i === j) continue;
      if (seenSources.has(unique[j].source)) continue;
      const tokensB = tokenList[j];
      let overlap = 0;
      for (const t of tokensA) {
        if (tokensB.has(t)) overlap += 1;
      }
      if (overlap >= 3 || (overlap >= 2 && Math.min(tokensA.size, tokensB.size) <= 5)) {
        seenSources.add(unique[j].source);
        matches.push({
          source: unique[j].source,
          title: unique[j].title,
          url: unique[j].url,
        });
      }
    }

    unique[i].corroboratedBy = matches.slice(0, 4);
    if (matches.length > 0) {
      unique[i].crucialScore += matches.length * 26;
      unique[i].attractScore += matches.length * 6;
    }

    if (unique[i].corroboratedBy.length >= 2) {
      unique[i].editorialLabel = 'Multi-Source Lead';
    } else if (unique[i].crucialScore >= 52 || unique[i].corroboratedBy.length === 1) {
      unique[i].editorialLabel = 'Crucial Dispatch';
    } else if (unique[i].attractScore >= 48) {
      unique[i].editorialLabel = 'Feature & Discovery';
    } else {
      unique[i].editorialLabel = 'Wire Report';
    }
  }

  return unique.sort((a, b) => b.crucialScore - a.crucialScore);
}

async function buildEdition(forceRefresh = false): Promise<EditionResponse> {
  const now = Date.now();
  if (!forceRefresh && cachedEdition && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedEdition;
  }

  if (inflightRefresh) {
    return inflightRefresh;
  }

  inflightRefresh = (async () => {
    try {
      const results = await Promise.all(FEEDS.map((feed) => fetchSingleFeed(feed)));
      const flat = results.flat();
      const ranked = clusterAndRankArticles(flat);
      const activeSources = Array.from(new Set(ranked.map((a) => a.source)));

      const edition: EditionResponse = {
        updatedAt: new Date().toISOString(),
        totalSources: activeSources.length,
        sourceNames: activeSources,
        articles: ranked.slice(0, 80),
      };

      if (edition.articles.length > 0) {
        cachedEdition = edition;
        cacheTimestamp = Date.now();
      }
      return cachedEdition ?? edition;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

async function fetchArticlePreview(targetUrl: string): Promise<ArticlePreviewResponse> {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(targetUrl);
  } catch {
    throw new Error('Invalid article URL.');
  }

  if (parsedUrl.protocol !== 'https:' || !ALLOWED_PREVIEW_HOSTS.has(parsedUrl.hostname)) {
    throw new Error('Preview unavailable for this domain.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MeridianDispatch/1.0 (+https://meridian.news)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    clearTimeout(timer);
    if (!res.ok) {
      return {url: targetUrl, paragraphs: []};
    }

    const html = await res.text();
    const paragraphs: string[] = [];

    const ogDesc =
      html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)?.[1] ??
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i)?.[1];
    if (ogDesc) {
      const cleaned = cleanPlainText(ogDesc);
      if (cleaned.length > 40) paragraphs.push(cleaned);
    }

    const bodyMatches = html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi);
    for (const match of bodyMatches) {
      const text = cleanPlainText(match[1]);
      if (
        text.length >= 90 &&
        text.length <= 650 &&
        !/cookie|subscribe|sign in|javascript|newsletter|all rights reserved|privacy policy/i.test(text)
      ) {
        const duplicate = paragraphs.some(
          (p) => p.slice(0, 45).toLowerCase() === text.slice(0, 45).toLowerCase(),
        );
        if (!duplicate) {
          paragraphs.push(text);
        }
      }
      if (paragraphs.length >= 4) break;
    }

    return {
      url: targetUrl,
      paragraphs,
    };
  } catch {
    clearTimeout(timer);
    return {url: targetUrl, paragraphs: []};
  }
}

async function startServer() {
  const app = express();

  app.get('/api/news', async (req, res) => {
    try {
      const force = req.query.refresh === '1' || req.query.refresh === 'true';
      const edition = await buildEdition(force);
      res.json(edition);
    } catch {
      res.status(502).json({error: 'Unable to reach live news wires at this moment.'});
    }
  });

  app.get('/api/article-preview', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!rawUrl) {
      res.status(400).json({error: 'Missing url parameter.'});
      return;
    }
    try {
      const preview = await fetchArticlePreview(rawUrl);
      res.json(preview);
    } catch (err) {
      res.status(400).json({error: err instanceof Error ? err.message : 'Preview unavailable.'});
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian Dispatch running on http://localhost:${PORT}`);
    // Pre-warm the news cache on boot
    void buildEdition(false);
  });
}

void startServer();
