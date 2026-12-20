import { createHash } from 'node:crypto'
import { cases } from '../content/checks/cases.mjs'
import { revision } from './catalog.mjs'

export function project(antt) {
  return JSON.stringify({
    name: 'lesson',
    mounts: { std: antt + '/lib', native: antt + '/lib/native' },
    'native-extensions': ['nat'],
  }, null, 2)
}

const vocabulary = {
  'Prim.Native.Nat': ['min', 'ℕ', '%', '*', '+', '-', '/', '<', '≤'],
  'native.Bool': ['eqb', 'leb', 'ltb'],
  'std.Bool': ['Bool', 'cond', 'false', 'true'],
  'std.Path': ['≡'],
}

export function model(slug, version) {
  const { goal, args, terms } = cases[slug]
  const proposition = goal.replace('@', terms[version === 'working' ? 0 : 1])
  const tokens = new Set(proposition.split(/[\s()]+/))
  const imports = []
  for (const [module, words] of Object.entries(vocabulary)) {
    const names = words.filter((w) => tokens.has(w)).map((w) => /^\p{L}/u.test(w) ? w : `◌${w}◌`)
    if (names.length) imports.push(`from ${module} use ${names.join(', ')}`)
  }
  return `${imports.join('\n')}\n\npub claim : ${proposition}\nclaim${args ? ' ' + args : ''} = grind`
}

// A saved diagnostic must travel with the exact exercise and checker revision.
export function fingerprint(slug) {
  const { working, broken } = cases[slug]
  return createHash('sha256')
    .update(JSON.stringify([revision, working, broken, model(slug, 'working'), model(slug, 'broken')]))
    .digest('hex')
}
