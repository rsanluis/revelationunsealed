import sqlite3InitModule, { type Database } from "@sqlite.org/sqlite-wasm";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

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

export const DEFAULT_DATABASE_PATH = fileURLToPath(
  new URL("../../kjv+matches.bbli", import.meta.url),
);

export class EswordDatabase {
  readonly #db: Database;

  private constructor(db: Database) {
    this.#db = db;
  }

  /** Loads the file into an in-memory, read-only database: the file on disk is never touched. */
  static async open(path = DEFAULT_DATABASE_PATH): Promise<EswordDatabase> {
    const sqlite3 = await sqlite3InitModule();
    const { capi, wasm } = sqlite3;
    // Failed queries throw; do not also log their SQL to the console.
    sqlite3.config.warn = () => {};
    const bytes = new Uint8Array(readFileSync(path));
    const pointer = wasm.allocFromTypedArray(bytes);
    const db = new sqlite3.oo1.DB();
    const rc = capi.sqlite3_deserialize(
      db.pointer!,
      "main",
      pointer,
      bytes.length,
      bytes.length,
      capi.SQLITE_DESERIALIZE_FREEONCLOSE | capi.SQLITE_DESERIALIZE_READONLY,
    );
    db.checkRc(rc);
    return new EswordDatabase(db);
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
