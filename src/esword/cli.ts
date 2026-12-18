import { parseArgs, type ParseArgsConfig } from "node:util";
import {
  countMatches,
  type EswordDatabase,
  MATCH_END_TAG,
  MATCH_START_TAG,
  type SearchResult,
  WORD_MATCH_CONTEXTS,
  type WordMatchContext,
} from "./database.ts";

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
  wordmatch  Search the KJV+ Bible using Word Matches`;

const SEARCH_USAGE = `Usage: esword search [-v] [-c=<context>] [-s=<searchStr>]
Search the KJV+ Bible using Full Text Search
  -c, --context=<context>   Search context: [Bible, OldTestament, Pentateuch,
                              History, Wisdom, MajorProphets, MinorProphets,
                              NewTestament, GospelsActs, PaulsLetters,
                              GeneralLetters, Apocalypse]
  -s, --search-str=<searchStr>
                            Search string
  -v, --verbose             Verbose mode.  Show Bible verses`;

const WORDMATCH_USAGE = `Usage: esword wordmatch [-c=<context>] [-m=<searchByMatches>]
                        [-w=<searchByWord>]
Search the KJV+ Bible using Word Matches
  -c, --context=<context>   Search context: [Bible, Dan, DanRev, Rev]
  -m, --matches=<searchByMatches>
                            Search by matches
  -w, --word=<searchByWord> Search by word`;

const SEARCH_OPTIONS = {
  context: { type: "string", short: "c" },
  "search-str": { type: "string", short: "s" },
  verbose: { type: "boolean", short: "v" },
} as const satisfies ParseArgsConfig["options"];

const WORDMATCH_OPTIONS = {
  context: { type: "string", short: "c" },
  matches: { type: "string", short: "m" },
  word: { type: "string", short: "w" },
} as const satisfies ParseArgsConfig["options"];

const SCRIPTURE_STYLES: readonly (readonly [tag: string, ansi: string])[] = [
  [MATCH_START_TAG, ANSI_COLOR_YELLOW + ANSI_BOLD],
  [MATCH_END_TAG, ANSI_RESET],
  ["<num>", ANSI_COLOR_CYAN],
  ["</num>", ANSI_RESET],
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
      case "wordmatch":
        await wordMatch(rest, output, openDatabase);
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

  output.out("");
  if (verbose) {
    for (const { title, chapter, verse, scripture } of results) {
      output.out(
        `${ANSI_FG_WHITE_BG_BLUE}${title} ${chapter}:${verse}${ANSI_RESET}  ${colorize(scripture)}`,
      );
    }
  }
  output.out(
    `\n${ANSI_COLOR_WHITE}${ANSI_BOLD}verses: ${results.length}   matches: ${countMatches(results)}${ANSI_RESET}\n`,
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

function parseOptions<T extends NonNullable<ParseArgsConfig["options"]>>(
  args: readonly string[],
  options: T,
  usage: string,
) {
  // Like picocli, also accept "-c=Bible"; parseArgs only knows "-c Bible" and "-cBible".
  const normalized = args.map((arg) => arg.replace(/^(-[a-z])=(?=.)/, "$1"));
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

const colorize = (scripture: string): string =>
  SCRIPTURE_STYLES.reduce(
    (text, [tag, ansi]) => text.split(tag).join(ansi),
    scripture,
  );
