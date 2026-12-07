import {useEffect, useState} from 'react';
import {Newspaper} from 'lucide-react';
import type {DeskCategory} from '../types/news';
import {DESK_FALLBACK_IMAGES} from '../utils/editorialAssets';

interface ArticleImageProps {
  src?: string;
  desk: DeskCategory;
  alt: string;
  className?: string;
}

export function ArticleImage({src, desk, alt, className = ''}: ArticleImageProps) {
  const fallbackPlate = DESK_FALLBACK_IMAGES[desk];
  const [currentSrc, setCurrentSrc] = useState<string>(src || fallbackPlate);
  const [hardFailed, setHardFailed] = useState(false);

  useEffect(() => {
    setCurrentSrc(src || fallbackPlate);
    setHardFailed(false);
  }, [src, fallbackPlate]);

  if (hardFailed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EBE6DF] dark:bg-[#231F1B] text-[#57534E] dark:text-[#A8A29E] p-6 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <Newspaper className="w-8 h-8 mb-2 opacity-60" strokeWidth={1.25} />
        <span className="font-serif italic text-xs text-center max-w-[18ch] opacity-80">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => {
        if (currentSrc !== fallbackPlate) {
          setCurrentSrc(fallbackPlate);
        } else {
          setHardFailed(true);
        }
      }}
      className={`block bg-[#EBE6DF] dark:bg-[#231F1B] object-cover ${className}`}
    />
  );
}
