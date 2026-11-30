import type { ReactNode } from 'react';
import { useL } from '../i18n';
import { go, useCompanion, type ToolId } from '../store';
import { TOOLS } from '../tools/registry';
import { Glyph, PageHead } from './primitives';
import { CoordsTool, GridTool, MeasureTool, NearbyTool } from './tools/GeoTools';
import { CompareTool } from './tools/CompareTool';
import { MoneyTool, RouteTool, SessionTool } from './tools/PlanTools';
import { CardsTool, CompareAreasTool, ProgressTool, RandomTool, SecretsTool } from './tools/TrackerTools';
import { HelpButton, useFirstHelp } from './Help';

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
  useFirstHelp('tools', !tool);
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
        {TOOLS.map((item) => (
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
            'Симулятор сюжетных решений, «Не пропусти» перед миссией и проверка глитчей по версии игры появятся, когда для них хватит данных. Кнопок-пустышек здесь нет: каждый инструмент выше работает на реальных данных базы.',
            'The story decision simulator, the pre-mission "Don\'t miss it" check and the glitch version checker arrive when there is enough data for them. Nothing above is a placeholder: every tool works on the real base.',
          )}
        </p>
      </div>
    </div>
  );
}
