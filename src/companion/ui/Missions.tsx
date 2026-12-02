import { Fragment, useEffect, useMemo, useState } from 'react';
import { GLITCH_BY_ID, GLITCH_STATES } from '../guide/glitches';
import { CHAPTERS, ENDINGS, ENDING_FACTORS, ENDING_NOTES, MISSIONS, MISSION_BY_ID, missionKey } from '../guide/missions';
import { SIDE_LINES, SIDE_NOTES, type SideLine } from '../guide/side';
import type { Chapter, Mission, Playable } from '../guide/types';
import { useData } from '../context';
import { DEFAULT_COMPANION_FILTERS } from '../filters';
import { useL } from '../i18n';
import { backFromMission, go, openSearch, reveal, showMap, toggleFound, updateSettings, useCompanion } from '../store';
import { Check, ChoiceCard, Conf, ConfLegend, Reveal, RussianOnlyNote, SourceLinks, Steps, Tips } from './guide/parts';
import { Icon, type IconName } from './Icon';
import { Bar, Note, PageHead, Segmented, Status } from './primitives';
import { HelpButton } from './Help';

export const SPOILER_LEVELS: [ru: string, en: string, ruHint: string, enHint: string][] = [
  ['Без спойлеров', 'No spoilers', 'Видна только цель миссии. Прохождение, последствия решений, сюжет и названия миссий следующих глав закрыты, пока вы сами их не откроете.', 'Only the mission goal is shown. Walkthroughs, decision outcomes, story and the mission names of later chapters stay closed until you open them.'],
  ['Прохождение', 'Walkthrough', 'Шаги прохождения открыты сразу. Последствия решений и сюжет открываются по нажатию.', 'Walkthrough steps are open. Decision outcomes and story open on tap.'],
  ['Последствия решений', 'Decision outcomes', 'Дополнительно сразу видно, к чему ведёт каждый вариант выбора.', 'You also see right away what each option leads to.'],
  ['Всё открыто', 'Everything', 'Открыто всё: сюжет каждой миссии, все главы и концовки.', 'Everything is open: the story of every mission, all chapters and the endings.'],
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
          {L('Миссии следующих глав скрыты, пока вы не дойдёте до них', 'Missions of later chapters stay hidden until you reach them')}
        </small>
      </span>
      <button className="lz-iconbtn" aria-label={L('Предыдущая глава', 'Previous chapter')} disabled={!chapter} onClick={() => updateSettings({ chapter: chapter && chapter > 1 ? chapter - 1 : null })}>
        <Icon name="minus" size={20} />
      </button>
      <b className="lz-stat num" style={{ minWidth: 34, textAlign: 'center' }}>
        {chapter ?? L('авто', 'auto')}
      </b>
      <button className="lz-iconbtn" aria-label={L('Следующая глава', 'Next chapter')} disabled={chapter === 5} onClick={() => updateSettings({ chapter: Math.min(5, (chapter ?? 0) + 1) })}>
        <Icon name="plus" size={20} />
      </button>
    </div>
  );
}

const WHO: Record<Playable, [string, string]> = {
  J: ['Джейсон', 'Jason'],
  L: ['Люсия', 'Lucia'],
  JL: ['Джейсон и Люсия', 'Jason and Lucia'],
  '': ['', ''],
};

/** Progress derived from the shared "found" table. */
export function useStoryProgress() {
  const found = useCompanion((state) => state.found);
  const chapterSetting = useCompanion((state) => state.settings.chapter);
  return useMemo(() => {
    const done = new Set(MISSIONS.filter((item) => found[missionKey(item.id)]).map((item) => item.id));
    const next = MISSIONS.find((item) => !done.has(item.id)) ?? null;
    const chapter = Math.min(5, chapterSetting ?? next?.ch ?? 5);
    return { done, next, chapter };
  }, [found, chapterSetting]);
}

function openMission(id: string) {
  go('missions', { missionId: id });
}

function MissionRow({ mission, done }: { mission: Mission; done: boolean }) {
  const L = useL();
  return (
    <div className={`lz-row${done ? ' is-done' : ''}`} style={{ padding: 0 }}>
      <button className="lz-row" style={{ border: 0, flex: 1, minWidth: 0 }} onClick={() => openMission(mission.id)}>
        <span className="lz-num num">{mission.n}</span>
        <span className="body">
          <span className="title is-wrap notranslate" translate="no">{mission.name}</span>
          <span className="sub">{L(...WHO[mission.who])}</span>
        </span>
        <span className="trail flags">
          {mission.noReturn ? <Icon name="door-exit" size={18} className="warn" /> : null}
          {mission.choices?.length ? <Icon name="git-fork" size={18} /> : null}
        </span>
      </button>
      <Check id={missionKey(mission.id)} labelOn={L('Пройдена, снять отметку', 'Completed, remove the mark')} labelOff={L('Отметить пройденной', 'Mark as completed')} />
    </div>
  );
}

/**
 * A line that stands in the list right before a mission with advice for the time before it:
 * a player who goes down the list in story order cannot miss it. It says only that advice
 * exists; the advice itself waits behind the spoiler button on the mission page.
 */
function PrepRow({ mission, done }: { mission: Mission; done: boolean }) {
  const L = useL();
  if (!mission.prep || done) return null;
  return (
    <button className="lz-row lz-preprow" onClick={() => openMission(mission.id)}>
      <Icon name="bulb" size={20} />
      <span className="body">
        <span className="title">{L('Перед этой миссией есть советы', 'There is advice before this mission')}</span>
        <span className="sub">{L('Что успеть сделать до её начала', 'What to get done before it starts')}</span>
      </span>
      <Icon name="chevron-right" size={18} />
    </button>
  );
}

function ChapterBlock({ chapter, open, done }: { chapter: Chapter; open: boolean; done: Set<string> }) {
  const L = useL();
  const missions = MISSIONS.filter((item) => item.ch === chapter.n);
  const doneHere = missions.filter((item) => done.has(item.id)).length;
  return (
    <section>
      <div className="lz-chaphead">
        <b>
          {L('ГЛАВА', 'CHAPTER')} {chapter.n}
        </b>
        <h2>{open ? chapter.name : L('Название скрыто', 'Title hidden')}</h2>
        <span className="lz-meta num">
          {doneHere} / {missions.length}
        </span>
      </div>
      {open ? (
        <>
          <p className="lz-sub" style={{ marginBottom: 8 }}>
            {chapter.place}
          </p>
          <Bar value={doneHere} total={missions.length} color="#ffc04d" />
          <div className="lz-panel lz-list" style={{ marginTop: 10 }}>
            {missions.map((item) => (
              <Fragment key={item.id}>
                <PrepRow mission={item} done={done.has(item.id)} />
                <MissionRow mission={item} done={done.has(item.id)} />
              </Fragment>
            ))}
          </div>
          <div className="lz-panel" style={{ marginTop: 10 }}>
            <details className="lz-item">
              <summary>
                <Icon name="door-exit" size={20} />
                <span className="body">
                  <span className="title">{L('Что сделать до конца главы', 'What to do before the chapter ends')}</span>
                </span>
                <Icon name="chevron-right" size={18} className="chev" />
              </summary>
              <div className="inner">
                <Tips items={chapter.before} icon="alert-triangle" />
              </div>
            </details>
            <details className="lz-item">
              <summary>
                <Icon name="list-details" size={20} />
                <span className="body">
                  <span className="title">{L('Необязательные задания', 'Optional tasks')}</span>
                </span>
                <span className="lz-meta num">{chapter.optional.length}</span>
                <Icon name="chevron-right" size={18} className="chev" />
              </summary>
              <div className="inner">
                <ul className="lz-namelist">
                  {chapter.optional.map((name) => (
                    <li key={name}>
                      {name}
                      {chapter.missable.includes(name) ? <small style={{ color: 'var(--coral)' }}>{L('Можно пропустить навсегда', 'Can be missed for good')}</small> : null}
                      {chapter.notes?.[name] ? <small>{chapter.notes[name]}</small> : null}
                    </li>
                  ))}
                </ul>
                <div className="lz-badges">
                  <Conf level="multi" />
                </div>
                <SourceLinks ids={['ppx', 'atlas-missions', 'atlas-choices']} />
              </div>
            </details>
            <details className="lz-item">
              <summary>
                <Icon name="route" size={20} />
                <span className="body">
                  <span className="title">{L('Задачи между миссиями', 'Tasks between the missions')}</span>
                </span>
                <span className="lz-meta num">{chapter.between.length}</span>
                <Icon name="chevron-right" size={18} className="chev" />
              </summary>
              <div className="inner">
                <p className="lz-sub">
                  {L(
                    'В длинных списках гайдов между миссиями стоят ещё и короткие сюжетные задачи: звонки, платежи, поручения. В счёт главы выше они не входят.',
                    'Longer guide lists put short story tasks between the missions: calls, payments, errands. They are not part of the chapter count above.',
                  )}
                </p>
                <ul className="lz-namelist">
                  {chapter.between.map((item) => (
                    <li key={item.name}>
                      {item.name}
                      <small>
                        {L('после', 'after')} {item.after}
                        {item.disputed ? L(' · часть гайдов не считает миссией', ' · some guides do not count it') : ''}
                      </small>
                      {item.note ? <small>{item.note}</small> : null}
                    </li>
                  ))}
                </ul>
                <p className="lz-sub">
                  {L('Сколько миссий в главе по разным гайдам', 'Missions in the chapter by guide')}: {chapter.counts}
                </p>
                {chapter.order ? <p className="lz-sub">{chapter.order}</p> : null}
                <div className="lz-badges">
                  <Conf level="single" />
                </div>
                <SourceLinks ids={['atlas-missions']} />
              </div>
            </details>
          </div>
        </>
      ) : (
        <div className="lz-reveal">
          <span>
            {L(
              `Вы ещё не дошли до этой главы. Названия ${missions.length} миссий могут намекать на события сюжета.`,
              `You have not reached this chapter yet. The names of its ${missions.length} missions may hint at story events.`,
            )}
          </span>
          <button className="lz-btn" onClick={() => reveal(`ch:${chapter.n}`)}>
            <Icon name="eye" size={18} />
            {L(`Показать главу ${chapter.n}`, `Show chapter ${chapter.n}`)}
          </button>
        </div>
      )}
    </section>
  );
}

function MissionList() {
  const L = useL();
  const level = useCompanion((state) => state.settings.spoilerLevel);
  const revealed = useCompanion((state) => state.revealed);
  const { done, next, chapter } = useStoryProgress();
  const chapterSetting = useCompanion((state) => state.settings.chapter);
  const [protection, setProtection] = useState(false);
  return (
    <div className="lz-col">
      <PageHead title={L('Миссии', 'Missions')}>
        <HelpButton topic="missions" />
        <button className="lz-iconbtn" aria-label={L('Поиск', 'Search')} onClick={() => openSearch()}>
          <Icon name="search" size={21} />
        </button>
      </PageHead>
      <RussianOnlyNote />

      <div className="lz-panel is-pad">
        <p style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
          <span>{L('Сюжет пройден', 'Story completed')}</span>
          <b className="num" style={{ fontWeight: 500 }}>
            {done.size} / {MISSIONS.length}
          </b>
        </p>
        <Bar value={done.size} total={MISSIONS.length} color="#ffc04d" />
        {next ? (
          <button className="lz-btn is-primary is-wide" style={{ marginTop: 14 }} onClick={() => openMission(next.id)}>
            <Icon name="player-play" size={19} />
            {L('Следующая', 'Next')}: {next.name}
          </button>
        ) : (
          <p className="lz-sub" style={{ marginTop: 12 }}>
            {L('Все 91 миссия отмечены пройденными.', 'All 91 missions are marked completed.')}
          </p>
        )}
      </div>

      {/* One row instead of a screen of settings: the list of missions starts right below. */}
      <div className="lz-panel" style={{ marginTop: 10 }}>
        <button className="lz-row" aria-expanded={protection} onClick={() => setProtection(!protection)}>
          <Icon name={level === 3 ? 'eye' : 'eye-off'} size={22} />
          <span className="body">
            <span className="title">{L('Защита от спойлеров', 'Spoiler protection')}</span>
            <span className="sub">
              {L(SPOILER_LEVELS[level]![0], SPOILER_LEVELS[level]![1])}, {L('глава', 'chapter')}: {chapterSetting ?? L('авто', 'auto')}
            </span>
          </span>
          <Icon name={protection ? 'chevron-up' : 'chevron-down'} size={18} />
        </button>
        {protection ? (
          <div style={{ padding: '4px 14px 14px' }}>
            <SpoilerControl />
            <div style={{ marginTop: 14 }}>
              <ChapterControl />
            </div>
          </div>
        ) : null}
      </div>

      {CHAPTERS.map((item) => (
        <ChapterBlock key={item.n} chapter={item} open={level === 3 || item.n <= chapter || Boolean(revealed[`ch:${item.n}`])} done={done} />
      ))}

      <h2 className="lz-h2">{L('Кроме сюжета', 'Beyond the story')}</h2>
      <div className="lz-panel">
        <button className="lz-row" onClick={() => go('missions', { guide: 'side' })}>
          <Icon name="heart-handshake" size={22} />
          <span className="body">
            <span className="title">{L('Побочные задания и незнакомцы', 'Side missions and strangers')}</span>
            <span className="sub">{L('Цепочки по персонажам и главам', 'Questlines by character and chapter')}</span>
          </span>
          <span className="trail num">
            {SIDE_LINES.reduce((sum, line) => sum + line.missions.length, 0)}
            <Icon name="chevron-right" size={16} />
          </span>
        </button>
        <button className="lz-row" onClick={() => go('missions', { guide: 'endings' })}>
          <Icon name="flag" size={22} />
          <span className="body">
            <span className="title">{L('Концовки и что на них влияет', 'Endings and what decides them')}</span>
            <span className="sub">{L('Сами концовки скрыты до нажатия', 'The endings stay hidden until you tap')}</span>
          </span>
          <Icon name="chevron-right" size={18} />
        </button>
      </div>

      <h2 className="lz-h2">{L('Как читать пометки', 'How to read the labels')}</h2>
      <div className="lz-panel is-pad">
        <ConfLegend only={['multi', 'single', 'disputed', 'community']} />
        <p className="lz-sub" style={{ marginTop: 12 }}>
          {L(
            'Rockstar не публикует прохождений, поэтому пометки «Официально» у миссий нет. Названия и порядок сверены по трём спискам. Шаги сверены 30 ноября 2026 года. Зелёная пометка: шаги совпали в двух независимых руководствах. Голубая: руководство одно, со вторым, сводным, оно сходится, но независимой проверкой это не считается. Жёлтая «не проверено»: руководство одно. Где руководства расходятся, в карточке приведены обе версии. Значки в списке: дверь означает точку невозврата, развилка означает выбор с последствиями.',
            'Rockstar publishes no walkthroughs, so missions carry no "Official" label. Names and order were checked against three lists. Steps were compared on 30 November 2026. Green: the steps match in two independent guides. Blue: one guide, and a second, compiled one agrees, which does not count as an independent check. Yellow "not verified": one guide only. Where the guides disagree, the card gives both versions. In the list, a door marks a point of no return and a fork marks a choice with consequences.',
          )}
        </p>
      </div>
    </div>
  );
}


function MissionPage({ mission }: { mission: Mission }) {
  const L = useL();
  const level = useCompanion((state) => state.settings.spoilerLevel);
  const done = useCompanion((state) => Boolean(state.found[missionKey(mission.id)]));
  const compiledName = mission.checks?.find((check) => !check.independent)?.name ?? 'The Click';
  const chapter = CHAPTERS[mission.ch - 1]!;
  const previous = MISSIONS[mission.n - 2];
  const following = MISSIONS[mission.n];
  const bugs = (mission.bugs ?? []).map((id) => GLITCH_BY_ID.get(id)).filter((item) => item !== undefined);
  const choiceSources = (mission.choices ?? []).flatMap((item) => item.src);
  return (
    <div className="lz-col">
      <PageHead title={mission.name} onBack={backFromMission} />
      <p className="lz-sub">
        {L('Глава', 'Chapter')} {mission.ch}, {chapter.name}. {L('Миссия', 'Mission')} {mission.n} {L('из', 'of')} {MISSIONS.length}
        {mission.who ? `. ${L(...WHO[mission.who])}` : ''}
      </p>
      {mission.aka ? (
        <p className="lz-meta" style={{ marginTop: 4 }}>
          {L('В других руководствах', 'Also listed as')}: {mission.aka}
        </p>
      ) : null}
      <div className="lz-badges" style={{ margin: '12px 0' }}>
        <Conf level="multi" />
        <Status color={DETAIL[mission.detail].color} icon={DETAIL[mission.detail].icon}>
          {L(DETAIL[mission.detail].ru, DETAIL[mission.detail].en)}
        </Status>
      </div>

      <button className={`lz-btn is-wide${done ? '' : ' is-primary'}`} aria-pressed={done} onClick={() => toggleFound(missionKey(mission.id))}>
        <Icon name={done ? 'filled:circle-check' : 'circle-check'} size={20} />
        {done ? L('Пройдена. Снять отметку', 'Completed. Remove the mark') : L('Отметить пройденной', 'Mark as completed')}
      </button>

      {mission.noReturn ? (
        <div style={{ marginTop: 12 }}>
          <Note icon="door-exit">{L('Точка невозврата. Сделайте отдельное ручное сохранение до начала миссии.', 'Point of no return. Make a separate manual save before starting.')}</Note>
        </div>
      ) : null}

      <h2 className="lz-h2">{L('Цель', 'Objective')}</h2>
      <div className="lz-panel is-pad">
        <p>{mission.goal}</p>
      </div>

      {mission.prep ? (
        <>
          <h2 className="lz-h2">{L('Перед миссией', 'Before the mission')}</h2>
          <Reveal
            id={`prep:${mission.id}`}
            auto={level >= 1}
            icon="bulb"
            hint={L('Что стоит успеть до начала. Советы называют места и предметы.', 'What is worth doing before it starts. The advice names places and items.')}
            label={L('Показать советы', 'Show the advice')}
          >
            <div className="lz-panel is-pad" style={{ display: 'grid', gap: 14 }}>
              <Tips items={mission.prep.items} />
              {mission.prep.note ? <p className="lz-sub">{mission.prep.note}</p> : null}
              <div className="lz-badges">
                <Conf level={mission.prep.conf} />
              </div>
              <SourceLinks ids={mission.prep.src} />
            </div>
          </Reveal>
        </>
      ) : null}

      <h2 className="lz-h2">{L('Как пройти', 'How to complete it')}</h2>
      <Reveal id={`how:${mission.id}`} auto={level >= 1} hint={L('Шаги называют места и противников миссии.', 'The steps name the places and enemies of the mission.')} label={L('Показать прохождение', 'Show the walkthrough')} icon="list-check">
        <div className="lz-panel is-pad" style={{ display: 'grid', gap: 16 }}>
          <Steps items={mission.how} />
          {mission.differs?.length ? (
            <div className="lz-differs">
              <h3>
                <Icon name="arrows-diff" size={17} />
                {L('Где руководства расходятся', 'Where the guides disagree')}
              </h3>
              <ul>
                {mission.differs.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {mission.detail === 'compared' ? (
            <Note info>
              {L(
                `Шаги взяты из одного руководства и сравнены со вторым, ${compiledName}: расхождений в ходе миссии нет. Но ${compiledName} — сводное руководство, оно опирается на те же списки миссий, поэтому независимой проверкой это не считается.`,
                `The steps come from one guide and were compared with a second one, ${compiledName}: the flow of the mission matches. But ${compiledName} is a compilation that leans on the same mission lists, so this does not count as an independent check.`,
              )}
            </Note>
          ) : null}
          {mission.detail === 'single' ? (
            <Note>
              {mission.unread
                ? L(
                    `Не проверено: шаги взяты из одного руководства. Второе (${mission.unread}) существует, но его страница не открылась в день сверки, ${CHECKED_RU}. Если в игре что-то идёт иначе, верьте подсказкам на экране.`,
                    `Not verified: these steps come from one guide. A second one (${mission.unread}) exists, but its page could not be opened on the day of the check, ${CHECKED_EN}. If the game differs, trust the on-screen prompts.`,
                  )
                : L(
                    'Не проверено: шаги взяты из одного руководства, сверить их пока не с чем. Если в игре что-то идёт иначе, верьте подсказкам на экране.',
                    'Not verified: these steps come from one guide and could not be compared with another. If the game differs, trust the on-screen prompts.',
                  )}
            </Note>
          ) : null}
          {mission.detail === 'brief' ? (
            <Note info>
              {L(
                'Подробного разбора этой миссии в сверенных источниках пока нет: здесь только её цель. Шаги появятся, когда их можно будет сравнить хотя бы по двум руководствам.',
                'The checked sources have no detailed walkthrough of this mission yet: only its objective is given. Steps will be added once two guides can be compared.',
              )}
            </Note>
          ) : null}
          {mission.reward ? (
            <p>
              <span className="lz-meta">{L('Награда', 'Reward')}: </span>
              {mission.reward}
            </p>
          ) : null}
          {mission.tips?.length ? <Tips items={mission.tips} /> : null}
          {mission.trophy ? (
            <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="trophy" size={18} />
              <span>
                <span className="lz-meta">{L('Трофей', 'Trophy')}: </span>
                {mission.trophy}
              </span>
            </p>
          ) : null}
        </div>
      </Reveal>

      {mission.choices?.length ? (
        <>
          <h2 className="lz-h2">{mission.choices.length > 1 ? L('Решения', 'Decisions') : L('Решение', 'Decision')}</h2>
          {mission.choices.map((item, index) => (
            <ChoiceCard key={item.q} choice={item} id={`choice:${mission.id}:${index}`} auto={level >= 2} />
          ))}
        </>
      ) : null}

      <h2 className="lz-h2">{L('Что произойдёт', 'What happens')}</h2>
      <Reveal id={`story:${mission.id}`} auto={level >= 3} hint={L('Здесь пересказан сюжет миссии.', 'This retells the story of the mission.')} label={L('Показать спойлер', 'Show the spoiler')}>
        <div className="lz-panel is-pad" style={{ display: 'grid', gap: 12 }}>
          <p>{mission.spoiler}</p>
          <div className="lz-badges">
            <Conf level="multi" />
          </div>
        </div>
      </Reveal>

      {bugs.length ? (
        <>
          <h2 className="lz-h2">{L('Известные баги', 'Known bugs')}</h2>
          <div className="lz-panel">
            {bugs.map((bug) => (
              <button key={bug.id} className="lz-row" onClick={() => go('db', { guide: 'glitches', guideFocus: bug.id })}>
                <Icon name="bug" size={20} />
                <span className="body">
                  <span className="title is-wrap">{bug.name}</span>
                  <span className="sub">{GLITCH_STATES[bug.state].name}</span>
                </span>
                <Icon name="chevron-right" size={18} />
              </button>
            ))}
          </div>
        </>
      ) : null}

      <div style={{ marginTop: 22 }}>
        <SourceLinks ids={[...mission.src, ...choiceSources]} />
        {mission.link || mission.checks?.length ? (
          <div className="lz-srcs" style={{ marginTop: 6 }}>
            {mission.link ? (
              <a href={mission.link} target="_blank" rel="noopener noreferrer">
                <Icon name="external-link" size={13} />
                {L('Разбор этой миссии в источнике', 'This mission in the source')}
              </a>
            ) : null}
            {mission.checks?.map((check) => (
              <a key={check.url} href={check.url} target="_blank" rel="noopener noreferrer">
                <Icon name="external-link" size={13} />
                {check.independent ? L(`Сверено с ${check.name}`, `Checked against ${check.name}`) : L(`Сравнено с ${check.name}`, `Compared with ${check.name}`)}
              </a>
            ))}
          </div>
        ) : null}
      </div>

      <div className="lz-row-btns" style={{ marginTop: 22 }}>
        <button className="lz-btn" disabled={!previous} onClick={() => previous && openMission(previous.id)}>
          <Icon name="chevron-left" size={18} />
          {L('Предыдущая', 'Previous')}
        </button>
        <button className="lz-btn" disabled={!following} onClick={() => following && openMission(following.id)}>
          {L('Следующая', 'Next')}
          <Icon name="chevron-right" size={18} />
        </button>
      </div>
    </div>
  );
}

/** The day the steps were compared with second guides, as shown to the reader. */
const CHECKED_RU = '30 ноября 2026 года';
const CHECKED_EN = '30 November 2026';

const DETAIL: Record<Mission['detail'], { color: string; icon: IconName; ru: string; en: string }> = {
  full: { color: '#5fe0c2', icon: 'list-check', ru: 'Шаги сверены по двум руководствам', en: 'Steps checked against two guides' },
  compared: { color: '#8fc7ff', icon: 'scale', ru: 'Одно руководство, сравнено со сводным', en: 'One guide, compared with a compilation' },
  single: { color: '#ffc04d', icon: 'alert-triangle', ru: 'Шаги из одного руководства, не проверено', en: 'Steps from one guide, not verified' },
  brief: { color: '#b1c6ce', icon: 'info-circle', ru: 'Известна только цель', en: 'Only the objective is known' },
};

const COUNTS: Record<SideLine['counts'], { color: string; ru: string; en: string }> = {
  yes: { color: '#5fe0c2', ru: 'Идёт в трофей', en: 'Counts for the trophy' },
  no: { color: '#b1c6ce', ru: 'В трофей не идёт', en: 'Does not count' },
  unknown: { color: '#ffc04d', ru: 'Про трофей не сказано', en: 'Trophy status not stated' },
};

function SidePage() {
  const L = useL();
  const data = useData();
  const hasBase = data.stats.total > 0;
  // A character card or a search hit points at one giver: open that line and bring it into view.
  const focus = useCompanion((state) => state.guideFocus);
  useEffect(() => {
    if (!focus) return;
    const element = document.getElementById(`g-side-${focus}`);
    if (element instanceof HTMLDetailsElement) {
      element.open = true;
      element.scrollIntoView({ block: 'center' });
    }
  }, [focus]);
  const chapters: [SideLine['ch'], string, string][] = [
    [0, 'В любой главе', 'Any chapter'],
    [1, 'С главы 1', 'From chapter 1'],
    [2, 'С главы 2', 'From chapter 2'],
    [3, 'С главы 3', 'From chapter 3'],
    [4, 'С главы 4', 'From chapter 4'],
  ];
  return (
    <div className="lz-col">
      <PageHead title={L('Побочные задания', 'Side missions')} onBack={backFromMission} />
      <RussianOnlyNote />
      <div className="lz-panel is-pad" style={{ display: 'grid', gap: 12 }}>
        <Tips items={SIDE_NOTES} icon="info-circle" />
        <div className="lz-badges">
          <Conf level="single" />
        </div>
      </div>
      {chapters.map(([ch, ru, en]) => (
        <section key={ch}>
          <h2 className="lz-h2">{L(ru, en)}</h2>
          <div className="lz-panel">
            {SIDE_LINES.filter((line) => line.ch === ch).map((line) => (
              <details key={line.id} id={`g-side-${line.id}`} className="lz-item">
                <summary>
                  <span className="body">
                    <span className="title">{line.who}</span>
                    <span className="lz-badges">
                      <Status color={COUNTS[line.counts].color}>{L(COUNTS[line.counts].ru, COUNTS[line.counts].en)}</Status>
                      {line.only ? <Status color="#7fc8ff">{L(`Только ${line.only === 'J' ? 'Джейсон' : 'Люсия'}`, `${line.only === 'J' ? 'Jason' : 'Lucia'} only`)}</Status> : null}
                    </span>
                  </span>
                  <span className="lz-meta num">{line.missions.length}</span>
                  <Icon name="chevron-right" size={18} className="chev" />
                </summary>
                <div className="inner">
                  <ul className="lz-namelist">
                    {line.missions.map((name) => (
                      <li key={name}>{name}</li>
                    ))}
                  </ul>
                  {line.note ? <p>{line.note}</p> : null}
                  {line.where ? (
                    <p>
                      <b>{L('Где', 'Where')}:</b> {line.where}
                    </p>
                  ) : null}
                  {line.choice ? (
                    <p>
                      <b>{L('Выбор', 'Choice')}:</b> {line.choice}
                    </p>
                  ) : null}
                  {line.reward ? (
                    <p>
                      <b>{L('Награда', 'Reward')}:</b> {line.reward}
                    </p>
                  ) : null}
                  {line.where || line.choice || line.reward ? <SourceLinks ids={['atlas-strangers', 'atlas-choices']} /> : null}
                  {line.trophy ? (
                    <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Icon name="trophy" size={17} />
                      <span>
                        {L('Трофей за последнее задание', 'Trophy for the last mission')}: {line.trophy}
                      </span>
                    </p>
                  ) : null}
                  {line.map && hasBase ? (
                    <button
                      className="lz-btn"
                      onClick={() => {
                        useCompanion.setState({ filters: { ...DEFAULT_COMPANION_FILTERS, categories: line.map?.categories ?? [], query: line.map?.query ?? '' } });
                        showMap('missions');
                      }}
                    >
                      <Icon name="map-2" size={18} />
                      {L('Связанные места на карте', 'Related places on the map')}
                    </button>
                  ) : null}
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}
      <div style={{ marginTop: 22 }}>
        <SourceLinks ids={['ppx', 'scoop']} />
      </div>
    </div>
  );
}

const TONE: Record<'best' | 'good' | 'bad', { color: string; ru: string; en: string }> = {
  best: { color: '#ffd76a', ru: 'Лучшая', en: 'Best' },
  good: { color: '#5fe0c2', ru: 'Хорошая', en: 'Good' },
  bad: { color: '#ff8f70', ru: 'Плохая', en: 'Bad' },
};

function EndingsPage() {
  const L = useL();
  const level = useCompanion((state) => state.settings.spoilerLevel);
  const best = ENDINGS[0]!;
  return (
    <div className="lz-col">
      <PageHead title={L('Концовки', 'Endings')} onBack={() => go('missions')} />
      <RussianOnlyNote />
      <h2 className="lz-h2">{L('Что решает исход', 'What decides the outcome')}</h2>
      <div className="lz-panel">
        {ENDING_FACTORS.map((factor) => (
          <div key={factor.name} className="lz-ending">
            <b style={{ fontWeight: 500 }}>{factor.name}</b>
            <p>{factor.text}</p>
          </div>
        ))}
      </div>

      <h2 className="lz-h2">{L('Как получить лучшую концовку', 'How to get the best ending')}</h2>
      <Reveal id="ending:best" auto={level >= 2} hint={L('Условия называют финальный выбор, но не то, чем всё закончится.', 'The conditions name the final choice, not how it all ends.')} label={L('Показать условия', 'Show the conditions')} icon="list-check">
        <div className="lz-panel is-pad" style={{ display: 'grid', gap: 12 }}>
          <p>{best.need}</p>
          <div className="lz-badges">
            <Conf level="multi" />
          </div>
        </div>
      </Reveal>

      <h2 className="lz-h2">{L('Все концовки', 'All endings')}</h2>
      <Reveal id="ending:all" auto={level >= 3} hint={L('Дальше идут развязки истории и судьбы героев.', 'What follows gives away how the story and its characters end.')} label={L('Показать концовки', 'Show the endings')}>
        <div className="lz-panel">
          {ENDINGS.map((ending) => (
            <div key={ending.id} className="lz-ending">
              <div className="lz-badges">
                <Status color={TONE[ending.tone].color}>{L(TONE[ending.tone].ru, TONE[ending.tone].en)}</Status>
                <Status color="#b1c6ce">{ending.route === 'bridge' ? L('Линия моста', 'Bridge route') : L('Линия башни', 'Tower route')}</Status>
              </div>
              <b style={{ fontWeight: 500 }}>{ending.name}</b>
              <p>
                <span className="lz-meta">{L('Условия', 'Requires')}: </span>
                {ending.need}
              </p>
              <p>
                <span className="lz-meta">{L('Итог', 'Outcome')}: </span>
                {ending.result}
              </p>
            </div>
          ))}
        </div>
        <div className="lz-badges" style={{ marginTop: 12 }}>
          <Conf level="disputed" />
        </div>
      </Reveal>

      <h2 className="lz-h2">{L('Важно знать', 'Good to know')}</h2>
      <div className="lz-panel is-pad">
        <Tips items={ENDING_NOTES} icon="info-circle" />
      </div>
      <div style={{ marginTop: 22 }}>
        <SourceLinks ids={['gtabase-end', 'beebom-end', 'gr-choices']} />
      </div>
    </div>
  );
}

export function Missions() {
  const missionId = useCompanion((state) => state.missionId);
  const guide = useCompanion((state) => state.guide);
  if (guide === 'endings') return <EndingsPage />;
  if (guide === 'side') return <SidePage />;
  const mission = missionId ? MISSION_BY_ID.get(missionId) : undefined;
  if (mission) return <MissionPage mission={mission} />;
  return <MissionList />;
}
