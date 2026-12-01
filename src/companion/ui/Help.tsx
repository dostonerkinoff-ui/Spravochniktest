import { useEffect } from 'react';
import type { IconName } from '../icons/icons.generated';
import { useL } from '../i18n';
import { updateSettings, useCompanion } from '../store';
import { Icon } from './Icon';
import { Sheet } from './primitives';

/**
 * Short "how to use this" sheets. Each one opens by itself the first time its screen is shown
 * and stays one tap away behind a question-mark button afterwards.
 */
export type HelpTopic = 'map' | 'missions' | 'database' | 'tools' | 'cheats' | 'codes' | 'vehicles' | 'tips';

interface HelpItem {
  icon: IconName;
  ru: [title: string, text: string];
  en: [title: string, text: string];
}

interface HelpPage {
  ru: string;
  en: string;
  items: HelpItem[];
}

export const HELP: Record<HelpTopic, HelpPage> = {
  map: {
    ru: 'Как пользоваться картой',
    en: 'How to use the map',
    items: [
      { icon: 'hand-finger', ru: ['Двигать и приближать', 'Ведите пальцем, чтобы двигать карту. Разводите два пальца, чтобы приблизить, или жмите «плюс» и «минус» справа.'], en: ['Move and zoom', 'Drag to move the map. Pinch to zoom, or use the plus and minus buttons on the right.'] },
      { icon: 'map-pin', ru: ['Значок — это место', 'Нажмите на значок: снизу откроется карточка с описанием, кодом, отметкой «найдено» и заметкой. Кружок с числом — группа: нажмите, чтобы приблизиться к ней.'], en: ['A marker is a place', 'Tap a marker: a card opens with its description, code, a "found" mark and your note. A circle with a number is a group: tap it to zoom in.'] },
      { icon: 'grain', ru: ['Все значки сразу', 'Кнопка с точками справа показывает каждый значок отдельно на любом масштабе, без групп. Нажмите ещё раз, чтобы вернуть группы.'], en: ['Every marker at once', 'The dotted button on the right draws every marker separately at any zoom, with no groups. Tap again to bring groups back.'] },
      { icon: 'adjustments-horizontal', ru: ['Что показывать', 'Полоска сверху и кнопка фильтров оставляют на карте только нужное: тайники, сейфы, машины. «Не найдено» скрывает то, что вы уже отметили.'], en: ['What to show', 'The strip at the top and the filter button keep only what you need: stashes, safes, cars. "Not found" hides what you have already marked.'] },
      { icon: 'stack-2', ru: ['Слои', 'Здесь выбирается подложка (карта из игры, своя карта или схема), включаются названия районов и слой сообщества, скрываются целые категории. Своя карта повторяет игровую по расположению, но нарисована заново: шоссе и главные дороги жёлтые с кромкой, улицы тёмные, проезды светлее.'], en: ['Layers', 'Choose the basemap (game map, own map or sketch), turn district names and the community layer on, hide whole categories. The own map follows the game map in position but is drawn afresh: motorways and main roads amber with an edge line, streets dark, lanes lighter.'] },
      { icon: 'radar-2', ru: ['Что рядом', 'Нажмите кнопку с радаром, затем точку на карте: покажу всё вокруг неё и расстояния.'], en: ['What is near', 'Tap the radar button, then a point on the map: you get everything around it with distances.'] },
      { icon: 'map-pin-plus', ru: ['Своя метка', 'Кнопка с булавкой и плюсом ставит вашу собственную метку: нажмите её, затем место на карте. Метки хранятся только на этом устройстве.'], en: ['Your own marker', 'The pin-with-plus button adds your own marker: tap it, then a spot on the map. Markers stay on this device only.'] },
      { icon: 'search', ru: ['Поиск', 'Строка сверху ищет по названиям, описаниям, миссиям, персонажам и кодам, на русском и английском.'], en: ['Search', 'The bar at the top searches names, descriptions, missions, characters and codes, in Russian and English.'] },
    ],
  },
  missions: {
    ru: 'Как читать миссии',
    en: 'How to read missions',
    items: [
      { icon: 'eye', ru: ['Спойлеры закрыты', 'Прохождение, последствия выборов и сюжет открываются отдельными кнопками. Уровень спойлеров меняется в «Моя игра».'], en: ['Spoilers are closed', 'Walkthrough, outcomes and story each open with their own button. The spoiler level is set under "My game".'] },
      { icon: 'list-check', ru: ['Цвет пометки', 'Зелёная: шаги совпали в двух независимых руководствах. Голубая: одно руководство и сводное. Жёлтая: одно руководство, не проверено.'], en: ['Label colour', 'Green: the steps match in two independent guides. Blue: one guide plus a compilation. Yellow: one guide, not verified.'] },
      { icon: 'git-fork', ru: ['Выборы', 'Развилка в списке значит, что в миссии есть выбор с последствиями. В карточке видно, что даёт каждый вариант и какой советуют.'], en: ['Choices', 'A fork in the list means the mission has a choice with consequences. The card shows what each option gives and which one guides advise.'] },
      { icon: 'door-exit', ru: ['Точка невозврата', 'Дверь в списке: после этой миссии часть заданий пропадёт или надолго закроется. Сохранитесь вручную до неё.'], en: ['Point of no return', 'A door in the list: after this mission some tasks disappear or close for a long time. Make a manual save first.'] },
      { icon: 'circle-check', ru: ['Прогресс', 'Отмечайте пройденное: счётчик сверху и трекер в «Моя игра» считают сами.'], en: ['Progress', 'Mark what you finish: the counter at the top and the tracker under "My game" keep score.'] },
    ],
  },
  database: {
    ru: 'Как пользоваться базой',
    en: 'How to use the database',
    items: [
      { icon: 'layout-grid', ru: ['Разделы', 'Плитки сверху ведут в справочники: коды, оружие, транспорт, читы, советы. Ниже — объекты карты по группам.'], en: ['Sections', 'The tiles at the top open the references: codes, weapons, vehicles, cheats, tips. Below are map objects by group.'] },
      { icon: 'filter', ru: ['Список и фильтры', 'Откройте группу, чтобы увидеть список. Фильтры сужают его по категории, району и отметке «найдено».'], en: ['List and filters', 'Open a group to see its list. Filters narrow it by category, area and the "found" mark.'] },
      { icon: 'map-2', ru: ['На карту', 'Из любой карточки можно перейти к месту на карте и вернуться назад той же кнопкой.'], en: ['To the map', 'Any card can take you to the place on the map and back with the same button.'] },
      { icon: 'target-arrow', ru: ['Оружие на карте', 'В карточке ствола есть блок «На карте»: точки, где он лежит, и магазины с ним. Переключатель «Только легендарное оружие» оставляет уникальные варианты, у каждого своя кнопка карты.'], en: ['Guns on the map', 'A gun card has an "On the map" block: the points where it lies and the shops that stock it. The "Legendary guns only" switch leaves the unique variants, each with its own map button.'] },
    ],
  },
  tools: {
    ru: 'Как пользоваться инструментами',
    en: 'How to use the tools',
    items: [
      { icon: 'route', ru: ['Маршрут', 'Выберите категорию и начальную точку: инструмент выстроит порядок обхода и будет отмечать пройденные остановки.'], en: ['Route', 'Pick a category and a start point: the tool orders the stops and ticks them off as you go.'] },
      { icon: 'ruler-measure', ru: ['Линейка и «что рядом»', 'Оба инструмента работают на карте: нажмите нужные точки, результат появится в полоске сверху.'], en: ['Ruler and "nearby"', 'Both work on the map: tap the points you need and the result appears in the strip at the top.'] },
      { icon: 'scale', ru: ['Сравнение', 'Две или три машины либо два или три ствола: шкалы стоят бок о бок, лучшее значение выделено. Общего победителя инструмент не называет. В карточке машины есть кнопка «Сравнить с другой машиной».'], en: ['Comparison', 'Two or three cars, or two or three guns: the bars stand side by side and the best value is marked. The tool names no overall winner. A car card has a "Compare with another car" button.'] },
      { icon: 'calculator', ru: ['Деньги', 'Калькулятор считает, сколько осталось до цели и сколько заходов это займёт. Числа вводите сами: приложение не знает ваш баланс.'], en: ['Money', 'The calculator works out how much is left to a goal and how many runs it takes. You enter the numbers: the app does not know your balance.'] },
      { icon: 'dice-5', ru: ['Случайное место', 'Подскажет, куда поехать, если не знаете, чем заняться.'], en: ['Random place', 'Suggests where to go when you do not know what to do next.'] },
    ],
  },
  cheats: {
    ru: 'Как вводить читы',
    en: 'How to enter cheats',
    items: [
      { icon: 'lock-open', ru: ['Сначала открыть', 'Читы появляются после финальной миссии, и у каждого есть условие. Пока оно не выполнено, комбинация не сработает. Условие написано в карточке.'], en: ['Unlock first', 'Cheats appear after the final mission, and each has a condition. Until it is met the input does nothing. The condition is in the card.'] },
      { icon: 'device-gamepad-2', ru: ['Ввод', 'Достаньте телефон («вверх» на крестовине), зажмите L1 и R1 (LB и RB на Xbox) и нажимайте крестовину в показанном порядке, слева направо.'], en: ['Input', 'Bring up the phone (D-pad up), hold L1 and R1 (LB and RB on Xbox) and press the D-pad in the order shown, left to right.'] },
      { icon: 'alert-triangle', ru: ['Цена', 'Пока чит активен, трофеи отключены до конца сеанса, а сохранение заблокировано. Сохранитесь вручную до ввода.'], en: ['The cost', 'While a cheat is active, trophies are off until the session ends and saving is blocked. Make a manual save first.'] },
    ],
  },
  codes: {
    ru: 'Как пользоваться кодами',
    en: 'How to use the codes',
    items: [
      { icon: 'key', ru: ['Постоянные и меняющиеся', 'У сейфов в домах и дверей коды постоянные. У сейфов при ограблениях код меняется: в карточке написано, где его узнать.'], en: ['Fixed and changing', 'Safes in houses and doors have fixed codes. Robbery safes change theirs: the card says where to learn it.'] },
      { icon: 'arrows-diff', ru: ['Два кода', 'Если источники называют разные коды, показаны оба: пробуйте по очереди.'], en: ['Two codes', 'When sources give different codes, both are shown: try them in turn.'] },
    ],
  },
  vehicles: {
    ru: 'Как читать раздел транспорта',
    en: 'How to read the vehicles section',
    items: [
      { icon: 'gauge', ru: ['Шкалы', 'Цифры взяты с игровых шкал из опубликованных списков. Нажмите на машину, чтобы увидеть, где и как её достать.'], en: ['Bars', 'Numbers come from the in-game bars as published in lists. Tap a car to see where and how to get it.'] },
      { icon: 'map-pin', ru: ['Где стоит', 'Если место машины есть в базе, в карточке будет кнопка «На карте».'], en: ['Where it is', 'When the car has a place in the base, the card has an "On the map" button.'] },
      { icon: 'photo', ru: ['Фото', 'Чужие снимки в приложение не встроены. Можно открыть страницу машины в источнике или добавить свой скриншот: он останется на устройстве.'], en: ['Photos', 'Other people\'s pictures are not bundled. You can open the car\'s page at the source or add your own screenshot: it stays on the device.'] },
    ],
  },
  tips: {
    ru: 'Как читать советы',
    en: 'How to read the tips',
    items: [
      { icon: 'bulb', ru: ['Что и как', 'У каждого совета есть строка «Как сделать» с кнопками и пометка, насколько он подтверждён.'], en: ['What and how', 'Every tip has a "How to do it" line with buttons and a label saying how well it is confirmed.'] },
      { icon: 'messages', ru: ['Из обсуждений', 'Советы с пометкой «из обсуждений» взяты у игроков и не проверены руководствами. Проверяйте на своей игре.'], en: ['From discussions', 'Tips labelled "from discussions" come from players and were not checked by guides. Try them in your own game.'] },
    ],
  },
};

export function openHelp(topic: HelpTopic): void {
  const seen = useCompanion.getState().settings.helpSeen;
  if (!seen.includes(topic)) updateSettings({ helpSeen: [...seen, topic] });
  useCompanion.setState({ sheet: 'help', helpTopic: topic });
}

/** Opens a topic by itself the first time its screen is shown. */
export function useFirstHelp(topic: HelpTopic, enabled = true): void {
  useEffect(() => {
    if (!enabled) return;
    const state = useCompanion.getState();
    // Never over another sheet, a tool that waits for a tap on the map, or an automated run.
    if (state.settings.helpSeen.includes(topic) || state.sheet || state.pick || navigator.webdriver) return;
    const timer = setTimeout(() => {
      const now = useCompanion.getState();
      if (!now.sheet && !now.pick && !now.settings.helpSeen.includes(topic)) openHelp(topic);
    }, 600);
    return () => clearTimeout(timer);
  }, [topic, enabled]);
}

export function HelpButton({ topic, plain }: { topic: HelpTopic; plain?: boolean }) {
  const L = useL();
  return (
    <button className={`lz-iconbtn ${plain ? 'is-plain' : ''}`} aria-label={L(HELP[topic].ru, HELP[topic].en)} onClick={() => openHelp(topic)}>
      <Icon name="help" size={21} />
    </button>
  );
}

export function HelpSheet({ topic, onClose }: { topic: HelpTopic; onClose: () => void }) {
  const L = useL();
  const page = HELP[topic];
  return (
    <Sheet
      title={L(page.ru, page.en)}
      onClose={onClose}
      footer={
        <button className="lz-btn is-primary" style={{ flex: 1 }} onClick={onClose}>
          {L('Понятно', 'Got it')}
        </button>
      }
    >
      <ul className="lz-help">
        {page.items.map((item) => {
          const [title, text] = L(item.ru[0], item.en[0]) === item.ru[0] ? item.ru : item.en;
          return (
            <li key={item.ru[0]}>
              <span className="lz-help-icon">
                <Icon name={item.icon} size={20} />
              </span>
              <span>
                <b>{title}</b>
                <span>{text}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
