# DocSpec WASM demo

Import a DOCX, ODT, Markdown or HTML file into a [BlockNote](https://www.blocknotejs.org)
editor. [DocSpec](https://github.com/docspec/docspec) does the conversion in WebAssembly, in a
Web Worker, in your browser tab. The file is never uploaded: importing makes no network request.

## Run it

You need Node 22.18 or newer, Rust with the `wasm32-unknown-unknown` target, and
[wasm-pack](https://rustwasm.github.io/wasm-pack/). The first run compiles DocSpec, which takes a
minute or two.

```sh
npm install
npm run dev
```

Open the address Vite prints, then drop a file on the page or use **Choose a file**.
`npm test` runs the tests, building the WASM first like `npm run dev`.

## How it works

- `scripts/build-wasm.sh` builds the `docspec-wasm` browser package from the DocSpec
  `v2.0.0-rc.4` tag into `src/wasm/`, because DocSpec has no npm package yet. `npm run dev` and
  `npm run build` run it first; it does nothing when that tag is already built. Its one export
  is `convert(input: Uint8Array, from: string, to: string): Uint8Array`.
- `src/convert.worker.ts` loads the `.wasm` and calls `convert(bytes, from, "blocknote")`.
- `src/convert.ts` picks the format from the file extension and talks to the worker.
- `src/Editor.tsx` puts the resulting blocks into the editor with `editor.replaceBlocks`.

## Update the WASM build

Change `TAG` in `scripts/build-wasm.sh`. The next `npm run dev` or `npm run build` rebuilds.

## Release

Write [Conventional Commits](https://www.conventionalcommits.org). On every push to `main`,
[release-please](https://github.com/googleapis/release-please) keeps a release pull request open
that bumps the version and updates `CHANGELOG.md` from those commits. Merging it tags the version,
creates the GitHub Release and attaches the built site as `wasm-demo-dist.tar.gz`.
Only the run that built the merged release pull request does this, so the archive always matches the
tag. If that run fails, use **Re-run failed jobs** on it: once the release exists, **Re-run all jobs**
skips the upload. If its build can never pass, no release and no new release pull request follow
until you fix `main` and remove the `autorelease: pending` label from the merged release pull
request. release-please then moves on with the next push and that version is not released; with no
tag for it, the next release pull request's changelog lists every commit, so trim it by hand.
[docspec.github.io](https://github.com/docspec/docspec.github.io) deploys a pinned release.

The release pull request is opened by `github-actions[bot]`, so GitHub holds its build until a
maintainer clicks "Approve workflows to run" on it; until then the check shows no jobs, and when one
was merged unapproved, its held build was then marked as failed. Approving is optional and
that red check is harmless: the push run on `main` builds and tests the merged commit before
anything is released.

## Limits

- The whole file and the whole result are held in memory during a conversion.
- ODT support is basic: paragraphs, headings, links and bullet lists.
- The editor is local only; there is no collaboration or saving.
