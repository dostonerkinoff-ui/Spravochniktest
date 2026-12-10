import { useRef, useState } from 'react';
import { atlasRepository } from '../../db/repository';
import { MAX_BACKUP_BYTES } from '../../db/backup';
import { saveLocal, useMapStore, usePersistenceStore, useUserStore } from '../../stores/atlas';
import { APP_NAME_EN, APP_NAME_RU, DISCLAIMER_EN, DISCLAIMER_RU } from '../brand';
import { useData } from '../context';
import { leonidaMeta } from '../data/points';
import georef from '../data/poster-georef.json';
import { SOURCES, type SourceEntry } from '../data/sources';
import { isGuideKey } from '../guide';
import { checkPoster, setCustomPoster } from '../poster';
import { GUIDE_CHECKED, GUIDE_SOURCES } from '../guide/sources';
import {
  exportCompanionBackup,
  importCompanionBackup,
  parseCompanionBackup,
  summarizeBackup,
  type CompanionBackup,
} from '../db/backup';
import { DEFAULT_COMPANION_FILTERS } from '../filters';
import { localeOf, formatNumber, useL, useLangStore } from '../i18n';
import { closeSources, go, openSources, setFoundMany, toast, updateSettings, useCompanion } from '../store';
import { OTHER_LANGUAGES, translatedUrl } from '../translate';
import { IS_PREVIEW, copyText } from './actions';
import { BaseManager } from './BaseManager';
import { Icon, type IconName } from './Icon';
import { ChapterControl, SpoilerControl } from './Missions';
import { Glyph, Note, PageHead, Segmented, Status, Switch } from './primitives';
import { Wordmark } from './Wordmark';

// The source of this modified version, which AGPL requires to be offered to its users.
const SOURCE_URL = import.meta.env.VITE_LEONIDA_SOURCE_URL || 'https://github.com/dostonerkinoff-ui/Spravochniktest';

function LinkRow({ icon, title, hint, onClick, trail }: { icon: IconName; title: string; hint?: string; onClick: () => void; trail?: string }) {
  return (
    <button className="lz-row" onClick={onClick}>
      <Glyph icon={icon} color="#b1c6ce" />
      <span className="body">
        <span className="title">{title}</span>
        {hint ? <span className="sub">{hint}</span> : null}
      </span>
      <span className="trail num">
        {trail}
        <Icon name="chevron-right" size={16} />
      </span>
    </button>
  );
}

function SettingsPage() {
  const L = useL();
  const settings = useCompanion((state) => state.settings);
  const preferences = useUserStore((state) => state.preferences);
  return (
    <div className="lz-col">
      <PageHead title={L('Настройки', 'Settings')} onBack={() => useCompanion.setState({ page: null })} />
      <div className="lz-block" style={{ marginTop: 0 }}>
        <h3>{L('Язык интерфейса', 'Interface language')}</h3>
        <Segmented
          label={L('Язык', 'Language')}
          value={settings.lang}
          onChange={(lang) => updateSettings({ lang })}
          options={[
            { value: 'ru', label: 'Русский' },
            { value: 'en', label: 'English' },
            { value: 'uz', label: 'Oʻzbekcha' },
          ]}
        />
        <p className="lz-meta" style={{ marginTop: 6 }}>
          {L(
            'Названия и описания объектов переведены на русский автоматически: под переводом всегда показан оригинал. Имена собственные (места, машины, оружие, персонажи) оставлены как в игре. Поиск понимает оба языка.',
            'Place names and descriptions are shown as in the game and the source base. Russian mode adds a machine translation above the original and keeps proper names as in the game. Search understands both languages.',
          )}
        </p>
      </div>
      {IS_PREVIEW ? null : (
        <div className="lz-block">
          <h3>{L('Другие языки', 'Other languages')}</h3>
          <div className="lz-badges" style={{ marginBottom: 8 }}>
            <Status color="#8fb8ff" icon="language">
              {L('Машинный перевод', 'Machine translation')}
            </Status>
          </div>
          <div className="lz-langs">
            {OTHER_LANGUAGES.map((item) => (
              <a key={item.code} className="lz-chip notranslate" translate="no" lang={item.code} href={translatedUrl(location.href, settings.lang === 'en' ? 'en' : 'ru', item.code)} target="_blank" rel="noopener noreferrer">
                {item.name}
              </a>
            ))}
          </div>
          <p className="lz-meta" style={{ marginTop: 8 }}>
            {L(
              'Сам справочник написан на русском и английском. Остальные языки делает Google Переводчик: сайт откроется в браузере уже переведённым. Перевод машинный и может ошибаться; названия, коды и кнопки оставлены как в игре. Нужен интернет, а отметки и заметки там хранятся отдельно от этого приложения.',
              'The app itself is written in Russian and English. Other languages are made by Google Translate: the site opens in the browser already translated. It is a machine translation and may be wrong; names, codes and buttons stay as in the game. It needs a connection, and marks and notes there are kept apart from this app.',
            )}
          </p>
        </div>
      )}
      <div className="lz-block">
        <h3>{L('Спойлеры', 'Spoilers')}</h3>
        <div className="lz-panel is-pad">
          <SpoilerControl />
        </div>
      </div>
      <div className="lz-block">
        <h3>{L('Моя игра', 'My game')}</h3>
        <div className="lz-panel is-pad" style={{ display: 'grid', gap: 14 }}>
          <ChapterControl />
          <div>
            <p style={{ marginBottom: 6 }}>{L('Платформа', 'Platform')}</p>
            <Segmented
              label={L('Платформа', 'Platform')}
              value={settings.platform ?? 'none'}
              onChange={(platform) => updateSettings({ platform: platform === 'none' ? null : platform })}
              options={[
                { value: 'ps5', label: 'PS5' },
                { value: 'xbox', label: 'Xbox Series X|S' },
                { value: 'none', label: L('Не указана', 'Not set') },
              ]}
            />
          </div>
          <label className="lz-field">
            {L('Версия игры', 'Game version')}
            <input
              type="text"
              value={settings.gameVersion}
              maxLength={40}
              placeholder={L('Например: 1.03', 'For example: 1.03')}
              onChange={(event) => updateSettings({ gameVersion: event.target.value })}
            />
          </label>
          <p className="lz-meta">
            {L(
              'Платформа и версия понадобятся для проверки глитчей и читов, когда они появятся в базе.',
              'Platform and version will drive glitch and cheat checks once those are in the base.',
            )}
          </p>
        </div>
      </div>
      <div className="lz-block">
        <h3>{L('Отображение', 'Display')}</h3>
        <div className="lz-panel" style={{ padding: '0 14px' }}>
          <Switch
            checked={preferences.reducedMotion}
            onChange={(reducedMotion) => void saveLocal(() => atlasRepository.savePreferences({ ...preferences, reducedMotion }))}
            label={L('Меньше анимации', 'Reduce motion')}
          />
        </div>
      </div>
    </div>
  );
}

function BackupPage() {
  const L = useL();
  const lang = useLangStore((state) => state.lang);
  const data = useData();
  const ready = usePersistenceStore((state) => state.ready);
  const found = useCompanion((state) => state.found);
  const [exported, setExported] = useState('');
  const [pasted, setPasted] = useState('');
  const [pending, setPending] = useState<CompanionBackup | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const file = useRef<HTMLInputElement>(null);

  async function makeBackup(): Promise<string | null> {
    try {
      return JSON.stringify(await exportCompanionBackup());
    } catch {
      toast(L('Не удалось собрать копию', 'Could not build the backup'));
      return null;
    }
  }
  async function download() {
    const text = await makeBackup();
    if (!text) return;
    const name = `leonida-backup-${new Date().toISOString().slice(0, 10)}.json`;
    if (IS_PREVIEW) {
      setExported(text);
      return;
    }
    const blob = new File([text], name, { type: 'application/json' });
    try {
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [blob] })) {
        await navigator.share({ files: [blob], title: name });
        return;
      }
    } catch {
      /* Sharing was cancelled or is unavailable: fall through to a download link. */
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(L('Файл копии сохранён', 'Backup file saved'));
  }
  function read(text: string) {
    setError('');
    setPending(null);
    try {
      if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES * 2) throw new Error('too large');
      setPending(parseCompanionBackup(JSON.parse(text)));
    } catch {
      setError(
        L(
          'Это не похоже на резервную копию этого приложения. Ничего не изменено.',
          'This does not look like a backup of this app. Nothing was changed.',
        ),
      );
    }
  }
  async function runImport() {
    if (!pending) return;
    try {
      const summary = await importCompanionBackup(pending, mode);
      setPending(null);
      setPasted('');
      toast(L(`Восстановлено: отметок ${summary.found}, заметок ${summary.notes}`, `Restored: ${summary.found} marks, ${summary.notes} notes`));
    } catch {
      setError(L('Импорт не удался. Данные на устройстве не изменены.', 'Import failed. Data on this device is unchanged.'));
    }
  }
  const summary = pending ? summarizeBackup(pending) : null;
  const foundCount = Object.keys(found).filter((id) => !isGuideKey(id)).length;

  return (
    <div className="lz-col">
      <PageHead title={L('Резервная копия', 'Backup')} onBack={() => useCompanion.setState({ page: null })} />
      <Note info>
        {L(
          'Прогресс хранится только на этом устройстве, без регистрации. Браузер может очистить его при нехватке места или удалении приложения, поэтому время от времени сохраняйте копию.',
          'Progress lives on this device only, with no account. The browser may clear it when space runs low or the app is removed, so save a copy now and then.',
        )}
      </Note>

      <h2 className="lz-h2">{L('Сохранить', 'Save')}</h2>
      <button className="lz-btn is-primary is-wide" disabled={!ready} onClick={() => void download()}>
        <Icon name="download" size={19} />
        {IS_PREVIEW ? L('Показать копию для копирования', 'Show the backup to copy') : L('Сохранить файл копии', 'Save a backup file')}
      </button>
      <p className="lz-meta" style={{ marginTop: 6 }}>
        {L(
          'В копии: отметки «найдено», избранное, заметки, свои метки, коллекции, маршруты, наборы фильтров и настройки.',
          'The copy holds found marks, favorites, notes, your markers, collections, routes, filter sets and settings.',
        )}
      </p>
      {exported ? (
        <div className="lz-block">
          <textarea className="lz-code" readOnly value={exported} aria-label={L('Текст резервной копии', 'Backup text')} onFocus={(event) => event.target.select()} />
          <button className="lz-btn is-wide" style={{ marginTop: 8 }} onClick={() => void copyText(exported, L('Копия скопирована — вставьте её в заметки', 'Backup copied: paste it into your notes'))}>
            <Icon name="copy" size={19} />
            {L('Скопировать', 'Copy')}
          </button>
        </div>
      ) : null}

      <h2 className="lz-h2">{L('Восстановить', 'Restore')}</h2>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => {
          const chosen = event.target.files?.[0];
          event.target.value = '';
          if (!chosen) return;
          if (chosen.size > MAX_BACKUP_BYTES * 2) {
            setError(L('Файл слишком большой для резервной копии.', 'The file is too large to be a backup.'));
            return;
          }
          void chosen.text().then(read);
        }}
      />
      <button className="lz-btn is-wide" disabled={!ready} onClick={() => file.current?.click()}>
        <Icon name="upload" size={19} />
        {L('Выбрать файл копии', 'Choose a backup file')}
      </button>
      <div className="lz-block">
        <h3>{L('Или вставьте текст копии', 'Or paste the backup text')}</h3>
        <textarea className="lz-code" value={pasted} onChange={(event) => setPasted(event.target.value)} placeholder="{ ... }" aria-label={L('Текст копии для восстановления', 'Backup text to restore')} />
        <button className="lz-btn is-wide" style={{ marginTop: 8 }} disabled={!pasted.trim()} onClick={() => read(pasted)}>
          {L('Проверить текст', 'Check the text')}
        </button>
      </div>
      {error ? (
        <p role="alert" style={{ color: 'var(--coral)', marginTop: 10 }}>
          {error}
        </p>
      ) : null}
      {summary ? (
        <div className="lz-panel is-pad" style={{ marginTop: 14, display: 'grid', gap: 12 }}>
          <b style={{ fontWeight: 500 }}>
            {L('Копия от', 'Backup from')} {new Date(summary.exportedAt).toLocaleString(localeOf(lang))}
          </b>
          <dl className="lz-facts num">
            <dt>{L('Отметок «найдено»', 'Found marks')}</dt>
            <dd>{formatNumber(summary.found)}</dd>
            <dt>{L('Избранное', 'Favorites')}</dt>
            <dd>{formatNumber(summary.favorites)}</dd>
            <dt>{L('Заметки', 'Notes')}</dt>
            <dd>{formatNumber(summary.notes)}</dd>
            <dt>{L('Свои метки', 'My markers')}</dt>
            <dd>{formatNumber(summary.markers)}</dd>
            <dt>{L('Маршруты', 'Routes')}</dt>
            <dd>{formatNumber(summary.routes)}</dd>
          </dl>
          <Segmented
            label={L('Способ восстановления', 'How to restore')}
            value={mode}
            onChange={setMode}
            options={[
              { value: 'merge', label: L('Объединить', 'Merge') },
              { value: 'replace', label: L('Заменить прогресс', 'Replace progress') },
            ]}
          />
          {mode === 'replace' ? (
            <Note>
              {L(
                `Сейчас на устройстве отметок «найдено»: ${formatNumber(foundCount)}. Они, а также маршруты, наборы фильтров и настройки будут заменены данными из копии. Избранное, заметки и метки объединятся.`,
                `This device has ${formatNumber(foundCount)} found marks. They, along with routes, filter sets and settings, will be replaced by the backup. Favorites, notes and markers will merge.`,
              )}
            </Note>
          ) : (
            <p className="lz-sub">
              {L('Всё, что уже есть на устройстве, сохранится; из копии добавится недостающее.', 'Everything already on the device stays; the backup adds what is missing.')}
            </p>
          )}
          <div className="lz-row-btns">
            <button className="lz-btn is-primary" onClick={() => void runImport()}>
              {mode === 'replace' ? L('Заменить и восстановить', 'Replace and restore') : L('Восстановить', 'Restore')}
            </button>
            <button className="lz-btn is-quiet" onClick={() => setPending(null)}>
              {L('Отмена', 'Cancel')}
            </button>
          </div>
        </div>
      ) : null}

      <h2 className="lz-h2">{L('Хранение на устройстве', 'Storage on this device')}</h2>
      <div className="lz-panel is-pad" style={{ display: 'grid', gap: 10 }}>
        <button
          className="lz-btn"
          onClick={() =>
            void atlasRepository
              .requestPersistence()
              .then(setPersisted)
              .catch(() => setPersisted(false))
          }
        >
          <Icon name="lock" size={19} />
          {L('Попросить браузер не очищать данные', 'Ask the browser to keep the data')}
        </button>
        {persisted !== null ? (
          <p className="lz-sub">
            {persisted
              ? L('Браузер подтвердил: данные защищены от автоматической очистки.', 'Confirmed: the data is protected from automatic clearing.')
              : L('Браузер не дал такой гарантии. Сохраняйте копию вручную.', 'The browser gave no such guarantee. Keep manual backups.')}
          </p>
        ) : null}
      </div>

      <h2 className="lz-h2">{L('Сбросить отметки', 'Reset marks')}</h2>
      {confirmReset ? (
        <div className="lz-panel is-pad" style={{ display: 'grid', gap: 10 }}>
          <p>
            {L(`Снять все отметки «найдено» (${formatNumber(foundCount)})? Это нельзя отменить без резервной копии.`, `Remove all ${formatNumber(foundCount)} found marks? This cannot be undone without a backup.`)}
          </p>
          <div className="lz-row-btns">
            <button
              className="lz-btn is-danger"
              onClick={() => {
                setFoundMany(data.all.map((place) => place.id).concat(Object.keys(found).filter((id) => !isGuideKey(id))), false);
                setConfirmReset(false);
                toast(L('Отметки сняты', 'Marks removed'));
              }}
            >
              {L('Снять все отметки', 'Remove all marks')}
            </button>
            <button className="lz-btn" onClick={() => setConfirmReset(false)}>
              {L('Оставить', 'Keep them')}
            </button>
          </div>
        </div>
      ) : (
        <button className="lz-btn is-wide is-quiet is-danger" disabled={!foundCount} onClick={() => setConfirmReset(true)}>
          {L('Снять все отметки «найдено»', 'Remove all found marks')}
        </button>
      )}
    </div>
  );
}

const STATUS: Record<SourceEntry['status'], [string, string, string]> = {
  'in-use': ['Используется', 'In use', '#5fe0c2'],
  reference: ['Только образец', 'Reference only', '#ffc04d'],
  'not-used': ['Не используется', 'Not used', '#7f9aa5'],
};
const AUTOMATED: Record<SourceEntry['automated'], [string, string]> = {
  file: ['Загружено файлом', 'Loaded as a file'],
  allowed: ['Разрешено лицензией', 'Permitted by the licence'],
  'not-checked': ['Не проверено, автоматический сбор не ведётся', 'Not checked; nothing is collected automatically'],
  'not-used': ['Не ведётся', 'None'],
};

function SourcesPage() {
  const L = useL();
  const data = useData();
  const focus = useCompanion((state) => state.sourceFocus);
  const focused = (focus?.ids ?? []).map((id) => GUIDE_SOURCES.find((source) => source.id === id)).filter((source) => source !== undefined);
  const back = () => {
    const placeId = closeSources();
    const place = placeId ? data.byId.get(placeId) : undefined;
    if (place) useMapStore.getState().select(place);
  };
  return (
    <div className="lz-col">
      <PageHead title={L('Источники и авторы', 'Sources and credits')} onBack={back} />
      {focused.length ? (
        <>
          <h2 className="lz-h2" style={{ marginTop: 0 }}>
            {L('Источники этой записи', 'Sources of this record')}
          </h2>
          <div className="lz-panel" style={{ marginBottom: 18 }}>
            {focused.map((source) => (
              <a key={source.id} className="lz-row" href={source.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}>
                <span className="body">
                  <span className="title is-wrap">{source.name}</span>
                  <span className="sub" style={{ whiteSpace: 'normal' }}>
                    {source.what}
                  </span>
                </span>
                {source.official ? <Status color="#ffd76a">{L('Официально', 'Official')}</Status> : null}
              </a>
            ))}
          </div>
          <p className="lz-meta" style={{ marginBottom: 18 }}>
            {L('Проверено', 'Checked')} {GUIDE_CHECKED}. {L('Ниже перечислено всё, на чём построено приложение.', 'Everything the app is built on is listed below.')}
          </p>
        </>
      ) : null}
      <div className="lz-panel is-pad" style={{ marginBottom: 14, display: 'grid', gap: 8 }}>
        <b style={{ fontWeight: 500 }}>{L(APP_NAME_RU, APP_NAME_EN)}</b>
        <p className="lz-sub">{L(DISCLAIMER_RU, DISCLAIMER_EN)}</p>
        <p className="lz-sub">
          {L(
            'Правообладателям и авторам: если материал нужно убрать или подписать иначе, напишите в обращениях репозитория. Просьба будет выполнена без спора.',
            'Rights holders and authors: if anything should be removed or credited differently, open an issue in the repository. It will be done without argument.',
          )}
        </p>
        <a href={`${SOURCE_URL}/issues`} target="_blank" rel="noreferrer" style={{ overflowWrap: 'anywhere', fontSize: 13.5 }}>
          {L('Написать', 'Get in touch')}: {`${SOURCE_URL}/issues`.replace(/^https?:\/\//, '')}
        </a>
        <p className="lz-sub">
          {L(
            'Приложение построено на открытом проекте Leonida Atlas by Emanuel De Almeida. Код распространяется по лицензии AGPL-3.0-only, поэтому исходный код этой версии открыт; данные GTADB — по CC BY 4.0.',
            'Built on the open project Leonida Atlas by Emanuel De Almeida. Code is licensed AGPL-3.0-only, so the source of this version is public; GTADB data is CC BY 4.0.',
          )}
        </p>
        <a href={SOURCE_URL} target="_blank" rel="noreferrer" style={{ overflowWrap: 'anywhere', fontSize: 13.5 }}>
          {L('Исходный код', 'Source code')}: {SOURCE_URL.replace(/^https?:\/\//, '')}
        </a>
      </div>
      <p className="lz-sub" style={{ marginBottom: 14 }}>
        {L(
          'Откуда взяты данные и изображения, на каких условиях и что именно было проверено. Сведения без подтверждения в приложение не попадают.',
          'Where data and images come from, on what terms, and what was actually checked. Unverified material does not enter the app.',
        )}
      </p>
      {SOURCES.map((source) => (
        <div key={source.id} className="lz-panel is-pad" style={{ marginBottom: 10, display: 'grid', gap: 8 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <b style={{ fontWeight: 500, overflowWrap: 'anywhere' }}>{source.name}</b>
            <Status color={STATUS[source.status][2]}>{L(STATUS[source.status][0], STATUS[source.status][1])}</Status>
          </div>
          <dl className="lz-facts">
            <dt>{L('Что это', 'What')}</dt>
            <dd>{L(source.kindRu, source.kindEn)}</dd>
            <dt>{L('В приложении', 'In the app')}</dt>
            <dd>{L(source.useRu, source.useEn)}</dd>
            <dt>{L('Лицензия', 'Licence')}</dt>
            <dd>{source.license}</dd>
            <dt>{L('Условия', 'Terms')}</dt>
            <dd>{L(source.termsRu, source.termsEn)}</dd>
            <dt>{L('Автосбор', 'Automation')}</dt>
            <dd>{L(AUTOMATED[source.automated][0], AUTOMATED[source.automated][1])}</dd>
            <dt>{L('Проверено', 'Checked')}</dt>
            <dd className="num">{source.checked}</dd>
          </dl>
          {source.url ? (
            <a href={source.url} target="_blank" rel="noreferrer" style={{ overflowWrap: 'anywhere', fontSize: 13.5 }}>
              {source.url.replace(/^https?:\/\//, '')}
            </a>
          ) : null}
        </div>
      ))}

      <h2 className="lz-h2">{L('Источники справочника', 'Guide sources')}</h2>
      <p className="lz-sub" style={{ marginBottom: 12 }}>
        {L(
          `Миссии, оружие, транспорт, трофеи, читы и баги собраны из этих публикаций и сверены между собой ${GUIDE_CHECKED}. Тексты написаны заново, дословно ничего не скопировано; сайты читались как обычные страницы, без обхода защиты. Официальным считается только то, что опубликовала Rockstar.`,
          `Missions, weapons, vehicles, trophies, cheats and bugs were gathered from these publications and compared on ${GUIDE_CHECKED}. All texts are rewritten, nothing is copied verbatim; sites were read as ordinary pages, with no protection bypassed. Only what Rockstar published counts as official.`,
        )}
      </p>
      <div className="lz-panel">
        {GUIDE_SOURCES.map((source) => (
          <a key={source.id} className="lz-row" href={source.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}>
            <span className="body">
              <span className="title is-wrap">{source.name}</span>
              <span className="sub" style={{ whiteSpace: 'normal' }}>
                {source.what}
              </span>
            </span>
            {source.official ? <Status color="#ffd76a">{L('Официально', 'Official')}</Status> : null}
          </a>
        ))}
      </div>
    </div>
  );
}

function AboutPage() {
  const L = useL();
  const data = useData();
  const meta = leonidaMeta();
  const fit = georef.fit.allPoints;
  return (
    <div className="lz-col">
      <PageHead title={L('О приложении', 'About')} onBack={() => useCompanion.setState({ page: null })} />
      <div className="lz-panel is-pad" style={{ display: 'grid', gap: 10 }}>
        <Wordmark />
        <p>
          {L(
            'Справочник и помощник для игры Grand Theft Auto VI: карта, база объектов, счётчик найденного и инструменты.',
            'A reference and helper for the game Grand Theft Auto VI: a map, a place database, a found tracker and tools.',
          )}
        </p>
        <p className="lz-sub">{L(DISCLAIMER_RU, DISCLAIMER_EN)}</p>
      </div>
      <h2 className="lz-h2">{L('Данные', 'Data')}</h2>
      <div className="lz-panel is-pad">
        <dl className="lz-facts num">
          <dt>{L('Объектов', 'Places')}</dt>
          <dd>{formatNumber(data.stats.total)}</dd>
          <dt>{L('Категорий', 'Categories')}</dt>
          <dd>{data.kinds.length}</dd>
          <dt>{L('Импорт базы', 'Base imported')}</dt>
          <dd>{meta?.importedAt ?? '—'}</dd>
          <dt>{L('Отпечаток файла', 'File fingerprint')}</dt>
          <dd style={{ fontSize: 12 }}>{meta?.sha256.slice(0, 16) ?? '—'}</dd>
          <dt>{L('Точность постера', 'Poster accuracy')}</dt>
          <dd>
            {L(
              `${fit.onLandPercent}% наземных точек на суше; у дорог — в среднем ${fit.roadMedianUnits} ед., в 90% случаев до ${fit.roadP90Units} ед.`,
              `${fit.onLandPercent}% of land points on land; road points within ${fit.roadMedianUnits} units on median, ${fit.roadP90Units} at the 90th percentile`,
            )}
          </dd>
        </dl>
      </div>
      <h2 className="lz-h2">{L('На чём построено', 'What it is built on')}</h2>
      <div className="lz-panel is-pad" style={{ display: 'grid', gap: 8 }}>
        <p className="lz-sub">
          {L(
            'Код, данные, карта, значки и публикации, по которым написан справочник, перечислены в одном разделе вместе с условиями использования.',
            'The code, data, map, icons and the publications behind the guide are listed in one place with their terms.',
          )}
        </p>
        <button className="lz-link" style={{ justifySelf: 'start', minHeight: 32 }} onClick={() => openSources([])}>
          {L('Источники и авторы', 'Sources and credits')}
        </button>
      </div>
    </div>
  );
}

export function MyGame() {
  const L = useL();
  const data = useData();
  const page = useCompanion((state) => state.page);
  const settings = useCompanion((state) => state.settings);
  const found = useCompanion((state) => state.found);
  const routes = useCompanion((state) => state.routes);
  const storageError = useCompanion((state) => state.storageError);
  const posterUrl = useCompanion((state) => state.posterUrl);
  const favorites = useUserStore((state) => state.favorites);
  const notes = useUserStore((state) => state.notes);
  const markers = useUserStore((state) => state.markers);
  if (page === 'settings') return <SettingsPage />;
  if (page === 'backup') return <BackupPage />;
  if (page === 'sources') return <SourcesPage />;
  if (page === 'about') return <AboutPage />;
  if (page === 'base')
    return (
      <div className="lz-col">
        <PageHead title={L('База объектов', 'Point base')} onBack={() => useCompanion.setState({ page: null })} />
        <BaseManager />
      </div>
    );
  const list = (filters: Partial<typeof DEFAULT_COMPANION_FILTERS>) =>
    go('db', { dbGroup: null, dbList: true, filters: { ...DEFAULT_COMPANION_FILTERS, datasets: ['leonida', 'gtadb', 'personal'], ...filters } });
  const foundCount = Object.keys(found).filter((id) => !isGuideKey(id)).length;
  return (
    <div className="lz-col">
      <PageHead title={L('Моя игра', 'My game')}>
        <button className="lz-iconbtn" aria-label={L('Настройки', 'Settings')} onClick={() => useCompanion.setState({ page: 'settings' })}>
          <Icon name="settings" size={21} />
        </button>
      </PageHead>
      {storageError ? (
        <div style={{ marginBottom: 12 }}>
          <Note>{storageError}</Note>
        </div>
      ) : null}
      <div className="lz-panel is-pad" style={{ display: 'grid', gap: 14 }}>
        <ChapterControl />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Status color="#ffc04d" icon="eye-off">
            {L('Спойлеры: уровень', 'Spoilers: level')} {settings.spoilerLevel}
          </Status>
          {settings.platform ? <Status color="#6bb6ff">{settings.platform === 'ps5' ? 'PS5' : 'Xbox Series X|S'}</Status> : null}
          {settings.gameVersion ? (
            <Status color="#b1c6ce">
              {L('Версия', 'Version')} {settings.gameVersion}
            </Status>
          ) : null}
        </div>
      </div>

      <h2 className="lz-h2">{L('Мой прогресс', 'My progress')}</h2>
      <div className="lz-panel">
        <LinkRow icon="trophy" title={L('Счётчик 100%', '100% tracker')} hint={L('По всем категориям', 'Across every category')} trail={`${formatNumber(data.stats.trackFound)} / ${formatNumber(data.stats.trackTotal)}`} onClick={() => go('tools', { tool: 'progress' })} />
        <LinkRow icon="circle-check" title={L('Найдено', 'Found')} trail={formatNumber(foundCount)} onClick={() => list({ found: 'found' })} />
        <LinkRow icon="heart" title={L('Избранное', 'Favorites')} trail={formatNumber(favorites.length)} onClick={() => list({ favoritesOnly: true })} />
        <LinkRow icon="note" title={L('Заметки', 'Notes')} trail={formatNumber(notes.length)} onClick={() => list({ withNotes: true })} />
        <LinkRow icon="map-pin" title={L('Мои метки', 'My markers')} trail={formatNumber(markers.length)} onClick={() => list({ datasets: ['personal'] })} />
        <LinkRow icon="route" title={L('Маршруты', 'Routes')} trail={formatNumber(routes.length)} onClick={() => go('tools', { tool: 'route' })} />
      </div>

      <h2 className="lz-h2">{L('Данные и приложение', 'Data and app')}</h2>
      <div className="lz-panel">
        <LinkRow icon="device-floppy" title={L('Резервная копия', 'Backup')} hint={L('Сохранить и восстановить прогресс', 'Save and restore progress')} onClick={() => useCompanion.setState({ page: 'backup' })} />
        <LinkRow icon="database" title={L('База объектов', 'Point base')} hint={L('Обновить из файла без переустановки', 'Update from a file without reinstalling')} onClick={() => useCompanion.setState({ page: 'base' })} />
        <LinkRow icon="photo" title={L('Постер Леониды', 'Leonida poster')} hint={posterUrl ? L('Открыть карту-постер целиком', 'Open the full poster map') : L('Загрузить свой файл постера', 'Load your own poster file')} onClick={() => useCompanion.setState({ page: 'poster' })} />
        <LinkRow icon="certificate" title={L('Источники и авторы', 'Sources and credits')} onClick={() => useCompanion.setState({ page: 'sources', sourceFocus: null })} />
        <LinkRow icon="settings" title={L('Настройки', 'Settings')} hint={L('Язык, спойлеры, платформа', 'Language, spoilers, platform')} onClick={() => useCompanion.setState({ page: 'settings' })} />
        <LinkRow icon="info-circle" title={L('О приложении', 'About')} onClick={() => useCompanion.setState({ page: 'about' })} />
        {IS_PREVIEW ? null : (
          <LinkRow
            icon="world"
            title={L('Классический интерфейс', 'Classic interface')}
            hint={L('Исходный интерфейс: коллекции и свои метки', 'The original interface: collections and your own markers')}
            onClick={() => {
              location.href = `${import.meta.env.BASE_URL}?classic=1`;
            }}
          />
        )}
      </div>
    </div>
  );
}

export function PosterPage() {
  const L = useL();
  const [zoom, setZoom] = useState(1);
  const [problem, setProblem] = useState('');
  const posterUrl = useCompanion((state) => state.posterUrl);
  const custom = useCompanion((state) => state.posterCustom);
  const input = useRef<HTMLInputElement>(null);
  async function pick(file: File | undefined) {
    if (!file) return;
    const error = await checkPoster(file);
    if (error) {
      setProblem(
        error === 'not-image'
          ? L('Это не изображение. Нужен файл постера в формате JPG, PNG или WebP.', 'This is not an image. A JPG, PNG or WebP poster file is needed.')
          : L('У картинки другие пропорции. Подходит только оригинальный постер Leonida_Map_Poster_Printable: по нему рассчитана привязка к координатам.', 'The picture has different proportions. Only the original Leonida_Map_Poster_Printable fits: the coordinate registration was computed for it.'),
      );
      return;
    }
    setProblem('');
    const kept = await setCustomPoster(file);
    toast(kept ? L('Постер загружен и сохранён на устройстве', 'Poster loaded and kept on this device') : L('Постер загружен до перезапуска: хранилище недоступно', 'Poster loaded until restart: storage is unavailable'));
  }
  return (
    <div className="lz-poster" role="dialog" aria-modal="true" aria-label={L('Постер Леониды', 'Leonida poster')}>
      <div className="bar">
        <b>{L('Постер Леониды', 'Leonida poster')}</b>
        {posterUrl ? (
          <>
            <button className="lz-iconbtn" aria-label={L('Уменьшить', 'Zoom out')} disabled={zoom <= 1} onClick={() => setZoom(Math.max(1, zoom / 1.5))}>
              <Icon name="minus" size={20} />
            </button>
            <button className="lz-iconbtn" aria-label={L('Увеличить', 'Zoom in')} disabled={zoom >= 5} onClick={() => setZoom(Math.min(5, zoom * 1.5))}>
              <Icon name="plus" size={20} />
            </button>
          </>
        ) : null}
        <button className="lz-iconbtn" aria-label={L('Закрыть', 'Close')} onClick={() => useCompanion.setState({ page: null })}>
          <Icon name="x" size={22} />
        </button>
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(event) => void pick(event.target.files?.[0])} />
      {posterUrl ? (
        <div className="canvas">
          <img src={posterUrl} alt={L('Карта штата Леонида с координатной сеткой', 'Map of the state of Leonida with a grid')} style={{ width: `${zoom * 100}%` }} width={georef.image.width} height={georef.image.height} />
          {custom ? (
            <button className="lz-btn" style={{ margin: 16 }} onClick={() => void setCustomPoster(null)}>
              {L('Убрать мой постер', 'Remove my poster')}
            </button>
          ) : null}
        </div>
      ) : (
        <div className="canvas" style={{ padding: 20, display: 'grid', gap: 14, alignContent: 'start' }}>
          <p>
            {L(
              'Постер нарисован Rockstar Games, поэтому в приложение он не входит. Загрузите свой файл Leonida_Map_Poster_Printable: он останется только на этом устройстве и появится подложкой на карте.',
              'The poster is Rockstar Games artwork, so the app does not include it. Load your own Leonida_Map_Poster_Printable file: it stays on this device only and appears as a basemap.',
            )}
          </p>
          <button className="lz-btn is-primary" onClick={() => input.current?.click()}>
            <Icon name="photo" size={19} />
            {L('Выбрать файл постера', 'Choose the poster file')}
          </button>
          {problem ? <Note>{problem}</Note> : null}
        </div>
      )}
    </div>
  );
}
