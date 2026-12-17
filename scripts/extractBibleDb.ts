// If kjv+matches.bbli is missing from the project root, extract it from the zipped
// esword-db release committed at data/kjv+matches-1.0.4.zip. No network is used.
//
// Run directly:   node scripts/extractBibleDb.ts   (or: npm run setup:db)
// Also runs automatically before tests via Vitest's globalSetup (see vite.config.ts).

import { createWriteStream, existsSync, statSync } from "node:fs";
import { rename, rm } from "node:fs/promises";
import { basename } from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import yauzl from "yauzl";

export const BIBLE_DB_FILE = fileURLToPath(
  new URL("../kjv+matches.bbli", import.meta.url),
);
export const BIBLE_DB_ZIP = fileURLToPath(
  new URL("../data/kjv+matches-1.0.4.zip", import.meta.url),
);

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

/** Ensures `target` exists, extracting it from `zipPath` if it does not. */
export async function extractBibleDb(
  target: string = BIBLE_DB_FILE,
  zipPath: string = BIBLE_DB_ZIP,
): Promise<void> {
  if (existsSync(target)) return;
  if (!existsSync(zipPath)) {
    throw new Error(`Bible DB zip not found: ${zipPath}`);
  }

  const name = basename(target);
  const tmp = `${target}.part`;
  try {
    console.log(`Extracting ${name} from ${zipPath} ...`);
    if (!(await extractEntry(zipPath, name, tmp))) {
      throw new Error(`${name} not found in ${zipPath}`);
    }
    await rename(tmp, target);
  } finally {
    await rm(tmp, { force: true });
  }
  console.log(`Saved ${target} (${statSync(target).size} bytes)`);
}

// Vitest globalSetup entry point.
export default async function setup(): Promise<void> {
  await extractBibleDb();
}

// Allow `node scripts/extractBibleDb.ts`.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await extractBibleDb();
}
