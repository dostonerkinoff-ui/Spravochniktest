import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { Keys, PadSequence } from '../Pad';
import { CONFIDENCE, CONFIDENCE_ORDER } from '../../guide';
import { guideSource } from '../../guide/sources';
import type { Choice, Confidence, EventGuide } from '../../guide/types';
import { useL, useLangStore } from '../../i18n';
import { useMapStore } from '../../../stores/atlas';
import { go, openSearch, openSources, reveal, toggleFound, useCompanion } from '../../store';
import { Icon, type IconName } from '../Icon';
import { HelpButton, type HelpTopic } from '../Help';
import { Note, PageHead, Status } from '../primitives';

/** The confirmation label shown next to every guide record. */
export function Conf({ level }: { level: Confidence }) {
  const L = useL();
  const def = CONFIDENCE[level];
  return (
    <Status color={def.color} icon={def.icon}>
      {L(def.ru, def.en)}
    </Status>
  );
}

export function ConfLegend({ only }: { only?: Confidence[] }) {
  const L = useL();
  return (
    <div className="lz-legend">
      {(only ?? CONFIDENCE_ORDER).map((level) => (
        <div key={level}>
          <Conf level={level} />
          <span>{L(CONFIDENCE[level].hintRu, CONFIDENCE[level].hintEn)}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Sources are named in one place, the credits page. A record only says how many stand behind
 * it and links there; the page then lists exactly these first.
 */
export function SourceLinks({ ids }: { ids: readonly string[] }) {
  const L = useL();
  const known = [...new Set(ids)].filter((id) => guideSource(id) !== undefined);
  if (!known.length) return null;
  return (
    <button
      className="lz-link lz-srcbtn"
      onClick={() => {
        const map = useMapStore.getState();
        const placeId = map.selectedId;
        if (placeId) map.select(null);
        openSources(known, placeId);
      }}
    >
      <Icon name="certificate" size={16} />
      {L(`Источники: ${known.length}`, `Sources: ${known.length}`)}
    </button>
  );
}

/**
 * Content that stays closed until the reader asks for it. `auto` opens it without a tap,
 * which is how the spoiler level setting takes effect.
 */
export function Reveal({ id, auto, hint, label, icon = 'eye', children }: { id: string; auto?: boolean; hint: string; label: string; icon?: IconName; children: ReactNode }) {
  const opened = useCompanion((state) => Boolean(state.revealed[id]));
  if (auto || opened) return <>{children}</>;
  return (
    <div className="lz-reveal">
      <span>{hint}</span>
      <button className="lz-btn" onClick={() => reveal(id)}>
        <Icon name={icon} size={18} />
        {label}
      </button>
    </div>
  );
}

/** Round toggle that stores progress under a guide key. */
export function Check({ id, labelOn, labelOff }: { id: string; labelOn: string; labelOff: string }) {
  const on = useCompanion((state) => Boolean(state.found[id]));
  return (
    <button
      className="lz-check"
      aria-pressed={on}
      aria-label={on ? labelOn : labelOff}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleFound(id);
      }}
    >
      <Icon name={on ? 'filled:circle-check' : 'circle-check'} size={26} />
    </button>
  );
}

/** A cheat input drawn as D-pad presses, with a spoken equivalent for screen readers. */
export function DPad({ code }: { code: string }) {
  return <PadSequence code={code} />;
}

export function Steps({ items }: { items: readonly string[] }) {
  return (
    <ol className="lz-steps">
      {items.map((item) => (
        <li key={item}>
          <span>
            <Keys text={item} />
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Tips({ items, icon = 'bulb' }: { items: readonly string[]; icon?: IconName }) {
  return (
    <ul className="lz-tips">
      {items.map((item) => (
        <li key={item}>
          <Icon name={icon} size={17} />
          <span>
            <Keys text={item} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Guide texts are written in Russian; say so once when the interface is in English. */
export function RussianOnlyNote() {
  const lang = useLangStore((state) => state.lang);
  const L = useL();
  if (lang === 'ru') return null;
  return (
    <Note info>
      {L(
        'Тексты руководств пока есть только на русском. Названия миссий, оружия, транспорта и трофеев оставлены как в игре, на английском.',
        'Guide texts are in Russian for now. Names of missions, weapons, vehicles and trophies are the original English ones.',
      )}
    </Note>
  );
}

/** A decision with its options; where each option leads stays closed until asked. */
export function ChoiceCard({ choice, id, auto }: { choice: Choice; id: string; auto: boolean }) {
  const L = useL();
  const opened = useCompanion((state) => Boolean(state.revealed[id])) || auto;
  return (
    <div className="lz-choice">
      <h3>{choice.q}</h3>
      {choice.opts.map((option) => (
        <div key={option.a} className={`lz-opt${opened && choice.best === option.a ? ' is-best' : ''}`}>
          <b>
            {option.a}
            {opened && choice.best === option.a ? <span className="best">{L('советуют руководства', 'guides recommend')}</span> : null}
          </b>
          {opened ? <p>{option.r}</p> : null}
        </div>
      ))}
      {opened ? (
        <>
          {choice.note ? <p className="lz-sub">{choice.note}</p> : null}
          <div className="lz-badges">
            <Conf level={choice.conf} />
          </div>
        </>
      ) : (
        <button className="lz-btn" onClick={() => reveal(id)}>
          <Icon name="git-fork" size={18} />
          {L('Показать последствия', 'Show the outcomes')}
        </button>
      )}
    </div>
  );
}

/**
 * "What to do" for a random event, an easter egg or a secret mission. The opening line and
 * the conditions are spoiler-free; steps open at spoiler level 1, outcomes at level 2.
 */
export function EventGuideBlock({ guide, level }: { guide: EventGuide; level: number }) {
  const L = useL();
  const forks = guide.choices ?? [];
  return (
    <div className="lz-event">
      <p className="lz-desc">{guide.intro}</p>
      {guide.when ? (
        <p className="lz-sub" style={{ marginTop: 6 }}>
          <b style={{ fontWeight: 500 }}>{L('Где и когда', 'Where and when')}:</b> {guide.when}
        </p>
      ) : null}
      <Reveal
        id={`how:event:${guide.id}`}
        auto={level >= 1}
        hint={L('Шаги раскрывают, чем обернётся встреча.', 'The steps give away how the encounter turns out.')}
        label={L('Показать, что делать', 'Show what to do')}
        icon="list-check"
      >
        <Steps items={guide.how} />
        {guide.reward ? (
          <p className="lz-reward">
            <Icon name="gift" size={17} />
            <span>
              <b style={{ fontWeight: 500 }}>{L('Награда', 'Reward')}:</b> {guide.reward}
            </span>
          </p>
        ) : null}
        {guide.tips?.length ? <Tips items={guide.tips} /> : null}
      </Reveal>
      {forks.length ? (
        <>
          <h4 className="lz-h4">{forks.length > 1 ? L('Выбор', 'Decisions') : L('Выбор', 'Decision')}</h4>
          {forks.map((item, index) => (
            <ChoiceCard key={item.q} choice={item} id={`choice:event:${guide.id}:${index}`} auto={level >= 2} />
          ))}
        </>
      ) : null}
      <div className="lz-badges" style={{ marginTop: 12 }}>
        <Conf level={guide.conf} />
        <Status color="#9aa3b5" icon="map-pin">
          {guide.name}
        </Status>
      </div>
      {guide.base ? (
        <p className="lz-meta" style={{ marginTop: 8 }}>
          {L(
            'Часть сведений взята из описаний игроков в базе справочника: они никем не проверены.',
            'Part of this comes from player descriptions in the companion point base; nobody has verified them.',
          )}
        </p>
      ) : null}
      <SourceLinks ids={[...guide.src, ...forks.flatMap((item) => item.src)]} />
    </div>
  );
}

export const statWidth = (value: number): CSSProperties => ({ '--w': `${Math.max(0, Math.min(10, value)) * 10}%` }) as CSSProperties;

/** The header of a reference page: back to the database, how-to, search, and the language note. */
export function GuideHead({ title, help }: { title: string; help?: HelpTopic }) {
  const L = useL();
  return (
    <>
      <PageHead title={title} onBack={() => go('db')}>
        {help && <HelpButton topic={help} />}
        <button className="lz-iconbtn" aria-label={L('Поиск', 'Search')} onClick={() => openSearch()}>
          <Icon name="search" size={21} />
        </button>
      </PageHead>
      <RussianOnlyNote />
    </>
  );
}

/** Scrolls to and opens the record a search hit or a mission page pointed at. */
export function useGuideFocus(): string | null {
  const focus = useCompanion((state) => state.guideFocus);
  useEffect(() => {
    if (!focus) return;
    const element = document.getElementById(`g-${focus}`);
    if (element) {
      if (element instanceof HTMLDetailsElement) element.open = true;
      element.scrollIntoView({ block: 'center' });
    }
  }, [focus]);
  return focus;
}
