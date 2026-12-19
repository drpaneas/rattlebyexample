// Regenerate offline Rust results from both optimized builds of the downloadable example.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const folder = new URL('../content/rust/', import.meta.url)
const source = readFileSync(new URL('midpoint.rs', folder))
const cwd = mkdtempSync(join(tmpdir(), 'rattle-rust-'))
const run = (command, args = []) => execFileSync(command, args, { cwd, encoding: 'utf8' })

function parse(output) {
  const [summary, ...blocks] = output.trimEnd().split('\n\n')
  assert.equal(summary, 'Both small assertions passed.')
  assert(blocks.length > 0)
  const rows = {}
  for (const block of blocks) {
    const [name] = block.split(' ')
    const row = Object.fromEntries([...block.matchAll(/(\w+)=(\d+|true|false|panic)\b/g)]
      .map(([, key, value]) => [key, value === 'panic' ? value : JSON.parse(value)]))
    if (row.ordinary === 'panic') assert.match(block, /attempt to add with overflow/)
    assert(!Object.hasOwn(rows, name))
    rows[name] = row
  }
  return rows
}

try {
  writeFileSync(join(cwd, 'midpoint.rs'), source)
  const version = run('rustc', ['-vV'])
  const rustc = version.split('\n')[0]
  const host = version.match(/^host: (.+)$/m)[1]
  const sourceSha256 = createHash('sha256').update(source).digest('hex')
  const commands = {}
  const runs = {}
  let log = version
  for (const [mode, checks] of [['checked', 'yes'], ['unchecked', 'no']]) {
    const args = ['--edition=2021', '-O', '-C', 'overflow-checks=' + checks, 'midpoint.rs', '-o', mode]
    commands[mode] = 'rustc ' + args.join(' ') + ' && ./' + mode
    run('rustc', args)
    const output = run(join(cwd, mode))
    log += '\n' + commands[mode] + '\n' + output
    runs[mode] = parse(output)
  }

  assert.deepEqual(Object.keys(runs.checked), Object.keys(runs.unchecked))
  const cases = {}
  for (const [name, row] of Object.entries(runs.checked)) {
    const { ordinary: checked, ...rest } = row
    const { ordinary: unchecked, ...other } = runs.unchecked[name]
    assert.deepEqual(rest, other, name)
    const { low, high, expected, gap, library, separate, weak, weakPasses,
      keep: stuck = null, next = null, progressesWithoutIncrement = null, progresses = null } = rest
    // Reject a truncated run or an unexpected panic before publishing either artifact.
    const sum = low + high
    assert.equal(expected, Math.floor(sum / 2), name)
    assert.equal(checked, sum >= 2 ** 32 ? 'panic' : expected, name)
    assert.equal(unchecked, Math.floor((sum % 2 ** 32) / 2), name)
    assert.equal(gap, expected, name)
    assert.equal(library, expected, name)
    assert.equal(separate, Math.floor(low / 2) + Math.floor(high / 2), name)
    assert.equal(weak, low, name)
    assert.equal(weakPasses, true, name)
    assert.equal(stuck, low < high ? expected : null, name)
    assert.equal(next, low < high ? expected + 1 : null, name)
    assert.equal(progressesWithoutIncrement, low < high ? expected > low : null, name)
    assert.equal(progresses, low < high ? true : null, name)
    cases[name] = { low, high, expected, checked, unchecked, gap, library, separate, weak,
      weakPasses, stuck, next, progressesWithoutIncrement, progresses }
  }
  const results = { rustc, host, sourceSha256, commands, cases }
  writeFileSync(new URL('results.json', folder), JSON.stringify(results, null, 2) + '\n')
  writeFileSync(new URL('midpoint-results.txt', folder), log)
  console.log(`Recorded ${Object.keys(cases).length} cases in both Rust builds. ${rustc} on ${host}.`)
} finally {
  rmSync(cwd, { force: true, recursive: true })
}
