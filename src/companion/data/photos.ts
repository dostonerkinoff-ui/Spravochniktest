/**
 * The owner's own screenshots, kept on this device only.
 *
 * Other people's pictures are not bundled with the app, so a car card can show a screenshot
 * the owner took in their own game. Pictures are scaled down before they are stored, never
 * leave the device, and are not part of the backup file.
 */
const DB_NAME = 'companion-photos';
const STORE = 'photos';
const MAX_SIDE = 1280;
const SAFE_KEY = /^[a-z0-9][a-z0-9:_-]{0,127}$/;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Photo storage is unavailable'));
  });
}

function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE, mode);
        const request = work(transaction.objectStore(STORE));
        transaction.oncomplete = () => {
          db.close();
          resolve(request.result);
        };
        transaction.onerror = transaction.onabort = () => {
          db.close();
          reject(transaction.error ?? new Error('Photo storage failed'));
        };
      }),
  );
}

export const isPhotoKey = (key: string) => SAFE_KEY.test(key);

export function loadPhoto(key: string): Promise<Blob | null> {
  if (!isPhotoKey(key)) return Promise.resolve(null);
  return run<unknown>('readonly', (store) => store.get(key)).then((value) => (value instanceof Blob ? value : null));
}

export function removePhoto(key: string): Promise<void> {
  if (!isPhotoKey(key)) return Promise.resolve();
  return run('readwrite', (store) => store.delete(key)).then(() => undefined);
}

/** The size a picture is stored at: the longer side is at most 1280 px, proportions kept. */
export function fitSize(width: number, height: number, max = MAX_SIDE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Scales the picture down, stores it as JPEG and returns what was stored. */
export async function savePhoto(key: string, file: Blob): Promise<Blob> {
  if (!isPhotoKey(key)) throw new Error('Bad photo key');
  if (!file.type.startsWith('image/')) throw new Error('Not an image');
  const bitmap = await createImageBitmap(file);
  const size = fitSize(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();
  const stored = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the picture'))), 'image/jpeg', 0.85),
  );
  await run('readwrite', (store) => store.put(stored, key));
  return stored;
}
