# Rattle by Example

[![Pages](https://github.com/drpaneas/rattlebyexample/actions/workflows/pages.yml/badge.svg)](https://github.com/drpaneas/rattlebyexample/actions/workflows/pages.yml)
[![Examples](https://github.com/drpaneas/rattlebyexample/actions/workflows/examples.yml/badge.svg)](https://github.com/drpaneas/rattlebyexample/actions/workflows/examples.yml)

An independent guide to [Rattle](https://github.com/anthropics/rattle), Anthropic’s Rust-like research language. Follow 65 illustrated examples from your first `println!` to proving what a function returns. You can read the code and try the exercises without installing a compiler.

**[Start with Hello World](https://rattlebyexample.com/hello-world.html)** · [Browse all 65 examples](https://rattlebyexample.com/#examples) · [Set up the compiler](https://rattlebyexample.com/setup.html)

[![Two tests check 0 and 8. The proof covers all 128 even bytes, including 2.](.github/testing.gif)](https://rattlebyexample.com/testing.html)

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

- **Change 8 to 7.** The build rejects `half(7)`. Every caller, including a test, must prove that the input is even.
- **Change 4 to 5.** The build succeeds. The test fails when it runs because `half(8)` returns `4`.

The lesson tests just two inputs, 0 and 8. The `ensures` clause says that doubling the result must recover the input for every even byte. Even without a test for `half(2)`, only `1` satisfies that promise.

</details>

[See all 128 even inputs light up](https://rattlebyexample.com/testing.html#step-3) or [try a byte counter at 255](https://rattlebyexample.com/requires-and-ensures.html).

## Build and read offline

Run `npm test` with Node 20 or newer, `zip` and `unzip` installed. Then open `site/index.html` in any browser. There are no npm dependencies. The annotated programs, search, illustrations, fonts and source archive work offline after a local build.

Press `/` to search lesson titles, topics, introductions and code. Use the left and right arrow keys on a lesson page to move between examples. Select a numbered annotation to highlight its line. Copy buttons preserve the original source, including AnTT symbols.

Each lesson ends with a **Try it** exercise. Predict what will happen, then expand **Check your answer** for the reasoning. You can do this offline without installing Rattle.

Each example has an illustrated walkthrough. Select **Next step** or focus the controls and use the arrow keys to step through it. Use the link button to share a particular step. Try [Binary search](https://rattlebyexample.com/binary-search.html) and follow the two 20 kg crates.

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

The [source archive](https://rattlebyexample.com/rattle-examples.zip) contains 57 individual crates in one Bazel module. There are 44 binary examples with expected output and 13 libraries, including a test target. Eight more lessons use excerpts from larger upstream projects. Each excerpt page gives the command for its original project.

Rattle needs x86-64 Linux with AVX2. Follow the [compiler instructions](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/README.md) in a trusted, isolated environment. Place the extracted `examples/` next to the repository directory `rattle/`, or adjust the override in `examples/MODULE.bazel`.

```sh
cd examples
bazel run //hello-world:hello_world
bazel build //requires-and-ensures:requires_and_ensures
bazel test //testing:testing_test
python3 check.py
```

The included checker builds the crates, runs the test target and compares stdout with the saved predictions. The research toolchain has known limitations. See the [threat model](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/docs/THREAT_MODEL.md).

## GitHub Actions

Both workflows run on standard Ubuntu 24.04 x86-64 runners on pull requests, pushes to `main` and manual dispatch.

- [Pages](.github/workflows/pages.yml) runs `npm test` with the pinned Rattle checkout. It checks the website, excerpts, source links and archive. Only a successful build on `main` can deploy `site/` to GitHub Pages at [rattlebyexample.com](https://rattlebyexample.com/).
- [Examples](.github/workflows/examples.yml) unpacks the archive and runs the native compiler and proof checks independently of publication. On a cache miss it builds the compiler from the pinned Anthropic sources with AnTT. This can take several hours. Only `main` saves the compiler cache, keyed by revision. Every run checks proofs afresh.

To repeat the full check from the tutorial root on a supported host, place a prepared Rattle checkout at `./rattle` and start with no extracted `examples/` directory.

```sh
RATTLE_REPO="$PWD/rattle" npm test
unzip -q site/rattle-examples.zip
python3 -u examples/check.py --include-upstream content/systems.json
```

## Contributing

See the [contribution guide](CONTRIBUTING.md) to edit a lesson, check a proof or submit a pull request. Please [report security issues privately](SECURITY.md).

## Credits

The tutorial format takes inspiration from [Go by Example](https://gobyexample.com/). Portions of the examples adapt the Rattle repository, copyright 2026 Anthropic PBC. See [the adaptation notes](licenses/README.txt), [notice](licenses/Rattle-NOTICE.txt) and [Apache License 2.0](licenses/Rattle-Apache-2.0.txt).
