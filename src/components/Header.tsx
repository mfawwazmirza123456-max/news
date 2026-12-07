import type {DeskCategory} from '../types/news';

interface HeaderProps {
  activeDesk: DeskCategory | 'all';
  onSelectDesk: (desk: DeskCategory | 'all') => void;
  savedCount: number;
  onOpenSaved: () => void;
}

const NAV_ITEMS: Array<{label: string; value: DeskCategory | 'all'}> = [
  {label: 'Top Edition', value: 'all'},
  {label: 'World', value: 'world'},
  {label: 'Economy', value: 'economy'},
  {label: 'Technology', value: 'technology'},
  {label: 'Science', value: 'science'},
];

export function Header({activeDesk, onSelectDesk, savedCount, onOpenSaved}: HeaderProps) {
  return (
    <header className="border-b border-[#DFD9CE] dark:border-[#2E2924] bg-[#FBF9F5] dark:bg-[#141210]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectDesk('all');
          }}
          className="font-serif text-2xl sm:text-[26px] font-bold tracking-tight text-[#1C1917] dark:text-[#F5F2EB] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9A3412]"
        >
          Meridian
        </a>

        <nav
          aria-label="News desks"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E] dark:text-[#A8A29E]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeDesk === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => onSelectDesk(item.value)}
                className={`py-1.5 border-b-2 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9A3412] ${
                  isActive
                    ? 'border-[#9A3412] dark:border-[#EA580C] text-[#1C1917] dark:text-[#F5F2EB]'
                    : 'border-transparent hover:text-[#1C1917] dark:hover:text-[#F5F2EB] hover:border-[#D6CEBE] dark:hover:border-[#44403C]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSaved}
            className="px-4 py-2 text-xs font-semibold tracking-wide text-[#FBF9F5] bg-[#1C1917] hover:bg-[#9A3412] dark:bg-[#F5F2EB] dark:text-[#141210] dark:hover:bg-[#EA580C] dark:hover:text-[#FBF9F5] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A3412]"
          >
            Saved Briefs{savedCount > 0 ? ` (${savedCount})` : ''}
          </button>
        </div>
      </div>
    </header>
  );
}
