import { atlasRepository } from '../db/repository';
import georef from './data/poster-georef.json';
import { useCompanion } from './store';

/**
 * The Leonida poster is Rockstar's artwork, so the app ships without it: there is no file at
 * public/assets/leonida/poster.webp and vite.config.ts sets VITE_LEONIDA_POSTER=0. A reader can
 * load their own copy of the file; it is kept on the device only and drawn with the same
 * georeference.
 */
const POSTER_KEY = 'customPoster';
const base = import.meta.env.BASE_URL ?? '/';

export const BUNDLED_POSTER: string | null = import.meta.env.VITE_LEONIDA_POSTER === '0' ? null : `${base.endsWith('/') ? base : `${base}/`}assets/leonida/poster.webp`;

useCompanion.setState({ posterUrl: BUNDLED_POSTER });

let objectUrl: string | null = null;

function show(blob: Blob | null): void {
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = blob ? URL.createObjectURL(blob) : null;
  useCompanion.setState({ posterUrl: objectUrl ?? BUNDLED_POSTER, posterCustom: Boolean(objectUrl) });
}

/** Restores a poster the owner loaded earlier. Safe to call when storage is unavailable. */
export async function restorePoster(): Promise<void> {
  try {
    const stored = (await atlasRepository.kv.get(POSTER_KEY))?.value;
    if (stored instanceof Blob) show(stored);
  } catch {
    /* No storage: the bundled poster, if any, stays in use. */
  }
}

export type PosterError = 'not-image' | 'wrong-shape';

/** The georeference only fits the original poster, so the picture must have its proportions. */
export async function checkPoster(file: Blob): Promise<PosterError | null> {
  if (!file.type.startsWith('image/')) return 'not-image';
  try {
    const bitmap = await createImageBitmap(file);
    const ratio = bitmap.width / bitmap.height;
    bitmap.close();
    const expected = georef.image.width / georef.image.height;
    return Math.abs(ratio - expected) / expected > 0.01 ? 'wrong-shape' : null;
  } catch {
    return 'not-image';
  }
}

/** Returns false when the browser could not keep the file; the poster then lasts until reload. */
export async function setCustomPoster(file: Blob | null): Promise<boolean> {
  show(file);
  try {
    if (file) await atlasRepository.kv.put({ key: POSTER_KEY, value: file });
    else await atlasRepository.kv.delete(POSTER_KEY);
    return true;
  } catch {
    return false;
  }
}
