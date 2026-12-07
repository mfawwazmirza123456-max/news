import {Moon, RefreshCw, Search, Sun, X} from 'lucide-react';
import type {DeskCategory, NewsLens} from '../types/news';
import {formatEditionDate, formatEditionTime} from '../utils/editorialAssets';

interface EditionToolbarProps {
  activeDesk: DeskCategory | 'all';
  onSelectDesk: (desk: DeskCategory | 'all') => void;
  activeLens: NewsLens;
  onSelectLens: (lens: NewsLens) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  updatedAt?: string;
  totalSources: number;
  isRefreshing: boolean;
  onRefresh: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const LENS_OPTIONS: Array<{value: NewsLens; label: string}> = [
  {value: 'edition', label: 'Front Page'},
  {value: 'crucial', label: 'Most Crucial'},
  {value: 'attracting', label: 'Most Attracting'},
  {value: 'latest', label: 'Latest Wire'},
];

const MOBILE_DESKS: Array<{value: DeskCategory | 'all'; label: string}> = [
  {value: 'all', label: 'All Desks'},
  {value: 'world', label: 'World'},
  {value: 'economy', label: 'Economy'},
  {value: 'technology', label: 'Technology'},
  {value: 'science', label: 'Science'},
  {value: 'culture', label: 'Culture'},
];

export function EditionToolbar({
  activeDesk,
  onSelectDesk,
  activeLens,
  onSelectLens,
  searchQuery,
  onSearchChange,
  updatedAt,
  totalSources,
  isRefreshing,
  onRefresh,
  isDark,
  onToggleTheme,
}: EditionToolbarProps) {
  return (
    <section
      aria-label="Edition controls"
      className="border-b border-[#DFD9CE] dark:border-[#2E2924] bg-[#F4F0E8]/60 dark:bg-[#191613]"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-3 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#57534E] dark:text-[#A8A29E]">
          <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
            <span className="text-[#1C1917] dark:text-[#F5F2EB] font-medium">
              {formatEditionDate(updatedAt)}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {totalSources > 0
                ? `${totalSources} global newsrooms`
                : 'Global wire edition'}
            </span>
            {updatedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span>Updated {formatEditionTime(updatedAt)}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-[#1C1917] dark:text-[#F5F2EB] hover:text-[#9A3412] dark:hover:text-[#FDBA74] border border-[#DFD9CE] dark:border-[#2E2924] bg-[#FBF9F5] dark:bg-[#1E1B18] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                strokeWidth={1.75}
              />
              <span>{isRefreshing ? 'Updating' : 'Refresh Wire'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to paper light edition' : 'Switch to ink dark edition'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-[#1C1917] dark:text-[#F5F2EB] hover:text-[#9A3412] dark:hover:text-[#FDBA74] border border-[#DFD9CE] dark:border-[#2E2924] bg-[#FBF9F5] dark:bg-[#1E1B18] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Paper</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Ink</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pt-1 border-t border-[#DFD9CE]/70 dark:border-[#2E2924]/70">
          <div className="flex items-center gap-1 p-1 bg-[#EBE6DF] dark:bg-[#231F1B] rounded-lg overflow-x-auto">
            {LENS_OPTIONS.map((option) => {
              const selected = activeLens === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onSelectLens(option.value)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-[#FBF9F5] dark:bg-[#141210] text-[#9A3412] dark:text-[#FDBA74] shadow-xs'
                      : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F2EB]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex md:hidden items-center gap-1 overflow-x-auto pb-1 w-full">
              {MOBILE_DESKS.map((desk) => (
                <button
                  key={desk.value}
                  type="button"
                  onClick={() => onSelectDesk(desk.value)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                    activeDesk === desk.value
                      ? 'bg-[#1C1917] text-[#FBF9F5] dark:bg-[#F5F2EB] dark:text-[#141210]'
                      : 'text-[#57534E] dark:text-[#A8A29E]'
                  }`}
                >
                  {desk.label}
                </button>
              ))}
            </div>

            {activeDesk === 'all' && (
              <button
                type="button"
                onClick={() => onSelectDesk('culture')}
                className="hidden md:inline-flex px-3 py-1.5 text-xs font-medium text-[#57534E] dark:text-[#A8A29E] hover:text-[#9A3412] dark:hover:text-[#FDBA74] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Culture Desk
              </button>
            )}

            <div className="relative flex-1 sm:flex-initial sm:w-72">
              <Search
                className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search headlines, topics, outlets..."
                aria-label="Search headlines, topics, or outlets"
                className="w-full pl-9 pr-8 py-1.5 min-h-[36px] text-xs bg-[#FBF9F5] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F2EB] placeholder:text-[#78716C] border border-[#DFD9CE] dark:border-[#2E2924] rounded-md focus:outline-none focus:border-[#9A3412] dark:focus:border-[#EA580C]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F5F2EB] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
