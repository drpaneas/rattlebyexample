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
const range = (c) => `[${number(c.low)}, ${number(c.high)})`

// The recorder stores both ordinary sums separately. It checks that the
// other expressions gave the same result in both builds before saving one.
const ordinary = (c, name = '(low + high) / 2') => [name, c.expected, c.checked, c.unchecked]
const gap = (c) => ['low + (high - low) / 2', c.expected, c.gap]
const library = (c) => ['low.midpoint(high)', c.expected, c.library]
const inputs = (c) => [`low = ${number(c.low)},`, `high = ${number(c.high)}`]

const experiments = {
  'rust-bug': {
    input: inputs(cases.four_billion_records),
    rows: [ordinary(cases.four_billion_records), library(cases.four_billion_records)],
    finding: 'Rust’s built-in `u32::midpoint` got the right answer in both runs. With checks off, adding the endpoints first sent the probe below `low`.',
    rattle: 'The Rust dialect accepted both versions. With `wrapping_add`, the program printed 15 and 1,352,516,352. With ordinary `+`, it printed 15 and then panicked. Rattle uses signal 4 (`SIGILL`) for a panic.',
    evidence: /^qemu: uncaught target signal 4 .+$/m,
  },
  'missed-by-tests': {
    input: ['(low + high) / 2'],
    rows: [cases.ten_records, cases.one_record, cases.just_below, cases.first_overflow]
      .map((c) => ordinary(c, range(c))),
    finding: `Both small tests passed. Slide the third window one place to the right and the formula fails in both runs. Rust’s \`midpoint\` still gives ${number(cases.first_overflow.library)}.`,
    rattle: 'Both tests passed in the Rust dialect. We added the last window to `ten_records`. The addition panicked before the test could compare the result.',
    evidence: /^FAILED +missed_by_tests::ten_records: panicked\nok +missed_by_tests::one_record\n1 passed, 1 failed$/m,
  },
  'weak-contract': {
    input: inputs(cases.weak_contract),
    rows: [
      ['low <= weak && weak <= high', true, cases.weak_contract.weakPasses],
      ['weak = low', cases.weak_contract.expected, cases.weak_contract.weak],
      library(cases.weak_contract),
    ],
    finding: 'We set `weak` to `low`. It passed the range check in both Rust builds. Comparing it with the actual midpoint exposed the mistake.',
    rattle: 'Rattle accepted both `low` and `high` under the range contract. We kept `low` and required the exact midpoint. Rattle rejected it and found the same counterexample, 0 and 2.',
  },
  'first-contract': {
    input: inputs(cases.odd_ends),
    rows: [
      ['low / 2 + high / 2', cases.odd_ends.expected, cases.odd_ends.separate],
      gap(cases.odd_ends),
      library(cases.odd_ends),
    ],
    finding: 'Dividing each odd endpoint first lost two halves. Rust’s `midpoint` and the gap formula both matched the 64-bit reference.',
    rattle: 'Rattle proved the gap formula for every ordered pair of `u32` endpoints. For the shortcut it found a smaller counterexample. With 1 and 1 the function returns 0, but the contract requires 1.',
  },
  'first-failure': {
    input: inputs(cases.rattle_counterexample),
    rows: [ordinary(cases.rattle_counterexample), gap(cases.rattle_counterexample), library(cases.rattle_counterexample)],
    finding: 'We ran Rattle’s counterexample in Rust. Adding the endpoints panicked with checks on and wrapped to zero with checks off.',
    rattle: 'The gap calculation passed. With ordinary addition, Rattle rejected line 6 before any call ran. It chose equal endpoints because `low ≤ high` allows them. Their sum needs 33 bits.',
  },
  'source-to-silicon': {
    input: inputs(cases.last_record),
    rows: [
      ['next = low.midpoint(high)', cases.last_record.high, cases.last_record.stuck],
      ['next = low.midpoint(high) + 1', cases.last_record.high, cases.last_record.next],
    ],
    finding: 'Rust correctly returned 0 for the midpoint. Reusing it as the lower bound kept the only record in play. Adding one ended the search.',
    rattle: 'Rattle proved progress for every nonempty window. The program ran and exited with 0. Removing `+ 1` broke the proof. Rattle found the same one-record window as our Rust run.',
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

export function rustComparison({ slug, files }) {
  if (!Object.hasOwn(experiments, slug)) return ''
  const { input, rows, finding, rattle, evidence } = experiments[slug]
  const log = readFileSync(new URL('../content/rattle/' + slug + '.txt', import.meta.url), 'utf8')
  const hash = createHash('sha256').update(files[0].code + '\n').digest('hex')
  assert(log.includes('SHA256 ' + hash), 'Stale Rattle run for ' + slug)
  const excerpt = log.match(evidence ?? /^    goal .+$/m)?.[0].trim()
  assert(excerpt, 'Missing Rattle diagnostic for ' + slug)
  return `<section class="rust-lab" id="rust-comparison" aria-labelledby="rust-title">
    <div class="rust-heading">
      <h2 id="rust-title">${monitor}Rust vs Rattle</h2>
      <div class="rust-links">
        <a href="rust/midpoint.rs" download>${icon('download', 16)}Rust source</a>
        <a href="rust/midpoint-results.txt">${icon('terminal', 16)}Rust log</a>
        <a href="rattle-results/${slug}.txt">${icon('terminal', 16)}Rattle log</a>
      </div>
    </div>
    <div class="listing">
      <div class="rust-run">
        <table>
          <caption><strong>Rust ${escape(version)}</strong>${input.map((s) => `<code>${escape(s)}</code>`).join(' ')}</caption>
          <thead><tr>
            <th scope="col">${slug === 'missed-by-tests' ? 'Search window' : slug === 'source-to-silicon' ? 'Next lower bound' : 'Expression'}</th>
            <th scope="col">Checks on</th><th scope="col">Checks off</th>
          </tr></thead>
          <tbody>${rows.map(row).join('')}</tbody>
        </table>
        <p>Both runs used <code>-O</code>. Only overflow checks changed. <a href="setup.html#rust-runs">Repeat the runs</a></p>
      </div>
      <div class="rust-reading">
        <p>${prose(finding)}</p>
        <h3>${evidence ? 'Rattle at runtime' : 'Rattle at build time'}</h3>
        <p>${prose(rattle)}</p>
        <pre class="rust-evidence"><code>${escape(excerpt)}</code></pre>
        <a class="rust-repeat" href="setup.html#rattle-runs">Repeat the Rattle checks</a>
      </div>
    </div>
  </section>`
}
