export type DeskCategory = 'world' | 'economy' | 'technology' | 'science' | 'culture';

export type NewsLens = 'edition' | 'crucial' | 'attracting' | 'latest';

export interface CorroboratingSource {
  source: string;
  title: string;
  url: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  url: string;
  source: string;
  desk: DeskCategory;
  publishedAt: string;
  author?: string;
  imageUrl?: string;
  readingMinutes: number;
  crucialScore: number;
  attractScore: number;
  corroboratedBy: CorroboratingSource[];
  editorialLabel: 'Multi-Source Lead' | 'Crucial Dispatch' | 'Feature & Discovery' | 'Wire Report';
}

export interface EditionResponse {
  updatedAt: string;
  totalSources: number;
  sourceNames: string[];
  articles: NewsArticle[];
}

export interface ArticlePreviewResponse {
  url: string;
  paragraphs: string[];
  byline?: string;
  publishedLabel?: string;
}
