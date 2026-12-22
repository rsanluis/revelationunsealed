# Strong's Hebrew and Greek dictionaries

The files in this folder are unchanged copies from the **Open Scriptures Strong's** project:

- Project: https://github.com/openscriptures/strongs
- Copied from commit [`0acd2f2`](https://github.com/openscriptures/strongs/tree/0acd2f251c2d35ff8db2dece4e0593979d3ac223) (2021-07-15)

| File | Original | Contents |
| --- | --- | --- |
| `hebrew/strongs-hebrew-dictionary.js` | [`hebrew/strongs-hebrew-dictionary.js`](https://github.com/openscriptures/strongs/blob/master/hebrew/strongs-hebrew-dictionary.js) | 8,674 entries, H1 to H8674 |
| `greek/strongs-greek-dictionary.js` | [`greek/strongs-greek-dictionary.js`](https://github.com/openscriptures/strongs/blob/master/greek/strongs-greek-dictionary.js) | 5,523 entries, G1 to G5624 |

Strong's own numbering skips G2717 and G3203 to G3302, so those Greek numbers have no entry.

## Sources and license

- *A Concise Dictionary of the Words in the Hebrew Bible with their Renderings in the King James Version*, James Strong, 1894. JSON version © 2010 Open Scriptures, **CC-BY-SA**, derived from an XML e-text by David Instone-Brewer, edited and corrected by David Troidl.
- *Dictionary of Greek Words taken from Strong's Exhaustive Concordance*, James Strong, 1890. JSON version © 2009 Open Scriptures, **CC-BY-SA**, derived from the XML version by Ulrik Petersen (http://ulrikp.org).

The full credits are in the comment at the top of each file. These files are licensed under
[CC-BY-SA](https://creativecommons.org/licenses/by-sa/4.0/) as their headers say, not under this project's license.

## How esword uses them

`esword strong -c <code>` loads these files with `require` (this folder's `package.json` marks them as
CommonJS, so they stay unchanged). See `src/esword/strongs.ts`.
