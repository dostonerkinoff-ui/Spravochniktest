import { GAME_MAP, GAME_MAP_SOURCE } from '../gamemap';
import { OWN_MAP, OWN_MAP_FROM_GAME, OWN_MAP_SOURCE } from '../ownmap';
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
  const hasPoster = useCompanion((state) => Boolean(state.posterUrl));
  // Nothing chosen yet (the stored "auto", or "poster" without a poster) shows the own map, so that
  // is what is marked. A stored choice whose tiles this build lacks falls back the same way.
  const fallback = OWN_MAP ? ('own' as const) : GAME_MAP ? ('game' as const) : ('atlas' as const);
  const stored = (settings.basemap === 'own' && !OWN_MAP) || (settings.basemap === 'game' && !GAME_MAP) ? fallback : settings.basemap;
  const basemap = stored === 'own' || stored === 'game' || stored === 'atlas' || hasPoster ? stored : fallback;
  const savePreference = (patch: Partial<typeof preferences>) =>
    void saveLocal(() => atlasRepository.savePreferences({ ...preferences, ...patch }));

  return (
    <Sheet title={L('Слои карты', 'Map layers')} onClose={onClose}>
      <Segmented
        label={L('Подложка', 'Basemap')}
        value={basemap}
        onChange={(next) => updateSettings({ basemap: next })}
        options={[
          // "Auto" and "Poster" only mean something when there is a poster: the bundled one or the owner's own file.
          ...(hasPoster ? [{ value: 'auto' as const, label: L('Авто', 'Auto') }] : []),
          ...(OWN_MAP ? [{ value: 'own' as const, label: L('Своя', 'Own') }] : []),
          ...(GAME_MAP ? [{ value: 'game' as const, label: L('Игра', 'Game') }] : []),
          ...(hasPoster ? [{ value: 'poster' as const, label: L('Постер', 'Poster') }] : []),
          { value: 'atlas' as const, label: L('Схема', 'Sketch') },
        ]}
      />
      {/* One line says what the chosen map is and whose it is; the rest is one tap away. */}
      <p className="lz-meta" style={{ marginTop: 6 }}>
        {basemap === 'auto'
          ? L('Издалека постер, вблизи карта.', 'The poster from afar, the map up close.')
          : basemap === 'own'
            ? OWN_MAP_FROM_GAME
              ? L('Всё стоит как в игре (карта © Rockstar Games), нарисовано заново. Неофициальная.', 'Everything stands where it does in the game (map © Rockstar Games), drawn afresh. Unofficial.')
              : L('Рисунок сообщества в цветах справочника. Неточный.', 'The community drawing in the app’s palette. Approximate.')
            : basemap === 'game'
              ? L('Карта из самой игры (© Rockstar Games).', 'The map from the game itself (© Rockstar Games).')
              : basemap === 'poster'
                ? L('Ваш постер.', 'Your poster.')
                : L('Старая схема сообщества. Неточная.', 'The old community sketch. Approximate.')}
      </p>
      <details className="lz-more">
        <summary>{L('Подробнее и откуда карта', 'More, and where the map comes from')}</summary>
      <p className="lz-meta" style={{ marginTop: 6 }}>
        {basemap === 'auto'
          ? GAME_MAP
            ? L(
                'Издалека постер с названиями районов, вблизи карта из самой игры: улицы чёткие, значки стоят точно на своих местах.',
                'From afar, the poster with district names; up close, the map from the game itself: sharp streets, markers exactly in place.',
              )
            : L('Издалека постер с названиями районов, вблизи схема улиц.', 'From afar, the poster with district names; up close, the street sketch.')
          : basemap === 'own'
            ? OWN_MAP_FROM_GAME
              ? L(
                  'Своя карта: дороги, дома, берег и железная дорога стоят там же, где в игре, а нарисовано всё заново, в цветах справочника. Жёлтым показаны шоссе и главные дороги, тёмным улицы, светлее проезды и стоянки. У жёлтых дорог есть кромка, поэтому видно, где эстакада идёт над другой дорогой. Мост над водой обведён светлым.',
                  'The companion’s own map: roads, buildings, the shore and the railway stand where they do in the game, and everything is drawn afresh in the app’s palette. Motorways and main roads are amber, streets dark, lanes and car parks lighter. An amber road has an edge line, so you can see where a ramp passes over another road. A bridge over water has a pale outline.',
                )
              : L(
                  'Своя карта: рисунок сообщества, перекрашенный в цвета справочника, чёткий на любом масштабе. Жёлтым показаны главные дороги, серо-синим улицы. Это реконструкция, сделанная до выхода игры: местами улицы и берег не совпадают с игрой.',
                  'The companion’s own map: the community drawing recoloured in the app’s palette, sharp at every zoom. Main roads are amber, streets slate. It is a reconstruction made before release: streets and the shore differ from the game in places.',
                )
          : basemap === 'game'
            ? L(
                'Карта из самой игры на любом масштабе. Значки стоят точно: карта привязана к игровым координатам без подгонки.',
                'The map from the game itself at every zoom. Markers are exact: the map is tied to game coordinates with no fitting.',
              )
            : basemap === 'poster'
              ? L(
                  'Ваш постер, привязанный к игровым координатам. Значок обычно в 20–30 игровых единицах от рисунка; вблизи изображение размыто.',
                  'Your poster, registered to game coordinates. A marker usually sits within 20–30 game units of the drawing; it blurs up close.',
                )
              : L(
                  'Старая схема, собранная сообществом до выхода игры. Неточная и не доходит до самых южных точек.',
                  'The old sketch the community reconstructed before release. Approximate, and it stops short of the southernmost points.',
                )}
      </p>

      {hasPoster ? null : (
        <p className="lz-meta" style={{ marginTop: 6 }}>
          {L(
            'Постер в приложение не входит. Свой файл постера можно загрузить в разделе «Моя игра → Постер»: он останется только на этом устройстве.',
            'The poster is not part of the app. You can load your own poster file under My game → Poster: it stays on this device only.',
          )}
        </p>
      )}
      {OWN_MAP_SOURCE && basemap === 'own' ? (
        <p className="lz-meta" style={{ marginTop: 6 }}>
          {OWN_MAP_FROM_GAME
            ? L(
                'Откуда взято: расположение всего на этой карте снято программой с карты самой игры (© Rockstar Games), плитки которой опубликовал GTADB: GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org. Сам рисунок сделан заново: ни одной точки игровой картинки в нём нет. Это неофициальная перерисовка; её уберут, если попросит правообладатель.',
                'Where it comes from: the position of everything on this map was read by a program from the map of the game itself (© Rockstar Games), whose tiles GTADB published: GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org. The drawing itself is made afresh: it holds no pixel of the game picture. It is an unofficial redrawing and will be removed if the rights holder asks.',
              )
            : `${L('Основа', 'Based on')}: ${OWN_MAP_SOURCE.name}. ${OWN_MAP_SOURCE.attribution}. ${L('Рисунков Rockstar Games в этой карте нет.', 'It holds no Rockstar Games artwork.')}`}
        </p>
      ) : null}
      {GAME_MAP_SOURCE && (basemap === 'auto' || basemap === 'game') ? (
        <p className="lz-meta" style={{ marginTop: 6 }}>
          {GAME_MAP_SOURCE.attribution}. {L('Рисунок карты', 'Map artwork')} © Rockstar Games.
        </p>
      ) : null}
        <p className="lz-meta" style={{ marginTop: 6 }}>
          {L(
            'Названия на карте: русские написания — транслитерация, оригинал стоит ниже. Положение районов — середина мест сообщества GTADB с таким адресом, а не граница.',
            'Names on the map: a district sits at the middle of the GTADB community places with that address; it is not a border.',
          )}
        </p>
      </details>

      <div className="lz-block">
        <div className="lz-panel" style={{ padding: '0 14px' }}>
          <Switch
            checked={settings.showAllMarkers}
            onChange={(showAllMarkers) => updateSettings({ showAllMarkers })}
            label={L('Все значки сразу', 'Every marker at once')}
            hint={L('Без групп, на любом масштабе', 'No groups, at any zoom')}
          />
          <Switch
            checked={settings.mapNames}
            onChange={(mapNames) => updateSettings({ mapNames })}
            label={L('Названия на карте', 'Names on the map')}
            hint={L('Регионы, города и районы', 'Regions, towns and districts')}
          />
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
          {IS_PREVIEW ? null : data.stats.total === 0 ? (
            <p className="lz-meta">
              {L(
                'Своей базы мест у справочника пока нет, поэтому на карте показаны места сообщества GTADB; их положение приблизительное.',
                'The companion has no base of places of its own yet, so the map shows GTADB community places; their positions are approximate.',
              )}
            </p>
          ) : (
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
