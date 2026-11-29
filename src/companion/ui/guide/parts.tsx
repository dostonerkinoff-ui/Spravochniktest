import type { CSSProperties, ReactNode } from 'react';
import { CONFIDENCE, CONFIDENCE_ORDER } from '../../guide';
import { GUIDE_CHECKED, guideSource } from '../../guide/sources';
import type { Confidence } from '../../guide/types';
import { useL, useLangStore } from '../../i18n';
import { reveal, toggleFound, useCompanion } from '../../store';
import { Icon, type IconName } from '../Icon';
import { Note, Status } from '../primitives';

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

export function SourceLinks({ ids }: { ids: readonly string[] }) {
  const L = useL();
  const sources = [...new Set(ids)].map(guideSource).filter((item) => item !== undefined);
  if (!sources.length) return null;
  return (
    <div>
      <p className="lz-meta" style={{ marginBottom: 8 }}>
        {L('Источники, проверено', 'Sources, checked')} {GUIDE_CHECKED}
      </p>
      <div className="lz-srcs">
        {sources.map((source) => (
          <a key={source.id} href={source.url} target="_blank" rel="noopener noreferrer" className={source.official ? 'is-official' : undefined} title={source.what}>
            <Icon name={source.official ? 'shield-check' : 'external-link'} size={13} />
            {source.name}
          </a>
        ))}
      </div>
    </div>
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

const ARROWS: Record<string, IconName> = { U: 'arrow-up', D: 'arrow-down', L: 'arrow-left', R: 'arrow-right' };
const ARROW_WORDS: Record<string, [string, string]> = { U: ['вверх', 'up'], D: ['вниз', 'down'], L: ['влево', 'left'], R: ['вправо', 'right'] };

/** A cheat input drawn as D-pad presses, with a spoken equivalent for screen readers. */
export function DPad({ code }: { code: string }) {
  const L = useL();
  const spoken = [...code].map((key) => L(...ARROW_WORDS[key]!)).join(', ');
  return (
    <span className="lz-dpad" role="img" aria-label={spoken}>
      {[...code].map((key, index) => (
        <span key={index}>
          <Icon name={ARROWS[key]!} size={16} />
        </span>
      ))}
    </span>
  );
}

export function Steps({ items }: { items: readonly string[] }) {
  return (
    <ol className="lz-steps">
      {items.map((item) => (
        <li key={item}>
          <span>{item}</span>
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
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Guide texts are written in Russian; say so once when the interface is in English. */
export function RussianOnlyNote() {
  const lang = useLangStore((state) => state.lang);
  if (lang !== 'en') return null;
  return <Note info>Guide texts are in Russian for now. Names of missions, weapons, vehicles and trophies are the original English ones.</Note>;
}

export const statWidth = (value: number): CSSProperties => ({ '--w': `${Math.max(0, Math.min(10, value)) * 10}%` }) as CSSProperties;
