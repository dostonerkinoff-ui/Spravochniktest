import { useMemo, useState } from 'react';
import { useData } from '../context';
import { formatNumber, useL } from '../i18n';
import { updateSettings, useCompanion } from '../store';
import { openPlace } from './actions';
import { Icon } from './Icon';
import { Note, PageHead, PlaceRow, Segmented } from './primitives';

export const SPOILER_LEVELS: [ru: string, en: string, ruHint: string, enHint: string][] = [
  ['Без спойлеров', 'No spoilers', 'Только вводная информация. Описания пасхалок, событий и убежищ скрыты, пока вы сами их не откроете.', 'Intro information only. Easter egg, event and safehouse descriptions stay hidden until you open them.'],
  ['Текущая миссия', 'Current mission', 'Полные описания объектов и прохождение выбранного задания, без дальнейшего сюжета.', 'Full place descriptions and the walkthrough of the chosen mission, without later story.'],
  ['Последствия решений', 'Decision outcomes', 'Дополнительно — подтверждённые последствия сюжетных выборов.', 'Also the confirmed outcomes of story choices.'],
  ['Всё открыто', 'Everything', 'Весь дальнейший сюжет, персонажи и развязки.', 'All later story, characters and endings.'],
];

export function SpoilerControl() {
  const L = useL();
  const level = useCompanion((state) => state.settings.spoilerLevel);
  return (
    <>
      <Segmented
        label={L('Уровень спойлеров', 'Spoiler level')}
        value={level}
        onChange={(spoilerLevel) => updateSettings({ spoilerLevel })}
        options={[0, 1, 2, 3].map((value) => ({ value: value as 0 | 1 | 2 | 3, label: String(value) }))}
      />
      <p style={{ marginTop: 10 }}>
        <b style={{ fontWeight: 500 }}>{L(SPOILER_LEVELS[level]![0], SPOILER_LEVELS[level]![1])}</b>
      </p>
      <p className="lz-sub">{L(SPOILER_LEVELS[level]![2], SPOILER_LEVELS[level]![3])}</p>
    </>
  );
}

export function ChapterControl() {
  const L = useL();
  const chapter = useCompanion((state) => state.settings.chapter);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <span style={{ flex: 1 }}>
        {L('Текущая глава', 'Current chapter')}
        <small className="lz-meta" style={{ display: 'block' }}>
          {L('Сведения о следующих главах не показываются без вашего разрешения', 'Nothing about later chapters is shown without your say-so')}
        </small>
      </span>
      <button className="lz-iconbtn" aria-label={L('Предыдущая глава', 'Previous chapter')} disabled={!chapter} onClick={() => updateSettings({ chapter: chapter && chapter > 1 ? chapter - 1 : null })}>
        <Icon name="minus" size={20} />
      </button>
      <b className="lz-stat num" style={{ minWidth: 34, textAlign: 'center' }}>
        {chapter ?? '—'}
      </b>
      <button className="lz-iconbtn" aria-label={L('Следующая глава', 'Next chapter')} onClick={() => updateSettings({ chapter: Math.min(99, (chapter ?? 0) + 1) })}>
        <Icon name="plus" size={20} />
      </button>
    </div>
  );
}

export function Missions() {
  const L = useL();
  const data = useData();
  const level = useCompanion((state) => state.settings.spoilerLevel);
  const found = useCompanion((state) => state.found);
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(30);
  const related = useMemo(
    () => data.leonida.filter((place) => /\b(mission|chapter)\b/i.test(place.description)),
    [data.leonida],
  );
  const visible = level > 0 || open;
  return (
    <div className="lz-col">
      <PageHead title={L('Миссии', 'Missions')} />
      <Note>
        {L(
          'Пошаговых прохождений пока нет. Игра вышла 19 ноября 2026 года, и список миссий с целями, наградами и развилками ещё не сверен по нескольким независимым источникам. Выдуманных миссий и последствий здесь не будет.',
          'There are no walkthroughs yet. The game came out on 19 November 2026, and the mission list with objectives, rewards and branches has not been cross-checked against several independent sources. Nothing here will be invented.',
        )}
      </Note>

      <h2 className="lz-h2">{L('Защита от спойлеров', 'Spoiler protection')}</h2>
      <div className="lz-panel is-pad">
        <SpoilerControl />
      </div>
      <div className="lz-panel is-pad" style={{ marginTop: 10 }}>
        <ChapterControl />
      </div>

      <h2 className="lz-h2">{L('Что будет на странице миссии', 'What a mission page will hold')}</h2>
      <div className="lz-panel is-pad">
        <p className="lz-sub">
          {L(
            'Название и оригинальное название, глава, кто выдаёт, место начала на карте, условия, цели, награды, пошаговое прохождение, пропускаемые предметы и дерево решений с последствиями. У каждого факта — источник, дата проверки и статус: «подтверждено», «сообщается» или «не проверено».',
            'Title and original title, chapter, giver, start point on the map, requirements, objectives, rewards, a step-by-step walkthrough, missable items and a decision tree with outcomes. Each fact carries a source, a check date and a status: confirmed, reported or unverified.',
          )}
        </p>
      </div>

      <h2 className="lz-h2">
        {L('Объекты, связанные с сюжетом', 'Places tied to the story')}
        <span className="lz-meta num">{formatNumber(related.length)}</span>
      </h2>
      {visible ? (
        <>
          <div className="lz-panel lz-list">
            {related.slice(0, limit).map((place) => (
              <PlaceRow key={place.id} place={place} found={Boolean(found[place.id])} onOpen={() => openPlace(place)} onMap={() => openPlace(place, { map: true })} />
            ))}
          </div>
          {related.length > limit ? (
            <button className="lz-btn is-wide" style={{ marginTop: 12 }} onClick={() => setLimit(limit + 30)}>
              {L('Показать ещё', 'Show more')}
            </button>
          ) : null}
        </>
      ) : (
        <div className="lz-spoiler">
          <span>
            {L(
              'В описаниях этих объектов из базы упоминаются миссии или главы. Названия могут намекать на события сюжета.',
              'Descriptions of these places mention missions or chapters. Their names may hint at story events.',
            )}
          </span>
          <button className="lz-btn" onClick={() => setOpen(true)}>
            <Icon name="eye" size={18} />
            {L('Показать список', 'Show the list')}
          </button>
        </div>
      )}
    </div>
  );
}
