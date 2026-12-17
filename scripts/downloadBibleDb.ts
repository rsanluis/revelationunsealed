// Port of the `downloadBibleDb` Gradle task from rsanluis/esword-cli (build.gradle):
// if kjv+matches.bbli is missing from the project root, download the zipped release
// from esword-db, extract just the .bbli entry, and move it into place.
//
// Run directly:   node scripts/downloadBibleDb.ts   (or: npm run setup:db)
// Also runs automatically before tests via Vitest's globalSetup (see vite.config.ts).

import { createWriteStream, existsSync, statSync } from "node:fs";
import { rename, rm } from "node:fs/promises";
import { basename } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";
import { fileURLToPath } from "node:url";
import yauzl from "yauzl";

export const BIBLE_DB_URL =
  "https://github.com/rsanluis/esword-db/releases/download/1.0.4/kjv+matches-1.0.4.zip";
export const BIBLE_DB_FILE = fileURLToPath(
  new URL("../kjv+matches.bbli", import.meta.url),
);

/** Downloads `url` to `dest`, streaming to disk. */
async function download(url: string, dest: string): Promise<void> {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok || !res.body) {
    throw new Error(`Download failed: ${res.status} ${res.statusText} (${url})`);
  }
  await pipeline(
    Readable.fromWeb(res.body as WebReadableStream<Uint8Array>),
    createWriteStream(dest),
  );
}

/** Extracts the first file entry named `name` (in any folder) from `zipPath` to `dest`. */
function extractEntry(zipPath: string, name: string, dest: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    yauzl.open(zipPath, { lazyEntries: true }, (err, zip) => {
      if (err) return reject(err);
      const fail = (e: Error) => {
        zip.close();
        reject(e);
      };
      zip.on("error", fail);
      zip.on("end", () => resolve(false));
      zip.on("entry", (entry: yauzl.Entry) => {
        const isDir = entry.fileName.endsWith("/");
        if (isDir || basename(entry.fileName) !== name) {
          zip.readEntry();
          return;
        }
        zip.openReadStream(entry, (streamErr, input) => {
          if (streamErr) return fail(streamErr);
          pipeline(input, createWriteStream(dest))
            .then(() => {
              zip.close();
              resolve(true);
            })
            .catch(fail);
        });
      });
      zip.readEntry();
    });
  });
}

/** Ensures `target` exists, downloading and extracting it from `url` if it does not. */
export async function ensureBibleDb(
  target: string = BIBLE_DB_FILE,
  url: string = BIBLE_DB_URL,
): Promise<void> {
  if (existsSync(target)) return;

  const name = basename(target);
  const zip = `${target}.zip.part`;
  const tmp = `${target}.part`;
  console.log(`Downloading ${url} ...`);
  try {
    await download(url, zip);
    if (!(await extractEntry(zip, name, tmp))) {
      throw new Error(`${name} not found in ${url}`);
    }
    await rename(tmp, target);
  } finally {
    await rm(zip, { force: true });
    await rm(tmp, { force: true });
  }
  console.log(`Saved ${target} (${statSync(target).size} bytes)`);
}

// Vitest globalSetup entry point.
export default async function setup(): Promise<void> {
  await ensureBibleDb();
}

// Allow `node scripts/downloadBibleDb.ts`.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await ensureBibleDb();
}
