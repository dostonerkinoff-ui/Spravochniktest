import { useRef, useState } from 'react';
import { useDomainStore } from '../../stores/atlas';
import { baseOrigin, installBase } from '../bootstrap';
import { leonidaMeta } from '../data/points';
import {
  diffBase,
  fingerprint,
  recordsToFile,
  storeCustomBase,
  validateSourceRecords,
  type BaseDiff,
  type SourceRecord,
} from '../data/user-base';
import { formatNumber, useL } from '../i18n';
import { toast } from '../store';
import { IS_PREVIEW } from './actions';
import { Icon } from './Icon';
import { Note } from './primitives';

const MAX_BYTES = 30 * 1024 * 1024;

/** Loads or replaces the point base from a JSON file. Nothing changes until the user confirms. */
export function BaseManager({ first }: { first?: boolean }) {
  const L = useL();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ records: SourceRecord[]; diff: BaseDiff; sha256: string; name: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const meta = leonidaMeta();

  async function read(file: File) {
    setError('');
    setPending(null);
    if (file.size > MAX_BYTES) {
      setError(L('Файл слишком большой для базы объектов.', 'The file is too large to be a point base.'));
      return;
    }
    setBusy(true);
    try {
      const text = await file.text();
      const { records, errors } = validateSourceRecords(JSON.parse(text.replace(/^\uFEFF/, '')));
      if (errors.length) {
        setError(
          errors[0] === 'not-an-array' || errors[0] === 'empty'
            ? L('В файле нет списка объектов. Нужен JSON-массив записей с полями id, name, category, x, y.', 'The file has no list of places. A JSON array of records with id, name, category, x, y is needed.')
            : `${L('Файл не принят, база не изменена. Проблемные записи', 'The file was rejected and the base is unchanged. Problem records')}: ${errors.slice(0, 5).join('; ')}`,
        );
        return;
      }
      setPending({ records, diff: diffBase(useDomainStore.getState().places, records), sha256: await fingerprint(text), name: file.name });
    } catch {
      setError(L('Это не JSON-файл базы объектов. Ничего не изменено.', 'This is not a point base JSON file. Nothing was changed.'));
    } finally {
      setBusy(false);
    }
  }

  async function apply() {
    if (!pending) return;
    const file = recordsToFile(pending.records, pending.sha256, pending.name);
    installBase(file, 'file');
    const kept = await storeCustomBase(file);
    setPending(null);
    toast(
      kept
        ? L(`База загружена: ${formatNumber(file.points.length)} объектов`, `Base loaded: ${formatNumber(file.points.length)} places`)
        : L('База загружена до перезапуска: браузер не дал её сохранить', 'Base loaded until restart: the browser could not store it'),
    );
  }

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {first ? null : (
        <div className="lz-panel is-pad">
          <dl className="lz-facts num">
            <dt>{L('Сейчас используется', 'In use now')}</dt>
            <dd>{baseOrigin === 'file' ? L('База из вашего файла', 'The base from your file') : meta?.records ? L('Встроенная база', 'The bundled base') : L('Базы пока нет', 'No base yet')}</dd>
            <dt>{L('Объектов', 'Places')}</dt>
            <dd>{formatNumber(meta?.records ?? 0)}</dd>
            <dt>{L('Категорий', 'Categories')}</dt>
            <dd>{meta?.categories.length ?? 0}</dd>
            <dt>{L('Загружена', 'Loaded')}</dt>
            <dd>{meta?.importedAt ?? '—'}</dd>
          </dl>
        </div>
      )}
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void read(file);
        }}
      />
      <button className={`lz-btn is-wide${first ? ' is-primary' : ''}`} disabled={busy} onClick={() => input.current?.click()}>
        <Icon name="file-import" size={19} />
        {first ? L('Выбрать файл базы', 'Choose the base file') : L('Обновить базу из файла', 'Update the base from a file')}
      </button>
      <p className="lz-meta">
        {L(
          'Для собственной базы мест. Нужен JSON-файл: массив записей с полями id, name, category, x, y и необязательным description. Загружайте только места, которые собрали сами или на которые у вас есть разрешение. Файл остаётся на устройстве.',
          'For a base of your own. A JSON file is needed: an array of records with id, name, category, x, y and an optional description. Load only places you collected yourself or have permission to use. The file stays on this device.',
        )}
      </p>
      {error ? (
        <p role="alert" style={{ color: 'var(--coral)' }}>
          {error}
        </p>
      ) : null}
      {pending ? (
        <div className="lz-panel is-pad" style={{ display: 'grid', gap: 12 }}>
          <b style={{ fontWeight: 500, overflowWrap: 'anywhere' }}>{pending.name}</b>
          <dl className="lz-facts num">
            <dt>{L('Объектов', 'Places')}</dt>
            <dd>{formatNumber(pending.diff.total)}</dd>
            <dt>{L('Категорий', 'Categories')}</dt>
            <dd>{pending.diff.categories}</dd>
            {first ? null : (
              <>
                <dt>{L('Новых', 'New')}</dt>
                <dd>{formatNumber(pending.diff.added)}</dd>
                <dt>{L('Исчезнет', 'Removed')}</dt>
                <dd>{formatNumber(pending.diff.removed)}</dd>
                <dt>{L('Сменили координаты', 'Moved')}</dt>
                <dd>{formatNumber(pending.diff.moved)}</dd>
                <dt>{L('Сменили название', 'Renamed')}</dt>
                <dd>{formatNumber(pending.diff.renamed)}</dd>
              </>
            )}
          </dl>
          {!first && pending.diff.removed ? (
            <Note>
              {L(
                `В новом файле нет ${formatNumber(pending.diff.removed)} объектов из текущей базы. Их отметки и заметки останутся в памяти устройства, но в списках они пропадут.`,
                `The new file lacks ${formatNumber(pending.diff.removed)} places from the current base. Their marks and notes stay on the device but they leave the lists.`,
              )}
            </Note>
          ) : null}
          <div className="lz-row-btns">
            <button className="lz-btn is-primary" onClick={() => void apply()}>
              {first ? L('Загрузить базу', 'Load the base') : L('Заменить базу', 'Replace the base')}
            </button>
            <button className="lz-btn is-quiet" onClick={() => setPending(null)}>
              {L('Отмена', 'Cancel')}
            </button>
          </div>
        </div>
      ) : null}
      {!first && baseOrigin === 'file' && !IS_PREVIEW ? (
        <button
          className="lz-btn is-wide is-quiet"
          onClick={() =>
            void storeCustomBase(null).then(() => {
              location.reload();
            })
          }
        >
          <Icon name="arrow-back-up" size={19} />
          {L('Вернуть встроенную базу', 'Return to the bundled base')}
        </button>
      ) : null}
    </div>
  );
}
