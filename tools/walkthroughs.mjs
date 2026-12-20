import { escape, prose } from './highlight.mjs'
import { icon } from './icons.mjs'
import { introDiagrams } from './walk-intro.mjs'
import { dataDiagrams } from './walk-data.mjs'
import { proofDiagrams } from './walk-proofs.mjs'
import { systemsDiagrams } from './walk-systems.mjs'
import { whyDiagrams } from './walk-why.mjs'
import { trustDiagrams } from './walk-trust.mjs'
import { verifiedDataDiagrams } from './walk-verified-data.mjs'
import { verifiedCodeDiagrams } from './walk-verified-code.mjs'

const diagrams = {
  ...whyDiagrams,
  ...trustDiagrams,
  ...verifiedDataDiagrams,
  ...verifiedCodeDiagrams,
  ...introDiagrams,
  ...dataDiagrams,
  ...proofDiagrams,
  ...systemsDiagrams,
}

export const illustrated = (slug) => Object.hasOwn(diagrams, slug)

export function walkthrough(slug) {
  if (!illustrated(slug)) return ''
  const steps = diagrams[slug]()
  return `<section class="walk" aria-label="Illustrated walkthrough">
    <div class="walk-pictures">${steps.map(({ picture, alt }, i) =>
      `<svg role="img" aria-label="${escape(alt)}" viewBox="0 0 320 112"${i ? ' hidden' : ''}>${picture}</svg>`,
    ).join('')}</div>
    <div class="walk-guide">
      <div class="walk-notes" aria-live="polite" aria-atomic="true">${steps.map(({ title, body }, i) =>
        `<div${i ? ' aria-hidden="true"' : ''}><h2>${escape(title)}</h2><p>${prose(body)}</p></div>`,
      ).join('')}</div>
      <div class="walk-controls" hidden>
        <button type="button" class="walk-back" disabled aria-label="Previous step">${icon('back')}</button>
        <span>Step <b>1</b> of ${steps.length}</span>
        <button type="button" class="walk-next"><span>Next step</span>${icon('arrow', 17)}</button>
        <button type="button" class="walk-link" aria-label="Copy link to this step" title="Copy link to this step" hidden>${icon('link', 18)}</button>
        <output></output>
      </div>
    </div>
  </section>`
}
