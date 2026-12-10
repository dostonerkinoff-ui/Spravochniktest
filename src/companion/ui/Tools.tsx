import { useMemo, type ReactNode } from 'react';
import { useData } from '../context';
import { useL } from '../i18n';
import { go, useCompanion, type ToolId } from '../store';
import { TOOLS } from '../tools/registry';
import { parseMoneyTarget } from '../tools/money';
import { Glyph, PageHead } from './primitives';
import { CoordsTool, GridTool, MeasureTool, NearbyTool } from './tools/GeoTools';
import { CompareTool } from './tools/CompareTool';
import { MoneyTool, RouteTool, SessionTool } from './tools/PlanTools';
import { CardsTool, CompareAreasTool, ProgressTool, RandomTool, SecretsTool } from './tools/TrackerTools';
import { HelpButton } from './Help';

const SCREENS: Record<ToolId, () => ReactNode> = {
  progress: () => <ProgressTool />,
  nearby: () => <NearbyTool />,
  route: () => <RouteTool />,
  session: () => <SessionTool />,
  money: () => <MoneyTool />,
  secrets: () => <SecretsTool />,
  cards: () => <CardsTool />,
  coords: () => <CoordsTool />,
  measure: () => <MeasureTool />,
  grid: () => <GridTool />,
  compare: () => <CompareTool />,
  'compare-areas': () => <CompareAreasTool />,
  random: () => <RandomTool />,
};

export function Tools() {
  const L = useL();
  const toolId = useCompanion((state) => state.tool);
  const tool = TOOLS.find((item) => item.id === toolId);
  const leonida = useData().leonida;
  // The earnings list needs sums stated in the base; a base without them does not get the tile.
  const hasTakes = useMemo(() => leonida.some((place) => parseMoneyTarget(place) !== null), [leonida]);
  if (tool)
    return (
      <div className="lz-col">
        <PageHead title={L(tool.ru, tool.en)} onBack={() => go('tools', { tool: null })} />
        {SCREENS[tool.id]()}
      </div>
    );
  return (
    <div className="lz-col">
      <PageHead title={L('Инструменты', 'Tools')}>
        <HelpButton topic="tools" />
      </PageHead>
      <div className="lz-grid2">
        {TOOLS.filter((item) => item.id !== 'money' || hasTakes).map((item) => (
          <button key={item.id} className="lz-tile" onClick={() => go('tools', { tool: item.id })}>
            <Glyph icon={item.icon} color="#5fe0c2" />
            <b>{L(item.ru, item.en)}</b>
            <small>{L(item.ruHint, item.enHint)}</small>
          </button>
        ))}
      </div>
      <h2 className="lz-h2">{L('В планах', 'Planned')}</h2>
      <div className="lz-panel is-pad">
        <p className="lz-sub">
          {L(
            'Симулятор сюжетных решений появится, когда для него хватит проверенных данных. Советы «перед миссией» уже стоят в списке миссий, а что исправили обновления, написано на странице «Баги и глитчи». Кнопок-пустышек здесь нет: каждый инструмент выше работает на реальных данных базы.',
            'The story decision simulator arrives when there is enough checked data for it. Advice "before a mission" already stands in the mission list, and what the updates fixed is on the "Bugs and glitches" page. Nothing above is a placeholder: every tool works on the real base.',
          )}
        </p>
      </div>
    </div>
  );
}
