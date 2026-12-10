import { guide } from './event-kit';
import type { EventGuide } from './types';

const SCOOP = ['scoop-enc'];

/**
 * Random encounters, written from one publication (GTA Scoop's region guide, which names the
 * outlet behind every encounter). A guide is attached to points of the app's own base through
 * `points`; the list is empty until that base has the places.
 */
export const RANDOM_GUIDES: EventGuide[] = [
  guide(
    'hollow-earth',
    'Hollow Earther’s Camp',
    'event',
    'Придорожная палатка человека, который верит в полую Землю.',
    'Вероятно, Emerald Springs.',
    ['Поговорите с ним: он копит на экскаватор, чтобы докопаться до центра Земли, и продаёт футболки.'],
    {
      tips: ['Сведения из видеоруководств, которые издание само помечает как слух.'],
      conf: 'community',
      src: SCOOP,
      points: [],
    },
  ),
  guide(
    'chimp-protest',
    'Anti-Chimpanzee Sanctuary Protesters',
    'event',
    'Протестующие у приюта для шимпанзе.',
    'По одному руководству, приют у аэропорта Vice City International Airport.',
    ['Поговорите с протестующими: по слухам, отсюда начинается короткая цепочка заданий, в конце которой обезьян выпускают из клеток.'],
    {
      tips: ['Издание помечает это как слух из одного руководства. Возможно, речь о цепочке Dodos Rising.'],
      conf: 'community',
      src: SCOOP,
      points: ['game:random-events-44def5b6'],
    },
  ),
];
