import { useMemo, useState } from 'react';
import { useData } from '../context';
import { GROUPS, kindsOfGroup, type GroupId } from '../data/categories';
import { DEFAULT_COMPANION_FILTERS, activeFilterCount, applyFilters, toggleValue, type CompanionFilters } from '../filters';
import { formatNumber, useL } from '../i18n';
import { deletePreset, resetFilters, savePreset, setFilters, useCompanion } from '../store';
import { IS_PREVIEW } from './actions';
import { Icon } from './Icon';
import { COLLECTIONS } from '../data/collections';
import { Chip, Segmented, Sheet, Switch } from './primitives';
import { CommunityChips } from './CommunityChips';
import { placeRu } from '../geo/map-names';

export function FilterSheet({ onClose, onShow }: { onClose: () => void; onShow?: () => void }) {
  const L = useL();
  const data = useData();
  const filters = useCompanion((state) => state.filters);
  const presets = useCompanion((state) => state.presets);
  const [openGroup, setOpenGroup] = useState<GroupId | null>(null);
  const [presetName, setPresetName] = useState('');
  const count = useMemo(() => applyFilters(data.all, filters, data.context).length, [data.all, data.context, filters]);
  const patch = (value: Partial<CompanionFilters>) => setFilters(value);
  const active = activeFilterCount(filters);

  return (
    <Sheet
      title={L('Фильтры', 'Filters')}
      onClose={onClose}
      footer={
        <>
          <button className="lz-btn" disabled={!active} onClick={resetFilters}>
            {L('Сбросить', 'Reset')}
          </button>
          <button
            className="lz-btn is-primary"
            onClick={() => {
              onShow?.();
              onClose();
            }}
          >
            {L('Показать', 'Show')} {formatNumber(count)}
          </button>
        </>
      }
    >
      <p className="lz-meta" style={{ marginBottom: 12 }}>
        {L(
          'Условия действуют вместе: объект должен подходить под все выбранные.',
          'Conditions combine: a place must satisfy every one you choose.',
        )}
      </p>

      <Segmented
        label={L('Статус', 'Status')}
        value={filters.found}
        onChange={(found) => patch({ found })}
        options={[
          { value: 'all', label: L('Все', 'All') },
          { value: 'missing', label: L('Не найдено', 'Not found') },
          { value: 'found', label: L('Найдено', 'Found') },
        ]}
      />

      <div className="lz-block">
        <h3>{L('Текст', 'Text')}</h3>
        <input
          type="search"
          value={filters.query}
          maxLength={250}
          placeholder={L('Слово в названии или описании', 'A word in the name or description')}
          onChange={(event) => patch({ query: event.target.value })}
        />
      </div>

      <div className="lz-block">
        <h3>{L('Подборки', 'Collections')}</h3>
        <div className="lz-chips is-wrap">
          {COLLECTIONS.map((collection) => (
            <Chip key={collection.id} color={collection.color} active={filters.collection === collection.id} onClick={() => patch({ collection: filters.collection === collection.id ? null : collection.id })}>
              {L(collection.ru, collection.en)}
            </Chip>
          ))}
        </div>
      </div>

      <div className="lz-block">
        <h3>{L('Ближайший город', 'Nearest town')}</h3>
        <div className="lz-chips is-wrap">
          {data.towns.map((town) => (
            <Chip
              key={town.name}
              active={filters.regions.includes(town.name)}
              count={town.total}
              onClick={() => patch({ regions: toggleValue(filters.regions, town.name) })}
            >
              {L(placeRu(town.name), town.name)}
            </Chip>
          ))}
        </div>
        <p className="lz-meta" style={{ marginTop: 6 }}>
          {L(
            'Город или округ берётся из адресов ближайших мест сообщества (GTADB). Это ориентир, а не точная граница.',
            'The town or county is read from the addresses of the nearest community places (GTADB). A guide, not an exact border.',
          )}
        </p>
      </div>

      <div className="lz-block">
        <h3>{L('Разделы и категории', 'Groups and categories')}</h3>
        <div className="lz-panel">
          {GROUPS.filter((group) => data.stats.byGroup.has(group.id)).map((group) => {
            const categories = kindsOfGroup(group.id, data.kinds);
            const chosen = categories.filter((category) => filters.categories.includes(category.id)).length;
            const whole = filters.groups.includes(group.id);
            const open = openGroup === group.id;
            return (
              <div key={group.id} style={{ borderBottom: '1px solid var(--line)' }}>
                <div className="lz-row" style={{ border: 0 }}>
                  <button
                    className="lz-chip"
                    aria-pressed={whole}
                    onClick={() => patch({ groups: toggleValue(filters.groups, group.id) })}
                  >
                    <i className="dot" style={{ background: group.color }} />
                    {L(group.ru, group.en)}
                  </button>
                  <span className="body" />
                  <button
                    className="lz-link"
                    aria-expanded={open}
                    onClick={() => setOpenGroup(open ? null : group.id)}
                    style={{ display: 'flex', alignItems: 'center', gap: 4, minHeight: 40 }}
                  >
                    {chosen ? `${L('выбрано', 'chosen')} ${chosen}` : L('категории', 'categories')}
                    <Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} />
                  </button>
                </div>
                {open ? (
                  <div className="lz-chips is-wrap" style={{ padding: '0 14px 14px' }}>
                    {categories.map((category) => (
                      <Chip
                        key={category.id}
                        color={category.color}
                        active={filters.categories.includes(category.id)}
                        count={data.stats.byKind.get(category.id)?.total}
                        onClick={() => patch({ categories: toggleValue(filters.categories, category.id) })}
                      >
                        {L(category.ru, category.en)}
                      </Chip>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="lz-block">
        <h3>{L('Дополнительно', 'More')}</h3>
        <div className="lz-panel" style={{ padding: '0 14px' }}>
          <Switch checked={filters.favoritesOnly} onChange={(favoritesOnly) => patch({ favoritesOnly })} label={L('Только избранное', 'Favorites only')} />
          <Switch checked={filters.withNotes} onChange={(withNotes) => patch({ withNotes })} label={L('Только с моими заметками', 'Only with my notes')} />
          <Switch checked={filters.withDescription} onChange={(withDescription) => patch({ withDescription })} label={L('Только с описанием', 'Only with a description')} />
          <Switch
            checked={filters.trackableOnly}
            onChange={(trackableOnly) => patch({ trackableOnly })}
            label={L('Только то, что идёт в счётчик', 'Only what counts toward the tracker')}
            hint={L('Коллекционное, разовые активности, уникальное оружие', 'Collectibles, one-time activities, unique weapons')}
          />
          {IS_PREVIEW ? null : (
          <Switch
            checked={filters.datasets.includes('gtadb')}
            onChange={(on) =>
{
                // Turning it off inside the community list alone would leave nothing: go back to the main base.
                const rest = filters.datasets.filter((item) => item !== 'gtadb');
                patch({ datasets: on ? [...new Set([...filters.datasets, 'gtadb' as const])] : rest.includes('leonida') ? rest : [...DEFAULT_COMPANION_FILTERS.datasets] });
              }
            }
            label={L('Добавить базу сообщества', 'Include the community base')}
            hint={L('Здания и места из открытых данных GTADB. Положение приблизительное, у многих нет названия', 'Buildings and places from GTADB open data. Positions are approximate and many have no name')}
          />
          )}
          {IS_PREVIEW || !filters.datasets.includes('gtadb') ? null : (
          <Switch
            checked={filters.bareCommunity}
            onChange={(bareCommunity) => patch({ bareCommunity })}
            label={L('Показывать записи без названия и сведений', 'Show records with no name or details')}
            hint={L('Треть базы сообщества: о здании известно только положение на карте', 'A third of the community base: only the position of the building is known')}
          />
          )}
          {IS_PREVIEW || !(filters.datasets.includes('gtadb') || data.stats.total === 0) ? null : <CommunityChips />}
        </div>
      </div>

      <div className="lz-block">
        <h3>{L('Сохранённые наборы', 'Saved sets')}</h3>
        {presets.length ? (
          <div className="lz-panel" style={{ marginBottom: 10 }}>
            {presets.map((preset) => (
              <div key={preset.id} className="lz-row">
                <button className="body" style={{ minHeight: 40 }} onClick={() => useCompanion.setState({ filters: preset.filters })}>
                  <span className="title">{preset.name}</span>
                  <span className="sub">
                    {L('Условий', 'Conditions')}: {activeFilterCount(preset.filters)}
                  </span>
                </button>
                <button className="lz-iconbtn is-plain" aria-label={L('Удалить набор', 'Delete set')} onClick={() => deletePreset(preset.id)}>
                  <Icon name="trash" size={19} />
                </button>
              </div>
            ))}
          </div>
        ) : null}
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            value={presetName}
            maxLength={80}
            placeholder={L('Название набора', 'Name this set')}
            aria-label={L('Название набора фильтров', 'Filter set name')}
            onChange={(event) => setPresetName(event.target.value)}
          />
          <button
            className="lz-btn"
            disabled={!presetName.trim() || !active}
            onClick={() => {
              savePreset(presetName);
              setPresetName('');
            }}
          >
            {L('Сохранить', 'Save')}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
