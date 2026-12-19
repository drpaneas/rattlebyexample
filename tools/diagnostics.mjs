import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { exercises, manifest } from './edits.mjs'
import { revision } from './catalog.mjs'
import { escape, prose } from './highlight.mjs'

const exerciseLabels = {
  'hello-world': 'Remove `#[unconfined]`',
  variables: 'Remove `mut`',
  values: 'Store 256 in a byte',
  constants: 'Set the divisor to zero',
  overflow: 'Try ordinary addition at 255',
  'while-loops': 'Subtract two on each pass',
  'rust-dialect': 'Keep the cast in plain Rattle',
  arrays: 'Write to index 3',
  'slice-end': 'Take `&row[4..5]`',
  'utf-8': 'Cut through `é` at byte 4',
  ownership: 'Print `draft` after the move',
  'mutable-borrows': 'Keep the shared borrow live',
  structs: 'Omit `delayed` from the initializer',
  methods: 'Make `train` immutable',
  'linear-types': 'Leave the pass unused',
  'linear-field': 'Copy just the seat number',
  'linear-reuse': 'Collect the same pass twice',
  'enums-and-match': 'Leave `Delayed` unhandled',
  option: 'Subtract without checking the booking',
  'drop-and-copy': 'Derive only `Drop`',
  generics: 'Remove `Drop` and keep returning one value',
  traits: 'Access `ticket.0` through a generic type',
  boxes: 'Write through the old binding',
  'wrong-result': 'Call `next(253)`',
  'halves-swapped': 'Swap the two shares',
  'proof-hole': 'Replace `omega` with `?`',
  'wrong-expectation': 'Expect `half(8)` to return 5',
  'odd-input': 'Call `half(7)`',
  'even-two': 'Construct `Even { n: 2 }`',
  'even-three': 'Construct `Even { n: 3 }`',
  'increasing-measure': 'Use the index as the measure',
  'wrong-base': 'Return 1 in the base case',
  'partial-writes': 'Keep the written prefix',
  'lock-levels': 'Take the same lock twice',
  cancellation: 'Update `next` directly',
  'ninth-bit': 'Call `mask(8)`',
  simd: 'Add 2 to 255 as a scalar byte',
  'inx-carry': 'Set carry when X wraps',
  'neg-encoding': 'Encode `Neg` as `Not`',
}

const notes = {
  'utf-8': 'The version ending at byte 5 builds. Ending at byte 4 would leave just the first byte of `é` in the slice.',
  'rust-dialect': 'Here the cast is unchanged. Rattle finds 256, the first number too large for a byte. Taking the remainder first rules that input out of the cast.',
  'linear-field': 'Copying the number leaves a live `Pass`. Destructuring the pass consumes it.',
  'linear-reuse': 'The first call already consumed the pass. The second call would spend it again.',
  'halves-swapped': 'This version keeps the original two clauses. The shares still add up, but the larger one now comes first for odd inputs.',
  'partial-writes': 'The proof tracks the unwritten suffix in `.1`. Keeping `.0` breaks that connection, and the proof of the length bound also fails.',
  'lock-levels': 'Rattle first asks for two missing proofs. The existing proof covers one acquisition and release. To justify the second acquisition, the same lock would need a level lower than its own.',
  cancellation: 'The handwritten proof still relies on the private copy. After this edit the first call can already change the caller’s counter before the second call finishes.',
  'neg-encoding': 'For `Rax`, 216 is hex `D8` and 208 is `D0`. The decoder proof catches the change while building the assembler. The printed answer in the exercise is a prediction.',
  simd: 'This extra line isolates the last lane. The vector addition wraps to 1 there. Ordinary byte addition would have to fit 257 into a byte.',
}

export function readResult(key) {
  const log = readFileSync(new URL('../content/diagnostics/' + key + '.txt', import.meta.url), 'utf8')
  assert(log.includes('Revision ' + revision + '\n'), key)
  assert(log.includes('Example and edit SHA-256 ' + manifest[key].fingerprint + '\n'),
    'Rebuild and record the changed example ' + key)
  const [, kind, output] = log.match(/\n(Compiler output|Runtime output|Test excerpt)\n([\s\S]+)\n$/) || []
  assert(output, 'Missing Rattle result for ' + key)
  // Keep the call between two added lines in a borrowing example, and the
  // write between the old and new positions of a move.
  const hunk = log.split('\nEdited file SHA-256')[0].split('\n')
  const changed = l => /^[-+](?![-+])/.test(l)
  const patch = hunk.slice(hunk.findIndex(changed), hunk.findLastIndex(changed) + 1).join('\n')
  assert(patch, 'Missing patch for ' + key)
  return { key, kind, output, patch }
}

// In the larger examples, the most useful part of a handwritten proof
// failure often comes several lines after the tactic's generic advice.
const focus = {
  'utf-8': ['self = { start = 3; end = 4; }'],
  'slice-end': ['self = { start = 4; end = 5; }'],
  'verified-stack': ['`grind` stopped at its own limit of distance from the text at which lemmas are taken, so the goal may hold.',
    '`length (unlisted (mut_now (left_of a.models)))` = `1`'],
  'verified-allocator': ['the two sides differ only where one has `2` (left) and the other has `(number_of (left_of (right_of (right_of call.models))))` (right)'],
  'verified-compiler': ['++ encode 32', '++ 10 ∷ []'],
  'neg-encoding': ['one has `216` (left) and the other has `208` (right)'],
  'termination-measures': ['`length known.args.items.now - known.index.result` = 1',
    '`length known.args.items.now - known.loop-index.index` = 1'],
  'increasing-measure': ['`known.index.result` = 1', '`known.loop-index.index` = 0'],
}

// Show the token under the carets even when the line wraps on a phone.
function sourceLine(source, pointer) {
  const caret = pointer?.match(/\^+/)
  if (!caret) return escape(source)
  const line = Array.from(source)
  const start = caret.index
  const end = start + caret[0].length
  return escape(line.slice(0, start).join('')) + '<mark>' +
    escape(line.slice(start, end).join('')) + '</mark>' + escape(line.slice(end).join(''))
}

// Copy fragments of the actual report. Strip the temporary Bazel package
// prefix and join assignments wrapped by Rattle onto a second comment line.
function excerpt(key, output) {
  if (key === 'wrong-expectation')
    return output.split('\n').filter(line => /^(ok |FAILED |\d+ passed)/.test(line))
      .map(line => line.startsWith('FAILED ') ? '<mark>' + escape(line) + '</mark>' : escape(line)).join('\n')
  if (key === 'binary-search') return escape(output).replace('signal 4', '<mark>signal 4</mark>')
  const [first, ...others] = output.split(/\n(?=error: )/)
  const [message, location, ...body] = first.split('\n')
  const header = message.split('. It read ')[0]
  const at = location.match(/--> .*?((?:src|proofs|specs)\/\S+:\d+:\d+)/)?.[1]
  const goals = body.filter(l => l.startsWith('    goal '))
  const parts = [header.split(', at `')[0], at ? '--> ' + at : '']
  const html = parts.filter(Boolean).map(escape)
  if (goals.length) {
    for (const goal of goals.slice(0, 3)) {
      const line = goal.length < 110 ? goal.trim() : goal.trim().split(' where ')[0]
      const short = line.length > 130 ? line.split(' : ')[0] + ' …' : line
      html.push(escape(short).replace(/^(goal [^,]+)/, '<mark>$1</mark>'))
    }
  } else {
    for (const [i, line] of body.entries()) {
      if (/^note: .* is at /.test(line)) html.push(escape(line.replace(/probe-[\w-]+\//, '')))
      if (/^\s*\d+ \|/.test(line)) html.push(sourceLine(line, body[i + 1]))
    }
  }
  const joined = first.replace(/\n\s+-- /g, ' ')
  const inputs = joined.match(/`known\.args\.[\w.-]+` = (?:`(?:\d+|(?:std\.Bool\.)?(?:false|true))`|\d+)/g)
  for (const value of focus[key] || new Set(inputs?.slice(0, 5))) {
    assert(joined.includes(value), 'Missing diagnostic detail for ' + key)
    html.push('<mark>' + escape(value) + '</mark>')
  }
  if (others.length) html.push(escape(output.split('\n').at(-1)))
  return html.join('\n')
}

export function terminal({ key, kind, output }) {
  return `<pre class="diagnostic" aria-label="${kind}"><code>${excerpt(key, output)}</code></pre>`
}

export function links(key) {
  return `<p class="recording"><a href="diagnostics/${key}.txt">View edit and log</a> · <a href="setup.html#diagnostics">Reproduce the check</a></p>`
}

export function diagnosticKeywords(slug) {
  return Object.entries(manifest).filter(([, edit]) => edit.slug === slug).map(([key]) => {
    const { output, kind } = readResult(key)
    if (kind !== 'Compiler output') return kind + ' panic ' + output
    const names = [...output.matchAll(/^    goal ([^,\n]+)/gm)].map(m => m[1])
    return ['Rattle error compiler diagnostic', output.split('\n')[0], ...names].join(' ')
  }).join(' ')
}

export function exerciseResults(slug) {
  return Object.entries(exercises).filter(([, edit]) => edit.slug === slug).map(([key]) => {
    const result = readResult(key)
    const label = result.kind === 'Test excerpt' ? 'Test failure' : 'Rattle error'
    return `<details class="exercise-run" id="edit-${key}">
      <summary>${label} · ${prose(exerciseLabels[key])}</summary>
      <pre class="change"><code>${escape(result.patch)}</code></pre>
      ${terminal(result)}
      ${notes[key] ? `<p>${prose(notes[key])}</p>` : ''}
      ${links(key)}
    </details>`
  }).join('')
}
