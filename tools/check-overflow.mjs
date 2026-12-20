// Run after the normal Linux build has verified the original first-failure crate.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { cases } from '../content/checks/cases.mjs'

const original = 'examples/first-failure'
const { working, broken } = cases['first-failure']
const source = readFileSync(join(original, 'src/lib.rt'), 'utf8')
const changed = source.replace(working.replaceAll('\n', '\n    '), broken)
assert.notEqual(changed, source, 'The edit must match the downloaded midpoint body')

const copy = mkdtempSync('examples/overflow-')
try {
  cpSync(original, copy, { recursive: true })
  writeFileSync(join(copy, 'src/lib.rt'), changed)
  const target = '//' + basename(copy) + ':first_failure'
  const run = spawnSync('bazel', ['build', '--sandbox_default_allow_network=false', target], {
    cwd: 'examples', encoding: 'utf8',
  })
  if (run.error) throw run.error
  const log = run.stdout + run.stderr
  process.stdout.write(log)
  assert.equal(run.status, 1, 'Expected a failed Bazel build for the edited midpoint')
  assert.match(log, /overflow_add-result/, 'Expected an addition proof failure')
} finally {
  rmSync(copy, { recursive: true, force: true })
}
