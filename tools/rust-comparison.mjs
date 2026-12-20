import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { escape, prose } from './highlight.mjs'
import { icon } from './icons.mjs'

const { rustc, cases, sourceSha256, commands } = JSON.parse(readFileSync(new URL('../content/rust/results.json', import.meta.url)))
const source = readFileSync(new URL('../content/rust/midpoint.rs', import.meta.url))
assert.equal(createHash('sha256').update(source).digest('hex'), sourceSha256, 'Rerun node tools/record-rust.mjs')
export const rustCommands = [commands.checked, commands.unchecked].join('\n')
const version = rustc.split(' ')[1]
const number = (n) => n.toLocaleString('en-US')
// The recorder stores both ordinary sums separately. It checks that the
// other expressions gave the same result in both builds before saving one.
const ordinary = (c, name = '(low + high) / 2') => [name, c.expected, c.checked, c.unchecked]
const gap = (c) => ['low + (high - low) / 2', c.expected, c.gap]
const library = (c) => ['low.midpoint(high)', c.expected, c.library]
const inputs = (c) => [`low = ${number(c.low)},`, `high = ${number(c.high)}`]

const experiments = {
  'rust-bug': {
    rattle: 'In Rattle’s Rust dialect, the explicit wrap printed 1,352,516,352. Calling midpoint with ordinary addition instead stopped the program after it printed 15.',
    evidence: /^qemu: uncaught target signal 4 .+$/m,
  },
  'missed-by-tests': {
    rattle: 'Both small tests passed. When we added the first overflowing window to `ten_records`, the addition panicked before the assertion could compare the result.',
    evidence: /^FAILED +missed_by_tests::ten_records: panicked\nok +missed_by_tests::one_record\n1 passed, 1 failed$/m,
  },
  'weak-contract': {
    rattle: 'Rattle accepted both `low` and `high` under the range contract. We kept `low` and required the exact midpoint. Rattle rejected it for the endpoints 0 and 2.',
  },
  'first-contract': {
    rattle: 'The gap formula passed for every ordered pair of unsigned 32-bit endpoints. We also tried `low / 2 + high / 2`. For 1 and 1 that shortcut returns 0. The promise requires 1.',
  },
  'first-failure': {
    rattle: 'With ordinary addition Rattle rejected the expression before any call ran. The checker chose two copies of 2,147,483,648 because `low ≤ high` allows equal endpoints.',
  },
  'source-to-silicon': {
    rattle: 'The build proved progress for every nonempty window. Removing `+ 1` broke that proof. With just record 0 left, the lower bound stayed at 0.',
  },
}

function cell(value, expected) {
  const ok = value === expected
  const answer = value === 'panic' ? 'Panic' : number(value)
  const status = ok ? 'Correct' : 'Failed'
  return `<td class="${ok ? 'matched' : 'missed'}">
    <span role="img" aria-label="${status}" title="${status}">${icon(ok ? 'check' : 'clear', 16)}</span>${escape(answer)}
  </td>`
}

function row([name, expected, on, off = on]) {
  return `<tr><th scope="row"><code>${escape(name)}</code></th>${cell(on, expected)}${cell(off, expected)}</tr>`
}

// A two-channel monitor in the same 16-pixel grid as the chapter emblems.
const monitor = `<svg aria-hidden="true" width="30" height="30" viewBox="0 0 16 16" shape-rendering="crispEdges">
  <path fill="#291942" d="M1 1h14v1h1v10h-1v1h-5v1h3v1H3v-1h3v-1H1v-1H0V2h1z"/>
  <path fill="#b98aff" d="M1 2h14v10H1z"/>
  <path fill="#dcc1ff" d="M1 2h14v1H1zM1 3h1v8H1z"/>
  <path fill="#171b34" d="M2 3h12v8H2z"/>
  <path fill="#a9ffe0" d="M3 6h2V4h3v2h5v1H7V5H6v2H3z"/>
  <path fill="#ffe49b" d="M3 9h6V8h2v1h2v1H3z"/>
</svg>`

export function recordedRun({ slug, files }) {
  if (!Object.hasOwn(experiments, slug)) return ''
  const { rattle, evidence } = experiments[slug]
  const log = readFileSync(new URL('../content/rattle/' + slug + '.txt', import.meta.url), 'utf8')
  const hash = createHash('sha256').update(files[0].code + '\n').digest('hex')
  assert(log.includes('SHA256 ' + hash), 'Stale Rattle run for ' + slug)
  const excerpt = log.match(evidence ?? /^    goal .+$/m)?.[0].trim()
  assert(excerpt, 'Missing Rattle diagnostic for ' + slug)
  return `<details class="recorded" id="rattle-run">
    <summary>Recorded Rattle ${evidence ? 'run' : 'build'}</summary>
    <p>${prose(rattle)}</p>
    <pre class="rust-evidence"><code>${escape(excerpt)}</code></pre>
    <p><a href="rattle-results/${slug}.txt">Read the Rattle log</a> · <a href="setup.html#rattle-runs">Repeat the check</a></p>
  </details>`
}

export function rustComparison() {
  const replay = cases.rattle_counterexample
  const rows = [ordinary(replay), gap(replay), library(replay)]
  return `<section class="rust-lab" id="rust-comparison" aria-labelledby="rust-title">
    <div class="rust-heading">
      <h2 id="rust-title">${monitor}What can the caller rely on?</h2>
      <div class="rust-links">
        <a href="rust/midpoint.rs" download>${icon('download', 16)}Rust source</a>
        <a href="rust/midpoint-results.txt">${icon('terminal', 16)}Rust log</a>
        <a href="rattle-results/first-failure.txt">${icon('terminal', 16)}Rattle log</a>
      </div>
    </div>
    <div class="listing">
      <div class="rust-run">
        <table>
          <caption><strong>Rust ${escape(version)}</strong>${inputs(replay).map(s => `<code>${escape(s)}</code>`).join(' ')}</caption>
          <thead><tr>
            <th scope="col">Expression</th>
            <th scope="col">Checks on</th><th scope="col">Checks off</th>
          </tr></thead>
          <tbody>${rows.map(row).join('')}</tbody>
        </table>
        <p>We replayed the <a href="first-failure.html#rattle-run">Rattle counterexample</a> in two optimized Rust builds. Only overflow checks changed. <a href="setup.html#rust-runs">Repeat the runs</a></p>
      </div>
      <div class="rust-reading">
        <h3>Which calculation works?</h3>
        <p>Rust’s built-in <code>u32::midpoint</code> and the gap formula matched the wider reference on all ${Object.keys(cases).length} pairs in both runs. Adding the endpoints first can panic or wrap.</p>
        <h3>What else can we prove?</h3>
        <p>Try the last window, <code>[0, 1)</code>. Both libraries give the correct midpoint of 0. Keeping 0 as the lower bound would repeat the search. Rattle uses the library’s promise to prove that adding one advances the bound for every nonempty window.</p>
      </div>
    </div>
  </section>`
}
