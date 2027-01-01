import { readFileSync } from 'node:fs'

const load = (name) => JSON.parse(readFileSync(new URL('../content/' + name + '.json', import.meta.url)))
// Keep URLs stable even when the teaching sequence crosses source files.
const sources = ['intro', 'data', 'proofs', 'systems', 'verified-data', 'processor', 'verified-code', 'why', 'trust']
const remaining = new Map()
for (const lesson of sources.flatMap(load)) {
  if (remaining.has(lesson.slug)) throw Error('Duplicate lesson ' + lesson.slug)
  remaining.set(lesson.slug, lesson)
}
function take(...slugs) {
  return slugs.map(slug => {
    const lesson = remaining.get(slug)
    if (!remaining.delete(slug)) throw Error('Unknown or repeated lesson ' + slug)
    return lesson
  })
}

export const caseStudy = take('rust-dialect', 'rust-bug', 'missed-by-tests', 'weak-contract',
  'first-contract', 'first-failure', 'source-to-silicon')
for (const lesson of caseStudy) lesson.optional = true

export const chapters = [
  ['Start with a promise', take('named-clauses', 'requires-and-ensures', 'total-functions', 'testing', 'specifications')],
  ['The basics', take('hello-world', 'values', 'variables', 'constants', 'formatting')],
  ['Control flow & functions', take('if-else', 'functions', 'tuples', 'for-loops', 'while-loops', 'break-and-continue')],
  ['Numbers & collections', take('arithmetic', 'overflow', 'arrays', 'slices', 'vectors', 'strings', 'utf-8', 'iterators')],
  ['Ownership & types', take('ownership', 'shared-borrows', 'mutable-borrows', 'structs', 'linear-types',
    'drop-and-copy', 'methods', 'enums-and-match')],
  ['Values & errors', take('option', 'result', 'number-parsing', 'binary-search', 'hash-maps', 'boxes')],
  ['Working with contracts', take('reference-contracts', 'open-goals', 'local-proofs', 'branch-proof', 'ghost-fields')],
  ['Proofs & abstractions', take('generics', 'traits', 'named-impls', 'closures', 'loop-invariants',
    'termination-measures', 'recursive-proofs')],
  ['Files & concurrency', take('command-line-arguments', 'reading-files', 'environment-variables', 'buffered-input',
    'partial-writes', 'threads', 'mutexes', 'lock-levels')],
  ['Async & low-level code', take('async-blocks', 'cancellation', 'bit-shifts', 'simd', 'unsafe-blocks', 'assembly')],
  ['Verified systems', take('verified-inx', 'verified-stack', 'verified-sort', 'verified-allocator',
    'verified-assembly', 'verified-decompressor', 'verified-compiler')],
  ['Binary search in Rattle', caseStudy],
]
if (remaining.size) throw Error('Unlisted lessons: ' + [...remaining.keys()].join(', '))
export const lessons = chapters.flatMap(([chapter, entries], group) =>
  entries.map((item) => Object.assign(item, { chapter, group })),
)
export function neighbor(index, delta) {
  const other = lessons[index + delta]
  return other?.optional === lessons[index].optional ? other : undefined
}

export const revision = '3237c1496bb7566637d2bacf51c67d8c984d4e56'
// The downloadable compiler that the run instructions name. It comes from the Rattle Foundation,
// not from the pinned revision above. Change it only after running the lessons with the new release.
export const release = 'v0.1.0-preview.3'
export const upstream = 'https://github.com/anthropics/rattle'
export const examples = lessons.filter((l) => !l.excerpt)
for (const [i, l] of lessons.entries()) {
  l.number = String(i + 1).padStart(2, '0')
  if (l.excerpt) continue
  l.crate ??= l.slug.replaceAll('-', '_')
  l.library = l.files[0].path === 'src/lib.rt'
  l.target = `//${l.slug}:${l.crate}`
  l.command = `bazel ${l.library ? 'build' : 'run'} ${l.target}`
  if (l.test) l.command = `bazel test ${l.target}_test`
  if (l.slug === 'reading-files') l.command += ' -- "$PWD/note.txt"'
}

export function projectFiles(l) {
  const rule = l.library ? 'rattle_library' : 'rattle_binary'
  const files = {
    'BUILD.bazel': `load("@rattle//bazel:rules.bzl", "${rule}"${l.test ? ', "rattle_test"' : ''})

${rule}(
    name = "${l.crate}",
    deps = ["@rattle//library/std"],
)`,
    'proofs/Lib.antt': 'pub from Rattle.core.specs.Lemmas.Auto use auto as default_tactic',
    ...Object.fromEntries(l.files.map((f) => [f.path, f.code])),
  }
  if (l.test)
    files['BUILD.bazel'] += `

rattle_test(
    name = "${l.crate}_test",
    size = "small",
    crate = ":${l.crate}",
)`
  if (!l.library) files['expected.txt'] = l.stdout ?? l.outcome.text
  return files
}
