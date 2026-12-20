import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { cases } from '../content/checks/cases.mjs'
import { changes } from '../content/checks/changes.mjs'
import { native } from '../content/checks/native.mjs'
import { lessons, projectFiles, revision } from './catalog.mjs'

const sha = text => createHash('sha256').update(text).digest('hex')

// Match check-edits.py, including the indentation of multiline snippets.
function replaceOnce(source, before, after) {
  const indents = before.includes('\n') ? ['', '    ', '        ', '            '] : ['']
  const matches = indents.map(indent => [before, after].map(s => s.replaceAll('\n', '\n' + indent)))
    .filter(([old]) => source.includes(old))
  assert.equal(matches.length, 1, 'Expected one match for ' + before)
  const [old, replacement] = matches[0]
  assert.equal(source.indexOf(old), source.lastIndexOf(old), 'Ambiguous edit for ' + before)
  return source.replace(old, () => replacement)
}

// Check the actual patch against the same source and edit shown to the reader.
// Run on import and again on the recordings shipped inside the download.
export function verifyEdit(edit, run, source) {
  assert.equal(sha(source), run.source, 'Different original for ' + edit.slug)
  const control = edit.prepare ? replaceOnce(source, ...edit.prepare) : source
  assert.equal(sha(control), run.control)
  const lines = control.split('\n')
  const hunks = run.patch.trimEnd().split(/^@@ -/m).slice(1)
  assert(hunks.length)
  for (const hunk of hunks.reverse()) {
    const [range, ...changes] = hunk.split('\n')
    const index = parseInt(range, 10) - 1
    const old = changes.filter(l => l && !l.startsWith('+')).map(l => l.slice(1))
    const updated = changes.filter(l => l && !l.startsWith('-')).map(l => l.slice(1))
    assert.deepEqual(lines.splice(index, old.length, ...updated), old)
  }
  const edited = replaceOnce(control, edit.before, edit.after)
  assert.equal(lines.join('\n'), edited, 'Patch differs from displayed edit for ' + edit.slug)
  assert.equal(sha(edited), run.edited, 'Different edited file for ' + edit.slug)
}

// A few lessons compare a prediction or ask for an extra clause. Give the
// control and the edit exactly the same setup before comparing the two.
const setup = {
  'binary-search': {
    prepare: ['    println!("{:?}", weights.binary_search(&20));',
      '    assert_eq!(weights.binary_search(&20), Ok(5));\n    println!("{:?}", weights.binary_search(&20));'],
    run: true,
  },
  'named-clauses': {
    prepare: ['    ensures ordered { result.0 ≤ result.1 }',
      '    ensures ordered { result.0 ≤ result.1 }\n    ensures balanced { result.1 ≤ result.0 + 1 }'],
  },
  'missed-by-tests': { test: true },
  'verified-assembly': { file: 'specs/AddScaled.antt' },
}

function recipe(slug, before, after, options = {}) {
  const lesson = lessons.find((l) => l.slug === slug)
  const target = (lesson.excerpt ? '@rattle' : '') + lesson.target
  const edit = { slug, target, file: lesson.files[0].path, before, after, ...options }
  const sources = lesson.excerpt ? lesson.files.map(f => [f.path, f.code]) : projectFiles(lesson)
  edit.fingerprint = sha(JSON.stringify([revision, edit, sources]))
  return edit
}

// Keys are stable recording names. A new lead edit can move a previous
// demonstration into the follow-up exercises without changing its log.
export const demos = { ...cases, ...native, ...changes }
const preferred = new Set(Object.values(changes).map(demo => demo.slug))
export const comparisons = {}
const primary = {}
export const exercises = {}
for (const [key, demo] of Object.entries(demos)) {
  const { slug = key, working, broken, prepare, file, run, panic } = demo
  const options = { ...setup[key] }
  if (prepare) options.prepare = prepare
  if (file) options.file = file
  if (run) options.run = true
  if (panic) options.panic = true
  const edit = recipe(slug, working, broken, options)
  if (key === 'binary-search' || (preferred.has(slug) && !changes[key])) {
    exercises[key] = edit
    continue
  }
  assert(!comparisons[slug], 'Duplicate comparison for ' + slug)
  assert(working && broken && demo.claim && demo.question && demo.reason, 'Incomplete comparison for ' + slug)
  comparisons[slug] = { key, ...demo }
  primary[key] = edit
}

Object.assign(exercises, {
  'slice-end': recipe('slices', '&row[3..3]', '&row[4..5]'),
  'linear-types': recipe('linear-types', '    let seat = collect(pass);\n    println!("Seat {seat}");', ''),
  'wrong-result': recipe('requires-and-ensures', 'next(254)', 'next(253)'),
  'halves-swapped': recipe('named-clauses', '(n / 2, n - n / 2)', '(n - n / 2, n / 2)'),
  'proof-hole': recipe('open-goals', 'known = omega', 'known = ?', { file: 'proofs/Lib.antt' }),
  'wrong-expectation': recipe('testing', 'assert_eq!(half(8), 4);', 'assert_eq!(half(8), 5);', { test: true }),
  'odd-input': recipe('testing', 'assert_eq!(half(8), 4);', 'assert_eq!(half(7), 4);', { test: true }),
  'even-three': recipe('ghost-fields', 'Even { n: 0 }', 'Even { n: 3 }'),
  'wrong-base': recipe('recursive-proofs', 'if n == 0 { 0 }', 'if n == 0 { 1 }'),
  'ninth-bit': recipe('bit-shifts', 'flags & mask(3)', 'flags & mask(8)'),
  'inx-carry': recipe('verified-inx', 'cpu.n = next >= 128;', 'cpu.n = next >= 128;\n    if next == 0 { cpu.c = true; }'),
  'neg-encoding': recipe('verified-compiler',
    'Instr::Neg(r) => code.extend_from_slice(&[REX_W, 0xF7, mod_rm(3, number(r))]),',
    'Instr::Neg(r) => code.extend_from_slice(&[REX_W, 0xF7, mod_rm(2, number(r))]),',
    { file: 'src/assembler.rt' }),
})

export const manifest = { ...primary, ...exercises }
