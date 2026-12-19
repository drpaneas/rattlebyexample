import { escape } from './highlight.mjs'

// The artwork uses the same integer grid as scene.mjs. Keep labels as text so
// that the guide's fonts and dark theme also work inside the illustrations.
export const label = (x, y, value, style = '') =>
  `<text x="${x}" y="${y}" class="${style}">${escape(String(value))}</text>`

export function snake(x, y, scale = 1) {
  return `<image href="assets/logo.svg" x="${x - 17 * scale / 2}" y="${y}" width="${17 * scale}" height="${16 * scale}"/>`
}

export const pointer = (x, y) => `${snake(x, y - 25)}
  <path class="pointer" d="M${x - 6} ${y - 7}h12v2h-2v2h-2v2h-4v-2h-2v-2h-2z"/>`

// Three planks, metal corners and a paper label. The crate's center is (x,y).
export function crate(x, y, value, shade = '') {
  return `<g transform="translate(${x} ${y})" class="crate ${shade}">
    <path d="M-14 -14H14V-12H16V12H14V14H-14V12H-16V-12H-14Z" fill="#291942"/>
    <path d="M-14 -12H14V12H-14Z" fill="var(--wood)"/>
    <path d="M-14 -12H14V-10H-14ZM-14 -10H-12V10H-14Z" fill="var(--shine)"/>
    <path d="M-14 10H12V-10H14V12H-14ZM-14 -5H14V-4H-14ZM-14 4H14V5H-14Z" fill="var(--shade)"/>
    <path d="M-12 -11h2v2h-2zM10 -11h2v2h-2zM-12 9h2v2h-2zM10 9h2v2h-2z" fill="#4f4167"/>
    <path d="M-10 -8H10V8H-10Z" fill="var(--paper-label)"/>
    ${label(0, 0, value, 'value')}
  </g>`
}

export function bracket(x, y, width) {
  return `<path class="pointer" d="M${x} ${y}v5h${width}v-5h-2v3h-${width - 4}v-3z"/>`
}

export const step = (title, body, alt, picture) => ({ title, body, alt, picture })

const colors = { gold: '#ffe49b', mint: '#a9ffe0', lilac: '#dcc1ff', gray: '#ded8ee' }

// A wide, beveled version of the crate label. Position by center, like crate().
export function tile(x, y, width, text, tone = 'gold') {
  const w = width - 4
  return `<g transform="translate(${x - width / 2} ${y - 12})">
    <path fill="#291942" d="M2 0h${w}v2h2v20h-2v2H2v-2H0V2h2z"/>
    <path fill="${colors[tone]}" d="M2 2h${w}v20H2z"/>
    <path fill="#fff9ee" opacity=".8" d="M2 2h${w}v2H2z"/>
    <path fill="#291942" opacity=".18" d="M2 19h${w}v3H2z"/>
    ${label(width / 2, 12, text, 'value')}
  </g>`
}

export function arrow(x1, y, x2) {
  const length = Math.abs(x2 - x1)
  return `<path class="pointer" transform="translate(${x1} ${y}) scale(${x2 < x1 ? -1 : 1} 1)"
    d="M0 -1H${length - 6}v-5l6 6 -6 6V1H0z"/>`
}
