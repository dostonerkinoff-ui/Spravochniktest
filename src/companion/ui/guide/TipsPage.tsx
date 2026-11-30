import { useMemo, useState, type CSSProperties } from 'react';
import { TIPS, TIP_CATS, type Tip, type TipCat } from '../../guide/tips';
import type { Confidence } from '../../guide/types';
import { useL } from '../../i18n';
import { useCompanion } from '../../store';
import { Icon } from '../Icon';
import { Keys } from '../Pad';
import { Chip, Glyph, Note } from '../primitives';
import { Conf, ConfLegend, GuideHead, SourceLinks, useGuideFocus } from './parts';

const tone = (color: string): CSSProperties => ({ '--c': color }) as CSSProperties;

function TipCard({ tip, color }: { tip: Tip; color: string }) {
  const L = useL();
  return (
    <details id={`g-tip-${tip.id}`} className="lz-item lz-tip" style={tone(color)}>
      <summary>
        <span className="lz-tipdot" aria-hidden="true" />
        <span className="body">
          <span className="title">{tip.title}</span>
        </span>
        <Icon name="chevron-right" size={18} className="chev" />
      </summary>
      <div className="inner">
        <p>
          <Keys text={tip.text} />
        </p>
        <div className="lz-how">
          <b>{L('Как сделать', 'How to do it')}</b>
          <span>
            <Keys text={tip.how} />
          </span>
        </div>
        <div className="lz-badges">
          <Conf level={tip.conf} />
        </div>
        <SourceLinks ids={tip.src} />
      </div>
    </details>
  );
}

export function TipsPage() {
  const L = useL();
  useGuideFocus();
  const [cat, setCat] = useState<TipCat | 'all'>('all');
  // A search hit may arrive while one topic is open: show every topic, so the tip is on the page.
  const focus = useCompanion((state) => state.guideFocus);
  const [seenFocus, setSeenFocus] = useState(focus);
  if (focus !== seenFocus) {
    setSeenFocus(focus);
    if (focus?.startsWith('tip-')) setCat('all');
  }
  const groups = useMemo(() => TIP_CATS.filter((item) => cat === 'all' || item.id === cat).map((item) => ({ ...item, tips: TIPS.filter((tip) => tip.cat === item.id) })), [cat]);
  const levels = useMemo(() => [...new Set(TIPS.map((tip) => tip.conf))] as Confidence[], []);
  return (
    <div className="lz-col">
      <GuideHead title={L('Советы', 'Tips')} help="tips" />
      <Note info icon="bulb">
        {L(
          'Советы пересказаны своими словами по опубликованным руководствам. У каждого есть строка «Как сделать» с кнопками и пометка, насколько он подтверждён. Сам справочник в игре их не проверял.',
          'Tips are retold from published guides. Each has a "How to do it" line with buttons and a label saying how well it is confirmed. The app itself has not tried them in the game.',
        )}
      </Note>
      <div className="lz-chips" role="group" aria-label={L('Тема', 'Topic')} style={{ marginTop: 12 }}>
        <Chip active={cat === 'all'} onClick={() => setCat('all')}>
          {L(`Все ${TIPS.length}`, `All ${TIPS.length}`)}
        </Chip>
        {TIP_CATS.map((item) => (
          <Chip key={item.id} active={cat === item.id} onClick={() => setCat(item.id)}>
            {L(item.ru, item.en)}
          </Chip>
        ))}
      </div>
      {groups.map((group) => (
        <section key={group.id}>
          <h2 className="lz-h2">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <Glyph icon={group.icon} color={group.color} />
              {L(group.ru, group.en)}
            </span>
            <span className="lz-meta num">{group.tips.length}</span>
          </h2>
          <div className="lz-panel">
            {group.tips.map((tip) => (
              <TipCard key={tip.id} tip={tip} color={group.color} />
            ))}
          </div>
        </section>
      ))}
      <h2 className="lz-h2">{L('Что значат пометки', 'What the labels mean')}</h2>
      <ConfLegend only={levels} />
      <p className="lz-sub" style={{ marginTop: 12 }}>
        {L(
          'Кнопки даны для схемы управления по умолчанию: сначала PlayStation, в скобках Xbox. Советов «из обсуждений» здесь пока нет: до веток Reddit и Threads справочник не добрался, а выдумывать их нельзя.',
          'Buttons follow the default control scheme: PlayStation first, Xbox in brackets. There are no "from discussions" tips yet: the app could not reach Reddit or Threads threads, and it does not make tips up.',
        )}
      </p>
    </div>
  );
}
