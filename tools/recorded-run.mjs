import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { escape, prose } from './highlight.mjs'

const experiments = {
  'rust-bug': {
    rattle: 'The explicit wrap printed 1,352,516,352. Calling midpoint with ordinary addition instead stopped the program after it printed 15.',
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
    <pre class="rattle-evidence"><code>${escape(excerpt)}</code></pre>
    <p><a href="rattle-results/${slug}.txt">Read the Rattle log</a> · <a href="setup.html#rattle-runs">Repeat the check</a></p>
  </details>`
}
