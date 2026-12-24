import { MATCH_END_TAG, MATCH_START_TAG } from "./database.ts";

// A run of Strong's numbers, each in <num> tags, sometimes wrapped in parentheses as
// <sup>(</sup><num>H853</num><sup>)</sup>, together with the whitespace before it.
// ".*?" rather than "[^<]*", so a search highlight inside a number is removed with it.
export const STRONGS_NUMBERS =
  /\s*(?:<sup>\(<\/sup>)?<num>.*?<\/num>(?:\s*<num>.*?<\/num>)*(?:<sup>\)<\/sup>)?/g;

// Everything in a verse that is not its text: Strong's numbers and formatting tags.
const MARKUP = new RegExp(`${STRONGS_NUMBERS.source}|<[^>]+>`, "g");

/**
 * Compiles a phrase to a pattern for highlightPhrase: the same words and punctuation in
 * the same order, in any case, starting and ending at a word boundary.
 */
export function phrasePattern(phrase: string): RegExp {
  const text = phrase
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\s+/g, "\\s+");
  const start = /^\s*[\p{L}\p{N}]/u.test(phrase) ? "(?<![\\p{L}\\p{N}])" : "";
  const end = /[\p{L}\p{N}]\s*$/u.test(phrase) ? "(?![\\p{L}\\p{N}])" : "";
  return new RegExp(start + text + end, "giu");
}

/**
 * Finds a phrase in the text of a verse, ignoring the markup between its words, and
 * puts match tags around it. The markup stays outside the match tags, so one match can
 * have several pairs of tags; `matches` is the number of times the phrase occurs.
 */
export function highlightPhrase(
  scripture: string,
  pattern: RegExp,
): { scripture: string; matches: number } {
  // The verse text without markup, and where each piece of it starts in the verse.
  let text = "";
  const pieces: { textStart: number; start: number; length: number }[] = [];
  const addPiece = (start: number, end: number) => {
    if (end <= start) return;
    pieces.push({ textStart: text.length, start, length: end - start });
    text += scripture.slice(start, end);
  };
  let position = 0;
  for (const { 0: markup, index } of scripture.matchAll(MARKUP)) {
    // The whitespace before a Strong's number may be all that separates two words.
    addPiece(position, index + markup.length - markup.trimStart().length);
    position = index + markup.length;
  }
  addPiece(position, scripture.length);

  const found = [...text.matchAll(pattern)];
  let highlighted = "";
  position = 0;
  for (const { 0: match, index } of found) {
    for (const { textStart, start, length } of pieces) {
      const from = Math.max(index, textStart);
      const to = Math.min(index + match.length, textStart + length);
      if (from >= to || text.slice(from, to).trim() === "") continue;
      const matchStart = start + from - textStart;
      const matchEnd = start + to - textStart;
      highlighted +=
        scripture.slice(position, matchStart) +
        MATCH_START_TAG +
        scripture.slice(matchStart, matchEnd) +
        MATCH_END_TAG;
      position = matchEnd;
    }
  }
  return {
    scripture: highlighted + scripture.slice(position),
    matches: found.length,
  };
}
