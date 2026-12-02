import { useEffect, type CSSProperties, type ReactNode } from 'react';
import type { Place } from '../../domain/types';
import { categoryDef } from '../data/categories';
import { datasetOf, kindOf } from '../data/points';
import { usePlaceNamed } from '../data/descriptions';
import { placeRu } from '../geo/map-names';
import { useL, useLangStore } from '../i18n';
import { communityLine } from '../data/community-kinds';
import { Icon, type IconName } from './Icon';

const tone = (color: string): CSSProperties => ({ '--c': color }) as CSSProperties;

export function Glyph({ icon, color, large, round }: { icon: IconName; color: string; large?: boolean; round?: boolean }) {
  return (
    <span className={`lz-glyph${large ? ' is-lg' : ''}${round ? ' is-round' : ''}`} style={tone(color)}>
      <Icon name={icon} size={large ? 28 : 21} />
    </span>
  );
}

/** Icon and colour for any record: a LEONIDA category, an Atlas community place or a personal marker. */
export function placeLook(place: Place): { icon: IconName; color: string } {
  const kind = kindOf(place);
  if (kind) {
    const category = categoryDef(kind);
    return { icon: category.icon, color: category.color };
  }
  if (datasetOf(place) === 'personal') return { icon: 'filled:map-pin', color: '#c9a9ef' };
  return { icon: 'map-pin', color: '#73cbbb' };
}

export function PlaceGlyph({ place, large }: { place: Place; large?: boolean }) {
  const look = placeLook(place);
  return <Glyph icon={look.icon} color={look.color} large={large} round />;
}

export function usePlaceKindName(): (place: Place) => string {
  const L = useL();
  const lang = useLangStore((state) => state.lang);
  return (place) => {
    const kind = kindOf(place);
    if (kind) {
      const category = categoryDef(kind);
      return L(category.ru, category.en);
    }
    if (datasetOf(place) === 'personal') return L('Моя метка', 'My marker');
    // A community place has no category of the main base: say what its own record says about it.
    return communityLine(place, lang) || L('База сообщества', 'Community base');
  };
}

export function PageHead({
  title,
  onBack,
  children,
}: {
  title: ReactNode;
  onBack?: () => void;
  children?: ReactNode;
}) {
  const L = useL();
  return (
    <header className="lz-head">
      {onBack ? (
        <button className="lz-iconbtn" aria-label={L('Назад', 'Back')} onClick={onBack}>
          <Icon name="chevron-left" size={22} />
        </button>
      ) : null}
      <h1>{title}</h1>
      {children}
    </header>
  );
}

export function Chip({
  active,
  onClick,
  children,
  color,
  count,
}: {
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
  color?: string;
  count?: number;
}) {
  return (
    <button className="lz-chip" aria-pressed={Boolean(active)} onClick={onClick}>
      {color ? <i className="dot" style={tone(color)} /> : null}
      {children}
      {count !== undefined ? <span className="count num">{count.toLocaleString('ru-RU')}</span> : null}
    </button>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <button className="lz-switch" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
      <span>
        {label}
        {hint ? <small>{hint}</small> : null}
      </span>
      <i />
    </button>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="lz-seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={String(option.value)} aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Bar({ value, total, color }: { value: number; total: number; color?: string }) {
  const share = total > 0 ? Math.min(1, value / total) : 0;
  return (
    <div className="lz-bar" role="img" aria-label={`${value} / ${total}`} style={color ? tone(color) : undefined}>
      <i style={{ width: `${share * 100}%` }} />
    </div>
  );
}

export function Empty({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <div className="lz-empty">
      <Icon name={icon} size={34} />
      {children}
    </div>
  );
}

export function Note({ children, info, icon }: { children: ReactNode; info?: boolean; icon?: IconName }) {
  return (
    <div className={`lz-note${info ? ' is-info' : ''}`}>
      <Icon name={icon ?? (info ? 'info-circle' : 'alert-triangle')} size={18} />
      <div>{children}</div>
    </div>
  );
}

export function Status({ color, children, icon }: { color: string; children: ReactNode; icon?: IconName }) {
  return (
    <span className="lz-status" style={tone(color)}>
      {icon ? <Icon name={icon} size={13} /> : null}
      {children}
    </span>
  );
}

/** Bottom sheet on phones, side panel on wide screens. Escape and the scrim close it. */
export function Sheet({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const L = useL();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <>
      <div className="lz-scrim" onClick={onClose} />
      <section className="lz-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <button className="grab" aria-label={L('Закрыть', 'Close')} onClick={onClose} />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="lz-iconbtn is-plain" aria-label={L('Закрыть', 'Close')} onClick={onClose}>
            <Icon name="x" size={22} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer ? <div className="sheet-foot">{footer}</div> : null}
      </section>
    </>
  );
}

export function PlaceRow({
  place,
  found,
  trailing,
  onOpen,
  onMap,
  aside,
}: {
  place: Place;
  found?: boolean;
  trailing?: ReactNode;
  onOpen: () => void;
  onMap?: () => void;
  /** A second control next to the row, e.g. "remove". */
  aside?: ReactNode;
}) {
  const L = useL();
  const kindName = usePlaceKindName();
  const named = usePlaceNamed()(place);
  return (
    <div className={`lz-row${found ? ' is-found' : ''}`} style={{ padding: 0 }}>
      <button className="lz-row" style={{ border: 0, flex: 1, minWidth: 0 }} onClick={onOpen}>
        <PlaceGlyph place={place} />
        <span className="body">
          <span className="title">{named.text}</span>
          {named.translated ? (
            <span className="orig notranslate" lang="en" translate="no">
              {named.original}
            </span>
          ) : null}
          <span className="sub">
            {kindName(place)}
            {place.region && datasetOf(place) === 'leonida' ? `, ${L(placeRu(place.region), place.region)}` : ''}
          </span>
        </span>
        <span className="trail">
          {trailing}
          {found ? <Icon name="filled:circle-check" size={18} className="lz-foundmark" /> : null}
        </span>
      </button>
      {onMap ? (
        <button className="lz-rowmap" style={{ marginRight: 10 }} aria-label={L('Показать на карте', 'Show on map')} onClick={onMap}>
          <Icon name="map-2" size={20} />
        </button>
      ) : null}
      {aside}
    </div>
  );
}
