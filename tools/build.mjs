import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, cpSync, rmSync, existsSync } from 'node:fs'
import { tmpdir, homedir } from 'node:os'
import { resolve, relative, join, dirname } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { examples, lessons, projectFiles, release, revision, upstream } from './catalog.mjs'
import { landscape, logo, valley } from './scene.mjs'
import { home, setup, lesson } from './views.mjs'
import { cases } from '../content/checks/cases.mjs'
import { model, project } from './models.mjs'
import { comparisons, manifest } from './edits.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const output = join(root, 'site')
const repo = resolve(process.env.RATTLE_REPO || join(homedir(), 'github/rattle'))
const local = existsSync(join(repo, 'rattle/docs/GUIDE.md'))
const write = (file, text) => {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text === '' ? '' : text + '\n')
}

assert.equal(new Set(lessons.map((l) => l.slug)).size, lessons.length)
for (const l of lessons) {
  assert.match(l.slug, /^[a-z][a-z0-9-]*$/)
  if (!l.excerpt) assert.match(l.crate, /^[a-z][a-z0-9_]*$/)
  else assert.match(l.target, /^\/\/[a-z0-9_/]+:[a-z0-9_]+$/)
  assert(l.refs.length && l.files.length && l.intro && l.outcome.text && l.try && l.answer, l.slug)
  for (const f of l.files) {
    assert.match(f.path, /^(src\/(lib|main)\.rt|(proofs|specs)\/[A-Za-z0-9_]+\.antt)$/)
    const lines = f.code.split('\n')
    let previous = 0
    for (const n of f.notes) {
      assert(
        n.text && n.line > previous && lines[n.line - 1]?.trim(),
        l.slug + ' ' + f.path + ':' + n.line,
      )
      previous = n.line
    }
    if (local && l.excerpt) {
      const file = join(repo, 'rattle', l.target.slice(2).split(':')[0], f.path)
      assert(readFileSync(file, 'utf8').includes(f.code), 'Stale excerpt in ' + file)
    }
  }
  if (local) for (const ref of l.refs) assert(existsSync(join(repo, ref)), ref)
}

// Only the zip contains editable projects. Rebuilding the site never writes
// to the Rattle checkout or to the reader's extracted example directory.
function archive(sourcesOnly = false) {
  const temp = mkdtempSync(join(tmpdir(), 'rattle-by-example-'))
  try {
    const dir = join(temp, 'examples')
    cpSync(join(root, 'licenses'), join(dir, 'licenses'), { recursive: true })
    cpSync(join(root, 'LICENSE'), join(dir, 'LICENSE'))
    cpSync(join(root, 'content/rattle'), join(dir, 'rattle-results'), { recursive: true })
    cpSync(join(root, 'tools/compare-rattle.py'), join(dir, 'compare-rattle.py'))
    cpSync(join(root, 'tools/check-edits.py'), join(dir, 'check-edits.py'))
    write(join(dir, 'edits.json'), JSON.stringify(manifest, null, 2))
    if (!sourcesOnly) cpSync(join(root, 'content/diagnostics'), join(dir, 'diagnostics'), { recursive: true })
    write(
      join(dir, 'MODULE.bazel'),
      `bazel_dep(name = "rattle")
local_path_override(
    module_name = "rattle",
    path = "../rattle/rattle",
)`,
    )
    write(join(dir, '.bazelversion'), '9.3.1')
    write(join(dir, 'note.txt'), 'hello')
    const index = []
    for (const l of examples) {
      for (const [name, text] of Object.entries(projectFiles(l))) write(join(dir, l.slug, name), text)
      // For the downloaded compiler, which reads this in place of BUILD.bazel. It is not part of
      // projectFiles, so the fingerprints of the recorded edits stay as they are.
      write(join(dir, l.slug, 'Rattle.json'), JSON.stringify({
        name: l.crate,
        version: '0.1.0',
        crates: { [l.crate]: { path: '.', deps: ['std'] } },
      }, null, 2))
      index.push(l.number + '  ' + l.title + '\n    ' + l.command)
    }
    for (const slug of Object.keys(cases)) {
      for (const version of ['working', 'broken']) {
        const demo = join(dir, 'proof-demos', slug, version)
        write(join(demo, 'antt-project.json'), project('../../../../rattle/antt'))
        write(join(demo, 'src/Lib.antt'), model(slug, version))
      }
    }
    write(
      join(dir, 'README.txt'),
      `Rattle by Example

Start with Seven coins and a promise in named-clauses/src/lib.rt.
The two promises allow both (3, 4) and (2, 5). Which rule is missing?
Read the lesson at https://rattlebyexample.com/named-clauses.html
The main path ends with the verified expression compiler. The optional
binary search case study starts with rust-dialect.

The quickest way to run a crate is the downloaded compiler from the Rattle
Foundation, ${release}, a volunteer continuation of Rattle that is not
connected to Anthropic. It is an early preview, not for production use.
Use a trusted, isolated x86-64 Linux environment with AVX2. To install
it, see https://rattlebyexample.com/setup.html and then try

cd hello-world
cargo-rattle prove
cargo-rattle run

To prove all the crates and compare the program output, run
python3 check.py --cargo-rattle from examples/.

The download does not run tests. For the tests, the excerpts and the
recorded edits, build the compiler from source. Unzip beside a checkout
of Anthropic's Rattle at this revision.
${upstream}/tree/${revision}

This research preview has known limitations. For compiler setup, see
https://rattlebyexample.com/setup.html#build

Adjust MODULE.bazel if the checkout is elsewhere. After building the
compiler, try these commands from the extracted examples directory.

bazel run //hello-world:hello_world
bazel build //named-clauses:named_clauses
python3 check-edits.py named-clauses

The edit adds a promise that the shares differ by at most one, then
tries giving all the coins to one child. Look for the failed promise.
Each binary has an expected.txt. Libraries have proofs and no executable.
Upstream excerpts stay in their original projects. For the latest checks,
see https://github.com/drpaneas/rattlebyexample/actions/workflows/examples.yml

To check all the crates in this archive with Bazel, run python3 check.py.

The proof-demos folder contains standalone AnTT models. Each isolates one
claim from the lesson. The broken versions are deliberately false. With
the pinned antt checker on PATH, try these from the examples directory.

(cd proof-demos/named-clauses/working && antt check --no-cache src)
(cd proof-demos/named-clauses/broken && antt check --no-cache src)

The second check should fail. With two coins the split (0, 2) is unfair.
These models are separate from the full Rattle crates checked by Bazel.

Every lesson has a recorded edit. The log shows the original check, the
patch and the outcome. A successful build may still print an unexpected
answer or panic. Compare the program output for price-padding, for example.
Run python3 check-edits.py --list to find all comparisons and exercises.
Use the lesson slug for its main edit except for these lessons.
${Object.entries(comparisons).filter(([slug, demo]) => demo.key !== slug)
  .map(([slug, demo]) => '  ' + slug + ' -> ' + demo.key).join('\n')}

For example, python3 check-edits.py verified-inx checks the original and
changes one comparison in a temporary crate. Run without names to check
every edit. Place the pinned checkout at ../rattle and run on Linux as
above. Upstream targets need temporary subpackages in that checkout.
The script writes raw logs under edit-runs/ and skips edits if the control
fails. Edited builds and some runs are expected to fail. Compare with
the recorded logs in diagnostics/ in the published archive.

The original examples are licensed under the Apache License 2.0 (see LICENSE).
Sources include adaptations of Rattle © 2026 Anthropic PBC.
See licenses/README.txt and the notices and license in that directory.

The rattle-results/ folder contains the six midpoint logs and a suite run.
Run python3 compare-rattle.py from examples/ to repeat all eight edits
in temporary copies. Some edits deliberately fail to build or panic.

${index.join('\n\n')}`,
    )
    cpSync(join(root, 'tools/check.py'), join(dir, 'check.py'))
    execFileSync('zip', ['-qrX', 'crates.zip', 'examples'], { cwd: temp })
    cpSync(join(temp, 'crates.zip'), join(output, sourcesOnly ? 'sources.zip' : 'rattle-examples.zip'))
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

// A contributor can rebuild the inputs before recording a changed example.
if (process.argv.includes('--sources-only')) {
  mkdirSync(output, { recursive: true })
  archive(true)
  process.exit(0)
}

// Clear the retired comparison downloads on incremental site builds too.
rmSync(join(output, 'rust'), { recursive: true, force: true })
cpSync(join(root, 'assets'), join(output, 'assets'), { recursive: true })
cpSync(join(root, 'content/diagnostics'), join(output, 'diagnostics'), { recursive: true })
cpSync(join(root, 'content/rattle'), join(output, 'rattle-results'), { recursive: true })
cpSync(join(root, 'licenses'), join(output, 'licenses'), { recursive: true })
cpSync(join(root, 'LICENSE'), join(output, 'LICENSE.txt'))
write(join(output, 'assets/scene.svg'), landscape())
write(join(output, 'assets/night.svg'), landscape(true))
write(join(output, 'assets/logo.svg'), logo())
write(join(output, 'assets/valley.svg'), valley())
write(join(output, 'assets/valley-night.svg'), valley(true))
// Keep machine-specific paths out of shared pages. A file:// build can link
// straight to the matching checkout. HTTP always uses the pinned remote.
const prefix = local && !process.env.GITHUB_ACTIONS
  ? relative(output, repo).split('/').map(encodeURIComponent).join('/') + '/'
  : ''
function page(slug, html) {
  if (prefix) html = html.replace('<body ', `<body data-checkout="${prefix}" `)
  write(join(output, slug + '.html'), html)
}
page('index', home())
page('setup', setup())
lessons.forEach((l, i) => page(l.slug, lesson(l, i)))
archive()
console.log(
  `Wrote ${lessons.length} lessons and ${examples.length} sample crates. Open ${output}/index.html`,
)
if (!local) console.warn('Local checkout unavailable. Source links point to GitHub.')
