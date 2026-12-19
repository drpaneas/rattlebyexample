import { createHash } from 'node:crypto'
import { cases } from '../content/checks/cases.mjs'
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

export const edits = Object.fromEntries(Object.entries(cases).map(([slug, demo]) =>
  [slug, recipe(slug, demo.working, demo.broken, setup[slug])]))

// Additional failures in the exercises and annotations. The name is also
// the argument readers pass to check-edits.py to reproduce just that edit.
export const exercises = {
  'hello-world': recipe('hello-world', '#[unconfined]\nfn main()', 'fn main()'),
  variables: recipe('variables', 'let mut score = start;', 'let score = start;'),
  values: recipe('values', 'samples: u8 = 8', 'samples: u8 = 256'),
  constants: recipe('constants', 'MINUTES_PER_HOUR: u32 = 60', 'MINUTES_PER_HOUR: u32 = 0'),
  overflow: recipe('overflow', 'last.wrapping_add(1)', 'last + 1'),
  'while-loops': recipe('while-loops', 'remaining -= 1;', 'remaining -= 2;'),
  'rust-dialect': recipe('rust-dialect',
    '#![dialect(Rust)]\n\nfn low_byte(value: u16) -> u8 {\n    value as u8\n}\n\nfn main()',
    'fn low_byte(value: u16) -> u8 {\n    value as u8\n}\n\n#[unconfined]\nfn main()'),
  arrays: recipe('arrays', 'samples[1] = 7;', 'samples[3] = 7;'),
  'slice-end': recipe('slices', '&row[3..3]', '&row[4..5]'),
  'utf-8': recipe('utf-8', '&word[3..5]', '&word[3..4]', {
    prepare: ['    let word = "café!";', '    let word = "café!";\n    println!("{}", &word[3..5]);'],
  }),
  ownership: recipe('ownership', 'let issued = stamp(draft);', 'let issued = stamp(draft);\n    println!("{draft}");'),
  'mutable-borrows': recipe('mutable-borrows', 'let before = reroute(&mut platform, 7);',
    'let reader = &platform;\n    let before = reroute(&mut platform, 7);\n    println!("{}", *reader);'),
  structs: recipe('structs', '    platform: u8,', '    platform: u8,\n    delayed: bool,'),
  methods: recipe('methods', 'let mut train = Train::new();', 'let train = Train::new();'),
  'linear-types': recipe('linear-types', '    let seat = collect(pass);\n    println!("Seat {seat}");', ''),
  'linear-field': recipe('linear-types', '    let Pass(seat) = pass;\n    seat', '    pass.0'),
  'linear-reuse': recipe('linear-types', 'let seat = collect(pass);',
    'let seat = collect(pass);\n    let again = collect(pass);'),
  'drop-and-copy': recipe('drop-and-copy', '#[derive(Clone, Copy)]', '#[derive(Drop)]'),
  'enums-and-match': recipe('enums-and-match', '    Cancelled,', '    Cancelled,\n    Delayed,'),
  option: recipe('option', 'capacity.checked_sub(booked)', 'Some(capacity - booked)'),
  generics: recipe('generics', 'fn choose<T: Drop>', 'fn choose<T>'),
  traits: recipe('traits', 'ticket.price()', 'ticket.0'),
  boxes: recipe('boxes', '    *booking = 9;\n    let confirmed = booking;',
    '    let confirmed = booking;\n    *booking = 9;'),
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
  'partial-writes': recipe('partial-writes', 'bytes.split_at(written).1', 'bytes.split_at(written).0'),
  'lock-levels': recipe('lock-levels', 'let mut guard = locked.lock();',
    'let mut guard = locked.lock();\n        let second = locked.lock();\n        second.unlock();'),
  cancellation: recipe('cancellation',
    '    let mut copy = *next;\n    let first = take_ticket(&mut copy).await;\n    let second = take_ticket(&mut copy).await;\n\n    *next = copy;',
    '    let first = take_ticket(next).await;\n    let second = take_ticket(next).await;'),
  'ninth-bit': recipe('bit-shifts', 'flags & mask(3)', 'flags & mask(8)'),
  simd: recipe('simd', '255u8.wrapping_add(2)', '255u8 + 2', {
    prepare: ['    let wrapped = pixels + offset;',
      '    let wrapped = pixels + offset;\n    println!("{}", 255u8.wrapping_add(2));'],
  }),
  'inx-carry': recipe('verified-inx', 'cpu.n = next >= 128;', 'cpu.n = next >= 128;\n    if next == 0 { cpu.c = true; }'),
  'neg-encoding': recipe('verified-compiler',
    'Instr::Neg(r) => code.extend_from_slice(&[REX_W, 0xF7, mod_rm(3, number(r))]),',
    'Instr::Neg(r) => code.extend_from_slice(&[REX_W, 0xF7, mod_rm(2, number(r))]),',
    { file: 'src/assembler.rt' }),
}

export const manifest = { ...edits, ...exercises }
