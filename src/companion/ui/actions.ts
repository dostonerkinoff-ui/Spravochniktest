import type { Place, Position } from '../../domain/types';
import { atlasRepository } from '../../db/repository';
import { saveLocal, useMapStore } from '../../stores/atlas';
import { formatPosition } from '../geo/coordinates';
import { pick } from '../i18n';
import { pushRecent, showMap, toast, useCompanion } from '../store';

/** True for the claude.ai preview build: a sandboxed page without downloads, sharing or a service worker. */
export const IS_PREVIEW = import.meta.env.VITE_LEONIDA_PREVIEW === '1';

export function openPlace(place: Place, options: { map?: boolean } = {}): void {
  pushRecent(place.id);
  useMapStore.getState().select(place);
  if (options.map) showMap();
}

export function closePlace(): void {
  useMapStore.getState().select(null);
}

export function toggleFavorite(placeId: string): void {
  void saveLocal(() => atlasRepository.toggleFavorite(placeId));
}

export async function copyText(text: string, done: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
    return true;
  } catch {
    toast(pick('Не удалось скопировать — выделите текст вручную', 'Could not copy — select the text manually'));
    return false;
  }
}

export function copyCoordinates(position: Position): void {
  void copyText(formatPosition(position), pick('Координаты скопированы', 'Coordinates copied'));
}

export function placeLink(placeId: string): string {
  const url = new URL(location.href);
  url.search = `?place=${encodeURIComponent(placeId)}`;
  url.hash = 'map';
  return url.toString();
}

export async function sharePlace(place: Place): Promise<void> {
  const link = placeLink(place.id);
  const coordinates = place.position ? ` (${formatPosition(place.position)})` : '';
  if (!IS_PREVIEW && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: place.title, text: `${place.title}${coordinates}`, url: link });
      return;
    } catch {
      /* Cancelled or unavailable: fall back to copying. */
    }
  }
  await copyText(
    IS_PREVIEW ? `${place.title}${coordinates}` : link,
    IS_PREVIEW ? pick('Название и координаты скопированы', 'Name and coordinates copied') : pick('Ссылка скопирована', 'Link copied'),
  );
}

/** Starts picking a map point for a tool and brings the map forward. */
export function pickOnMap(mode: 'nearby' | 'route-start' | 'measure-a' | 'measure-b'): void {
  useMapStore.getState().select(null);
  showMap();
  useCompanion.setState({ pick: mode });
}
