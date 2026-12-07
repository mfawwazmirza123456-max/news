import {Bookmark, ArrowUpRight} from 'lucide-react';
import type {DeskCategory, NewsArticle, NewsLens} from '../types/news';
import {DESK_LABELS, formatRelativeTime} from '../utils/editorialAssets';
import {ArticleImage} from './ArticleImage';

interface FrontPageProps {
  articles: NewsArticle[];
  attractingSidebar: NewsArticle[];
  activeLens: NewsLens;
  activeDesk: DeskCategory | 'all';
  savedIds: Set<string>;
  onSelectArticle: (article: NewsArticle) => void;
  onToggleSave: (article: NewsArticle) => void;
  onResetFilters: () => void;
}

function getSectionHeading(lens: NewsLens, desk: DeskCategory | 'all'): string {
  const deskPrefix = desk === 'all' ? '' : `${DESK_LABELS[desk]} · `;
  switch (lens) {
    case 'crucial':
      return `${deskPrefix}Most Crucial Developments`;
    case 'attracting':
      return `${deskPrefix}Most Attracting Features & Discoveries`;
    case 'latest':
      return `${deskPrefix}Latest Wire Dispatches`;
    default:
      return desk === 'all' ? 'Crucial Developments' : `${DESK_LABELS[desk]} Desk`;
  }
}

export function FrontPage({
  articles,
  attractingSidebar,
  activeLens,
  activeDesk,
  savedIds,
  onSelectArticle,
  onToggleSave,
  onResetFilters,
}: FrontPageProps) {
  if (articles.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-20 text-center">
        <h2 className="font-serif text-2xl font-medium text-[#1C1917] dark:text-[#F5F2EB]">
          No dispatches match your current filter
        </h2>
        <p className="mt-2 text-sm text-[#57534E] dark:text-[#A8A29E] max-w-md mx-auto">
          Try clearing your search query or switching back to the full global edition.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-6 px-5 py-2.5 text-xs font-semibold text-[#FBF9F5] bg-[#1C1917] hover:bg-[#9A3412] dark:bg-[#F5F2EB] dark:text-[#141210] dark:hover:bg-[#EA580C] dark:hover:text-[#FBF9F5] rounded-md transition-colors cursor-pointer"
        >
          Reset Edition Filters
        </button>
      </div>
    );
  }

  const lead = articles[0];
  const spotlights = articles.slice(1, 4);
  const wireItems = articles.slice(4, 24);

  const isLeadSaved = savedIds.has(lead.id);

  return (
    <main id="top" className="max-w-[1280px] mx-auto px-4 sm:px-8 py-8 sm:py-10">
      {/* Tier 1: Lead Story */}
      <article className="pb-10 border-b border-[#DFD9CE] dark:border-[#2E2924]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
                <span className="font-semibold text-[#9A3412] dark:text-[#FDBA74]">
                  {lead.editorialLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>{DESK_LABELS[lead.desk]}</span>
                <span aria-hidden="true">·</span>
                <span>{lead.source}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatRelativeTime(lead.publishedAt)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{lead.readingMinutes} min read</span>
              </div>

              <h1 className="mt-4 font-serif text-[clamp(1.95rem,3.3vw,3.1rem)] font-semibold leading-[1.12] tracking-[-0.015em] text-[#1C1917] dark:text-[#F5F2EB]">
                <button
                  type="button"
                  onClick={() => onSelectArticle(lead)}
                  className="text-left hover:text-[#9A3412] dark:hover:text-[#FDBA74] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9A3412]"
                >
                  {lead.title}
                </button>
              </h1>

              <p className="mt-4 text-base sm:text-[17px] leading-[1.65] text-[#44403C] dark:text-[#D6D3CD] max-w-[62ch]">
                {lead.summary}
              </p>

              {lead.corroboratedBy.length > 0 && (
                <p className="mt-4 text-xs text-[#57534E] dark:text-[#A8A29E]">
                  Also reported by{' '}
                  <span className="font-medium text-[#1C1917] dark:text-[#F5F2EB]">
                    {lead.corroboratedBy.map((c) => c.source).join(', ')}
                  </span>
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onSelectArticle(lead)}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[40px] text-xs font-semibold text-[#FBF9F5] bg-[#1C1917] hover:bg-[#9A3412] dark:bg-[#F5F2EB] dark:text-[#141210] dark:hover:bg-[#EA580C] dark:hover:text-[#FBF9F5] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Read Briefing</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
              </button>

              <button
                type="button"
                onClick={() => onToggleSave(lead)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-medium border rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  isLeadSaved
                    ? 'border-[#9A3412] text-[#9A3412] bg-[#9A3412]/8 dark:border-[#FDBA74] dark:text-[#FDBA74] dark:bg-[#FDBA74]/10'
                    : 'border-[#DFD9CE] dark:border-[#2E2924] text-[#44403C] dark:text-[#D6D3CD] hover:border-[#1C1917] dark:hover:border-[#F5F2EB]'
                }`}
              >
                <Bookmark
                  className="w-3.5 h-3.5"
                  strokeWidth={1.75}
                  fill={isLeadSaved ? 'currentColor' : 'none'}
                />
                <span>{isLeadSaved ? 'Saved' : 'Save Brief'}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col">
            <button
              type="button"
              onClick={() => onSelectArticle(lead)}
              className="group relative block w-full flex-1 overflow-hidden rounded-md border border-[#DFD9CE] dark:border-[#2E2924] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9A3412]"
            >
              <ArticleImage
                src={lead.imageUrl}
                desk={lead.desk}
                alt={lead.title}
                className="w-full h-64 sm:h-80 lg:h-full lg:min-h-[360px] object-cover transition-transform duration-300 group-hover:scale-[1.015]"
              />
            </button>
            <p className="mt-2 text-xs font-serif italic text-[#78716C] dark:text-[#A8A29E]">
              Fig. 1 — {lead.source} dispatch coverage · {DESK_LABELS[lead.desk]} desk
            </p>
          </div>
        </div>
      </article>

      {/* Tier 2: Crucial & Attracting Spotlights */}
      {spotlights.length > 0 && (
        <section
          aria-label="Featured dispatches"
          className="py-10 border-b border-[#DFD9CE] dark:border-[#2E2924]"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#DFD9CE] dark:divide-[#2E2924]">
            {spotlights.map((item, idx) => {
              const saved = savedIds.has(item.id);
              return (
                <article
                  key={item.id}
                  className={`flex flex-col justify-between gap-4 ${
                    idx === 0
                      ? 'pb-8 md:pb-0 md:pr-8'
                      : idx === 1
                        ? 'py-8 md:py-0 md:px-8'
                        : 'pt-8 md:pt-0 md:pl-8'
                  }`}
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectArticle(item)}
                      className="group block w-full overflow-hidden rounded-md border border-[#DFD9CE] dark:border-[#2E2924] cursor-pointer"
                    >
                      <ArticleImage
                        src={item.imageUrl}
                        desk={item.desk}
                        alt={item.title}
                        className="w-full aspect-[4/3] object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </button>

                    <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
                      <span className="font-medium text-[#9A3412] dark:text-[#FDBA74]">
                        {DESK_LABELS[item.desk]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.source}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatRelativeTime(item.publishedAt)}
                      </span>
                    </div>

                    <h2 className="mt-2 font-serif text-xl font-semibold leading-snug text-[#1C1917] dark:text-[#F5F2EB]">
                      <button
                        type="button"
                        onClick={() => onSelectArticle(item)}
                        className="text-left hover:text-[#9A3412] dark:hover:text-[#FDBA74] transition-colors duration-150 cursor-pointer"
                      >
                        {item.title}
                      </button>
                    </h2>

                    <p className="mt-2.5 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E] line-clamp-3">
                      {item.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 text-xs">
                    <span className="text-[#78716C] dark:text-[#A8A29E] font-mono tabular-nums">
                      {item.corroboratedBy.length > 0
                        ? `${item.corroboratedBy.length + 1} outlets reporting`
                        : `${item.readingMinutes} min read`}
                    </span>

                    <button
                      type="button"
                      onClick={() => onToggleSave(item)}
                      aria-label={saved ? 'Remove from saved briefs' : 'Save brief'}
                      className={`inline-flex items-center gap-1 py-1 px-2 rounded transition-colors cursor-pointer ${
                        saved
                          ? 'text-[#9A3412] dark:text-[#FDBA74] font-medium'
                          : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F2EB]'
                      }`}
                    >
                      <Bookmark
                        className="w-3.5 h-3.5"
                        strokeWidth={1.75}
                        fill={saved ? 'currentColor' : 'none'}
                      />
                      <span>{saved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Tier 3: Asymmetric 70/30 Broadsheet Body */}
      <section className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        {/* Left 70%: Crucial Wire */}
        <div className="lg:col-span-8">
          <div className="pb-4 border-b border-[#1C1917] dark:border-[#F5F2EB] flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
              {getSectionHeading(activeLens, activeDesk)}
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#78716C] dark:text-[#A8A29E] whitespace-nowrap">
              {wireItems.length} dispatches
            </span>
          </div>

          {wireItems.length === 0 ? (
            <p className="py-8 text-sm text-[#57534E] dark:text-[#A8A29E]">
              All stories for this selection are highlighted above.
            </p>
          ) : (
            <div className="divide-y divide-[#DFD9CE] dark:divide-[#2E2924]">
              {wireItems.map((article) => {
                const saved = savedIds.has(article.id);
                return (
                  <article
                    key={article.id}
                    className="py-6 flex flex-col sm:flex-row sm:items-start justify-between gap-5"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
                        <span className="font-medium text-[#1C1917] dark:text-[#F5F2EB]">
                          {DESK_LABELS[article.desk]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{article.source}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatRelativeTime(article.publishedAt)}
                        </span>
                        {article.corroboratedBy.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#9A3412] dark:text-[#FDBA74] font-medium">
                              Corroborated ({article.corroboratedBy.length + 1} outlets)
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-2 font-serif text-xl font-medium leading-snug text-[#1C1917] dark:text-[#F5F2EB]">
                        <button
                          type="button"
                          onClick={() => onSelectArticle(article)}
                          className="text-left hover:text-[#9A3412] dark:hover:text-[#FDBA74] transition-colors duration-150 cursor-pointer"
                        >
                          {article.title}
                        </button>
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E] line-clamp-2 max-w-[68ch]">
                        {article.summary}
                      </p>

                      <div className="mt-3 flex items-center gap-4 text-xs">
                        <button
                          type="button"
                          onClick={() => onSelectArticle(article)}
                          className="font-medium text-[#1C1917] dark:text-[#F5F2EB] hover:text-[#9A3412] dark:hover:text-[#FDBA74] transition-colors cursor-pointer"
                        >
                          Open Briefing
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleSave(article)}
                          className={`inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            saved
                              ? 'text-[#9A3412] dark:text-[#FDBA74] font-medium'
                              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F2EB]'
                          }`}
                        >
                          <Bookmark
                            className="w-3.5 h-3.5"
                            strokeWidth={1.75}
                            fill={saved ? 'currentColor' : 'none'}
                          />
                          <span>{saved ? 'Saved' : 'Save'}</span>
                        </button>
                      </div>
                    </div>

                    {article.imageUrl && (
                      <button
                        type="button"
                        onClick={() => onSelectArticle(article)}
                        className="sm:w-36 sm:shrink-0 overflow-hidden rounded-md border border-[#DFD9CE] dark:border-[#2E2924] cursor-pointer"
                      >
                        <ArticleImage
                          src={article.imageUrl}
                          desk={article.desk}
                          alt={article.title}
                          className="w-full aspect-[4/3] object-cover"
                        />
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 30%: Attracting & Deep Reads Sidebar */}
        <aside aria-label="Attracting and must-read features" className="lg:col-span-4">
          <div className="pb-4 border-b border-[#1C1917] dark:border-[#F5F2EB]">
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
              Attracting &amp; Must-Read
            </h2>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
            Standout discoveries, scientific breakthroughs, and compelling human stories from today’s edition.
          </p>

          <ol className="mt-4 divide-y divide-[#DFD9CE] dark:divide-[#2E2924]">
            {attractingSidebar.map((feature, index) => (
              <li key={feature.id} className="py-5">
                <div className="flex items-start gap-4">
                  <span className="font-mono text-sm font-medium tabular-nums text-[#9A3412] dark:text-[#FDBA74] pt-0.5 shrink-0">
                    {String(index + 1).padStart(2, '0')}.
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#78716C] dark:text-[#A8A29E]">
                      <span>{DESK_LABELS[feature.desk]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{feature.source}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{feature.readingMinutes} min</span>
                    </div>

                    <h3 className="mt-1.5 font-serif text-base font-medium leading-snug text-[#1C1917] dark:text-[#F5F2EB]">
                      <button
                        type="button"
                        onClick={() => onSelectArticle(feature)}
                        className="text-left hover:text-[#9A3412] dark:hover:text-[#FDBA74] transition-colors duration-150 cursor-pointer"
                      >
                        {feature.title}
                      </button>
                    </h3>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </section>
    </main>
  );
}
