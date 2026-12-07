import {useCallback, useEffect, useMemo, useState} from 'react';
import {EditionToolbar} from './components/EditionToolbar';
import {FrontPage} from './components/FrontPage';
import {Header} from './components/Header';
import {SavedDrawer} from './components/SavedDrawer';
import {StoryDrawer} from './components/StoryDrawer';
import type {DeskCategory, EditionResponse, NewsArticle, NewsLens} from './types/news';
import {fetchClientSideEdition} from './utils/clientWireFallback';

const SAVED_STORAGE_KEY = 'meridian_saved_briefs_v1';
const THEME_STORAGE_KEY = 'meridian_theme_v1';

function loadSavedBriefs(): NewsArticle[] {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [edition, setEdition] = useState<EditionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeDesk, setActiveDesk] = useState<DeskCategory | 'all'>('all');
  const [activeLens, setActiveLens] = useState<NewsLens>('edition');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [savedArticles, setSavedArticles] = useState<NewsArticle[]>(loadSavedBriefs);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedArticles));
    } catch {
      // Ignore storage errors
    }
  }, [savedArticles]);

  const fetchEdition = useCallback(async (force = false) => {
    if (force) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      let data: EditionResponse | null = null;
      try {
        const res = await fetch(force ? '/api/news?refresh=1' : '/api/news');
        const contentType = res.headers.get('content-type') ?? '';
        if (res.ok && contentType.includes('application/json')) {
          const json: EditionResponse = await res.json();
          if (Array.isArray(json.articles) && json.articles.length > 0) {
            data = json;
          }
        }
      } catch {
        // Fall through to direct browser wire aggregation
      }

      if (!data) {
        data = await fetchClientSideEdition();
      }
      setEdition(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the current edition.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchEdition(false);
  }, [fetchEdition]);

  const savedIds = useMemo(() => new Set(savedArticles.map((a) => a.id)), [savedArticles]);

  const toggleSaveArticle = useCallback((article: NewsArticle) => {
    setSavedArticles((prev) => {
      const exists = prev.some((a) => a.id === article.id);
      if (exists) {
        return prev.filter((a) => a.id !== article.id);
      }
      return [article, ...prev];
    });
  }, []);

  const filteredArticles = useMemo(() => {
    const base = edition?.articles ?? [];
    const query = searchQuery.trim().toLowerCase();

    const matching = base.filter((article) => {
      if (activeDesk !== 'all' && article.desk !== activeDesk) return false;
      if (!query) return true;
      return (
        article.title.toLowerCase().includes(query) ||
        article.summary.toLowerCase().includes(query) ||
        article.source.toLowerCase().includes(query)
      );
    });

    const sorted = [...matching];
    if (activeLens === 'crucial') {
      sorted.sort((a, b) => b.crucialScore - a.crucialScore);
    } else if (activeLens === 'attracting') {
      sorted.sort((a, b) => b.attractScore - a.attractScore);
    } else if (activeLens === 'latest') {
      sorted.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    } else {
      // 'edition': Crucial Lead first, then balanced mix of high-crucial and high-attract
      sorted.sort((a, b) => b.crucialScore * 0.65 + b.attractScore * 0.45 - (a.crucialScore * 0.65 + a.attractScore * 0.45));
    }

    return sorted;
  }, [edition, activeDesk, activeLens, searchQuery]);

  const attractingSidebar = useMemo(() => {
    const base = edition?.articles ?? [];
    const displayedTopIds = new Set(filteredArticles.slice(0, 4).map((a) => a.id));
    return [...base]
      .filter((a) => !displayedTopIds.has(a.id))
      .sort((a, b) => b.attractScore - a.attractScore)
      .slice(0, 6);
  }, [edition, filteredArticles]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917] dark:bg-[#141210] dark:text-[#F5F2EB]">
      <Header
        activeDesk={activeDesk}
        onSelectDesk={(desk) => {
          setActiveDesk(desk);
          window.scrollTo({top: 0, behavior: 'smooth'});
        }}
        savedCount={savedArticles.length}
        onOpenSaved={() => setSavedDrawerOpen(true)}
      />

      <EditionToolbar
        activeDesk={activeDesk}
        onSelectDesk={setActiveDesk}
        activeLens={activeLens}
        onSelectLens={setActiveLens}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        updatedAt={edition?.updatedAt}
        totalSources={edition?.totalSources ?? 0}
        isRefreshing={isRefreshing}
        onRefresh={() => void fetchEdition(true)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      <div className="flex-1">
        {loading && !edition ? (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10 animate-pulse">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-[#DFD9CE] dark:border-[#2E2924]">
              <div className="lg:col-span-6 space-y-4">
                <div className="h-4 w-48 bg-[#EBE6DF] dark:bg-[#231F1B] rounded" />
                <div className="h-10 w-full bg-[#EBE6DF] dark:bg-[#231F1B] rounded" />
                <div className="h-10 w-4/5 bg-[#EBE6DF] dark:bg-[#231F1B] rounded" />
                <div className="h-24 w-full bg-[#EBE6DF] dark:bg-[#231F1B] rounded" />
              </div>
              <div className="lg:col-span-6 h-80 bg-[#EBE6DF] dark:bg-[#231F1B] rounded-md" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 py-10">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-3">
                  <div className="aspect-[4/3] bg-[#EBE6DF] dark:bg-[#231F1B] rounded-md" />
                  <div className="h-5 w-3/4 bg-[#EBE6DF] dark:bg-[#231F1B] rounded" />
                  <div className="h-12 w-full bg-[#EBE6DF] dark:bg-[#231F1B] rounded" />
                </div>
              ))}
            </div>
          </div>
        ) : error && !edition ? (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-20 text-center">
            <h1 className="font-serif text-2xl font-medium">
              Unable to reach live news wires
            </h1>
            <p className="mt-2 text-sm text-[#57534E] dark:text-[#A8A29E] max-w-md mx-auto">
              {error}
            </p>
            <button
              type="button"
              onClick={() => void fetchEdition(true)}
              className="mt-6 px-5 py-2.5 text-xs font-semibold text-[#FBF9F5] bg-[#1C1917] hover:bg-[#9A3412] dark:bg-[#F5F2EB] dark:text-[#141210] dark:hover:bg-[#EA580C] dark:hover:text-[#FBF9F5] rounded-md transition-colors cursor-pointer"
            >
              Retry Global Wire
            </button>
          </div>
        ) : (
          <FrontPage
            articles={filteredArticles}
            attractingSidebar={attractingSidebar}
            activeLens={activeLens}
            activeDesk={activeDesk}
            savedIds={savedIds}
            onSelectArticle={setSelectedArticle}
            onToggleSave={toggleSaveArticle}
            onResetFilters={() => {
              setActiveDesk('all');
              setActiveLens('edition');
              setSearchQuery('');
            }}
          />
        )}
      </div>

      <footer className="border-t border-[#DFD9CE] dark:border-[#2E2924] bg-[#F4F0E8]/50 dark:bg-[#191613]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#78716C] dark:text-[#A8A29E]">
          <p className="font-serif text-sm text-[#1C1917] dark:text-[#F5F2EB]">
            Meridian Dispatch
          </p>
          <p>
            Live multi-newsroom synthesis across {edition?.sourceNames.slice(0, 6).join(', ') || 'global news wires'}.
          </p>
        </div>
      </footer>

      <StoryDrawer
        article={selectedArticle}
        isSaved={selectedArticle ? savedIds.has(selectedArticle.id) : false}
        onToggleSave={toggleSaveArticle}
        onClose={() => setSelectedArticle(null)}
      />

      <SavedDrawer
        open={savedDrawerOpen}
        savedArticles={savedArticles}
        onClose={() => setSavedDrawerOpen(false)}
        onSelectArticle={setSelectedArticle}
        onRemoveSaved={toggleSaveArticle}
      />
    </div>
  );
}
