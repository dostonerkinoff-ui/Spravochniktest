import { GAME_MAP, GAME_MAP_SOURCE } from '../gamemap';
import { useMemo, useState } from 'react';
import { atlasRepository } from '../../db/repository';
import { saveLocal, useUserStore } from '../../stores/atlas';
import { useData } from '../context';
import { GROUPS, kindsOfGroup, type GroupId } from '../data/categories';
import { formatNumber, useL } from '../i18n';
import { setHiddenKinds, updateSettings, useCompanion } from '../store';
import { IS_PREVIEW } from './actions';
import { Icon } from './Icon';
import { Glyph, Segmented, Sheet, Switch } from './primitives';

export function LayersSheet({ onClose }: { onClose: () => void }) {
  const L = useL();
  const data = useData();
  const hidden = useCompanion((state) => state.hiddenKinds);
  const settings = useCompanion((state) => state.settings);
  const preferences = useUserStore((state) => state.preferences);
  const [open, setOpen] = useState<GroupId | null>(null);
  const hiddenSet = useMemo(() => new Set(hidden), [hidden]);
  const setKinds = (kinds: string[], visible: boolean) => {
    const next = new Set(hidden);
    for (const kind of kinds) {
      if (visible) next.delete(kind);
      else next.add(kind);
    }
    setHiddenKinds([...next]);
  };
  const savePreference = (patch: Partial<typeof preferences>) =>
    void saveLocal(() => atlasRepository.savePreferences({ ...preferences, ...patch }));

  return (
    <Sheet title={L('Слои карты', 'Map layers')} onClose={onClose}>
      <Segmented
        label={L('Подложка', 'Basemap')}
        value={settings.basemap}
        onChange={(basemap) => updateSettings({ basemap })}
        options={[
          { value: 'auto' as const, label: L('Авто', 'Auto') },
          ...(GAME_MAP ? [{ value: 'game' as const, label: L('Игра', 'Game') }] : []),
          { value: 'poster' as const, label: L('Постер', 'Poster') },
          { value: 'atlas' as const, label: L('Схема', 'Sketch') },
        ]}
      />
      <p className="lz-meta" style={{ marginTop: 6 }}>
        {settings.basemap === 'auto'
          ? GAME_MAP
            ? L(
                'Издалека постер с названиями районов, вблизи карта из самой игры: улицы чёткие, значки стоят точно на своих местах.',
                'From afar, the poster with district names; up close, the map from the game itself: sharp streets, markers exactly in place.',
              )
            : L('Издалека постер с названиями районов, вблизи схема улиц.', 'From afar, the poster with district names; up close, the street sketch.')
          : settings.basemap === 'game'
            ? L(
                'Карта из самой игры на любом масштабе. Значки стоят точно: карта привязана к игровым координатам без подгонки.',
                'The map from the game itself at every zoom. Markers are exact: the map is tied to game coordinates with no fitting.',
              )
            : settings.basemap === 'poster'
              ? L(
                  'Ваш постер, привязанный к игровым координатам. Значок обычно в 20–30 игровых единицах от рисунка; вблизи изображение размыто.',
                  'Your poster, registered to game coordinates. A marker usually sits within 20–30 game units of the drawing; it blurs up close.',
                )
              : L(
                  'Старая схема, собранная сообществом до выхода игры. Неточная и не доходит до самых южных точек.',
                  'The old sketch the community reconstructed before release. Approximate, and it stops short of the southernmost points.',
                )}
      </p>

      {GAME_MAP_SOURCE && (settings.basemap === 'auto' || settings.basemap === 'game') ? (
        <p className="lz-meta" style={{ marginTop: 6 }}>
          {GAME_MAP_SOURCE.attribution}. {L('Рисунок карты', 'Map artwork')} © Rockstar Games.
        </p>
      ) : null}

      <div className="lz-block">
        <div className="lz-panel" style={{ padding: '0 14px' }}>
          <Switch
            checked={preferences.clusterMarkers}
            onChange={(clusterMarkers) => savePreference({ clusterMarkers })}
            label={L('Собирать близкие значки в группы', 'Group nearby markers')}
          />
          <Switch
            checked={preferences.showLabels}
            onChange={(showLabels) => savePreference({ showLabels })}
            label={L('Подписи при приближении', 'Labels when zoomed in')}
          />
          {IS_PREVIEW ? null : (
          <Switch
            checked={settings.communityLayer}
            onChange={(communityLayer) => updateSettings({ communityLayer })}
            label={L('Слой сообщества', 'Community layer')}
            hint={L('Здания и места из исходного Atlas, положение приблизительное', 'Buildings and places from the original Atlas, approximate')}
          />
          )}
        </div>
      </div>

      <div className="lz-block">
        <h3 style={{ display: 'flex', justifyContent: 'space-between' }}>
          {L('Категории на карте', 'Categories on the map')}
          <span style={{ display: 'flex', gap: 14 }}>
            <button className="lz-link" onClick={() => setHiddenKinds([])}>
              {L('Показать все', 'Show all')}
            </button>
            <button className="lz-link" onClick={() => setHiddenKinds([...data.kinds])}>
              {L('Скрыть все', 'Hide all')}
            </button>
          </span>
        </h3>
        <div className="lz-panel">
          {GROUPS.filter((group) => data.stats.byGroup.has(group.id)).map((group) => {
            const known = kindsOfGroup(group.id, data.kinds).map((category) => ({
              id: category.id,
              name: L(category.ru, category.en),
              icon: category.icon,
              color: category.color,
            }));
            const kinds = known.map((item) => item.id);
            const visible = kinds.filter((kind) => !hiddenSet.has(kind)).length;
            const expanded = open === group.id;
            if (!kinds.length) return null;
            return (
              <div key={group.id} style={{ borderBottom: '1px solid var(--line)' }}>
                <div className="lz-row" style={{ border: 0 }}>
                  <button
                    className="body"
                    style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 44 }}
                    aria-expanded={expanded}
                    onClick={() => setOpen(expanded ? null : group.id)}
                  >
                    <Glyph icon={group.icon} color={group.color} />
                    <span style={{ minWidth: 0 }}>
                      <span className="title">{L(group.ru, group.en)}</span>
                      <span className="sub">
                        {L('видно', 'visible')} {visible} {L('из', 'of')} {kinds.length}
                      </span>
                    </span>
                    <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={16} />
                  </button>
                  <button
                    className="lz-switch"
                    style={{ width: 'auto', minHeight: 44 }}
                    role="switch"
                    aria-checked={visible > 0}
                    aria-label={L(`Показывать раздел «${group.ru}»`, `Show ${group.en}`)}
                    onClick={() => setKinds(kinds, visible === 0)}
                  >
                    <i />
                  </button>
                </div>
                {expanded ? (
                  <div style={{ padding: '0 14px 6px 14px' }}>
                    {known.map((category) => (
                      <Switch
                        key={category.id}
                        checked={!hiddenSet.has(category.id)}
                        onChange={(on) => setKinds([category.id], on)}
                        label={
                          <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span style={{ color: category.color, display: 'flex' }}>
                              <Icon name={category.icon} size={19} />
                            </span>
                            {category.name}
                            <span className="lz-meta num">{formatNumber(data.stats.byKind.get(category.id)?.total ?? 0)}</span>
                          </span>
                        }
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}
