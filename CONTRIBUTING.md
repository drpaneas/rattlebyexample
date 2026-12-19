# Contributing to Rattle by Example

A good first contribution is a clearer explanation, a smaller program that teaches the same idea, or an exercise that helps a reader predict what happens next. For a new topic, check the [lesson index](https://rattlebyexample.com/) and [open issues](https://github.com/drpaneas/rattlebyexample/issues) for overlap.

If a lesson gives the wrong result, include its URL, the smallest change that reproduces the problem, and what you expected and observed. For security issues, use [private reporting](SECURITY.md).

## Preview a change

Fork the repository, clone your fork, and make a topic branch. Install Node.js 20 or newer and the `zip` and `unzip` command-line tools. The site has no npm dependencies.

```sh
git switch -c clarify-hello-world
npm test
```

Open `site/index.html` directly, or run `npm start` with Python 3 installed and visit [the local preview](http://127.0.0.1:4173/). Rebuild with `npm test` after edits and refresh the browser. Git ignores the generated `site/` directory.

## Edit a lesson

Start with `hello-world` in [content/intro.json](content/intro.json). For example, to change the greeting, edit `files[0].code` and `outcome.text` together. Check the note on line 3 and the exercise. After rebuilding, inspect both the lesson and the source readers download.

```sh
unzip -p site/rattle-examples.zip examples/hello-world/src/main.rt
unzip -p site/rattle-examples.zip examples/hello-world/expected.txt
```

When adding an example, copy the closest entry in `content/` and place it in reading order.

- Pick a unique lowercase `slug` with hyphens. Existing slugs are public URLs. Check the section boundaries in [tools/catalog.mjs](tools/catalog.mjs) when adding or moving a chapter.
- Introduce one idea. Keep the code complete. Use `src/main.rt` for a program or `src/lib.rt` for a library. Include the relevant `specs/` and `proofs/` files when a lesson needs them.
- Point notes at nonblank lines in their own file, starting at 1. Keep them in increasing order and use backticks for inline code.
- Record a program’s exact standard output without its final newline. The build supplies that newline. For a proof, name the claim and show which assumptions make it hold.
- Give readers a small change to try. Include the reasoning behind the result. Check that the exercise still makes sense if the example changes.
- List source paths in `refs` relative to the upstream repository. Keep excerpts verbatim and use their upstream Bazel targets. Add attribution for adapted work and preserve the [license notices](licenses/README.txt).

For design changes, check narrow and wide screens, keyboard navigation, both themes, and offline use. Include screenshots in the pull request if they help explain the change.

## Refresh the Rust measurements

Edit [midpoint.rs](content/rust/midpoint.rs) and run `node tools/record-rust.mjs` with Rust installed, then `npm test`. The recorder compiles two optimized versions, runs each one and checks the answers against wider arithmetic. Review the log and JSON together with the source. Keep all three files in `content/rust/` together. The static build checks the source fingerprint and can run without Rust installed.

## Refresh the Rattle comparisons

After the Linux checks below, run `(cd examples && python3 compare-rattle.py) > comparison.log`. The script first checks the original crate for each edit. It records the patch, commands, return codes and output for each temporary copy. Check why each edited build or run failed before updating the matching [Rattle logs](content/rattle/). Preserve the source hash, shorten machine-specific paths, omit repeated artifact lists and record the compiler revision and environment. If the compiler finds different endpoints, replay them in the Rust program and refresh both sets of results.

## Add a failure comparison

Use [the midpoint examples](content/checks/cases.mjs) as a template. Give the working fragment, one edit, and a short explanation of the counterexample. Isolate the relevant claim in a small AnTT model. The two entries in `terms` take turns replacing `@` in `goal`. Keep the assumptions explicit. Describe any simplification, especially for a concrete input or a single step in a loop.

Build the standalone AnTT checker from the pinned checkout and regenerate the diagnostic excerpts. Run these commands from this repository.

```sh
export RATTLE_REPO="$HOME/github/rattle"
(cd "$RATTLE_REPO/antt" && cargo build --locked -p antt)
node tools/record-checks.mjs
```

Set `ANTT` to an absolute path if the checker is elsewhere. The recorder requires all working models to pass and each broken one to produce `NoProofFound`. Commit the updated `content/checks/recordings.json` with the lesson. The static build checks fingerprints without running the checker. A model only proves a claim about its own terms. Keep the full Rattle crate and its independent build working.

## Record a compiler diagnostic

The comparison tabs use the fragments in [cases.mjs](content/checks/cases.mjs). Add exercise edits and any shared setup in [edits.mjs](tools/edits.mjs). Add the short label for a new exercise in [diagnostics.mjs](tools/diagnostics.mjs). Give each edit a unique name and change one thing. If the example needs an extra assertion or contract, put it in `prepare` so both versions get the same check.

Use the Linux environment described below with the pinned compiler and a fresh extraction. The sources-only build lets you refresh a recording after the example changes. Replace `verified-inx` in both commands with the edits you changed or omit it in both to check all edits.

```sh
export RATTLE_REPO="$PWD/rattle"
node tools/build.mjs --sources-only
unzip -q site/sources.zip
python3 examples/check-edits.py verified-inx
node tools/record-edits.mjs examples/edit-runs verified-inx
npm test
```

Inspect the raw results before sharing the files under `content/diagnostics/`. The importer checks the compiler against the recorded suite, checks control statuses, replays the patch and compares file hashes. It omits Bazel progress and private paths. Review which step failed. An outdated handwritten proof may refer to a field the edited program no longer generates. Explain that error separately from any example you work through by hand.

## Check the sources and proofs

`npm test` checks the generated pages, navigation, source text and ZIP. Two additional checks need the upstream checkout. To include them, run the following from the tutorial root in a fresh clone.

```sh
git clone https://github.com/anthropics/rattle.git rattle
revision=$(node --input-type=module -e "import {revision} from './tools/catalog.mjs'; console.log(revision)")
git -C rattle checkout --detach "$revision"
RATTLE_REPO="$PWD/rattle" npm test
```

If you already have that revision elsewhere, set `RATTLE_REPO` to the directory containing both `antt/` and `rattle/`. The build also looks in `~/github/rattle`.

The [Linux workflow](.github/workflows/examples.yml) performs the native checks. You can contribute from macOS or another platform. To run these checks yourself, use a trusted, isolated x86-64 Linux environment with AVX2 and follow the [compiler setup](https://rattlebyexample.com/setup.html). With the compiler built in `./rattle/rattle/build/rattle` and no existing `examples/` directory, run the following after building the site.

```sh
unzip -q site/rattle-examples.zip
python3 -u examples/check.py --include-upstream content/systems.json content/verified-data.json content/verified-code.json
node tools/check-overflow.mjs
```

The first check builds the downloadable crates, checks proofs, runs tests, compares program output, and checks upstream examples in their original projects. The second runs the broken midpoint example in a temporary copy and expects an addition proof failure. A successful website build alone says nothing about proof acceptance.

## Submit a pull request

Open a pull request against `main`. Explain what a reader will learn or which problem you fixed. Link the affected lessons or issue and list the checks you ran, including any you could not run. Keep unrelated changes separate. A maintainer reviews workflow runs from outside contributors before they start. Resolve open review threads and keep your branch up to date with `main`. GitHub requires both the Pages `build` and Examples `check` jobs to pass before merging.
