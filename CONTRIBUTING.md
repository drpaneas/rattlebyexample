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
python3 -u examples/check.py --include-upstream content/systems.json
```

This builds the downloadable crates, checks proofs, runs tests, compares program output, and checks upstream examples in their original projects. A successful website build alone says nothing about proof acceptance.

## Submit a pull request

Open a pull request against `main`. Explain what a reader will learn or which problem you fixed. Link the affected lessons or issue and list the checks you ran, including any you could not run. Keep unrelated changes separate. A maintainer reviews workflow runs from outside contributors before they start. Resolve open review threads and keep your branch up to date with `main`. GitHub requires both the Pages `build` and Examples `check` jobs to pass before merging.
