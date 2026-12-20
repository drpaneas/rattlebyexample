import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { cases } from '../content/checks/cases.mjs'
import { comparisons, demos, exercises, manifest } from './edits.mjs'
import { links, readResult, terminal } from './diagnostics.mjs'
import { fingerprint, model } from './models.mjs'
import { escape, highlight, prose } from './highlight.mjs'

const recordings = JSON.parse(readFileSync(new URL('../content/checks/recordings.json', import.meta.url)))
const code = (text) => text.split('\n').map(highlight).join('\n')

// Mark the concrete inputs, or the failed expression for a closed claim.
function counterexample(log) {
  const html = escape(log)
  const inputs = /`\w+` = `\d+`/g
  if (html.match(inputs)) return html.replace(inputs, '<mark>$&</mark>')
  return html.replace(/(where it asks for )(`[^`]+`)/, '$1<mark>$2</mark>')
}

function modelDetails(key, i) {
  if (!cases[key]) return ''
  const { diagnostic, fingerprint: recorded } = recordings[key]
  if (i === 2) assert.equal(recorded, fingerprint(key), 'Record the updated AnTT models for ' + key)
  return `<details>
    <summary>${i === 2 ? 'Compare the standalone AnTT failure' : 'View the ' + (i === 0 ? 'original' : 'changed') + ' AnTT model'}</summary>
    <pre><code>${code(model(key, i === 0 ? 'working' : 'broken'))}</code></pre>
    ${i === 2 ? `<pre class="model-log"><code>${counterexample(diagnostic)}</code></pre>` : ''}
  </details>`
}

const modes = ['Original code', 'One change', 'What Rattle says']
const verdicts = {
  'Compiler output': 'Build failed',
  'Program output': 'Build passed · Program finished',
  'Runtime output': 'Build passed · Runtime panic',
  'Test excerpt': 'Build passed · Test failure',
}
const change = fragment => `<pre class="change"><code>${code(fragment)}</code></pre>`

// Keep the surrounding promise or call visible when a fragment alone
// would hide what stayed constant. Extract it from the actual control.
function fragments(lesson, key) {
  const { before, after, prepare, file } = manifest[key]
  let original
  switch (key) {
    case 'named-clauses':
      original = lesson.files[0].code.replace(...prepare)
      break
    case 'weak-contract':
      original = lesson.files[0].code
      break
    case 'linear-field':
      original = lesson.files[0].code.match(/fn collect[\s\S]+?\n}/)[0]
      break
    case 'increasing-measure':
      original = lesson.files.find(f => f.path === file).code.split('\n').find(line => line.includes(before)).trim()
      break
    case 'simd':
      original = prepare[1].replace(/^    /gm, '')
      break
    default:
      return [before, after]
  }
  assert(original.includes(before), key)
  return [original, original.replace(before, after)]
}

function trace(demo) {
  return demo?.trace ? `<p class="trace"><strong>Trace by hand</strong> ${prose(demo.trace)}</p>` : ''
}

export function comparison(lesson) {
  const demo = comparisons[lesson.slug]
  const result = readResult(demo.key)
  const [original, changed] = fragments(lesson, demo.key)
  const panels = [
    [change(original), demo.claim, 'Original build passed'],
    [change(changed), demo.question, 'Predict the result'],
    [terminal(result), demo.reason, verdicts[result.kind]],
  ]
  return `<div class="experiment" id="edit-${demo.key}">
    <h2>Explore a recorded edit</h2>
    <section class="comparison" id="compare" aria-label="Compare one change with its recorded result">
      <div class="versions" role="tablist" aria-label="Compare versions" hidden>
        ${modes.map((name, i) => `<button role="tab" id="version-${i}" aria-controls="panel-${i}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${escape(name)}</button>`).join('')}
      </div>
      ${panels.map(([body, note, label], i) => `<div class="version" id="panel-${i}">
        <h2>${escape(modes[i])}</h2>
        <div class="listing">
          ${body}
          <div>
            <strong class="outcome-label">${label}</strong>
            <p>${prose(note)}</p>
            ${i === 2 ? trace(demo) : ''}
            ${modelDetails(demo.key, i)}
          </div>
        </div>
      </div>`).join('')}
      ${links(demo.key)}
    </section>
  </div>`
}

const exerciseLabels = {
  constants: 'Set the divisor to zero',
  formatting: 'Give the price tag the type `&str`',
  'break-and-continue': 'Return a seat number with `break`',
  'linear-reuse': 'Collect the same pass twice',
  'reference-contracts': 'Reset the counter',
  'ghost-fields': 'Construct `Even { n: 1 }`',
  closures: 'Return the spare seat count from `fits`',
  'termination-measures': 'Leave the cursor at the same position',
  mutexes: 'Drop the guard and then reuse it',
  'async-blocks': 'Change the captured value to 20',
  'rust-bug': 'Try `checked_add` and keep the division',
  'binary-search': 'Expect the first matching crate',
  'slice-end': 'Take `&row[4..5]`',
  'linear-types': 'Leave the pass unused',
  'wrong-result': 'Call `next(253)`',
  'halves-swapped': 'Swap the two shares',
  'proof-hole': 'Replace `omega` with `?`',
  'wrong-expectation': 'Expect `half(8)` to return 5',
  'odd-input': 'Call `half(7)`',
  'even-three': 'Construct `Even { n: 3 }`',
  'wrong-base': 'Return 1 in the base case',
  'ninth-bit': 'Call `mask(8)`',
  'inx-carry': 'Set carry when X wraps',
  'neg-encoding': 'Encode `Neg` as `Not`',
}

const notes = {
  'halves-swapped': 'This version keeps the original two clauses. The shares still add up, but the larger one now comes first for odd inputs.',
  'neg-encoding': 'For `Rax`, 216 is hex `D8` and 208 is `D0`. The decoder proof catches the change while building the assembler. The printed answer in the exercise is a prediction.',
}

export function exerciseResults(slug) {
  const items = Object.entries(exercises).filter(([, edit]) => edit.slug === slug).map(([key]) => {
    const result = readResult(key)
    const note = notes[key] ?? demos[key]?.reason
    assert(exerciseLabels[key], 'Missing exercise label for ' + key)
    return `<details class="exercise-run" id="edit-${key}">
      <summary>${prose(exerciseLabels[key])}</summary>
      <strong class="outcome-label">${verdicts[result.kind]}</strong>
      <pre class="change"><code>${escape(result.patch)}</code></pre>
      ${terminal(result)}
      ${note ? `<p>${prose(note)}</p>` : ''}
      ${trace(demos[key])}
      ${cases[key] ? modelDetails(key, 0) + modelDetails(key, 2) : ''}
      ${links(key)}
    </details>`
  }).join('')
  return items ? `<section class="follow-ups"><h3>Try another change</h3>${items}</section>` : ''
}
