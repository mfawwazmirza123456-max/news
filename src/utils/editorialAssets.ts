import type {DeskCategory} from '../types/news';

export const DESK_LABELS: Record<DeskCategory, string> = {
  world: 'World',
  economy: 'Economy',
  technology: 'Technology',
  science: 'Science',
  culture: 'Culture',
};

export const DESK_FALLBACK_IMAGES: Record<DeskCategory, string> = {
  world: '/src/assets/images/editorial_world_diplomacy_1796644424523.jpg',
  economy: '/src/assets/images/editorial_global_economy_1796644424965.jpg',
  technology: '/src/assets/images/editorial_frontier_tech_1796644424983.jpg',
  science: '/src/assets/images/editorial_science_climate_1796644426916.jpg',
  culture: '/src/assets/images/editorial_culture_feature_1796644426092.jpg',
};

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - Date.parse(isoDate);
  if (!Number.isFinite(diffMs) || diffMs < 60_000) return 'Just now';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function formatEditionDate(isoDate?: string): string {
  const date = isoDate ? new Date(isoDate) : new Date();
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatEditionTime(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
