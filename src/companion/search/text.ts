/** Text helpers shared by search, filters and the question parser. Pure functions only. */

export function normalizeText(text: string): string {
  // Accents come off Latin letters only: «й» and «ё» are letters, not decorated «и» and «е».
  return text
    .normalize('NFD')
    .replace(/([A-Za-z])[\u0300-\u036f]+/g, '$1')
    .normalize('NFC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[\u2019'`]/g, '')
    .replace(/[^a-z0-9а-я]+/g, ' ')
    .trim();
}

const RU_ENDINGS = [
  'иями', 'ями', 'ами', 'ого', 'его', 'ому', 'ему', 'ыми', 'ими', 'иях', 'ией',
  'ов', 'ев', 'ей', 'ам', 'ям', 'ах', 'ях', 'ой', 'ый', 'ий', 'ая', 'яя', 'ое', 'ее', 'ые', 'ие', 'ую', 'юю', 'ом', 'ем', 'ия', 'ию',
  'ы', 'и', 'а', 'я', 'у', 'ю', 'е', 'о', 'ь',
];

/** Light stemming: enough to match «банкоматы» with «банкомат» and "safes" with "safe". */
export function stem(token: string): string {
  if (/^[а-я]+$/.test(token)) {
    if (token.length <= 4) return token;
    for (const ending of RU_ENDINGS) {
      if (token.endsWith(ending) && token.length - ending.length >= 3)
        return token.slice(0, token.length - ending.length);
    }
    return token;
  }
  if (/^[a-z]+$/.test(token) && token.length > 3 && token.endsWith('s') && !token.endsWith('ss'))
    return token.slice(0, -1);
  return token;
}

export function tokenize(text: string): string[] {
  const normalized = normalizeText(text);
  return normalized ? normalized.split(' ').map(stem) : [];
}

const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

/** «флика» → "flika": lets a Russian spelling of an English name land near the original. */
export function transliterate(token: string): string {
  let result = '';
  for (const letter of token) result += TRANSLIT[letter] ?? letter;
  return result;
}

const LAYOUT_EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.";
const LAYOUT_RU = 'йцукенгшщзхъфывапролджэячсмитьбю';

/** Text typed on the wrong keyboard layout: "мшсу" → "vice", "ifyrjvfn" → «банкомат». */
export function swapKeyboardLayout(text: string): string | null {
  const lower = text.toLowerCase();
  const latin = /^[a-z[\];',.\s\d]+$/.test(lower) && /[a-z]/.test(lower);
  const cyrillic = /^[а-яё\s\d]+$/.test(lower) && /[а-яё]/.test(lower);
  if (!latin && !cyrillic) return null;
  const from = latin ? LAYOUT_EN : LAYOUT_RU;
  const to = latin ? LAYOUT_RU : LAYOUT_EN;
  let result = '';
  for (const letter of lower) {
    const index = from.indexOf(letter);
    result += index >= 0 ? to[index] : letter;
  }
  return result;
}

/** Damerau–Levenshtein with an early exit; returns max + 1 when the words are further apart. */
export function editDistance(a: string, b: string, max: number): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let previous2: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        value = Math.min(value, previous2[j - 2]! + 1);
      current.push(value);
      if (value < best) best = value;
    }
    if (best > max) return max + 1;
    previous2 = previous;
    previous = current;
  }
  return previous[b.length]!;
}

/** Words that carry no search meaning in a question. */
export const STOP_WORDS = new Set(
  [
    'где', 'как', 'что', 'какой', 'какие', 'какая', 'все', 'всех', 'вся', 'найти', 'найт', 'находится', 'находятся', 'наход',
    'можно', 'быстрее', 'быстро', 'лучше', 'есть', 'для', 'или', 'это', 'мне', 'надо', 'нужно', 'покажи', 'показать', 'показ',
    'около', 'рядом', 'возле', 'вокруг', 'координат', 'координаты', 'произойдет', 'произойд', 'если', 'выбрать', 'выбр',
    'в', 'на', 'с', 'у', 'и', 'по', 'из', 'от', 'до', 'за', 'к', 'о', 'об', 'не', 'ли', 'же', 'бы', 'то',
    'where', 'how', 'what', 'which', 'all', 'find', 'the', 'a', 'an', 'in', 'on', 'at', 'near', 'around', 'of', 'to', 'is', 'are',
    'can', 'i', 'me', 'show', 'get', 'and', 'or', 'for', 'happen', 'if', 'choose',
  ].map(stem),
);
