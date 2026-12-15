// TypeScript port of the gematria helpers in com.codified.esword.util.BibleUtils (esword-cli).

// Hebrew Gematria Table obtained from https://www.gematrix.org/gematria/#jewish_gematria
export const hebrewGematriaMap: ReadonlyMap<string, number> = new Map([
  ["A", 1],
  ["א", 1],
  ["B", 2],
  ["ב", 2],
  ["C", 3],
  ["ג", 3],
  ["D", 4],
  ["ד", 4],
  ["E", 5],
  ["ה", 5],
  ["F", 6],
  ["ו", 6],
  ["G", 7],
  ["ז", 7],
  ["H", 8],
  ["ח", 8],
  ["I", 9],
  ["ט", 9],
  ["K", 10],
  ["י", 10],
  ["L", 20],
  ["כ", 20],
  ["ך", 20],
  ["M", 30],
  ["ל", 30],
  ["N", 40],
  ["מ", 40],
  ["ם", 40],
  ["O", 50],
  ["נ", 50],
  ["ן", 50],
  ["P", 60],
  ["ס", 60],
  ["Q", 70],
  ["ע", 70],
  ["R", 80],
  ["פ", 80],
  ["ף", 80],
  ["S", 90],
  ["צ", 90],
  ["ץ", 90],
  ["T", 100],
  ["ק", 100],
  ["U", 200],
  ["ר", 200],
  ["X", 300],
  ["ש", 300],
  ["Y", 400],
  ["ת", 400],
  ["Z", 500],
  ["J", 600],
  ["V", 700],
  ["W", 900],
]);

// English Gematria Table obtained from https://www.gematrix.org/gematria/#english_gematria
// A=6, B=12 ... Z=156 (6 x the letter's position in the alphabet)
export const englishGematriaMap: ReadonlyMap<string, number> = new Map(
  Array.from(
    { length: 26 },
    (_, i) => [String.fromCharCode(65 + i), (i + 1) * 6] as [string, number],
  ),
);

// Simple (English ordinal) gematria: A=1 ... Z=26
export const simpleGematriaMap: ReadonlyMap<string, number> = new Map(
  Array.from(
    { length: 26 },
    (_, i) => [String.fromCharCode(65 + i), i + 1] as [string, number],
  ),
);

/** Sums each character's value from the map (case-insensitive); characters not in the map count as 0. */
function sumGematria(word: string, map: ReadonlyMap<string, number>): number {
  let total = 0;
  for (const ch of word) {
    total += map.get(ch.toUpperCase()) ?? 0;
  }
  return total;
}

/** Hebrew (Jewish) gematria value of a word written in Latin and/or Hebrew letters. */
export function getHebrewGematriaValue(word: string): number {
  return sumGematria(word, hebrewGematriaMap);
}

/** English gematria value of a word (A=6, B=12 ... Z=156, per gematrix.org). */
export function getEnglishGematriaValue(word: string): number {
  return sumGematria(word, englishGematriaMap);
}

/** Simple gematria value of a word (A=1 ... Z=26). */
export function getSimpleGematriaValue(word: string): number {
  return sumGematria(word, simpleGematriaMap);
}
