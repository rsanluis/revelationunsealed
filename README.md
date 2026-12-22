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
esword wordmatch -c Bible -w horses
esword wordmatch -c DanRev -m 30
esword verses -v Genesis:3:1
esword verses -v gen:3:3-9
esword verses -hs -v Genesis:3:8
esword search -v -hs -c Bible -s horses
```
Add `-hs` (`--hide-strongs`) to `esword verses` or `esword search -v` to hide the Strong's numbers (H1234, G1234) in the verses.
Run `esword search`, `esword wordmatch` or `esword verses` without options to list the available options and contexts.

The Bible database ships Brotli-compressed as `kjv+matches.bbli.br` (6 MB instead of 36 MB). The first run decompresses it once to `kjv+matches.bbli` (git-ignored), and later runs read that file directly. It is decompressed again only when `kjv+matches.bbli.br` changes.

Run only the tests that query the Bible database
```
npx vitest run tests/esword
```
