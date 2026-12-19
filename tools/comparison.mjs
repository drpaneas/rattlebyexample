import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { cases } from '../content/checks/cases.mjs'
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

export const hasComparison = (slug) => Object.hasOwn(cases, slug)

export function comparison({ slug }) {
  const demo = cases[slug]
  if (!demo) return ''
  const result = readResult(slug)
  const runtime = result.kind === 'Runtime output'
  const modes = [...(demo.tabs || ['Working code', 'Broken code']), runtime ? 'Runtime panic' : 'Rattle error']
  const change = fragment => {
    const source = runtime ? `assert_eq!(weights.binary_search(&20), ${fragment});` : fragment
    return `<pre class="change"><code>${code(source)}</code></pre>`
  }
  const { diagnostic, fingerprint: recorded } = recordings[slug]
  assert.equal(recorded, fingerprint(slug), 'Record the updated AnTT models for ' + slug)
  const panels = [
    [change(demo.working), demo.claim],
    [change(demo.broken), demo.question],
    [terminal(result), demo.reason],
  ]
  return `<section class="comparison" id="compare" aria-label="Compare a proof and a failed edit">
    <div class="versions" role="tablist" aria-label="Compare versions" hidden>
      ${modes.map((name, i) => `<button role="tab" id="version-${i}" aria-controls="panel-${i}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${escape(name)}</button>`).join('')}
    </div>
    ${panels.map(([body, note], i) => `<div class="version" id="panel-${i}">
      <h2>${escape(modes[i])}</h2>
      <div class="listing">
        ${body}
        <div>
          <p>${prose(note)}</p>
          <details>
            <summary>${i === 2 ? 'Compare the standalone AnTT failure' : 'View the ' + (i === 0 ? 'working' : 'failing') + ' AnTT model'}</summary>
            <pre><code>${code(model(slug, i === 0 ? 'working' : 'broken'))}</code></pre>
            ${i === 2 ? `<pre class="model-log"><code>${counterexample(diagnostic)}</code></pre>` : ''}
          </details>
        </div>
      </div>
    </div>`).join('')}
    ${links(slug)}
  </section>`
}
