import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { cases } from '../content/checks/cases.mjs'
import { comparisons, exercises } from './edits.mjs'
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
    <summary>${i === 2 ? 'Compare the standalone AnTT failure' : 'View the ' + (i === 0 ? 'working' : 'failing') + ' AnTT model'}</summary>
    <pre><code>${code(model(key, i === 0 ? 'working' : 'broken'))}</code></pre>
    ${i === 2 ? `<pre class="model-log"><code>${counterexample(diagnostic)}</code></pre>` : ''}
  </details>`
}

const modes = ['Working code', 'Broken code', 'Rattle error']
const change = fragment => `<pre class="change"><code>${code(fragment)}</code></pre>`

export function comparison({ slug }) {
  const demo = comparisons[slug]
  const result = readResult(demo.key)
  assert.equal(result.kind, 'Compiler output', 'Expected a compiler diagnostic for ' + slug)
  const panels = [
    [change(demo.working), demo.claim],
    [change(demo.broken), demo.question],
    [terminal(result), demo.reason],
  ]
  return `<div class="experiment" id="edit-${demo.key}">
    <h2>Explore a recorded edit</h2>
    <section class="comparison" id="compare" aria-label="Compare code and a recorded compiler error">
      <div class="versions" role="tablist" aria-label="Compare versions" hidden>
        ${modes.map((name, i) => `<button role="tab" id="version-${i}" aria-controls="panel-${i}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${escape(name)}</button>`).join('')}
      </div>
      ${panels.map(([body, note], i) => `<div class="version" id="panel-${i}">
        <h2>${escape(modes[i])}</h2>
        <div class="listing">
          ${body}
          <div>
            <p>${prose(note)}</p>
            ${modelDetails(demo.key, i)}
          </div>
        </div>
      </div>`).join('')}
      ${links(demo.key)}
    </section>
  </div>`
}

const exerciseLabels = {
  'binary-search': 'Expect the first matching crate',
  'slice-end': 'Take `&row[4..5]`',
  'linear-types': 'Leave the pass unused',
  'linear-field': 'Copy just the seat number',
  'wrong-result': 'Call `next(253)`',
  'halves-swapped': 'Swap the two shares',
  'proof-hole': 'Replace `omega` with `?`',
  'wrong-expectation': 'Expect `half(8)` to return 5',
  'odd-input': 'Call `half(7)`',
  'even-two': 'Construct `Even { n: 2 }`',
  'even-three': 'Construct `Even { n: 3 }`',
  'increasing-measure': 'Use the index as the measure',
  'wrong-base': 'Return 1 in the base case',
  'ninth-bit': 'Call `mask(8)`',
  'inx-carry': 'Set carry when X wraps',
  'neg-encoding': 'Encode `Neg` as `Not`',
}

const notes = {
  'binary-search': cases['binary-search'].reason,
  'linear-field': 'Copying the number leaves a live `Pass`. Destructuring the pass consumes it.',
  'halves-swapped': 'This version keeps the original two clauses. The shares still add up, but the larger one now comes first for odd inputs.',
  'neg-encoding': 'For `Rax`, 216 is hex `D8` and 208 is `D0`. The decoder proof catches the change while building the assembler. The printed answer in the exercise is a prediction.',
}

export function exerciseResults(slug) {
  return Object.entries(exercises).filter(([, edit]) => edit.slug === slug).map(([key]) => {
    const result = readResult(key)
    const label = result.kind === 'Runtime output' ? 'Runtime panic'
      : result.kind === 'Test excerpt' ? 'Test failure' : 'Rattle error'
    assert(exerciseLabels[key], 'Missing exercise label for ' + key)
    return `<details class="exercise-run" id="edit-${key}">
      <summary>${label} · ${prose(exerciseLabels[key])}</summary>
      <pre class="change"><code>${escape(result.patch)}</code></pre>
      ${terminal(result)}
      ${notes[key] ? `<p>${prose(notes[key])}</p>` : ''}
      ${cases[key] ? modelDetails(key, 0) + modelDetails(key, 2) : ''}
      ${links(key)}
    </details>`
  }).join('')
}
