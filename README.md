# Rattle by Example

[![Pages](https://github.com/drpaneas/rattlebyexample/actions/workflows/pages.yml/badge.svg)](https://github.com/drpaneas/rattlebyexample/actions/workflows/pages.yml)
[![Examples](https://github.com/drpaneas/rattlebyexample/actions/workflows/examples.yml/badge.svg)](https://github.com/drpaneas/rattlebyexample/actions/workflows/examples.yml)

Rattle is an experimental programming language from Anthropic. A function can state what it promises, and the compiler checks the proof for every input the contract allows.

Start with [Seven coins and a promise](https://rattlebyexample.com/named-clauses.html). Two children must share all seven coins, and the second must get at least as many as the first. Both `(3, 4)` and `(2, 5)` fit those rules. What promise would make the split fair?

The [index](https://rattlebyexample.com/) has 71 main lessons and a separate seven-step Rust case study. Start with [Hello World](https://rattlebyexample.com/hello-world.html) for the syntax. Follow the questions through [partial writes](https://rattlebyexample.com/partial-writes.html), [cancellation](https://rattlebyexample.com/cancellation.html) and finally [a verified expression compiler](https://rattlebyexample.com/verified-compiler.html).

## Read without installing Rattle

In each illustrated walkthrough, make a prediction before selecting **Next step**. Try the exercise, then expand **Check your answer**. Open the proof files when you want to see how a claim is established.

Search the [index](https://rattlebyexample.com/) for `wasm` to find ten lessons marked **Live**. Each demo names one function. Change its integer inputs and see what happens on that call. The demos run offline using WebAssembly (Wasm). If your browser disables WebAssembly, you can still follow the walkthrough and check your answer.

The site build translates the selected arithmetic and input rules into Wasm. Each demo accepts only integers. It cannot compile arbitrary Rattle or run AnTT. The native Rattle build separately checks proofs for every input the contract allows. The download keeps the original Rattle source.

In 31 lessons you can compare working code, one edit and the recorded result. **View edit and log** shows the patch, commands and full diagnostic. A separate AnTT model isolates one claim. Some exercises also have recordings. In [Tests and contracts](https://rattlebyexample.com/testing.html), compare a [test that panicked](content/diagnostics/wrong-expectation.txt) with a [call rejected before testing](content/diagnostics/odd-input.txt).

To read offline, run `npm test` with Node.js 20 or newer, `zip` and `unzip` installed. Open `site/index.html` in a browser. The programs, search, illustrations, fonts and source archive work offline. There are no npm dependencies.

Press `/` to search. Left and right arrow keys move between lessons in the current path or between steps when a walkthrough control has focus. Select a numbered annotation to highlight its line. Copy buttons preserve the original source, including AnTT symbols.

## Optional Rust case study

Begin with [Rattle’s Rust dialect](https://rattlebyexample.com/rust-dialect.html), then follow a binary search overflow. The next six lessons have expandable Rattle logs covering eight edits. Compare a [test interrupted by overflow](https://rattlebyexample.com/missed-by-tests.html#rattle-run) with an [addition rejected during verification](https://rattlebyexample.com/first-failure.html#rattle-run).

[What can the caller rely on?](https://rattlebyexample.com/source-to-silicon.html#rust-comparison) replays the compiler’s counterexample in [two optimized Rust builds](content/rust/midpoint.rs). Rust’s `u32::midpoint` and the gap formula matched the wider reference on [all 13 inputs](content/rust/midpoint-results.txt) with overflow checks on and off. The final proof asks whether setting the lower bound to `midpoint + 1` advances the search for every nonempty window.

## Rebuild or edit

`npm run build` reads `~/github/rattle` by default. To use another checkout, set `RATTLE_REPO` to the directory containing both `antt/` and `rattle/`. The tutorial uses [Anthropic’s Rattle revision 3237c1496](https://github.com/anthropics/rattle/tree/3237c1496bb7566637d2bacf51c67d8c984d4e56). When a checkout is available, the build checks reference paths and compares each excerpt to the original source. Opening pages directly uses links to that checkout. When serving over HTTP or building without a checkout, those links use GitHub at the pinned revision.

For an optional local HTTP preview, `npm start` builds the site and runs Python 3's static server on [localhost](http://127.0.0.1:4173/). Stop it with Control-C.

- `content/*.json` holds the lessons by topic. Annotations use one-based line numbers. Backticks mark inline code. Keep each `try` exercise and its `answer` together.
- `tools/catalog.mjs` sets the reading order by slug, derives crate names and constructs Bazel files. Each slug belongs to one chapter.
- `tools/views.mjs` and `tools/highlight.mjs` render the pages. `tools/scene.mjs` and `tools/icons.mjs` generate the pixel artwork.
- [`tools/wasm.mjs`](tools/wasm.mjs) translates a small subset of unsigned arithmetic and preconditions from the lesson listings into embedded WebAssembly.
- `tools/walkthroughs.mjs` renders the illustrated steps. Each `tools/walk-<topic>.mjs` uses the drawing helpers in `tools/walk-art.mjs` on a 320 × 112 grid. Keep the step captions and image descriptions in sync with the lesson.
- `assets/` contains styles, keyboard controls, local fonts and their licenses.
- `site/` is generated and ignored by Git. Rebuild it after source changes or a fresh clone.

## Running Rattle

The [source archive](https://rattlebyexample.com/rattle-examples.zip) contains 64 individual crates in one Bazel module. There are 46 binary examples with expected output and 18 libraries, including two test targets. Fourteen more lessons use excerpts from larger upstream projects. Each excerpt page gives the command for its original project.

The [setup guide](https://rattlebyexample.com/setup.html) starts with an exercise you can do in a browser. To compile Rattle programs locally, you need x86-64 Linux with AVX2. Bootstrapping the compiler takes about four to six hours on 12 cores with 32 GiB of RAM. Follow the [compiler instructions](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/README.md) in a trusted, isolated environment. Place the extracted `examples/` next to the repository directory `rattle/`, or adjust the override in `examples/MODULE.bazel`.

```sh
cd examples
bazel run //hello-world:hello_world
bazel build //named-clauses:named_clauses
bazel build //requires-and-ensures:requires_and_ensures
bazel test //testing:testing_test
python3 check.py
```

The checker builds the crates, runs the tests and compares stdout with the saved predictions. See the [recorded suite run](content/rattle/suite.txt).

Anthropic describes this revision as an unmaintained research preview and advises against production use. The proof relies on the translation to the compiler’s intermediate representation and a model of Linux and x86-64. Even a verified program can run out of stack. See the [threat model](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/docs/THREAT_MODEL.md).

To repeat a broken example, keep the pinned checkout at `../rattle` and run `python3 check-edits.py verified-inx` from `examples/`. Use `--list` to see the names or omit the names to run them all. The runner checks the original before each edit, works in temporary copies and saves raw output in `edit-runs/`. Compare it with the [recorded diagnostics](content/diagnostics/).

## GitHub Actions

Both workflows run on standard Ubuntu 24.04 x86-64 runners on pull requests, pushes to `main` and manual dispatch.

- [Pages](.github/workflows/pages.yml) runs `npm test` with the pinned Rattle checkout. It checks the website, excerpts, source links and archive. Only a successful build on `main` can deploy `site/` to GitHub Pages at [rattlebyexample.com](https://rattlebyexample.com/).
- [Examples](.github/workflows/examples.yml) unpacks the archive and runs the native compiler and proof checks independently of publication. On a cache miss it builds the compiler from the pinned Anthropic sources with AnTT. This can take several hours. Only `main` saves the compiler cache, keyed by revision. Every run checks proofs afresh.

To repeat the full check from the tutorial root on a supported host, place a prepared Rattle checkout at `./rattle` and start with no extracted `examples/` directory.

```sh
RATTLE_REPO="$PWD/rattle" npm test
unzip -q site/rattle-examples.zip
python3 -u examples/check.py --include-upstream content/systems.json content/verified-data.json content/verified-code.json
node tools/check-overflow.mjs
```

The last command applies the broken midpoint edit to a temporary copy of the `first-failure` crate. It expects the Rattle build to fail on the addition proof and prints the compiler output.

## Contributing

See the [contribution guide](CONTRIBUTING.md) to edit a lesson, check a proof or submit a pull request. Please [report security issues privately](SECURITY.md).

## Credits

The tutorial format takes inspiration from [Go by Example](https://gobyexample.com/). Portions of the examples adapt the Rattle repository, copyright 2026 Anthropic PBC. See [the adaptation notes](licenses/README.txt), [notice](licenses/Rattle-NOTICE.txt) and [Apache License 2.0](licenses/Rattle-Apache-2.0.txt).
