// Run separately from the static build. Never publish output from a parse error,
// a timeout, or a failing baseline as evidence for the intended counterexample.
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, realpathSync } from 'node:fs'
import { tmpdir, homedir } from 'node:os'
import { join } from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { revision } from './catalog.mjs'
import { fingerprint, model, project } from './models.mjs'
import { cases } from '../content/checks/cases.mjs'

const repo = realpathSync(process.env.RATTLE_REPO || join(homedir(), 'github/rattle'))
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim(), revision)
const checker = process.env.ANTT || join(repo, 'antt/target/debug/antt')
const cwd = mkdtempSync(join(tmpdir(), 'lesson-check-'))
const results = {}
try {
  mkdirSync(join(cwd, 'src'))
  writeFileSync(join(cwd, 'antt-project.json'), project(join(repo, 'antt')))
  for (const slug of Object.keys(cases)) {
    for (const version of ['working', 'broken']) {
      writeFileSync(join(cwd, 'src/Lib.antt'), model(slug, version) + '\n')
      const run = spawnSync(checker, ['check', '--no-cache', 'src'], { cwd, encoding: 'utf8' })
      if (run.error) throw run.error
      const log = run.stdout + run.stderr
      const diagnostic = log.match(/^src\/Lib\.antt:\d+:\d+: NoProofFound:.*(?:\n  .*)*/m)
      if (version === 'working' ? run.status !== 0 : run.status !== 1 || !diagnostic) {
        console.error(slug, version, log)
        process.exitCode = 1
      } else if (version === 'broken') {
        results[slug] = { fingerprint: fingerprint(slug), diagnostic: diagnostic[0] }
        console.log(slug)
      }
    }
  }
  if (!process.exitCode) writeFileSync(new URL('../content/checks/recordings.json', import.meta.url),
    JSON.stringify(results, null, 2) + '\n')
} finally {
  rmSync(cwd, { force: true, recursive: true })
}
