import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, cpSync, rmSync, existsSync } from 'node:fs'
import { tmpdir, homedir } from 'node:os'
import { resolve, relative, join, dirname } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { examples, lessons, projectFiles, revision, upstream } from './catalog.mjs'
import { landscape, logo, valley } from './scene.mjs'
import { home, setup, lesson } from './views.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const output = join(root, 'site')
const repo = resolve(process.env.RATTLE_REPO || join(homedir(), 'github/rattle'))
const local = existsSync(join(repo, 'rattle/docs/GUIDE.md'))
const write = (file, text) => {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text + '\n')
}

assert.equal(new Set(lessons.map((l) => l.slug)).size, lessons.length)
for (const l of lessons) {
  assert.match(l.slug, /^[a-z][a-z0-9-]*$/)
  if (!l.excerpt) assert.match(l.crate, /^[a-z][a-z0-9_]*$/)
  assert(l.refs.length && l.files.length && l.intro && l.outcome.text && l.try && l.answer, l.slug)
  for (const f of l.files) {
    assert.match(f.path, /^(src\/(lib|main)\.rt|(proofs|specs)\/(Invariants|Lib)\.antt)$/)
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
function archive() {
  const temp = mkdtempSync(join(tmpdir(), 'rattle-by-example-'))
  try {
    const dir = join(temp, 'examples')
    cpSync(join(root, 'licenses'), join(dir, 'licenses'), { recursive: true })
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
      index.push(l.number + '  ' + l.title + '\n    ' + l.command)
    }
    write(
      join(dir, 'README.txt'),
      `Rattle by Example

Unzip beside a checkout of Anthropic's Rattle at this revision.
${upstream}/tree/${revision}

The compiler must already be built on x86-64 Linux. Adjust MODULE.bazel if
the checkout is elsewhere. Run the commands below from this directory.
Each binary has an expected.txt. Libraries have proofs and no executable.
Upstream excerpts stay in their original projects. For the latest checks,
see https://github.com/drpaneas/rattlebyexample/actions/workflows/examples.yml

To check all crates on a supported host, run python3 check.py. Use a
trusted, isolated environment for the research compiler and programs.

Sources include adaptations of Rattle © 2026 Anthropic PBC.
See licenses/README.txt and the notices and license in that directory.

${index.join('\n\n')}`,
    )
    cpSync(join(root, 'tools/check.py'), join(dir, 'check.py'))
    execFileSync('zip', ['-qrX', 'crates.zip', 'examples'], { cwd: temp })
    cpSync(join(temp, 'crates.zip'), join(output, 'rattle-examples.zip'))
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

cpSync(join(root, 'assets'), join(output, 'assets'), { recursive: true })
cpSync(join(root, 'licenses'), join(output, 'licenses'), { recursive: true })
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
