# Rattle by Example

[![Pages](https://github.com/drpaneas/rattlebyexample/actions/workflows/pages.yml/badge.svg)](https://github.com/drpaneas/rattlebyexample/actions/workflows/pages.yml)
[![Examples](https://github.com/drpaneas/rattlebyexample/actions/workflows/examples.yml/badge.svg)](https://github.com/drpaneas/rattlebyexample/actions/workflows/examples.yml)

Learn [Rattle](https://github.com/anthropics/rattle), Anthropic’s experimental programming language, through 78 illustrated examples. In each lesson, predict what one small edit will do, then compare your prediction with a real run. This independent guide works without installing a compiler.

**[Start with Hello World](https://rattlebyexample.com/hello-world.html)** · [Browse all 78 examples](https://rattlebyexample.com/#examples) · [Set up the compiler](https://rattlebyexample.com/setup.html)

[![Two tests check 0 and 8. The proof covers all 128 even bytes, including 2.](.github/testing.gif)](https://rattlebyexample.com/testing.html#step-4)

## Which mistake does Rattle catch before the test runs?

```rattle
#[total]
pub fn half(even: u8) -> u8
    requires { even % 2 ≡ 0 }
    ensures { result + result ≡ even }
{
    even / 2
}
```

The test calls `assert_eq!(half(8), 4);`. Try changing **one** number. What happens if you replace `8` with `7`? What if you replace `4` with `5` instead?

<details>
<summary>Check your prediction</summary>

- **Change 8 to 7.** The [build rejects `half(7)`](content/diagnostics/odd-input.txt). Every caller, including a test, must prove that the input is even.
- **Change 4 to 5.** The build succeeds. The [test fails when it runs](content/diagnostics/wrong-expectation.txt) because `half(8)` returns `4`.

The lesson tests just two inputs, 0 and 8. The `ensures` clause says that doubling the result must recover the input for every even byte. Even without a test for `half(2)`, only `1` satisfies that promise.

</details>

[See all 128 even inputs light up](https://rattlebyexample.com/testing.html#step-5) or [try a byte counter at 255](https://rattlebyexample.com/requires-and-ensures.html).

## Choose a starting point

Try [Seven coins and a promise](https://rattlebyexample.com/named-clauses.html). Two children must share all seven coins, and the second must get at least as many as the first. Both `(3, 4)` and `(2, 5)` fit those rules. What promise would make the split fair?

The [index](https://rattlebyexample.com/) lists 78 Rattle lessons. The main path has 71 lessons, followed by an optional seven-step case study on binary search. Start with [Hello World](https://rattlebyexample.com/hello-world.html) for the syntax. Follow the questions through [partial writes](https://rattlebyexample.com/partial-writes.html), [cancellation](https://rattlebyexample.com/cancellation.html) and finally [a verified expression compiler](https://rattlebyexample.com/verified-compiler.html).

## Read without installing Rattle

In each interactive walkthrough, make a prediction before selecting **Next step**. Use the link button beside it to share that exact step. Try the exercise, then expand **Check your answer**. Open the proof files when you want to see how a claim is established.

In all 78 lessons, read **Original code**, switch to **One change** and predict the result. Open **What Rattle says** to see how far the program got. A build may fail, a test may fail, or the program may run and print a surprising answer. For example, [removing the zero padding](content/diagnostics/price-padding.txt) turns `$3.05` into `$3.5`. **View edit and log** shows the patch, commands, statuses and recorded output. **Trace by hand** marks a separate reasoning exercise.

The [102 recordings](content/diagnostics/) include 24 follow-up exercises. In [Tests and contracts](https://rattlebyexample.com/testing.html), compare a [test that panicked](content/diagnostics/wrong-expectation.txt) with a [call rejected before testing](content/diagnostics/odd-input.txt). In [Binary search](https://rattlebyexample.com/binary-search.html), compare an [invalid index](content/diagnostics/search-index.txt) with an [assertion that failed at runtime](content/diagnostics/binary-search.txt). For 31 edits, you can also explore a pair of small AnTT models that isolate one claim.

To read offline, run `npm test` with Node.js 20 or newer, `zip` and `unzip` installed. Open `site/index.html` in a browser. The code listings, search, illustrations, logs and source archive work offline. There are no npm dependencies.

Press `/` to search. Left and right arrow keys move between lessons in the current path or between steps when a walkthrough control has focus. Select a numbered annotation to highlight its line. Copy buttons preserve the original source, including AnTT symbols.

## Binary search in Rattle

Begin with [Narrowing a number](https://rattlebyexample.com/rust-dialect.html). What happens when a value is too large for its type? Follow that question into a binary search where the midpoint fits in 32 bits but the sum of the endpoints can overflow.

The next six lessons have expandable Rattle logs covering eight edits. See a [test interrupted by overflow](https://rattlebyexample.com/missed-by-tests.html#rattle-run) and an [addition rejected during verification](https://rattlebyexample.com/first-failure.html#rattle-run). The [final lesson](https://rattlebyexample.com/source-to-silicon.html) asks whether setting the lower bound to `midpoint + 1` advances the search for every nonempty window.

## Rebuild or edit

`npm run build` reads `~/github/rattle` by default. To use another checkout, set `RATTLE_REPO` to the directory containing both `antt/` and `rattle/`. The tutorial uses [Anthropic’s Rattle revision 3237c1496](https://github.com/anthropics/rattle/tree/3237c1496bb7566637d2bacf51c67d8c984d4e56). When a checkout is available, the build checks reference paths and compares each excerpt to the original source. Opening pages directly uses links to that checkout. When serving over HTTP or building without a checkout, those links use GitHub at the pinned revision.

For an optional local HTTP preview, `npm start` builds the site and runs Python 3's static server on [localhost](http://127.0.0.1:4173/). Stop it with Control-C.

- `content/*.json` holds the lessons by topic. Annotations use one-based line numbers. Backticks mark inline code. Keep each `try` exercise and its `answer` together.
- `tools/catalog.mjs` sets the reading order by slug, derives crate names and constructs Bazel files. Each slug belongs to one chapter.
- [`tools/edits.mjs`](tools/edits.mjs) maps each lesson to its main comparison and collects all 102 edits for the recording tools.
- `tools/views.mjs` and `tools/highlight.mjs` render the pages. `tools/scene.mjs` and `tools/icons.mjs` generate the pixel artwork.
- `tools/walkthroughs.mjs` renders the illustrated steps. Each `tools/walk-<topic>.mjs` uses the drawing helpers in `tools/walk-art.mjs` on a 320 × 112 grid. Keep the step captions and image descriptions in sync with the lesson.
- `assets/` contains styles, keyboard controls, local fonts and their licenses.
- `site/` is generated and ignored by Git. Rebuild it after source changes or a fresh clone.

## Running Rattle

The [source archive](https://rattlebyexample.com/rattle-examples.zip) contains 64 individual crates in one Bazel module. There are 46 binary examples with expected output and 18 libraries, including two test targets. Fourteen more lessons use excerpts from larger upstream projects. Each excerpt page gives the command for its original project.

The [setup guide](https://rattlebyexample.com/setup.html) starts with an exercise you can do in a browser. To compile Rattle programs locally, you need x86-64 Linux with AVX2.

### With the downloaded compiler

The [Rattle Foundation](https://github.com/rattle-foundation/rattle), a volunteer project that continues Rattle and is not connected to Anthropic, publishes a ready-made compiler. You need Python 3.11 or newer, `curl` and 4 GB of free disk. The release below is an early preview that nobody has audited. It is not for production use, so run it only on code you trust.

```sh
curl -fsSL https://rattle-foundation.github.io/install.sh | sh -s -- --version v0.1.0-preview.3
. ~/.rattle/env
```

Then, from the extracted `examples/` directory:

```sh
(cd hello-world && cargo-rattle prove && cargo-rattle run)
(cd named-clauses && cargo-rattle prove)
python3 check.py --cargo-rattle
```

`prove` checks the contracts. `build` and `run` check no proof. The last command proves the 64 standalone crates and compares the output of the 46 programs. The download does not run `#[test]` functions, and the excerpts and recorded edits expect the pinned Anthropic sources. For those, build from source.

### With a compiler built from source

Bootstrapping the compiler takes about four to six hours on 12 cores with 32 GiB of RAM. Follow the [compiler instructions](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/README.md) in a trusted, isolated environment. Place the extracted `examples/` next to the repository directory `rattle/`, or adjust the override in `examples/MODULE.bazel`.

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

To reproduce an edit, keep the pinned checkout at `../rattle` and run `python3 check-edits.py verified-inx` from `examples/`. Use `--list` to see the names or omit the names to run them all. The runner checks the original before each edit, works in temporary copies and saves raw output in `edit-runs/`. Compare it with the [recorded diagnostics](content/diagnostics/).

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

## License and credits

The original code, lessons and illustrations in Rattle by Example are licensed under the [Apache License 2.0](LICENSE). Third-party materials retain their own licenses, including the [fonts](assets/fonts/) under the SIL Open Font License 1.1.

The tutorial format takes inspiration from [Go by Example](https://gobyexample.com/). Portions of the examples adapt the Rattle repository, copyright 2026 Anthropic PBC. See [the adaptation notes](licenses/README.txt), [notice](licenses/Rattle-NOTICE.txt) and [Apache License 2.0](licenses/Rattle-Apache-2.0.txt).
