import { useEffect, useRef, useState, type ReactNode } from 'react';
import { isPhotoKey, loadPhoto, removePhoto, savePhoto } from '../data/photos';
import { useL } from '../i18n';
import { toast } from '../store';
import { Icon } from './Icon';

/**
 * The owner's own screenshot of a car or a place, and a way to look for pictures on the web.
 * Nothing is downloaded from other sites: the app has no rights to those pictures.
 */
export function OwnPhoto({ photoKey, name, search, empty }: { photoKey: string; name: string; search?: string; empty?: ReactNode }) {
  const L = useL();
  const [url, setUrl] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const usable = isPhotoKey(photoKey);
  useEffect(() => {
    let current: string | null = null;
    let cancelled = false;
    setUrl(null);
    if (!usable) return;
    void loadPhoto(photoKey)
      .then((blob) => {
        if (!blob || cancelled) return;
        current = URL.createObjectURL(blob);
        setUrl(current);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (current) URL.revokeObjectURL(current);
    };
  }, [photoKey, usable]);
  const add = async (file: File | undefined) => {
    if (!file) return;
    try {
      const stored = await savePhoto(photoKey, file);
      setUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return URL.createObjectURL(stored);
      });
    } catch {
      toast(L('Не получилось сохранить снимок. Выберите обычное фото или скриншот', 'Could not save the picture. Choose an ordinary photo or screenshot'));
    }
  };
  const remove = async () => {
    await removePhoto(photoKey).catch(() => undefined);
    setUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return null;
    });
  };
  if (!usable) return <>{empty}</>;
  return (
    <div className="lz-carphoto">
      {url ? <img src={url} alt={L(`Ваш скриншот: ${name}`, `Your screenshot: ${name}`)} /> : empty}
      <div className="lz-carphoto-actions">
        <input ref={input} type="file" accept="image/*" hidden onChange={(event) => void add(event.target.files?.[0]).then(() => (event.target.value = ''))} />
        <button className="lz-btn is-small" onClick={() => input.current?.click()}>
          <Icon name="photo-plus" size={17} />
          {url ? L('Заменить скриншот', 'Replace screenshot') : L('Добавить свой скриншот', 'Add my screenshot')}
        </button>
        {url ? (
          <button className="lz-btn is-small" onClick={() => void remove()}>
            <Icon name="trash" size={17} />
            {L('Убрать', 'Remove')}
          </button>
        ) : null}
        {search ? (
          <a className="lz-btn is-small" href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(search)}`} target="_blank" rel="noopener noreferrer">
            <Icon name="external-link" size={17} />
            {L('Фото в интернете', 'Pictures on the web')}
          </a>
        ) : null}
      </div>
      <p className="lz-sub">
        {L(
          'Чужие снимки в приложение не встроены: на них нет прав. Свой скриншот остаётся только на этом устройстве и в резервную копию не попадает.',
          "Other people's pictures are not bundled: the app has no rights to them. Your screenshot stays on this device only and is not part of the backup.",
        )}
      </p>
    </div>
  );
}
