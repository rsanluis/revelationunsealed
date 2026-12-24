# Revelation Unsealed Unit Tests

## Run in https://stackblitz.com or Visual Studio Code

## https://stackblitz.com/~/github.com/rsanluis/revelationunsealed
Determine Month and Day by adding 3117 days to October 30 using the range of years from 1600 to 2030
```js
npx vitest run test -t "determineMonthAndDay: add 3117 days to 10/30 returns May 13"
```
https://stackblitz.com/~/github.com/rsanluis/revelationunsealed?startScript=esword%20--%20search%20-c%20Bible%20-s%20horses%20-v&view=editor

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/~/github.com/rsanluis/revelationunsealed?startScript=esword+--+search+-c+Bible+-s+horses+-v)

## Search the KJV+ Bible from the command line
Requires Node.js 22.18 or later. Run `npm install` first. On Mac, Linux and StackBlitz use `./esword` instead of `esword` (in PowerShell: `.\esword`).
```
esword search -c Bible -s obey
esword search -v -c NewTestament -s babes
esword phrase -c Bible -s "shall come to pass"
esword phrase -v -hs -c Bible -s "shall come to pass"
esword wordmatch -c Bible -w horses
esword wordmatch -c DanRev -m 30
esword verses -v Genesis:3:1
esword verses -v gen:3:3-9
esword verses -hs -v Genesis:3:8
esword search -v -hs -c Bible -s horses
esword strong -c H315
esword strong -c g25
esword strong -c 315
```
Add `-hs` (`--hide-strongs`) to `esword verses`, `esword search -v` or `esword phrase -v` to hide the Strong's numbers (H1234, G1234) in the verses.
Run `esword search`, `esword phrase`, `esword wordmatch`, `esword verses` or `esword strong` without options to list the available options and contexts.

`esword search` is a full text search: `-s` takes one or more words and [FTS5 operators](https://www.sqlite.org/fts5.html#full_text_query_syntax). `esword phrase` finds an exact phrase: whole words and punctuation as in the verse, in any case, ignoring the Strong's numbers between the words. Put a phrase with spaces in double quotes.

`esword strong` shows the Strong's dictionary entry for a code: `H` for Hebrew, `G` for Greek (case does not matter), or a bare number for both. The dictionaries in [`strongs/`](strongs/) come unchanged from the [Open Scriptures Strong's project](https://github.com/openscriptures/strongs) and are licensed CC-BY-SA; see [`strongs/README.md`](strongs/README.md).

The Bible database ships Brotli-compressed as `kjv+matches.bbli.br` (6 MB instead of 36 MB). The first run decompresses it once to `kjv+matches.bbli` (git-ignored), and later runs read that file directly. It is decompressed again only when `kjv+matches.bbli.br` changes.

Run only the tests that query the Bible database
```
npx vitest run tests/esword
```
