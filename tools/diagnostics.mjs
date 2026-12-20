import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { manifest } from './edits.mjs'
import { revision } from './catalog.mjs'
import { escape } from './highlight.mjs'

export function readResult(key) {
  const log = readFileSync(new URL('../content/diagnostics/' + key + '.txt', import.meta.url), 'utf8')
  assert(log.includes('Revision ' + revision + '\n'), key)
  assert(log.includes('Example and edit SHA-256 ' + manifest[key].fingerprint + '\n'),
    'Rebuild and record the changed example ' + key)
  const [, kind, output] = log.match(/\n(Compiler output|Runtime output|Program output|Test excerpt)\n([\s\S]+)\n$/) || []
  assert(output, 'Missing Rattle result for ' + key)
  // Use the last successful control. Some comparisons first prepare both
  // versions in the same way, e.g. change the seat cutoff to an even number.
  const control = log.split('\n--- ')[0]
  const original = control.trimEnd().split('\n\n').at(-1).match(/\$ bazel-bin\/[^\n]+\nStatus 0\n([\s\S]+)$/)?.[1]
  if (manifest[key].run) assert(original, 'Missing original run for ' + key)
  // Keep the call between two added lines in a borrowing example, and the
  // write between the old and new positions of a move.
  const hunk = log.split('\nEdited file SHA-256')[0].split('\n')
  const changed = l => /^[-+](?![-+])/.test(l)
  const patch = hunk.slice(hunk.findIndex(changed), hunk.findLastIndex(changed) + 1).join('\n')
  assert(patch, 'Missing patch for ' + key)
  return { key, kind, output, patch, original }
}

// In the larger examples, the most useful part of a handwritten proof
// failure often comes several lines after the tactic's generic advice.
const focus = {
  'forgot-write': ['`known.args.count.old` = `0`', '`known.next.result` = `1`', '`known.args.count.new` = `0`'],
  'hello-world': ['mark the function `#[unconfined]`'],
  'environment-variables': ['`known.len.result` = 1'],
  'buffered-input': ['new = known.borrow-read_until-2.new} 32 record {old ='],
  'async-blocks': ['`Path ℕ known.run.result 42` (expected) and `Path ℕ known.run.result 40` (found)'],
  'search-index': ['Ok index ↦ index < length self.now', 'Err index ↦ index ≤ length self.now'],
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
  const [first, ...others] = output.split(/\n(?=error: )/)
  const [message, location, ...body] = first.split('\n')
  // The byte after the session is the delimiter. Omit the generated arguments.
  const header = key === 'buffered-input'
    ? message.replace(/ 10 known\.new-input\..+$/, ' 10 …')
    : message.split('. It read ')[0]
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
  if (others.length) {
    // Include short follow-up messages, such as a failure to print the result.
    for (const extra of new Set(others.map(error => error.split('\n')[0])))
      if (extra !== message && extra.length < 80) html.push(escape(extra))
    html.push(escape(output.split('\n').at(-1)))
  }
  return html.join('\n')
}

export function terminal({ key, kind, output, original }) {
  const block = (label, text) => `<pre class="diagnostic" aria-label="${label}"><code>${text}</code></pre>`
  if (original) {
    const changed = escape(output).replace('signal 4', '<mark>signal 4</mark>')
    return `<div class="run-pair">
      <figure><figcaption>Original run</figcaption>${block('Original output', escape(original))}</figure>
      <figure><figcaption>After the change</figcaption>${block(kind, changed)}</figure>
    </div>`
  }
  return block(kind, excerpt(key, output))
}

export function links(key) {
  return `<p class="recording"><a href="diagnostics/${key}.txt">View edit and log</a> · <a href="setup.html#diagnostics">Reproduce the check</a></p>`
}

export function diagnosticKeywords(slug) {
  return Object.entries(manifest).filter(([, edit]) => edit.slug === slug).map(([key]) => {
    const { output, kind } = readResult(key)
    if (kind === 'Program output') return 'build passed program output ' + output
    if (kind !== 'Compiler output') return kind + ' panic ' + output
    const names = [...output.matchAll(/^    goal ([^,\n]+)/gm)].map(m => m[1])
    return ['compiler error diagnostic', output.split('\n')[0], ...names].join(' ')
  }).join(' ')
}
