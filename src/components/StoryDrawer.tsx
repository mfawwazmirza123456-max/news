import {useEffect, useState} from 'react';
import {Bookmark, ExternalLink, X} from 'lucide-react';
import type {ArticlePreviewResponse, NewsArticle} from '../types/news';
import {DESK_LABELS, formatRelativeTime} from '../utils/editorialAssets';
import {ArticleImage} from './ArticleImage';

interface StoryDrawerProps {
  article: NewsArticle | null;
  isSaved: boolean;
  onToggleSave: (article: NewsArticle) => void;
  onClose: () => void;
}

export function StoryDrawer({article, isSaved, onToggleSave, onClose}: StoryDrawerProps) {
  const [paragraphs, setParagraphs] = useState<string[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);

  useEffect(() => {
    if (!article) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [article, onClose]);

  useEffect(() => {
    if (!article) {
      setParagraphs([]);
      return;
    }

    let cancelled = false;
    setLoadingPreview(true);
    setParagraphs([]);

    fetch(`/api/article-preview?url=${encodeURIComponent(article.url)}`)
      .then((res) => {
        const ct = res.headers.get('content-type') ?? '';
        if (!res.ok || !ct.includes('application/json')) {
          return Promise.reject(new Error('Preview unavailable'));
        }
        return res.json();
      })
      .then((data: ArticlePreviewResponse) => {
        if (!cancelled && Array.isArray(data.paragraphs)) {
          setParagraphs(data.paragraphs);
        }
      })
      .catch(() => {
        if (!cancelled) setParagraphs([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [article]);

  if (!article) return null;

  const openingText = paragraphs[0] ?? article.summary;
  const extraParagraphs = paragraphs.slice(1);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1C1917]/45 dark:bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-drawer-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl h-full overflow-y-auto bg-[#FBF9F5] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F2EB] border-l border-[#DFD9CE] dark:border-[#2E2924] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 sm:px-8 py-4 bg-[#FBF9F5]/95 dark:bg-[#141210]/95 backdrop-blur-sm border-b border-[#DFD9CE] dark:border-[#2E2924]">
          <div className="flex items-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E] truncate">
            <span className="font-semibold text-[#9A3412] dark:text-[#FDBA74]">
              {DESK_LABELS[article.desk]}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{article.source}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close briefing"
            className="p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F2EB] hover:bg-[#EBE6DF] dark:hover:bg-[#231F1B] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <article className="px-6 sm:px-8 py-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
            <span>{article.editorialLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatRelativeTime(article.publishedAt)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{article.readingMinutes} min read</span>
            {article.author && (
              <>
                <span aria-hidden="true">·</span>
                <span>By {article.author}</span>
              </>
            )}
          </div>

          <h2
            id="story-drawer-title"
            className="mt-4 font-serif text-3xl sm:text-4xl font-semibold leading-[1.15] text-[#1C1917] dark:text-[#F5F2EB]"
          >
            {article.title}
          </h2>

          <div className="mt-6 overflow-hidden rounded-md border border-[#DFD9CE] dark:border-[#2E2924]">
            <ArticleImage
              src={article.imageUrl}
              desk={article.desk}
              alt={article.title}
              className="w-full aspect-[16/10] object-cover"
            />
          </div>

          <div className="mt-8 space-y-5 max-w-[65ch] text-[16px] leading-[1.78] text-[#292524] dark:text-[#E7E5E4]">
            <p className="first-letter:text-5xl first-letter:font-serif first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none first-letter:text-[#9A3412] dark:first-letter:text-[#FDBA74]">
              {openingText}
            </p>

            {loadingPreview && (
              <div className="space-y-3 pt-2 animate-pulse" aria-label="Loading dispatch excerpt">
                <div className="h-4 bg-[#EBE6DF] dark:bg-[#231F1B] rounded w-full" />
                <div className="h-4 bg-[#EBE6DF] dark:bg-[#231F1B] rounded w-5/6" />
                <div className="h-4 bg-[#EBE6DF] dark:bg-[#231F1B] rounded w-4/6" />
              </div>
            )}

            {!loadingPreview &&
              extraParagraphs.map((para, idx) => (
                <p key={idx} className="text-[#44403C] dark:text-[#D6D3CD]">
                  {para}
                </p>
              ))}
          </div>

          {article.corroboratedBy.length > 0 && (
            <section className="mt-8 pt-6 border-t border-[#DFD9CE] dark:border-[#2E2924]">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
                Multi-Newsroom Corroboration
              </h3>
              <ul className="mt-3 divide-y divide-[#DFD9CE]/70 dark:divide-[#2E2924]/70">
                {article.corroboratedBy.map((cor) => (
                  <li key={cor.url} className="py-3">
                    <a
                      href={cor.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-4 text-sm hover:text-[#9A3412] dark:hover:text-[#FDBA74] transition-colors"
                    >
                      <div>
                        <span className="block text-xs font-medium text-[#78716C] dark:text-[#A8A29E]">
                          {cor.source}
                        </span>
                        <span className="font-serif text-base text-[#1C1917] dark:text-[#F5F2EB] group-hover:text-[#9A3412] dark:group-hover:text-[#FDBA74]">
                          {cor.title}
                        </span>
                      </div>
                      <ExternalLink className="w-4 h-4 shrink-0 mt-1 opacity-60 group-hover:opacity-100" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-10 pt-6 border-t border-[#DFD9CE] dark:border-[#2E2924] flex flex-wrap items-center gap-3">
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[40px] text-xs font-semibold text-[#FBF9F5] bg-[#1C1917] hover:bg-[#9A3412] dark:bg-[#F5F2EB] dark:text-[#141210] dark:hover:bg-[#EA580C] dark:hover:text-[#FBF9F5] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <span>Read Full Report on {article.source}</span>
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={2} />
            </a>

            <button
              type="button"
              onClick={() => onToggleSave(article)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSaved
                  ? 'border-[#9A3412] text-[#9A3412] bg-[#9A3412]/8 dark:border-[#FDBA74] dark:text-[#FDBA74] dark:bg-[#FDBA74]/10'
                  : 'border-[#DFD9CE] dark:border-[#2E2924] text-[#44403C] dark:text-[#D6D3CD] hover:border-[#1C1917] dark:hover:border-[#F5F2EB]'
              }`}
            >
              <Bookmark
                className="w-3.5 h-3.5"
                strokeWidth={1.75}
                fill={isSaved ? 'currentColor' : 'none'}
              />
              <span>{isSaved ? 'Saved to Briefs' : 'Save Brief'}</span>
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
