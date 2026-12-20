import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { cases } from '../content/checks/cases.mjs'
import { native } from '../content/checks/native.mjs'
import { lessons, projectFiles, revision } from './catalog.mjs'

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
  edit.fingerprint = createHash('sha256').update(JSON.stringify([revision, edit, sources])).digest('hex')
  return edit
}

// Keep the name of each recording stable. It also names the log file
// and is the argument to check-edits.py. A lesson can have extra edits.
// The first-match assertion compiles and only fails when executed.
const { 'binary-search': assertion, ...proofs } = cases
const demos = { ...proofs, ...native }
export const comparisons = {}
const primary = {}
for (const [key, demo] of Object.entries(demos)) {
  const { slug = key, working, broken, prepare } = demo
  assert(!comparisons[slug], 'Duplicate comparison for ' + slug)
  assert(working && broken && demo.claim && demo.question && demo.reason, 'Incomplete comparison for ' + slug)
  comparisons[slug] = { key, ...demo }
  primary[key] = recipe(slug, working, broken, prepare ? { ...setup[key], prepare } : setup[key])
}

export const exercises = {
  'binary-search': recipe('binary-search', assertion.working, assertion.broken, setup['binary-search']),
  'slice-end': recipe('slices', '&row[3..3]', '&row[4..5]'),
  'linear-types': recipe('linear-types', '    let seat = collect(pass);\n    println!("Seat {seat}");', ''),
  'linear-field': recipe('linear-types', '    let Pass(seat) = pass;\n    seat', '    pass.0'),
  'wrong-result': recipe('requires-and-ensures', 'next(254)', 'next(253)'),
  'halves-swapped': recipe('named-clauses', '(n / 2, n - n / 2)', '(n - n / 2, n / 2)'),
  'proof-hole': recipe('open-goals', 'known = omega', 'known = ?', { file: 'proofs/Lib.antt' }),
  'wrong-expectation': recipe('testing', 'assert_eq!(half(8), 4);', 'assert_eq!(half(8), 5);', { test: true }),
  'odd-input': recipe('testing', 'assert_eq!(half(8), 4);', 'assert_eq!(half(7), 4);', { test: true }),
  'even-two': recipe('ghost-fields', 'Even { n: 0 }', 'Even { n: 2 }'),
  'even-three': recipe('ghost-fields', 'Even { n: 0 }', 'Even { n: 3 }'),
  'increasing-measure': recipe('termination-measures', 'length now.items - now.index', 'now.index',
    { file: 'proofs/Invariants.antt' }),
  'wrong-base': recipe('recursive-proofs', 'if n == 0 { 0 }', 'if n == 0 { 1 }'),
  'ninth-bit': recipe('bit-shifts', 'flags & mask(3)', 'flags & mask(8)'),
  'inx-carry': recipe('verified-inx', 'cpu.n = next >= 128;', 'cpu.n = next >= 128;\n    if next == 0 { cpu.c = true; }'),
  'neg-encoding': recipe('verified-compiler',
    'Instr::Neg(r) => code.extend_from_slice(&[REX_W, 0xF7, mod_rm(3, number(r))]),',
    'Instr::Neg(r) => code.extend_from_slice(&[REX_W, 0xF7, mod_rm(2, number(r))]),',
    { file: 'src/assembler.rt' }),
}

export const manifest = { ...primary, ...exercises }
