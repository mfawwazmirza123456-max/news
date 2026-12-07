import {useEffect} from 'react';
import {Trash2, X} from 'lucide-react';
import type {NewsArticle} from '../types/news';
import {DESK_LABELS, formatRelativeTime} from '../utils/editorialAssets';

interface SavedDrawerProps {
  open: boolean;
  savedArticles: NewsArticle[];
  onClose: () => void;
  onSelectArticle: (article: NewsArticle) => void;
  onRemoveSaved: (article: NewsArticle) => void;
}

export function SavedDrawer({
  open,
  savedArticles,
  onClose,
  onSelectArticle,
  onRemoveSaved,
}: SavedDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1C1917]/45 dark:bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full overflow-y-auto bg-[#FBF9F5] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F2EB] border-l border-[#DFD9CE] dark:border-[#2E2924] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DFD9CE] dark:border-[#2E2924]">
          <h2 id="saved-drawer-title" className="font-serif text-xl font-semibold">
            Saved Briefs
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved briefs"
            className="p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F2EB] hover:bg-[#EBE6DF] dark:hover:bg-[#231F1B] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 px-6 py-4">
          {savedArticles.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-serif text-lg text-[#1C1917] dark:text-[#F5F2EB]">
                Your reading folder is empty
              </p>
              <p className="mt-2 text-xs text-[#57534E] dark:text-[#A8A29E] max-w-xs mx-auto leading-relaxed">
                Bookmark crucial dispatches or intriguing features from any desk to keep them ready for later reading.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#DFD9CE] dark:divide-[#2E2924]">
              {savedArticles.map((article) => (
                <li key={article.id} className="py-4 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#78716C] dark:text-[#A8A29E]">
                      <span className="text-[#9A3412] dark:text-[#FDBA74] font-medium">
                        {DESK_LABELS[article.desk]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{article.source}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatRelativeTime(article.publishedAt)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectArticle(article);
                      }}
                      className="mt-1.5 text-left font-serif text-base font-medium leading-snug text-[#1C1917] dark:text-[#F5F2EB] hover:text-[#9A3412] dark:hover:text-[#FDBA74] transition-colors cursor-pointer"
                    >
                      {article.title}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveSaved(article)}
                    aria-label={`Remove ${article.title} from saved briefs`}
                    className="p-2 text-[#78716C] hover:text-[#9A3412] dark:hover:text-[#FDBA74] transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
