# Rattle by Example

[![Pages](https://github.com/drpaneas/rattlebyexample/actions/workflows/pages.yml/badge.svg)](https://github.com/drpaneas/rattlebyexample/actions/workflows/pages.yml)
[![Examples](https://github.com/drpaneas/rattlebyexample/actions/workflows/examples.yml/badge.svg)](https://github.com/drpaneas/rattlebyexample/actions/workflows/examples.yml)

Learn Rattle in 78 illustrated examples. Start with [Why Rattle?](https://rattlebyexample.com/rust-bug.html) to follow a binary search overflow through six lessons, or jump straight to [Hello World](https://rattlebyexample.com/hello-world.html). See the [index](https://rattlebyexample.com/) and [setup guide](https://rattlebyexample.com/setup.html). The annotated programs, search, illustrations, fonts and source archive work offline after a local build.

## Build and read offline

Run `npm test` with Node 20 or newer, `zip` and `unzip` installed. Then open `site/index.html` in any browser. There are no npm dependencies.

Press `/` to search lesson titles, topics, introductions and code. Use the left and right arrow keys on a lesson page to move between examples. Select a numbered annotation to highlight its line. Copy buttons preserve the original source, including AnTT symbols.

Each lesson ends with a **Try it** exercise. Predict what will happen, then expand **Check your answer** for the reasoning. You can do this offline without installing Rattle.

Each example has an illustrated walkthrough. Select **Next step** or focus the controls and use the arrow keys to step through it. Try [Binary search](https://rattlebyexample.com/binary-search.html) and follow the two 20 kg crates.

In [Two passing tests](https://rattlebyexample.com/missed-by-tests.html), move a ten-record window across the first overflowing sum. [Break the proof](https://rattlebyexample.com/first-failure.html#compare) shows why the addition can overflow even when the average fits.

In 31 lessons, switch between the original code, a broken edit and the result of building the edited crate. Open **View edit and log** for the patch, commands, statuses and compiler output. The small AnTT model underneath the explanation checks one claim in isolation. Some **Try it** exercises also include a recorded result. Compare a [test that panicked](content/diagnostics/wrong-expectation.txt) with a [call rejected before testing](content/diagnostics/odd-input.txt).

Each opening lesson has a [Rust vs Rattle comparison](https://rattlebyexample.com/rust-bug.html#rust-comparison). We compiled [one Rust program](content/rust/midpoint.rs) twice with optimization, once with overflow checks enabled and once with them disabled. The [run log](content/rust/midpoint-results.txt) includes the commands and all 13 inputs. Rust’s built-in `u32::midpoint` and the gap formula agree with the 64-bit reference in both runs.

We also [built all 78 examples](content/rattle/suite.txt) and tried eight edits to the opening lessons. In Rattle’s Rust dialect the [overflow stopped a running test](content/rattle/missed-by-tests.txt). With a total contract the [compiler rejected the addition](content/rattle/first-failure.txt) and found two endpoints of 2,147,483,648. The Rust program replays that exact pair.

The final chapter covers a stack, sorting, a memory allocator, a [6502 instruction](https://rattlebyexample.com/verified-inx.html), AVX2 assembly, zlib decompression and an [expression compiler](https://rattlebyexample.com/verified-compiler.html). Follow the compiler’s output all the way to a model of x86-64 Linux.

## Rebuild or edit

`npm run build` reads `~/github/rattle` by default. To use another checkout, set `RATTLE_REPO` to the directory containing both `antt/` and `rattle/`. The tutorial uses [Anthropic’s Rattle revision 3237c1496](https://github.com/anthropics/rattle/tree/3237c1496bb7566637d2bacf51c67d8c984d4e56). When a checkout is available, the build checks reference paths and compares each excerpt to the original source. Opening pages directly uses links to that checkout. When serving over HTTP or building without a checkout, those links use GitHub at the pinned revision.

For an optional local HTTP preview, `npm start` builds the site and runs Python 3's static server on [localhost](http://127.0.0.1:4173/). Stop it with Control-C.

- `content/*.json` holds the lessons in reading order. Annotations use one-based line numbers. Backticks mark inline code. Keep each `try` exercise and its `answer` together.
- `tools/catalog.mjs` groups lessons, derives crate names and constructs Bazel files. Update the chapter boundaries if you rename an opening lesson.
- `tools/views.mjs` and `tools/highlight.mjs` render the pages. `tools/scene.mjs` and `tools/icons.mjs` generate the pixel artwork.
- `tools/walkthroughs.mjs` renders the illustrated steps. Each `tools/walk-<topic>.mjs` uses the drawing helpers in `tools/walk-art.mjs` on a 320 × 112 grid. Keep the step captions and image descriptions in sync with the lesson.
- `assets/` contains styles, keyboard controls, local fonts and their licenses.
- `site/` is generated and ignored by Git. Rebuild it after source changes or a fresh clone.

## Running Rattle

The [source archive](https://rattlebyexample.com/rattle-examples.zip) contains 64 individual crates in one Bazel module. There are 46 binary examples with expected output and 18 libraries, including two test targets. Fourteen more lessons use excerpts from larger upstream projects. Each excerpt page gives the command for its original project.

Rattle needs x86-64 Linux with AVX2. Follow the [compiler instructions](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/README.md) in a trusted, isolated environment. Place the extracted `examples/` next to the repository directory `rattle/`, or adjust the override in `examples/MODULE.bazel`.

```sh
cd examples
bazel run //hello-world:hello_world
bazel build //requires-and-ensures:requires_and_ensures
bazel test //testing:testing_test
python3 check.py
```

The included checker builds the crates, runs the test targets and compares stdout with the saved predictions. The research toolchain has known limitations. See the [threat model](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/docs/THREAT_MODEL.md).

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

The last command applies the broken midpoint edit to a temporary copy of the fifth crate. It expects the Rattle build to fail on the addition proof and prints the compiler output.

## Contributing

See the [contribution guide](CONTRIBUTING.md) to edit a lesson, check a proof or submit a pull request. Please [report security issues privately](SECURITY.md).

## Credits

The tutorial format takes inspiration from [Go by Example](https://gobyexample.com/). Portions of the examples adapt the Rattle repository, copyright 2026 Anthropic PBC. See [the adaptation notes](licenses/README.txt), [notice](licenses/Rattle-NOTICE.txt) and [Apache License 2.0](licenses/Rattle-Apache-2.0.txt).
