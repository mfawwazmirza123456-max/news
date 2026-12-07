import type {CorroboratingSource, DeskCategory, EditionResponse, NewsArticle} from '../types/news';

interface Rss2JsonItem {
  title?: string;
  pubDate?: string;
  link?: string;
  author?: string;
  thumbnail?: string;
  description?: string;
  content?: string;
  enclosure?: {link?: string; type?: string};
}

interface Rss2JsonResponse {
  status?: string;
  items?: Rss2JsonItem[];
}

interface SpaceflightArticle {
  id: number;
  title: string;
  url: string;
  image_url?: string;
  news_site?: string;
  summary?: string;
  published_at: string;
}

interface HnItem {
  id: number;
  title?: string;
  url?: string;
  score?: number;
  time?: number;
  by?: string;
}

const CLIENT_RSS_FEEDS: Array<{url: string; source: string; desk: DeskCategory}> = [
  {url: 'https://feeds.bbci.co.uk/news/world/rss.xml', source: 'BBC News', desk: 'world'},
  {url: 'https://www.theguardian.com/world/rss', source: 'The Guardian', desk: 'world'},
  {url: 'https://feeds.npr.org/1001/rss.xml', source: 'NPR', desk: 'world'},
  {url: 'https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml', source: 'The New York Times', desk: 'world'},
  {url: 'https://feeds.bbci.co.uk/news/business/rss.xml', source: 'BBC Business', desk: 'economy'},
  {url: 'https://feeds.arstechnica.com/arstechnica/index', source: 'Ars Technica', desk: 'technology'},
  {url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', source: 'BBC Science', desk: 'science'},
  {url: 'https://www.theguardian.com/culture/rss', source: 'The Guardian Culture', desk: 'culture'},
];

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
];

const ATTRACTING_TERMS = [
  'discovery', 'breakthrough', 'ancient', 'telescope', 'space', 'ocean', 'deep',
  'species', 'quantum', 'robot', 'brain', 'memory', 'mystery', 'secret', 'century',
  'architecture', 'museum', 'lost', 'rare', 'remarkable', 'planet', 'moon', 'mars',
  'genome', 'evolution', 'fossil', 'art', 'cinema', 'design', 'future', 'unprecedented',
];

function stripHtmlToText(raw?: string): string {
  if (!raw) return '';
  const withoutTags = raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  const textarea = document.createElement('textarea');
  textarea.innerHTML = withoutTags;
  return (textarea.value || withoutTags).replace(/\s+/g, ' ').trim();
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

function tokenizeHeadline(title: string): string[] {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w));
}

function countTermHits(text: string, terms: string[]): number {
  const lower = text.toLowerCase();
  let count = 0;
  for (const term of terms) {
    if (lower.includes(term)) count += 1;
  }
  return count;
}

function inferDesk(baseDesk: DeskCategory, title: string, summary: string): DeskCategory {
  if (baseDesk !== 'world') return baseDesk;
  const text = `${title} ${summary}`.toLowerCase();
  if (/\b(inflation|central bank|gdp|tariff|interest rate|stock|market|economy|trade)\b/.test(text)) {
    return 'economy';
  }
  if (/\b(artificial intelligence|ai model|semiconductor|cyber|software|robotics|quantum)\b/.test(text)) {
    return 'technology';
  }
  if (/\b(nasa|spacecraft|telescope|climate|fossil|species|scientist|genome)\b/.test(text)) {
    return 'science';
  }
  if (/\b(museum|exhibition|film|cinema|novel|architecture|orchestra|festival)\b/.test(text)) {
    return 'culture';
  }
  return baseDesk;
}

async function fetchViaRss2Json(feed: {
  url: string;
  source: string;
  desk: DeskCategory;
}): Promise<NewsArticle[]> {
  try {
    const endpoint = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`;
    const res = await fetch(endpoint, {signal: AbortSignal.timeout(5500)});
    if (!res.ok) return [];
    const data: Rss2JsonResponse = await res.json();
    if (data.status !== 'ok' || !Array.isArray(data.items)) return [];

    const now = Date.now();
    const out: NewsArticle[] = [];

    for (const item of data.items) {
      const title = stripHtmlToText(item.title);
      const url = (item.link ?? '').trim();
      if (!title || !url.startsWith('http')) continue;

      const rawSummary = stripHtmlToText(item.description ?? item.content);
      const summary =
        rawSummary.length > 280
          ? `${rawSummary.slice(0, 277).replace(/\s+\S*$/, '')}…`
          : rawSummary || 'Full report available via the primary newsroom dispatch.';

      const parsedMs = Date.parse((item.pubDate ?? '').replace(' ', 'T') + 'Z');
      const publishedMs = Number.isFinite(parsedMs) ? Math.min(parsedMs, now) : now - 3600_000;
      const ageHours = Math.max(0.1, (now - publishedMs) / 3600_000);
      const desk = inferDesk(feed.desk, title, summary);

      const imageCandidate = item.thumbnail || item.enclosure?.link;
      const imageUrl =
        imageCandidate && imageCandidate.startsWith('http')
          ? imageCandidate.replace(/^http:\/\//i, 'https://')
          : undefined;

      const combined = `${title} ${summary}`;
      const recency = Math.max(0, 40 - ageHours * 1.4);
      const crucialScore = Math.round(recency + countTermHits(combined, CRUCIAL_TERMS) * 11);
      const attractScore = Math.round(
        recency * 0.65 +
          countTermHits(combined, ATTRACTING_TERMS) * 14 +
          (imageUrl ? 12 : 0) +
          (desk === 'science' || desk === 'culture' || desk === 'technology' ? 10 : 0),
      );

      out.push({
        id: createId(url, title),
        title,
        summary,
        url,
        source: feed.source,
        desk,
        publishedAt: new Date(publishedMs).toISOString(),
        author: stripHtmlToText(item.author) || undefined,
        imageUrl,
        readingMinutes: Math.max(2, Math.min(8, Math.round((rawSummary.length || 260) / 110) + 2)),
        crucialScore,
        attractScore,
        corroboratedBy: [],
        editorialLabel: 'Wire Report',
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchSpaceflightScience(): Promise<NewsArticle[]> {
  try {
    const res = await fetch('https://api.spaceflightnewsapi.net/v4/articles/?limit=15', {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data: {results?: SpaceflightArticle[]} = await res.json();
    const results = data.results ?? [];
    const now = Date.now();

    return results
      .filter((item) => item.title && item.url?.startsWith('http'))
      .map((item) => {
        const publishedMs = Date.parse(item.published_at) || now - 3600_000;
        const ageHours = Math.max(0.1, (now - publishedMs) / 3600_000);
        const summary =
          item.summary && item.summary.length > 260
            ? `${item.summary.slice(0, 257).replace(/\s+\S*$/, '')}…`
            : item.summary || 'Space and aerospace science dispatch.';

        const recency = Math.max(0, 38 - ageHours * 1.2);
        return {
          id: createId(item.url, item.title),
          title: item.title,
          summary,
          url: item.url,
          source: item.news_site || 'Spaceflight News',
          desk: 'science' as DeskCategory,
          publishedAt: new Date(publishedMs).toISOString(),
          imageUrl: item.image_url?.replace(/^http:\/\//i, 'https://'),
          readingMinutes: 4,
          crucialScore: Math.round(recency + countTermHits(`${item.title} ${summary}`, CRUCIAL_TERMS) * 10),
          attractScore: Math.round(recency * 0.7 + 26),
          corroboratedBy: [],
          editorialLabel: 'Feature & Discovery' as const,
        };
      });
  } catch {
    return [];
  }
}

async function fetchHackerNewsTech(): Promise<NewsArticle[]> {
  try {
    const topRes = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json', {
      signal: AbortSignal.timeout(4500),
    });
    if (!topRes.ok) return [];
    const ids: number[] = (await topRes.json()).slice(0, 12);
    const items = await Promise.all(
      ids.map(async (id) => {
        try {
          const r = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
            signal: AbortSignal.timeout(3500),
          });
          return r.ok ? ((await r.json()) as HnItem) : null;
        } catch {
          return null;
        }
      }),
    );

    const out: NewsArticle[] = [];
    for (const item of items) {
      if (!item?.title || !item.url || !item.url.startsWith('http')) continue;
      let domain = 'Technology Dispatch';
      try {
        domain = new URL(item.url).hostname.replace(/^www\./, '');
      } catch {
        // Ignore parse issues
      }
      const publishedMs = item.time ? item.time * 1000 : Date.now() - 3600_000;
      const scoreBoost = Math.min(28, Math.round((item.score ?? 40) / 15));

      out.push({
        id: createId(item.url, item.title),
        title: item.title,
        summary: `Featured technology discussion (${item.score ?? 0} reader upvotes on ${domain}).`,
        url: item.url,
        source: domain,
        desk: 'technology',
        publishedAt: new Date(publishedMs).toISOString(),
        author: item.by,
        readingMinutes: 4,
        crucialScore: 22 + Math.round(scoreBoost * 0.7),
        attractScore: 30 + scoreBoost,
        corroboratedBy: [],
        editorialLabel: 'Feature & Discovery',
      });
    }
    return out;
  } catch {
    return [];
  }
}

export async function fetchClientSideEdition(): Promise<EditionResponse> {
  const [rssGroups, spaceArticles, hnArticles] = await Promise.all([
    Promise.all(CLIENT_RSS_FEEDS.map((feed) => fetchViaRss2Json(feed))),
    fetchSpaceflightScience(),
    fetchHackerNewsTech(),
  ]);

  const raw = [...rssGroups.flat(), ...spaceArticles, ...hnArticles];
  const seenUrls = new Set<string>();
  const unique: NewsArticle[] = [];

  for (const art of raw) {
    const cleanUrl = art.url.split('?')[0];
    if (seenUrls.has(cleanUrl)) continue;
    seenUrls.add(cleanUrl);
    unique.push(art);
  }

  const tokens = unique.map((a) => new Set(tokenizeHeadline(a.title)));
  for (let i = 0; i < unique.length; i += 1) {
    const tA = tokens[i];
    if (tA.size < 2) continue;
    const matches: CorroboratingSource[] = [];
    const seenSources = new Set<string>([unique[i].source]);

    for (let j = 0; j < unique.length; j += 1) {
      if (i === j || seenSources.has(unique[j].source)) continue;
      let overlap = 0;
      for (const word of tA) {
        if (tokens[j].has(word)) overlap += 1;
      }
      if (overlap >= 3 || (overlap >= 2 && Math.min(tA.size, tokens[j].size) <= 5)) {
        seenSources.add(unique[j].source);
        matches.push({source: unique[j].source, title: unique[j].title, url: unique[j].url});
      }
    }

    unique[i].corroboratedBy = matches.slice(0, 4);
    if (matches.length > 0) {
      unique[i].crucialScore += matches.length * 26;
      unique[i].attractScore += matches.length * 6;
    }

    if (unique[i].corroboratedBy.length >= 2) {
      unique[i].editorialLabel = 'Multi-Source Lead';
    } else if (unique[i].crucialScore >= 50 || unique[i].corroboratedBy.length === 1) {
      unique[i].editorialLabel = 'Crucial Dispatch';
    } else if (unique[i].attractScore >= 46) {
      unique[i].editorialLabel = 'Feature & Discovery';
    }
  }

  const sorted = unique.sort((a, b) => b.crucialScore - a.crucialScore).slice(0, 80);
  if (sorted.length === 0) {
    throw new Error('Could not reach live news wires.');
  }

  const sourceNames = Array.from(new Set(sorted.map((a) => a.source)));
  return {
    updatedAt: new Date().toISOString(),
    totalSources: sourceNames.length,
    sourceNames,
    articles: sorted,
  };
}
