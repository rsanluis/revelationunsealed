import { stripVTControlCharacters } from "node:util";
import { run } from "./cli.ts";
import { EswordDatabase } from "./database.ts";

// Entry point: node src/esword/main.ts <command> (see the esword and esword.bat launchers).

// Keep colors on a terminal, but write plain text when the output is piped or redirected.
const writeTo = (stream: NodeJS.WriteStream) => (text: string) => {
  stream.write(`${stream.isTTY ? text : stripVTControlCharacters(text)}\n`);
};

process.exitCode = await run(
  process.argv.slice(2),
  { out: writeTo(process.stdout), err: writeTo(process.stderr) },
  () => EswordDatabase.open(),
);
