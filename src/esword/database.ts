import sqlite3InitModule, { type Database } from "@sqlite.org/sqlite-wasm";
import {
  closeSync,
  fstatSync,
  openSync,
  readFileSync,
  readSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
import { brotliDecompressSync } from "node:zlib";

type Wasm = Awaited<ReturnType<typeof sqlite3InitModule>>["wasm"];

// TypeScript port of the DAOs in com.codified.esword.dao (esword-cli).
// Uses the official SQLite WebAssembly build instead of a native module, so it also
// runs in browser-based Node environments such as StackBlitz.

export const MATCH_START_TAG = "<match>";
export const MATCH_END_TAG = "</match>";

export const WORD_MATCH_CONTEXTS = ["Bible", "Dan", "DanRev", "Rev"] as const;
export type WordMatchContext = (typeof WORD_MATCH_CONTEXTS)[number];

export interface BibleVerse {
  book: number;
  chapter: number;
  verse: number;
  scripture: string;
}

export interface Book {
  id: number;
  title: string;
  shortTitle: string;
  chapters: number;
}

export interface Context {
  id: number;
  context: string;
  contextDesc: string;
  startId: number;
  endId: number;
}

export interface Details {
  title: string;
  abbreviation: string;
  information: string;
  version: number;
  oldTestament: number;
  newTestament: number;
  apocrypha: number;
  strongs: number;
  rightToLeft: number;
}

export interface SearchResult extends BibleVerse {
  title: string;
  shortTitle: string;
}

export interface WordMatches {
  id: number;
  word: string;
  matches: number;
}

const BIBLE_SQL = "select book, chapter, verse, scripture from BibleFTS";
const BOOK_SQL =
  "select id, title, short_title as shortTitle, chapters from Book";
const CONTEXT_SQL =
  "select id, context, context_desc as contextDesc, start_id as startId, end_id as endId from Context";
// The Details columns are capitalized in the file, so every one of them needs an alias.
const DETAILS_SQL =
  "select title as title, abbreviation as abbreviation, information as information, version as version, " +
  "oldtestament as oldTestament, newtestament as newTestament, apocrypha as apocrypha, strongs as strongs, " +
  "righttoleft as rightToLeft from Details";
const RESULT_COLUMNS =
  "bible.book, book.title, book.short_title as shortTitle, bible.chapter, bible.verse";
const HIGHLIGHTED_SCRIPTURE = `highlight(BibleFTS, 3, '${MATCH_START_TAG}', '${MATCH_END_TAG}') as scripture`;

// A partial book title must have this many characters to match the start of a title.
export const MIN_TITLE_PREFIX = 3;
export const MAX_TITLE_PREFIX = 5;

const normalizeTitle = (title: string): string =>
  title.replace(/\s+/g, "").toLowerCase();

// The repository ships only the Brotli-compressed file (about 6 MB instead of 36 MB).
// The first open decompresses it once to DEFAULT_DATABASE_PATH (git-ignored), and later
// opens read that cache directly, because reading 36 MB from disk is much faster than
// decompressing it again on every start.
export const COMPRESSED_DATABASE_PATH = fileURLToPath(
  new URL("../../kjv+matches.bbli.br", import.meta.url),
);
export const DEFAULT_DATABASE_PATH = fileURLToPath(
  new URL("../../kjv+matches.bbli", import.meta.url),
);

const mtimeOf = (path: string): number | undefined =>
  statSync(path, { throwIfNoEntry: false })?.mtimeMs;

/**
 * Decompresses `compressedPath` to `path` when `path` is missing or older (for example
 * after a git pull brought a new compressed file). Returns the decompressed bytes it
 * wrote, or undefined when the cache was already up to date.
 */
function refreshCache(
  path: string,
  compressedPath: string,
): Uint8Array | undefined {
  const compressedTime = mtimeOf(compressedPath);
  if (compressedTime === undefined) return undefined; // No compressed file: use path as is.
  const cacheTime = mtimeOf(path);
  if (cacheTime !== undefined && cacheTime >= compressedTime) return undefined;
  const bytes = brotliDecompressSync(readFileSync(compressedPath));
  try {
    // Write to a temporary file and rename it, so an interrupted run never leaves a
    // truncated cache behind.
    const temporary = `${path}.${process.pid}.tmp`;
    writeFileSync(temporary, bytes);
    renameSync(temporary, path);
  } catch {
    // A read-only folder: keep working from the decompressed bytes in memory.
  }
  return bytes;
}

/** Copies `bytes` into the WebAssembly heap. */
function copyIntoHeap(wasm: Wasm, bytes: Uint8Array): number {
  // Not allocFromTypedArray: it rejects a Node Buffer, and wrapping one in a
  // Uint8Array would copy all 36 MB once more.
  const pointer = wasm.alloc(bytes.length) as number;
  wasm.heap8u().set(bytes, pointer);
  return pointer;
}

/** Reads the file straight into the WebAssembly heap, skipping any copy in JavaScript. */
function readIntoHeap(
  wasm: Wasm,
  path: string,
): { pointer: number; size: number } {
  const fd = openSync(path, "r");
  try {
    const { size } = fstatSync(fd);
    const pointer = wasm.alloc(size) as number;
    try {
      // Take the heap view after alloc: alloc may grow the heap and invalidate older views.
      const heap = wasm.heap8u();
      for (let read = 0; read < size; ) {
        const n = readSync(fd, heap, pointer + read, size - read, read);
        if (n === 0) throw new Error(`Unexpected end of file: ${path}`);
        read += n;
      }
      return { pointer, size };
    } catch (error) {
      wasm.dealloc(pointer);
      throw error;
    }
  } finally {
    closeSync(fd);
  }
}

/**
 * Loads the database file into an in-memory, read-only database: the file on disk is
 * never touched. When `compressedPath` exists, `path` is a cache of it (see refreshCache).
 */
export async function openDatabaseFile(
  path = DEFAULT_DATABASE_PATH,
  compressedPath = path === DEFAULT_DATABASE_PATH
    ? COMPRESSED_DATABASE_PATH
    : `${path}.br`,
): Promise<Database> {
  const sqlite3 = await sqlite3InitModule();
  const { capi, wasm } = sqlite3;
  // Failed queries throw; do not also log their SQL to the console.
  sqlite3.config.warn = () => {};
  const decompressed = refreshCache(path, compressedPath);
  const { pointer, size } = decompressed
    ? { pointer: copyIntoHeap(wasm, decompressed), size: decompressed.length }
    : readIntoHeap(wasm, path);
  const db = new sqlite3.oo1.DB();
  const rc = capi.sqlite3_deserialize(
    db.pointer!,
    "main",
    pointer,
    size,
    size,
    capi.SQLITE_DESERIALIZE_FREEONCLOSE | capi.SQLITE_DESERIALIZE_READONLY,
  );
  db.checkRc(rc);
  return db;
}

export class EswordDatabase {
  readonly #db: Database;

  private constructor(db: Database) {
    this.#db = db;
  }

  /** Loads the file into an in-memory, read-only database: the file on disk is never touched. */
  static async open(path = DEFAULT_DATABASE_PATH): Promise<EswordDatabase> {
    return new EswordDatabase(await openDatabaseFile(path));
  }

  close(): void {
    this.#db.close();
  }

  #select<T>(sql: string, ...params: (string | number)[]): T[] {
    return this.#db.selectObjects(
      sql,
      params.length > 0 ? params : undefined,
    ) as T[];
  }

  countVerses(): number {
    return this.#db.selectValue("select count(*) from BibleFTS") as number;
  }

  findAllVerses(): BibleVerse[] {
    return this.#select(BIBLE_SQL);
  }

  findVersesByBook(book: number): BibleVerse[] {
    return this.#select(`${BIBLE_SQL} where book = ?`, book);
  }

  findVersesByBookAndChapter(book: number, chapter: number): BibleVerse[] {
    return this.#select(
      `${BIBLE_SQL} where book = ? and chapter = ?`,
      book,
      chapter,
    );
  }

  getVerse(
    book: number,
    chapter: number,
    verse: number,
  ): BibleVerse | undefined {
    return this.#select<BibleVerse>(
      `${BIBLE_SQL} where book = ? and chapter = ? and verse = ?`,
      book,
      chapter,
      verse,
    )[0];
  }

  findAllBooks(): Book[] {
    return this.#select(BOOK_SQL);
  }

  findBookById(id: number): Book | undefined {
    return this.#select<Book>(`${BOOK_SQL} where id = ?`, id)[0];
  }

  /**
   * Finds the books a title typed by the user may stand for, ignoring case and spaces:
   * the book whose full title it is, or else every book whose short title it is or
   * whose title starts with it (3 to 5 characters). More than one book means the
   * title is ambiguous, as "Phil" (Philippians, Philemon) or "Jud" (Judges, Jude).
   */
  findBooksByTitle(title: string): Book[] {
    const key = normalizeTitle(title);
    const books = this.findAllBooks();
    const exact = books.filter((book) => normalizeTitle(book.title) === key);
    if (exact.length > 0) return exact;
    const isPrefix =
      key.length >= MIN_TITLE_PREFIX && key.length <= MAX_TITLE_PREFIX;
    return books.filter(
      (book) =>
        normalizeTitle(book.shortTitle) === key ||
        (isPrefix && normalizeTitle(book.title).startsWith(key)),
    );
  }

  /** The highest verse number in the chapter, or 0 when the chapter does not exist. */
  countVersesInChapter(book: number, chapter: number): number {
    return (this.#db.selectValue(
      "select max(verse) from Bible where book = ? and chapter = ?",
      [book, chapter],
    ) ?? 0) as number;
  }

  /** Verses `fromVerse` through `toVerse` of a chapter, read from the Bible table. */
  findVersesByBookChapterAndRange(
    book: number,
    chapter: number,
    fromVerse: number,
    toVerse: number,
  ): SearchResult[] {
    return this.#select(
      // The Bible columns are capitalized in the file, so every one of them needs an alias.
      "select bible.book as book, book.title as title, book.short_title as shortTitle, " +
        "bible.chapter as chapter, bible.verse as verse, bible.scripture as scripture " +
        "from Bible bible, Book book " +
        "where bible.book = book.id and bible.book = ? and bible.chapter = ? " +
        "and bible.verse between ? and ? order by bible.verse",
      book,
      chapter,
      fromVerse,
      toVerse,
    );
  }

  /** Every verse of the books in a context, in Bible order, read from the Bible table. */
  findVersesByContext(context: string): SearchResult[] {
    return this.#select(
      // The Bible columns are capitalized in the file, so every one of them needs an alias.
      "select bible.book as book, book.title as title, book.short_title as shortTitle, " +
        "bible.chapter as chapter, bible.verse as verse, bible.scripture as scripture " +
        "from Bible bible, Book book, Context context " +
        "where bible.book = book.id and bible.book between context.start_id and context.end_id " +
        "and context.context = ? order by bible.book, bible.chapter, bible.verse",
      context,
    );
  }

  findAllContexts(): Context[] {
    return this.#select(CONTEXT_SQL);
  }

  findContextById(id: number): Context | undefined {
    return this.#select<Context>(`${CONTEXT_SQL} where id = ?`, id)[0];
  }

  findByContext(context: string): Context[] {
    return this.#select(`${CONTEXT_SQL} where context = ?`, context);
  }

  findDetailsById(abbreviation: string): Details | undefined {
    return this.#select<Details>(
      `${DETAILS_SQL} where abbreviation = ?`,
      abbreviation,
    )[0];
  }

  searchByBookChapterAndVerse(
    bookName: string,
    chapter: number,
    verse: number,
  ): SearchResult[] {
    return this.#select(
      `select ${RESULT_COLUMNS}, bible.scripture from BibleFTS bible, Book book ` +
        "where bible.book = book.id and book.title = ? and bible.chapter = ? and bible.verse = ?",
      bookName,
      chapter,
      verse,
    );
  }

  /** `keyword` is an FTS5 query, so it may also use FTS5 operators such as AND, OR and NEAR. */
  searchByKeywordAndContext(keyword: string, context: string): SearchResult[] {
    return this.#select(
      `select ${RESULT_COLUMNS}, ${HIGHLIGHTED_SCRIPTURE} from BibleFTS bible, Book book, Context context ` +
        "where bible.scripture match ? and bible.book >= context.start_id and bible.book <= context.end_id " +
        "and bible.book = book.id and context.context = ?",
      keyword,
      context,
    );
  }

  searchByKeywordAndBookIDs(
    keyword: string,
    bookIDs: readonly number[],
  ): SearchResult[] {
    return this.#select(
      `select ${RESULT_COLUMNS}, ${HIGHLIGHTED_SCRIPTURE} from BibleFTS bible, Book book ` +
        "where bible.scripture match ? and bible.book = book.id " +
        `and book.id in (${bookIDs.map(() => "?").join(",")})`,
      keyword,
      ...bookIDs,
    );
  }

  getWordMatchesByMatches(
    context: WordMatchContext,
    matches: number,
  ): WordMatches[] {
    return this.#select(
      `select id, word, matches from WordMatches${context} where matches = ?`,
      matches,
    );
  }

  getWordMatchesByWord(context: WordMatchContext, word: string): WordMatches[] {
    return this.#select(
      `select id, word, matches from WordMatches${context} where word = ?`,
      word,
    );
  }
}

/** Counts every highlighted match; a single verse can contain more than one. */
export function countMatches(results: readonly SearchResult[]): number {
  return results.reduce(
    (total, { scripture }) =>
      total + scripture.split(MATCH_START_TAG).length - 1,
    0,
  );
}
