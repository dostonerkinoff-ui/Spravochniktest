import { Fragment, type ReactNode } from 'react';
import { useL } from '../i18n';

/**
 * Controller buttons drawn for this app: a D-pad with one arm lit, shoulder buttons, triggers,
 * sticks and the four face buttons. They sit inline in walkthrough text and in cheat inputs,
 * so a reader sees what to press without decoding "R2 (RT)".
 */
export type PadKeyId =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'l1'
  | 'r1'
  | 'l2'
  | 'r2'
  | 'l3'
  | 'r3'
  | 'lb'
  | 'rb'
  | 'lt'
  | 'rt'
  | 'triangle'
  | 'circle'
  | 'cross'
  | 'square'
  | 'a'
  | 'b'
  | 'x'
  | 'y';

const SPOKEN: Record<PadKeyId, [string, string]> = {
  up: ['крестовина вверх', 'D-pad up'],
  down: ['крестовина вниз', 'D-pad down'],
  left: ['крестовина влево', 'D-pad left'],
  right: ['крестовина вправо', 'D-pad right'],
  l1: ['L1', 'L1'],
  r1: ['R1', 'R1'],
  l2: ['L2', 'L2'],
  r2: ['R2', 'R2'],
  l3: ['L3, нажатие левого стика', 'L3, left stick click'],
  r3: ['R3, нажатие правого стика', 'R3, right stick click'],
  lb: ['LB', 'LB'],
  rb: ['RB', 'RB'],
  lt: ['LT', 'LT'],
  rt: ['RT', 'RT'],
  triangle: ['треугольник', 'triangle'],
  circle: ['круг', 'circle'],
  cross: ['крест', 'cross'],
  square: ['квадрат', 'square'],
  a: ['A', 'A'],
  b: ['B', 'B'],
  x: ['X', 'X'],
  y: ['Y', 'Y'],
};

/** The plus shape of a D-pad on a 28 px grid, and the arm each direction lights. */
const DPAD_OUTLINE = 'M11 3.5h6a1.5 1.5 0 0 1 1.5 1.5v5h5a1.500 1.500 0 0 1 1.500 1.500v6a1.500 1.500 0 0 1 -1.500 1.500h-5v5a1.500 1.500 0 0 1 -1.500 1.500h-6a1.500 1.500 0 0 1 -1.500 -1.500v-5h-5a1.500 1.500 0 0 1 -1.500 -1.500v-6a1.500 1.500 0 0 1 1.500 -1.500h5v-5a1.500 1.500 0 0 1 1.500 -1.500z';
const DPAD_ARM: Record<'up' | 'down' | 'left' | 'right', string> = {
  up: 'M11 3.5h6a1.5 1.5 0 0 1 1.5 1.5v5.500l-4.500 3.500l-4.500 -3.500v-5.500a1.500 1.500 0 0 1 1.500 -1.500z',
  down: 'M9.500 18l4.500 -3.500l4.500 3.500v5.500a1.500 1.500 0 0 1 -1.500 1.500h-6a1.500 1.500 0 0 1 -1.500 -1.500z',
  left: 'M3.500 11.500a1.500 1.500 0 0 1 1.500 -1.500h5.500l3.500 4l-3.500 4h-5.500a1.500 1.500 0 0 1 -1.500 -1.500z',
  right: 'M18 10h5.500a1.500 1.500 0 0 1 1.500 1.500v5a1.500 1.500 0 0 1 -1.500 1.500h-5.500l-3.500 -4z',
};

function Face({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 28 28" width="1em" height="1em" aria-hidden="true">
      <circle cx="14" cy="14" r="11.5" fill="var(--pad-fill)" stroke="var(--pad-line)" strokeWidth="1.5" />
      {children}
    </svg>
  );
}

function glyph(id: PadKeyId): ReactNode {
  if (id === 'up' || id === 'down' || id === 'left' || id === 'right')
    return (
      <svg viewBox="0 0 28 28" width="1em" height="1em" aria-hidden="true">
        <path d={DPAD_OUTLINE} fill="var(--pad-fill)" stroke="var(--pad-line)" strokeWidth="1.5" strokeLinejoin="round" />
        <path d={DPAD_ARM[id]} fill="var(--pad-on)" />
      </svg>
    );
  const ink = { fill: 'none', stroke: 'var(--pad-ink)', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  if (id === 'triangle')
    return (
      <Face>
        <path d="M14 8.200l5.600 9.600h-11.200z" {...ink} />
      </Face>
    );
  if (id === 'circle')
    return (
      <Face>
        <circle cx="14" cy="14" r="5" {...ink} />
      </Face>
    );
  if (id === 'cross')
    return (
      <Face>
        <path d="M9.500 9.500l9 9m0 -9l-9 9" {...ink} />
      </Face>
    );
  if (id === 'square')
    return (
      <Face>
        <rect x="9.200" y="9.200" width="9.600" height="9.600" rx="0.800" {...ink} />
      </Face>
    );
  if (id === 'a' || id === 'b' || id === 'x' || id === 'y')
    return (
      <Face>
        <text x="14" y="18.600" textAnchor="middle" fontSize="12.500" fontWeight="700" fill="var(--pad-ink)" fontFamily="inherit">
          {id.toUpperCase()}
        </text>
      </Face>
    );
  if (id === 'l3' || id === 'r3')
    return (
      <svg viewBox="0 0 28 28" width="1em" height="1em" aria-hidden="true">
        <circle cx="14" cy="14" r="11.500" fill="none" stroke="var(--pad-line)" strokeWidth="1.500" strokeDasharray="2.400 2.400" />
        <circle cx="14" cy="14" r="8" fill="var(--pad-fill)" stroke="var(--pad-line)" strokeWidth="1.500" />
        <text x="14" y="17.300" textAnchor="middle" fontSize="8.500" fontWeight="700" fill="var(--pad-ink)" fontFamily="inherit">
          {id.toUpperCase()}
        </text>
      </svg>
    );
  // Shoulder buttons are wide and flat; triggers are taller and lean outward.
  const trigger = id === 'l2' || id === 'r2' || id === 'lt' || id === 'rt';
  const left = id.startsWith('l');
  const shape = trigger
    ? left
      ? 'M9 4.500h12a4 4 0 0 1 4 4v11a4 4 0 0 1 -4 4h-9a8 8 0 0 1 -8 -8v-6a5 5 0 0 1 5 -5z'
      : 'M19 4.500h-12a4 4 0 0 0 -4 4v11a4 4 0 0 0 4 4h9a8 8 0 0 0 8 -8v-6a5 5 0 0 0 -5 -5z'
    : 'M8 8h12a5 5 0 0 1 5 5v3a4 4 0 0 1 -4 4h-14a4 4 0 0 1 -4 -4v-3a5 5 0 0 1 5 -5z';
  return (
    <svg viewBox="0 0 28 28" width="1em" height="1em" aria-hidden="true">
      <path d={shape} fill="var(--pad-fill)" stroke="var(--pad-line)" strokeWidth="1.500" strokeLinejoin="round" />
      <text x="14" y={trigger ? 18 : 17.600} textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--pad-ink)" fontFamily="inherit">
        {id.toUpperCase()}
      </text>
    </svg>
  );
}

export function PadKey({ id, quiet }: { id: PadKeyId; quiet?: boolean }) {
  const L = useL();
  return (
    <span className="lz-pad notranslate" translate="no" role={quiet ? undefined : 'img'} aria-label={quiet ? undefined : L(...SPOKEN[id])} aria-hidden={quiet || undefined}>
      {glyph(id)}
    </span>
  );
}

const SHOULDER = /(?<![A-Za-z0-9])(L1|L2|L3|R1|R2|R3|LB|LT|RB|RT)(?![A-Za-z0-9])/;
const DPAD_RU = /«?(вверх|вниз|влево|вправо)»? на крестовине/;
const DPAD_EN = /D-pad (up|down|left|right)/i;
/** Face buttons are drawn only where the text names both platforms, so a bare "X" stays text. */
const FACE_RU = /(треугольник|квадрат|круг|крест)(?= \((?:Y|X|B|A)\))/;
const TOKEN = new RegExp(`${SHOULDER.source}|${DPAD_RU.source}|${DPAD_EN.source}|${FACE_RU.source}`, 'g');

const WORD_KEY: Record<string, PadKeyId> = {
  вверх: 'up',
  вниз: 'down',
  влево: 'left',
  вправо: 'right',
  up: 'up',
  down: 'down',
  left: 'left',
  right: 'right',
  треугольник: 'triangle',
  квадрат: 'square',
  круг: 'circle',
  крест: 'cross',
};

/** Splits a sentence into text and the buttons it names. The words stay; a glyph is added before them. */
export function padTokens(text: string): (string | { key: PadKeyId; text: string })[] {
  const parts: (string | { key: PadKeyId; text: string })[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const [whole, shoulder, ru, en, face] = match;
    const key = shoulder ? (shoulder.toLowerCase() as PadKeyId) : WORD_KEY[(ru ?? en ?? face ?? '').toLowerCase()];
    if (!key) continue;
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push({ key, text: whole });
    last = match.index + whole.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** Walkthrough text with controller glyphs next to the buttons it mentions. */
export function Keys({ text }: { text: string }) {
  const parts = padTokens(text);
  if (parts.length === 1 && typeof parts[0] === 'string') return <>{text}</>;
  return (
    <>
      {parts.map((part, index) =>
        typeof part === 'string' ? (
          <Fragment key={index}>{part}</Fragment>
        ) : (
          <span key={index} className="lz-padword">
            <PadKey id={part.key} quiet />
            {part.text}
          </span>
        ),
      )}
    </>
  );
}

const CODE_KEY: Record<string, PadKeyId> = { U: 'up', D: 'down', L: 'left', R: 'right' };

/** A cheat input as a row of D-pad presses, read aloud as words. */
export function PadSequence({ code }: { code: string }) {
  const L = useL();
  const keys = [...code].map((letter) => CODE_KEY[letter]).filter((key): key is PadKeyId => Boolean(key));
  const words = { up: L('вверх', 'up'), down: L('вниз', 'down'), left: L('влево', 'left'), right: L('вправо', 'right') } as Record<string, string>;
  return (
    <span className="lz-padseq notranslate" translate="no" role="img" aria-label={keys.map((key) => words[key]).join(', ')}>
      {keys.map((key, index) => (
        <PadKey key={index} id={key} quiet />
      ))}
    </span>
  );
}
