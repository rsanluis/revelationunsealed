import { createRequire } from "node:module";

// Strong's Hebrew and Greek dictionaries from the Open Scriptures project
// (https://github.com/openscriptures/strongs), copied unchanged into ../../strongs.
// See strongs/README.md for their sources and license.

export type StrongsLanguage = "Hebrew" | "Greek";

/** One entry as it appears in the Open Scriptures files. */
interface DictionaryEntry {
  lemma: string;
  xlit?: string; // Hebrew
  translit?: string; // Greek
  pron?: string; // Hebrew only
  derivation?: string;
  strongs_def?: string;
  kjv_def?: string;
}

export interface StrongsEntry {
  /** H1234 or G1234. */
  code: string;
  language: StrongsLanguage;
  lemma: string;
  transliteration: string;
  pronunciation?: string;
  derivation?: string;
  definition?: string;
  kjvDefinition?: string;
}

const PREFIXES: Record<StrongsLanguage, "H" | "G"> = {
  Hebrew: "H",
  Greek: "G",
};

const DICTIONARY_FILES: Record<StrongsLanguage, string> = {
  Hebrew: "../../strongs/hebrew/strongs-hebrew-dictionary.js",
  Greek: "../../strongs/greek/strongs-greek-dictionary.js",
};

const require = createRequire(import.meta.url);
// Loaded on first use only: together the files are about 3 MB.
const loadDictionary = (
  language: StrongsLanguage,
): Record<string, DictionaryEntry> => require(DICTIONARY_FILES[language]);

/** A code the user typed: H315, h315, G25, g25, or just 315 for both languages. */
export interface StrongsCode {
  number: number;
  languages: StrongsLanguage[];
}

/** Parses a Strong's code, or returns undefined when it is not one. Leading zeros are ignored. */
export function parseStrongsCode(code: string): StrongsCode | undefined {
  const match = /^([HG])?0*(\d+)$/i.exec(code.trim());
  if (match === null) return undefined;
  const number = Number(match[2]);
  if (number === 0) return undefined;
  const prefix = match[1]?.toUpperCase();
  const languages: StrongsLanguage[] =
    prefix === "H" ? ["Hebrew"] : prefix === "G" ? ["Greek"] : ["Hebrew", "Greek"];
  return { number, languages };
}

/** Numbers Strong's own Greek dictionary leaves out, so they have no entry. */
export const isSkippedGreekNumber = (number: number): boolean =>
  number === 2717 || (number >= 3203 && number <= 3302);

/** The dictionary entries for the code, Hebrew first; empty when there are none. */
export function lookupStrongs({ number, languages }: StrongsCode): StrongsEntry[] {
  return languages.flatMap((language) => {
    const code = `${PREFIXES[language]}${number}`;
    const entry = loadDictionary(language)[code];
    if (entry === undefined) return [];
    const text = (value: string | undefined) => value?.trim() || undefined;
    return [
      {
        code,
        language,
        lemma: entry.lemma,
        transliteration: (entry.xlit ?? entry.translit ?? "").trim(),
        pronunciation: text(entry.pron),
        derivation: text(entry.derivation),
        definition: text(entry.strongs_def),
        kjvDefinition: text(entry.kjv_def),
      },
    ];
  });
}
