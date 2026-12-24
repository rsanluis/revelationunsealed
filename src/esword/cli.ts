import { parseArgs, type ParseArgsConfig } from "node:util";
import {
  countMatches,
  type EswordDatabase,
  MATCH_END_TAG,
  MATCH_START_TAG,
  MAX_TITLE_PREFIX,
  MIN_TITLE_PREFIX,
  type SearchResult,
  WORD_MATCH_CONTEXTS,
  type WordMatchContext,
} from "./database.ts";
import {
  highlightPhrase,
  phrasePattern,
  STRONGS_NUMBERS,
} from "./scripture.ts";
import {
  isSkippedGreekNumber,
  lookupStrongs,
  parseStrongsCode,
} from "./strongs.ts";

// TypeScript port of the picocli commands in com.codified.esword.commands (esword-cli).

const ANSI_COLOR_WHITE = "\u001B[37m";
const ANSI_FG_WHITE_BG_BLUE = "\u001B[44m";
const ANSI_BOLD = "\u001B[1m";
const ANSI_ITALICIZED = "\u001B[3m";
const ANSI_COLOR_CYAN = "\u001B[36m";
const ANSI_COLOR_YELLOW = "\u001B[33m";
const ANSI_COLOR_RED = "\u001B[31m";
const ANSI_RESET = "\u001B[0m";

const ROOT_USAGE = `Usage: esword [COMMAND]
Command line utility to search the KJV+ Bible
Commands:
  search     Search the KJV+ Bible using Full Text Search
  phrase     Search the KJV+ Bible for an exact phrase
  wordmatch  Search the KJV+ Bible using Word Matches
  verses     Show a verse or a range of verses of the KJV+ Bible
  strong     Show the Strong's dictionary entry for a Hebrew or Greek code`;

const SEARCH_USAGE = `Usage: esword search [-v] [-hs] [-c=<context>] [-s=<searchStr>]
Search the KJV+ Bible using Full Text Search
  -c, --context=<context>   Search context: [Bible, OldTestament, Pentateuch,
                              History, Wisdom, MajorProphets, MinorProphets,
                              NewTestament, GospelsActs, PaulsLetters,
                              GeneralLetters, Apocalypse]
  -hs, --hide-strongs       Hide the Strong's numbers (H1234, G1234) in the
                              verses shown with -v
  -s, --search-str=<searchStr>
                            Search string
  -v, --verbose             Verbose mode.  Show Bible verses`;

const PHRASE_USAGE = `Usage: esword phrase [-v] [-hs] -c=<context> -s=<phrase>
Search the KJV+ Bible for an exact phrase
  -c, --context=<context>   Search context: [Bible, OldTestament, Pentateuch,
                              History, Wisdom, MajorProphets, MinorProphets,
                              NewTestament, GospelsActs, PaulsLetters,
                              GeneralLetters, Apocalypse]
  -hs, --hide-strongs       Hide the Strong's numbers (H1234, G1234) in the
                              verses shown with -v
  -s, --search-str=<phrase> Phrase to find: whole words and punctuation exactly
                              as in the verse, in any case.  Put a phrase with
                              spaces in double quotes: "shall come to pass"
  -v, --verbose             Verbose mode.  Show Bible verses`;

const WORDMATCH_USAGE = `Usage: esword wordmatch [-c=<context>] [-m=<searchByMatches>]
                        [-w=<searchByWord>]
Search the KJV+ Bible using Word Matches
  -c, --context=<context>   Search context: [Bible, Dan, DanRev, Rev]
  -m, --matches=<searchByMatches>
                            Search by matches
  -w, --word=<searchByWord> Search by word`;

const VERSES_USAGE = `Usage: esword verses [-hs] -v=<title:chapter:verse>
Show a verse or a range of verses of the KJV+ Bible
  -hs, --hide-strongs       Hide the Strong's numbers (H1234, G1234)
  -v, --verse=<title:chapter:verse>
                            Bible reference, for example Genesis:3:1 or
                              Genesis:3:3-9.  The title is the full or short
                              book title, or its first 3 to 5 letters, in any
                              case.  Quote a title with spaces:
                              "Song of Solomon:2:1"`;

const STRONG_USAGE = `Usage: esword strong -c=<code>
Show the Strong's dictionary entry for a Hebrew or Greek code
  -c, --code=<code>         Strong's code: H315 for Hebrew, G25 for Greek (h
                              and g work too), or just 315 for both
Dictionaries: Open Scriptures Strong's, https://github.com/openscriptures/strongs`;

const SEARCH_OPTIONS = {
  context: { type: "string", short: "c" },
  "search-str": { type: "string", short: "s" },
  verbose: { type: "boolean", short: "v" },
  "hide-strongs": { type: "boolean" },
} as const satisfies ParseArgsConfig["options"];

const WORDMATCH_OPTIONS = {
  context: { type: "string", short: "c" },
  matches: { type: "string", short: "m" },
  word: { type: "string", short: "w" },
} as const satisfies ParseArgsConfig["options"];

const VERSES_OPTIONS = {
  verse: { type: "string", short: "v" },
  "hide-strongs": { type: "boolean" },
} as const satisfies ParseArgsConfig["options"];

// title:chapter:verse or title:chapter:fromVerse-toVerse. The title may itself contain spaces.
const VERSE_REFERENCE = /^(.+?)\s*:\s*(\d+)\s*:\s*(\d+)(?:\s*-\s*(\d+))?$/;

const STRONG_OPTIONS = {
  code: { type: "string", short: "c" },
} as const satisfies ParseArgsConfig["options"];

// Long options also accepted with a single dash, as "-verse" and "-code"; parseArgs
// would read those as a run of short options. "-hs" is two letters, so it is one too.
const SINGLE_DASH_LONG_OPTIONS = /^-(verse|code)(?==|$)/;

const SCRIPTURE_STYLES: readonly (readonly [tag: string, ansi: string])[] = [
  [MATCH_START_TAG, ANSI_COLOR_YELLOW + ANSI_BOLD],
  [MATCH_END_TAG, ANSI_RESET],
  ["<num>", ANSI_COLOR_CYAN],
  ["</num>", ANSI_RESET],
  ["<b>", ANSI_BOLD],
  ["</b>", ANSI_RESET],
  ["<i>", ANSI_ITALICIZED],
  ["</i>", ANSI_RESET],
  ["<red>", ANSI_COLOR_RED],
  ["</red>", ANSI_RESET],
  ["<sup>", ""],
  ["</sup>", ""],
];

const WORD_MATCH_DESCRIPTIONS: Record<WordMatchContext, string> = {
  Bible: "entire Bible",
  Dan: "Book of Daniel only",
  DanRev: "Book of Daniel and Revelation combined",
  Rev: "Book of Revelation only",
};

/** Receives one line (or several joined by newlines) of output, without the trailing newline. */
export interface Output {
  out(text: string): void;
  err(text: string): void;
}

class UsageError extends Error {
  readonly usage: string;

  constructor(message: string, usage: string) {
    super(message);
    this.usage = usage;
  }
}

/** Runs the command line and returns the process exit code. */
export async function run(
  args: readonly string[],
  output: Output,
  openDatabase: () => Promise<EswordDatabase>,
): Promise<number> {
  try {
    const [command, ...rest] = args;
    switch (command) {
      case undefined:
        throw new UsageError("Missing command", ROOT_USAGE);
      case "search":
        await search(rest, output, openDatabase);
        return 0;
      case "phrase":
        await phrase(rest, output, openDatabase);
        return 0;
      case "wordmatch":
        await wordMatch(rest, output, openDatabase);
        return 0;
      case "verses":
        await verses(rest, output, openDatabase);
        return 0;
      case "strong":
        strong(rest, output);
        return 0;
      default:
        throw new UsageError("Unrecognized argument", ROOT_USAGE);
    }
  } catch (error) {
    if (!(error instanceof UsageError)) throw error;
    output.out("");
    output.err(
      `${ANSI_COLOR_RED}${ANSI_BOLD}Error: ${error.message}${ANSI_RESET}`,
    );
    output.out(`\n${error.usage}\n`);
    return 1;
  }
}

async function search(
  args: readonly string[],
  output: Output,
  openDatabase: () => Promise<EswordDatabase>,
): Promise<void> {
  const {
    context,
    "search-str": searchStr,
    verbose,
    "hide-strongs": hideStrongs,
  } = parseOptions(args, SEARCH_OPTIONS, SEARCH_USAGE);
  if (context === undefined) {
    throw new UsageError("Missing search context", SEARCH_USAGE);
  }
  if (searchStr === undefined) {
    throw new UsageError("Missing search string", SEARCH_USAGE);
  }

  const db = await openDatabase();
  let results: SearchResult[];
  try {
    if (db.findByContext(context).length === 0) {
      throw new UsageError(`Invalid search context [${context}]`, SEARCH_USAGE);
    }
    try {
      results = db.searchByKeywordAndContext(searchStr, context);
    } catch (error) {
      // The search string is an FTS5 query: unbalanced quotes, stray punctuation, etc. are syntax errors.
      const reason = error instanceof Error ? error.message : String(error);
      throw new UsageError(
        `Invalid search string [${searchStr}]: ${reason}`,
        SEARCH_USAGE,
      );
    }
  } finally {
    db.close();
  }

  printResults(output, results, countMatches(results), verbose, hideStrongs);
}

async function phrase(
  args: readonly string[],
  output: Output,
  openDatabase: () => Promise<EswordDatabase>,
): Promise<void> {
  if (args.length === 0) {
    output.out(`\n${PHRASE_USAGE}\n`);
    return;
  }
  const {
    context,
    "search-str": searchStr,
    verbose,
    "hide-strongs": hideStrongs,
  } = parseOptions(args, SEARCH_OPTIONS, PHRASE_USAGE);
  if (context === undefined) {
    throw new UsageError("Missing search context", PHRASE_USAGE);
  }
  if (searchStr === undefined || searchStr.trim() === "") {
    throw new UsageError("Missing search string", PHRASE_USAGE);
  }

  const db = await openDatabase();
  let verses: SearchResult[];
  try {
    if (db.findByContext(context).length === 0) {
      throw new UsageError(`Invalid search context [${context}]`, PHRASE_USAGE);
    }
    verses = db.findVersesByContext(context);
  } finally {
    db.close();
  }

  // Not an FTS5 phrase query: the Strong's numbers are indexed as words, so FTS5 misses
  // a phrase with a number between its words, as in "shall<num>G3195</num> come to pass".
  const pattern = phrasePattern(searchStr);
  const results: SearchResult[] = [];
  let total = 0;
  for (const verse of verses) {
    const { scripture, matches } = highlightPhrase(verse.scripture, pattern);
    if (matches === 0) continue;
    results.push({ ...verse, scripture });
    total += matches;
  }
  printResults(output, results, total, verbose, hideStrongs);
}

/** Shows the verses found, when verbose, and the number of verses and matches. */
function printResults(
  output: Output,
  results: readonly SearchResult[],
  matches: number,
  verbose = false,
  hideStrongs = false,
): void {
  output.out("");
  if (verbose) {
    for (const { title, chapter, verse, scripture } of results) {
      output.out(
        `${ANSI_FG_WHITE_BG_BLUE}${title} ${chapter}:${verse}${ANSI_RESET}  ${colorize(hideStrongs ? removeStrongs(scripture) : scripture)}`,
      );
    }
  }
  output.out(
    `\n${ANSI_COLOR_WHITE}${ANSI_BOLD}verses: ${results.length}   matches: ${matches}${ANSI_RESET}\n`,
  );
}

async function wordMatch(
  args: readonly string[],
  output: Output,
  openDatabase: () => Promise<EswordDatabase>,
): Promise<void> {
  const { context, matches, word } = parseOptions(
    args,
    WORDMATCH_OPTIONS,
    WORDMATCH_USAGE,
  );
  if (context === undefined) {
    throw new UsageError("Missing search context", WORDMATCH_USAGE);
  }
  if (matches !== undefined && word !== undefined) {
    throw new UsageError(
      "You need to specify either --matches or --word.  Not both at the same time.",
      WORDMATCH_USAGE,
    );
  }
  if (matches === undefined && word === undefined) {
    throw new UsageError(
      "You need to specify either --matches or --word",
      WORDMATCH_USAGE,
    );
  }
  if (!isWordMatchContext(context)) {
    throw new UsageError(
      `Invalid search context [${context}]`,
      WORDMATCH_USAGE,
    );
  }
  if (matches !== undefined && !/^[+-]?\d+$/.test(matches)) {
    throw new UsageError(
      `Invalid number for --matches [${matches}]`,
      WORDMATCH_USAGE,
    );
  }

  const db = await openDatabase();
  try {
    const rows =
      matches !== undefined
        ? db.getWordMatchesByMatches(context, Number(matches))
        : db.getWordMatchesByWord(context, word!.toLowerCase());

    output.out(
      `\n${ANSI_BOLD}${ANSI_COLOR_CYAN}Matching context is for ${WORD_MATCH_DESCRIPTIONS[context]}\n${ANSI_RESET}`,
    );
    output.out(
      `${ANSI_FG_WHITE_BG_BLUE}${"WORD".padEnd(20)}MATCHES${ANSI_RESET}`,
    );
    for (const row of rows) {
      output.out(
        `${row.word.padEnd(20)}${ANSI_COLOR_WHITE}${ANSI_BOLD}${row.matches}${ANSI_RESET}`,
      );
    }
    if (matches !== undefined) {
      output.out(
        `\n${ANSI_FG_WHITE_BG_BLUE}${rows.length} words in total with ${matches} occurrences/matches${ANSI_RESET}`,
      );
    }
    output.out("");
  } finally {
    db.close();
  }
}

async function verses(
  args: readonly string[],
  output: Output,
  openDatabase: () => Promise<EswordDatabase>,
): Promise<void> {
  if (args.length === 0) {
    output.out(`\n${VERSES_USAGE}\n`);
    return;
  }
  const { verse: reference, "hide-strongs": hideStrongs } = parseOptions(
    args,
    VERSES_OPTIONS,
    VERSES_USAGE,
  );
  if (reference === undefined) {
    throw new UsageError("Missing verse reference", VERSES_USAGE);
  }
  const match = VERSE_REFERENCE.exec(reference.trim());
  if (match === null) {
    throw new UsageError(
      `Invalid verse reference [${reference}]: expected title:chapter:verse or title:chapter:verse-verse`,
      VERSES_USAGE,
    );
  }
  const [, title, chapterText, fromText, toText = fromText] = match;
  const chapter = Number(chapterText);
  const fromVerse = Number(fromText);
  const toVerse = Number(toText);
  if (fromVerse > toVerse) {
    throw new UsageError(
      `Invalid verse range [${fromVerse}-${toVerse}]: the first verse comes after the last`,
      VERSES_USAGE,
    );
  }

  const db = await openDatabase();
  let results: SearchResult[];
  try {
    const books = db.findBooksByTitle(title!);
    if (books.length === 0) {
      throw new UsageError(
        `Unknown book title [${title}]. Use a full or short title, or its first ${MIN_TITLE_PREFIX} to ${MAX_TITLE_PREFIX} letters`,
        VERSES_USAGE,
      );
    }
    if (books.length > 1) {
      throw new UsageError(
        `Book title [${title}] matches more than one book. Specify one of: ${books.map((book) => book.title).join(", ")}`,
        VERSES_USAGE,
      );
    }
    const book = books[0]!;
    if (chapter < 1 || chapter > book.chapters) {
      throw new UsageError(
        `Invalid chapter [${chapter}]: ${book.title} has ${book.chapters} chapters`,
        VERSES_USAGE,
      );
    }
    const verseCount = db.countVersesInChapter(book.id, chapter);
    if (fromVerse < 1 || toVerse > verseCount) {
      throw new UsageError(
        `Invalid verse [${fromVerse === toVerse ? fromVerse : `${fromVerse}-${toVerse}`}]: ${book.title} ${chapter} has ${verseCount} verses`,
        VERSES_USAGE,
      );
    }
    results = db.findVersesByBookChapterAndRange(
      book.id,
      chapter,
      fromVerse,
      toVerse,
    );
  } finally {
    db.close();
  }

  output.out("");
  for (const { title, chapter, verse, scripture } of results) {
    output.out(
      `${ANSI_FG_WHITE_BG_BLUE}${title} ${chapter}:${verse}${ANSI_RESET}  ${colorize(hideStrongs ? removeStrongs(scripture) : scripture)}`,
    );
  }
  output.out("");
}

function strong(args: readonly string[], output: Output): void {
  if (args.length === 0) {
    output.out(`\n${STRONG_USAGE}\n`);
    return;
  }
  const { code } = parseOptions(args, STRONG_OPTIONS, STRONG_USAGE);
  if (code === undefined) {
    throw new UsageError("Missing Strong's code", STRONG_USAGE);
  }
  const parsed = parseStrongsCode(code);
  if (parsed === undefined) {
    throw new UsageError(
      `Invalid Strong's code [${code}]: expected a number, optionally preceded by H (Hebrew) or G (Greek)`,
      STRONG_USAGE,
    );
  }
  const entries = lookupStrongs(parsed);
  if (entries.length === 0) {
    throw new UsageError(
      `No Strong's entry for [${code}] in ${parsed.languages.join(" or ")}` +
        (isSkippedGreekNumber(parsed.number) && parsed.languages.includes("Greek")
          ? " (Strong's Greek numbering skips G2717 and G3203 to G3302)"
          : ""),
      STRONG_USAGE,
    );
  }

  output.out("");
  for (const entry of entries) {
    const heading = [
      `${ANSI_COLOR_YELLOW}${ANSI_BOLD}${entry.lemma}${ANSI_RESET}`,
      entry.transliteration,
      entry.pronunciation && `(${entry.pronunciation})`,
    ].filter(Boolean);
    output.out(
      `${ANSI_FG_WHITE_BG_BLUE}${entry.code}${ANSI_RESET}  ${entry.language}  ${heading.join("  ")}`,
    );
    for (const [label, value] of [
      ["Derivation", entry.derivation],
      ["Definition", entry.definition],
      ["KJV", entry.kjvDefinition],
    ] as const) {
      if (value === undefined) continue;
      output.out(
        `  ${ANSI_COLOR_WHITE}${ANSI_BOLD}${label.padEnd(12)}${ANSI_RESET}${highlightStrongsCodes(value)}`,
      );
    }
    output.out("");
  }
}

function parseOptions<T extends NonNullable<ParseArgsConfig["options"]>>(
  args: readonly string[],
  options: T,
  usage: string,
) {
  // Like picocli, also accept "-c=Bible"; parseArgs only knows "-c Bible" and "-cBible".
  // parseArgs short options are a single letter, so map "-hs" to its long form.
  const normalized = args.map((arg) =>
    arg === "-hs"
      ? "--hide-strongs"
      : arg
          .replace(SINGLE_DASH_LONG_OPTIONS, "-$&")
          .replace(/^(-[a-z])=(?=.)/, "$1"),
  );
  try {
    return parseArgs({ args: normalized, options }).values;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ERR_PARSE_ARGS_INVALID_OPTION_VALUE") {
      throw new UsageError((error as Error).message, usage);
    }
    if (code?.startsWith("ERR_PARSE_ARGS_")) {
      throw new UsageError("Unrecognized argument", ROOT_USAGE);
    }
    throw error;
  }
}

const isWordMatchContext = (context: string): context is WordMatchContext =>
  (WORD_MATCH_CONTEXTS as readonly string[]).includes(context);

/** Removes the Strong's numbers from a verse, leaving the words and punctuation. */
export const removeStrongs = (scripture: string): string =>
  scripture.replace(STRONGS_NUMBERS, "").replace(/ {2,}/g, " ").trim();

/** Shows the Strong's codes a dictionary entry refers to, as H310, in the color used in verses. */
const highlightStrongsCodes = (text: string): string =>
  text.replace(/\b[HG]\d+\b/g, `${ANSI_COLOR_CYAN}$&${ANSI_RESET}`);

const colorize = (scripture: string): string =>
  SCRIPTURE_STYLES.reduce(
    (text, [tag, ansi]) => text.split(tag).join(ansi),
    scripture,
  );
