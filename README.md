# Clausewake
 
**Catch a quiet rewrite.** Paste two versions of a policy. Follow a promise across edits and catch changed deadlines, amounts or reversals.

[Live demo](https://clausewake-rafay.netlify.app/) · [Technical notes](GUIDE.md) · [Release notes](RELEASE.md)

![Clausewake workspace](preview.webp)

## Try it

Change the return window to 7 days and move it down a line.

## Approach

A weighted match on normalized word sets pairs clauses across both drafts. Numbers and polarity are checked separately. Review suggested pairs yourself. This heuristic can miss paraphrases and cannot establish contractual meaning.

The companion **Ask documents** view lets you explore a second workflow. Ask questions across local documents and trace an extractive answer back to the exact passages it used.

## Run locally

Serve the static directory with Python 3 and open [localhost](http://127.0.0.1:8000/).

    python -m http.server 8000 --bind 127.0.0.1 --directory web

Run the 13 checks with Node.js 22 or newer.

    npm test

## Layout

- `web/core.js` implements the new experiment, with interaction and rendering in `web/tool.js`.
- `web/lab.html` contains the companion workspace.
- `tests/` includes automated numerical and behavior checks.
- `GUIDE.md` documents the method, limitations and data.

Inputs are processed locally. No hosted API, secret or package installation is required for the demo. See the bundled notices for font, icon and data credits.

Part of Rafay Qureshi’s studio. Built with AI assistance.
