import { readFileSync } from 'node:fs'

const load = (name) => JSON.parse(readFileSync(new URL('../content/' + name + '.json', import.meta.url)))
const intro = load('intro'),
  data = load('data'),
  proofs = load('proofs'),
  systems = load('systems')
function part(list, start, end) {
  const first = list.findIndex((entry) => entry.slug === start)
  const last = end ? list.findIndex((entry) => entry.slug === end) : list.length
  if (first < 0 || last <= first) throw new Error('Invalid chapter starting with ' + start)
  return list.slice(first, last)
}
export const chapters = [
  ['Why Rattle?', [...load('why'), ...load('trust')]],
  ['The basics', part(intro, 'hello-world', 'if-else')],
  ['Control flow & functions', part(intro, 'if-else', 'arrays')],
  ['Collections & strings', part(intro, 'arrays')],
  ['Ownership & types', part(data, 'ownership', 'option')],
  ['Errors & abstractions', part(data, 'option')],
  ['Contracts', part(proofs, 'requires-and-ensures', 'specifications')],
  ['Proofs & invariants', part(proofs, 'specifications')],
  ['I/O & concurrency', part(systems, 'command-line-arguments', 'async-blocks')],
  ['Async & low-level code', part(systems, 'async-blocks')],
  ['Verified systems', [...load('verified-data'), ...load('processor'), ...load('verified-code')]],
]
export const lessons = chapters.flatMap(([chapter, entries], group) =>
  entries.map((item) => Object.assign(item, { chapter, group })),
)
export const revision = '3237c1496bb7566637d2bacf51c67d8c984d4e56'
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
