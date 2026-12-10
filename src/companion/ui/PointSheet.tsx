import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { Place } from '../../domain/types';
import { atlasRepository } from '../../db/repository';
import { saveLocal, useMapStore, usePersistenceStore, useUiStore, useUserStore } from '../../stores/atlas';
import { useData } from '../context';
import { categoryDef, groupDef } from '../data/categories';
import { describe, nameOf, useDescriptions } from '../data/descriptions';
import { datasetOf, kindOf, leonidaMeta } from '../data/points';
import { categoryNote } from '../guide/category-notes';
import { codeInfo } from '../guide/codes';
import { EVENT_CATEGORIES, eventGuideFor } from '../guide/events';
import { formatCoordinate, formatDistance } from '../geo/coordinates';
import { placeRu } from '../geo/map-names';
import { nearest } from '../geo/nearby';
import { localeOf, readsRussian, useL, useLangStore } from '../i18n';
import { openSources, reveal, showMap, toggleFound, toggleRouteDraft, toast, useCompanion } from '../store';
import { CodeBlock } from './guide/Codes';
import { Conf, EventGuideBlock, RussianOnlyNote, SourceLinks } from './guide/parts';
import { Icon } from './Icon';
import { OwnPhoto } from './OwnPhoto';
import { Keys } from './Pad';
import { PlaceGlyph, PlaceRow, Status, placeLook, usePlaceKindName } from './primitives';
import { closePlace, copyCoordinates, openPlace, sharePlace, toggleFavorite } from './actions';

function NoteEditor({ place }: { place: Place }) {
  const L = useL();
  const saved = useUserStore((state) => state.notes.find((note) => note.placeId === place.id));
  const ready = usePersistenceStore((state) => state.ready);
  // The draft remembers which saved revision it started from, so a newer note is never overwritten.
  const [draft, setDraft] = useState<{ text: string; base: string | null } | null>(null);
  const text = draft?.text ?? saved?.text ?? '';
  const dirty = draft !== null && draft.text !== (saved?.text ?? '');
  const setText = (value: string) => setDraft({ text: value, base: draft?.base ?? saved?.updatedAt ?? null });
  async function save() {
    if (!draft) return;
    const ok = await saveLocal(() => atlasRepository.saveNote(place.id, draft.text, draft.base));
    if (ok) {
      setDraft(null);
      toast(L('Заметка сохранена', 'Note saved'));
    } else
      toast(
        L(
          'Не удалось сохранить: заметка могла измениться в другой вкладке',
          'Could not save: the note may have changed in another tab',
        ),
      );
  }
  return (
    <div className="lz-block">
      <h3>{L('Моя заметка', 'My note')}</h3>
      <textarea
        value={text}
        maxLength={5000}
        placeholder={L('Например: код от сейфа, как забраться, что взять с собой', 'For example: the safe code, how to get up there, what to bring')}
        onChange={(event) => setText(event.target.value)}
      />
      {dirty ? (
        <div className="lz-row-btns" style={{ marginTop: 8 }}>
          <button className="lz-btn is-primary" disabled={!ready} onClick={() => void save()}>
            <Icon name="check" size={18} />
            {L('Сохранить заметку', 'Save note')}
          </button>
          <button className="lz-btn is-quiet" onClick={() => setDraft(null)}>
            {L('Отменить', 'Discard')}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function PointSheet() {
  const L = useL();
  const lang = useLangStore((state) => state.lang);
  const data = useData();
  const selectedId = useMapStore((state) => state.selectedId);
  const section = useCompanion((state) => state.section);
  const found = useCompanion((state) => (selectedId ? Boolean(state.found[selectedId]) : false));
  const foundAt = useCompanion((state) => (selectedId ? state.found[selectedId] : undefined));
  const spoilerLevel = useCompanion((state) => state.settings.spoilerLevel);
  const revealed = useCompanion((state) => (selectedId ? Boolean(state.revealed[selectedId]) : false));
  const inDraft = useCompanion((state) => (selectedId ? state.routeDraft.includes(selectedId) : false));
  const favorite = useUserStore((state) => state.favorites.some((item) => item.placeId === selectedId));
  const [expanded, setExpanded] = useState(false);
  const russian = useDescriptions((state) => state.ru);
  const russianNames = useDescriptions((state) => state.names);
  const kindName = usePlaceKindName();
  const place = selectedId ? data.byId.get(selectedId) : undefined;
  useEffect(() => setExpanded(false), [selectedId]);
  const around = useMemo(
    () => (place?.position ? nearest(data.leonida, place.position, 6, place.id) : []),
    [place, data.leonida],
  );
  useEffect(() => {
    if (!place) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePlace();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [place]);
  if (!place) return null;

  const onMap = section === 'map';
  const peek = onMap && !expanded;
  const kind = kindOf(place);
  const category = kind ? categoryDef(kind) : null;
  const dataset = datasetOf(place);
  const look = placeLook(place);
  const hidden = Boolean(category?.spoiler && place.description && spoilerLevel === 0 && !revealed);
  const meta = leonidaMeta();
  const described = describe(place, lang, russian);
  const named = nameOf(place, lang, russianNames);
  const note = dataset === 'leonida' ? categoryNote(kind) : null;
  const isEvent = dataset === 'leonida' && kind !== null && EVENT_CATEGORIES.includes(kind);
  const eventGuide = isEvent ? eventGuideFor(place.id) : undefined;
  const code = dataset === 'leonida' ? codeInfo({ id: place.id, title: place.title, description: place.description, kind }) : null;

  return (
    <>
      {peek ? null : <div className="lz-scrim" onClick={onMap ? () => setExpanded(false) : closePlace} />}
      <section className={`lz-sheet${peek ? ' is-peek' : ''}`} role="dialog" aria-label={named.text} aria-modal={!peek}>
        <button
          className="grab"
          aria-label={peek ? L('Развернуть карточку', 'Expand details') : L('Свернуть карточку', 'Collapse details')}
          onClick={() => (onMap ? setExpanded(!expanded) : closePlace())}
        />
        <div className="lz-place-head">
          <PlaceGlyph place={place} large />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2>{named.text}</h2>
            {named.translated ? (
              <p className="lz-origname notranslate" lang="en" translate="no">
                {named.original}
              </p>
            ) : null}
            <p className="where">
              {kindName(place)}
              {place.region && dataset === 'leonida' ? L(`, ближайший город: ${placeRu(place.region)}`, `, near ${place.region}`) : ''}
            </p>
          </div>
          <button className="lz-iconbtn is-plain" aria-label={L('Закрыть', 'Close')} onClick={closePlace}>
            <Icon name="x" size={22} />
          </button>
        </div>
        <div className="sheet-body">
          <div className="lz-actions">
            <button className="lz-action" aria-pressed={found} onClick={() => toggleFound(place.id)}>
              <Icon name={found ? 'filled:circle-check' : 'circle-check'} size={22} />
              {found ? L('Найдено', 'Found') : L('Отметить найденным', 'Mark found')}
            </button>
            <button className="lz-action is-fav" aria-pressed={favorite} onClick={() => toggleFavorite(place.id)}>
              <Icon name={favorite ? 'filled:heart' : 'heart'} size={22} />
              {favorite ? L('В избранном', 'Favorite') : L('В избранное', 'Add favorite')}
            </button>
            {onMap ? (
              <button className="lz-action" aria-pressed={inDraft} onClick={() => toggleRouteDraft(place.id)}>
                <Icon name="route" size={22} />
                {inDraft ? L('В маршруте', 'In route') : L('В маршрут', 'Add to route')}
              </button>
            ) : (
              <button className="lz-action" onClick={() => showMap()}>
                <Icon name="map-2" size={22} />
                {L('На карте', 'On map')}
              </button>
            )}
            <button className="lz-action" onClick={() => void sharePlace(place)}>
              <Icon name="share-2" size={22} />
              {L('Поделиться', 'Share')}
            </button>
          </div>

          {place.position ? (
            <div className="lz-coords">
              <dl>
                <div>
                  <dt>X</dt>
                  <dd translate="no">{formatCoordinate(place.position.x)}</dd>
                </div>
                <div>
                  <dt>Y</dt>
                  <dd translate="no">{formatCoordinate(place.position.y)}</dd>
                </div>
              </dl>
              <button className="lz-btn" onClick={() => copyCoordinates(place.position!)}>
                <Icon name="copy" size={18} />
                {L('Копировать', 'Copy')}
              </button>
            </div>
          ) : (
            <p className="lz-sub" style={{ marginTop: 12 }}>
              {L('У этой записи нет координат в источнике.', 'The source has no coordinates for this record.')}
            </p>
          )}

          {peek ? (
            <button className="lz-btn is-wide is-quiet" style={{ marginTop: 10 }} onClick={() => setExpanded(true)}>
              <Icon name="chevron-up" size={18} />
              {L('Описание, заметка и что рядом', 'Description, note and nearby')}
            </button>
          ) : (
            <>
              {code ? (
                <div className="lz-block">
                  <h3>{L('Код', 'Code')}</h3>
                  <CodeBlock info={code} onReveal={code.values.length && spoilerLevel === 0 && !revealed ? () => reveal(place.id) : undefined} />
                </div>
              ) : null}

              <div className="lz-block lz-placephoto">
                <OwnPhoto
                  photoKey={`place:${place.id}`}
                  name={named.text}
                  empty={
                    <div className="lz-cover" style={{ '--c': look.color } as CSSProperties}>
                      <Icon name={look.icon} size={54} />
                      <small>{L('Фото пока нет', 'No photo yet')}</small>
                    </div>
                  }
                />
              </div>

              <div className="lz-block">
                <h3>{L('Описание', 'Description')}</h3>
                {!place.description ? (
                  <p className="lz-sub">
                    {note
                      ? L('У этой точки нет своего описания в базе. Ниже то, что известно о таких объектах в целом.', 'The base has no description for this point. Below is what is known about such objects in general.')
                      : L(
                          'У этой точки нет описания в базе, и в прочитанных руководствах о таких объектах ничего не сказано.',
                          'The base has no description for this point, and the guides read so far say nothing about such objects.',
                        )}
                  </p>
                ) : hidden ? (
                  <div className="lz-spoiler">
                    <span>
                      {L(
                        'Описание может раскрывать решение или детали сюжета.',
                        'The description may give away a solution or story details.',
                      )}
                    </span>
                    <button className="lz-btn" onClick={() => reveal(place.id)}>
                      <Icon name="eye" size={18} />
                      {L('Показать спойлер', 'Show spoiler')}
                    </button>
                  </div>
                ) : (
                  <>
                    <p
                      className="lz-desc"
                      lang={dataset === 'personal' ? undefined : described.translated ? 'ru' : 'en'}
                    >
                      {described.text}
                    </p>
                    {described.translated ? (
                      <>
                        <div className="lz-translated">
                          <Status color="#8fb8ff" icon="language">
                            Переведено с английского
                          </Status>
                          <span className="lz-meta">перевод Claude, машинный</span>
                        </div>
                        <div className="lz-original">
                          <small>Оригинал</small>
                          <p lang="en">{described.original}</p>
                        </div>
                        <p className="lz-meta" style={{ marginTop: 8 }}>
                          {L('Перевод может быть неточным. Названия оставлены как в игре, цифры и коды сверены с оригиналом.', 'The translation may be inexact. Names are kept as in the game; numbers and codes are checked against the original.')}
                        </p>
                      </>
                    ) : dataset !== 'personal' && readsRussian(lang) ? (
                      <p className="lz-meta" style={{ marginTop: 6 }}>
                        {L('Перевода пока нет: описание показано как в источнике, на английском.', 'No translation yet: the description is shown as in the source, in English.')}
                      </p>
                    ) : null}
                  </>
                )}
              </div>

              {note ? (
                <div className="lz-block lz-kindnote">
                  <h3>{L('О таких объектах', 'About such objects')}</h3>
                  <p className="lz-desc">
                    <Keys text={note.text} />
                  </p>
                  {note.how ? (
                    <div className="lz-how">
                      <b>{L('Как сделать', 'How to do it')}</b>
                      <span>
                        <Keys text={note.how} />
                      </span>
                    </div>
                  ) : null}
                  <div className="lz-badges" style={{ marginTop: 10 }}>
                    <Conf level={note.conf} />
                  </div>
                  <p className="lz-meta" style={{ margin: '8px 0' }}>
                    {L(
                      'Это сведения о категории, а не об этом месте. Справочник их в игре не проверял.',
                      'This is about the category, not this place. The app has not checked it in the game.',
                    )}
                  </p>
                  <SourceLinks ids={note.src} />
                </div>
              ) : null}

              {isEvent ? (
                <div className="lz-block">
                  <h3>{L('Что делать', 'What to do')}</h3>
                  {eventGuide ? (
                    <>
                      <RussianOnlyNote />
                      <EventGuideBlock guide={eventGuide} level={spoilerLevel} />
                    </>
                  ) : (
                    <p className="lz-sub">
                      {place.description
                        ? L(
                            'Отдельного разбора для этой точки пока нет: всё, что известно, написано в описании выше.',
                            'There is no separate guide for this point yet: everything known is in the description above.',
                          )
                        : L(
                            'Пока нет подтверждённых данных о том, что здесь нужно делать.',
                            'No confirmed information yet on what to do here.',
                          )}
                    </p>
                  )}
                </div>
              ) : null}

              <NoteEditor key={place.id} place={place} />

              {around.length ? (
                <div className="lz-block">
                  <h3>{L('Рядом', 'Nearby')}</h3>
                  <div className="lz-panel lz-list">
                    {around.map((hit) => (
                      <PlaceRow
                        key={hit.place.id}
                        place={hit.place}
                        onOpen={() => openPlace(hit.place)}
                        trailing={<span className="num">{formatDistance(hit.distance, lang)}</span>}
                      />
                    ))}
                  </div>
                  <p className="lz-meta" style={{ marginTop: 6 }}>
                    {L('Расстояние по прямой, в игровых единицах.', 'Straight-line distance in game units.')}
                  </p>
                </div>
              ) : null}

              <div className="lz-block">
                <h3>{L('Откуда данные', 'Where this comes from')}</h3>
                <div className="lz-panel is-pad">
                  <div style={{ marginBottom: 10 }}>
                    {dataset === 'leonida' ? (
                      <Status color="#ffc04d" icon="users">
                        {L('Сообщается сообществом', 'Reported by the community')}
                      </Status>
                    ) : dataset === 'gtadb' ? (
                      <Status color="#73cbbb" icon="users">
                        {place.evidence === 'uncertain' ? L('Не подтверждено', 'Unconfirmed') : L('Приблизительное положение', 'Approximate position')}
                      </Status>
                    ) : (
                      <Status color="#c9a9ef" icon="user-circle">
                        {L('Ваша личная метка', 'Your personal marker')}
                      </Status>
                    )}
                  </div>
                  <dl className="lz-facts">
                    <dt>{L('Источник', 'Source')}</dt>
                    <dd>
                      {dataset === 'leonida'
                        ? L('База справочника', 'Companion point base')
                        : dataset === 'gtadb'
                          ? L('Открытая база сообщества', 'Open community base')
                          : L('Сохранено на этом устройстве', 'Stored on this device')}
                    </dd>
                    {dataset === 'leonida' && meta ? (
                      <>
                        <dt>{L('Импорт', 'Imported')}</dt>
                        <dd className="num">{meta.importedAt}</dd>
                      </>
                    ) : null}
                    {category ? (
                      <>
                        <dt>{L('Раздел', 'Group')}</dt>
                        <dd>{L(groupDef(category.group).ru, groupDef(category.group).en)}</dd>
                      </>
                    ) : null}
                    <dt>ID</dt>
                    <dd className="num">{place.id}</dd>
                    {foundAt ? (
                      <>
                        <dt>{L('Найдено', 'Found')}</dt>
                        <dd className="num">{new Date(foundAt).toLocaleDateString(localeOf(lang))}</dd>
                      </>
                    ) : null}
                  </dl>
                  {dataset === 'personal' ? null : (
                    <button
                      className="lz-link lz-srcbtn"
                      onClick={() => {
                        closePlace();
                        openSources([], place.id);
                      }}
                    >
                      <Icon name="certificate" size={16} />
                      {L('Источники и авторы', 'Sources and credits')}
                    </button>
                  )}
                </div>
              </div>

              <div className="lz-block lz-row-btns">
                {dataset === 'personal' ? (
                  <button className="lz-btn" onClick={() => useUiStore.getState().setEditorOpen(true)}>
                    <Icon name="pencil" size={18} />
                    {L('Изменить метку', 'Edit marker')}
                  </button>
                ) : null}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
