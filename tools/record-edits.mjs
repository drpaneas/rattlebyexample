import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { lessons, projectFiles, revision } from './catalog.mjs'
import { manifest, verifyEdit } from './edits.mjs'

// Import only complete runs. Preserve the compiler's messages, including
// secondary errors and proof hints. Bazel's own progress output is incidental.
const [, , directory, ...selected] = process.argv
if (!directory) throw Error('Usage: node tools/record-edits.mjs EDIT_RUNS [EDIT ...]')
const destination = new URL('../content/diagnostics/', import.meta.url)
const records = new Map()
const suite = readFileSync(new URL('../content/rattle/suite.txt', import.meta.url), 'utf8')
const compiler = suite.match(/^Compiler SHA256 ([a-f0-9]{64})$/m)[1]
const repo = process.env.RATTLE_REPO || join(homedir(), 'github/rattle')

function testOutput(stdout) {
  const result = stdout.match(/^=+ Test output for .*:\n([\s\S]+?)\n=+$/m)
  assert(result, 'Missing Bazel test log')
  return result[1]
}

function commands(runs, includeOutput = true) {
  return runs.map(({ command, status, stdout, stderr }) => {
    const lines = ['$ ' + command.join(' '), 'Status ' + status]
    if (includeOutput && status === 0 && command[0] !== 'bazel') lines.push((stdout + stderr).trimEnd())
    if (status === 0 && command[1] === 'test') lines.push(testOutput(stdout))
    return lines.join('\n').trimEnd()
  }).join('\n')
}

function outcome({ status, stderr, stdout }, key, edit) {
  if (edit.run) {
    if (key === 'binary-search' || edit.panic) {
      assert.equal(status, -4, key)
      assert.match(stderr, /qemu: uncaught target signal 4/)
      return ['Runtime output', (stdout + stderr).trimEnd()]
    }
    assert.equal(status, 0, key)
    assert.equal(stderr, '', key)
    assert(stdout.trim(), key + ' produced no program output')
    return ['Program output', stdout.trimEnd()]
  }
  if (key === 'wrong-expectation') {
    assert.equal(status, 3)
    const failure = testOutput(stdout)
    assert.match(failure, /^FAILED +testing::halves_eight: panicked$/m)
    return ['Test excerpt', failure]
  }
  assert.equal(status, 1, key)
  const report = stderr.match(/^error: [\s\S]*?^found \d+ errors?$/m)
  assert(report, key + ' did not report a Rattle error')
  return ['Compiler output', report[0]]
}

for (const key of selected.length ? selected : Object.keys(manifest)) {
  const edit = manifest[key]
  assert(edit, key)
  const run = JSON.parse(readFileSync(join(directory, key + '.json')))
  assert.equal(run.fingerprint, edit.fingerprint, key + ' has changed')
  assert.equal(run.compiler, compiler, key + ' used a different compiler')
  assert.match(run.package, /^probe-[a-z0-9_]+$/)
  const target = edit.target + (edit.test ? '_test' : '')
  const scratch = (target.startsWith('@') ? target.slice(0, target.indexOf(':')) + '/' : '//')
    + run.package + target.slice(target.indexOf(':'))
  assert.equal(run.baseline[0].command.at(-1), target)
  assert.equal(run.probe[0].command.at(-1), scratch)
  if (edit.prepare || target === '@rattle//examples/exprc:exprc')
    assert.equal(run.prepared[0].command.at(-1), scratch)
  else assert.equal(run.source, run.control)
  assert.notEqual(run.edited, run.control)
  assert(run.patch.startsWith('--- ' + edit.file + '\n+++ ' + edit.file + '\n'))
  const lesson = lessons.find(l => l.slug === edit.slug)
  const source = lesson.excerpt
    ? readFileSync(join(repo, 'rattle', lesson.target.slice(2).split(':')[0], edit.file), 'utf8')
    : projectFiles(lesson)[edit.file] + '\n'
  verifyEdit(edit, run, source)
  for (const stage of [run.baseline, run.prepared, run.probe].filter(Boolean)) {
    assert.equal(stage.length, edit.run ? 2 : 1)
    assert.equal(stage[0].command[1], edit.test ? 'test' : 'build')
    if (edit.run) {
      const binary = stage[0].command.at(-1).slice(2).replace(':', '/')
      assert.deepEqual(stage[1].command, ['bazel-bin/' + binary])
    }
    for (const step of stage === run.probe ? stage.slice(0, -1) : stage)
      assert.equal(step.status, 0, 'Failed control or build for ' + key)
  }
  const [kind, output] = outcome(run.probe.at(-1), key, edit)
  const parts = [
    'Rattle by Example / ' + key,
    'Revision ' + revision,
    'Compiler SHA-256 ' + compiler,
    'Example and edit SHA-256 ' + run.fingerprint,
    'Ubuntu ARM64, x86-64 programs under QEMU. Bazel progress omitted.',
    'Reproduce from examples/ with python3 check-edits.py ' + key,
    '', 'Original file SHA-256 ' + run.source, commands(run.baseline),
  ]
  if (run.prepared) {
    if (edit.prepare) parts.push('', 'Replace in ' + edit.file, edit.prepare[0], 'With', edit.prepare[1])
    else parts.push('', 'The temporary package uses the original with_x86 target.')
    parts.push('', 'Control file SHA-256 ' + run.control, commands(run.prepared))
  }
  parts.push('', run.patch.trimEnd(), '', 'Edited file SHA-256 ' + run.edited,
    commands(run.probe, false), '', kind, output, '')
  const text = parts.join('\n')
  assert.doesNotMatch(text, /\/(?:home|Users|private|var|tmp)\/|_bazel_|\x1b/, key)
  records.set(key, text)
}

mkdirSync(destination, { recursive: true })
for (const [key, text] of records) writeFileSync(new URL(key + '.txt', destination), text)
console.log('Recorded', records.size, 'edits')
