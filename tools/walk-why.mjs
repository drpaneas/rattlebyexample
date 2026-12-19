import { bracket, label, pointer, step, tile } from './walk-art.mjs'

// Ten record folders and an empty outline at the excluded upper endpoint.
function records(index, caption) {
  const x = (n) => 30 + (n - 10) * 26
  let row = ''
  for (let n = 10; n < 20; n++) {
    row += `<g transform="translate(${x(n)} 52)">
      <path fill="#291942" d="M-12 -14h10v3h12v2h2v21h-24z"/>
      <path fill="${n === index ? '#a9ffe0' : '#ffe49b'}" d="M-10 -12h6v3h14v19h-20z"/>
      <path fill="#fff9ee" d="M-10 -9h20v2h-20z"/>
      <path fill="#291942" opacity=".22" d="M-10 8h20v2h-20z"/>
      ${label(0, 0, n, 'value')}
    </g>`
  }
  return row + pointer(x(index), 36) +
    '<path fill="none" stroke="var(--title)" stroke-width="1.5" stroke-dasharray="3 2" d="M279 41h22v22h-22z"/>' +
    label(290, 52, '20') + label(290, 23, 'high') +
    (index === 10 ? label(82, 23, 'return low') : label(30, 23, 'low')) +
    bracket(18, 69, 258) + label(160, 92, caption, 'large')
}

// Map four billion positions to the same ruler before and after overflow.
function billionScale(wrapped) {
  const origin = 20, unit = 70
  const probe = wrapped ? 1_352_516_352 : 3_500_000_000
  const x = origin + Math.round(probe * unit / 1e9)
  const ticks = Array.from({ length: 5 }, (_, i) => {
    const pos = origin + i * unit
    return `<path fill="var(--title)" d="M${pos - 1} 60h2v7h-2z"/>` + label(pos, 77, i + 'B')
  }).join('')
  return `<path fill="#291942" d="M18 42h284v20H18z"/>
    <path fill="#ded8ee" d="M20 44h208v16H20z"/>
    <path fill="#a9ffe0" d="M230 44h70v16h-70z"/>
    <path fill="#fff9ee" d="M20 44h208v3H20zM230 44h70v3h-70z"/>
    <path fill="#291942" d="M89 44h2v16h-2zM159 44h2v16h-2z"/>
    <path fill="#291942" d="M${x - 4} 39h8v26h-8z"/>
    <path fill="${wrapped ? '#ff8b76' : '#3addbd'}" d="M${x - 2} 41h4v22h-4z"/>` +
    ticks + pointer(x, 37) +
    label(wrapped ? 217 : 162, 23, probe.toLocaleString('en-US'), 'large') +
    label(160, 97, wrapped ? 'below low' : 'search the last billion', 'index')
}

function overflow() {
  // At 40 units per billion, one full turn of the u32 counter takes 172 units.
  const sum = label(160, 19, '3,000,000,000 + 4,000,000,000', 'large') +
    tile(106, 52, 172, '4,294,967,296', 'gray') + tile(246, 52, 108, '2,705,032,704', 'gold') +
    bracket(20, 70, 170) + bracket(194, 70, 106) +
    label(105, 88, 'one full turn') + label(247, 88, 'left over', 'index')
  return [
    step('Pick the middle record', 'Binary search needs a record to inspect. In `10..20`, we can read 10 through 19. The upper endpoint 20 stays outside. Add the endpoints and halve the sum to get 15.',
      'Ten folders numbered 10 through 19. The pointer marks record 15. The dashed slot at 20 is excluded.',
      records(15, '(10 + 20) / 2 = 15')),
    step('Move to a bigger file', 'Imagine four billion numbered records. Each B on the scale stands for one billion. We’ve narrowed the search to the last billion. The next probe should be halfway from 3 billion to 4 billion.',
      'The search covers 3 billion up to 4 billion, with its midpoint at 3,500,000,000.', billionScale(false)),
    step('Where did the sum go?', 'The endpoints fit in `u32`. Their sum, 7 billion, exceeds the maximum of 4,294,967,295. With overflow checks enabled, `+` panics. Here `wrapping_add` keeps the remainder after division by 2³².',
      'Seven billion splits into one full turn of 4,294,967,296 and a remainder of 2,705,032,704.', sum),
    step('Halve the wrong number', 'The code divides 2,705,032,704 by two. It would inspect record 1,352,516,352, far below the lower bound. That record exists. The search has already ruled it out.',
      'The probe at 1,352,516,352 falls to the left of the search interval, which starts at 3 billion.', billionScale(true)),
  ]
}

// A ten-slot test bench. The selected slot counts from the left, even when
// the two endpoints move to much larger values.
function bench(low, high, answer) {
  const width = high - low
  const offset = Math.floor(width / 2)
  const first = 160 - (width - 1) * 12
  const slots = Array.from({ length: width }, (_, i) =>
    tile(first + 24 * i, 51, 22, i, i === offset ? 'mint' : 'lilac')).join('')
  return `<path fill="#291942" d="M17 7h286v4h4v90h-4v4H17v-4h-4V11h4z"/>
    <path fill="#8576a6" d="M17 11h286v90H17z"/>
    <path fill="#dcc1ff" d="M17 11h286v3H17zM17 14h3v84h-3z"/>
    <path fill="#171b34" d="M22 16h276v78H22z"/>
    <path fill="#4f4167" d="M28 68h264v2H28z"/>
    <path fill="${low === 10 ? '#3addbd' : '#ffe49b'}" d="M279 96h14v3h-14z"/>` +
    label(160, 27, low.toLocaleString('en-US') + '..' + high.toLocaleString('en-US'), 'station') +
    slots + label(160, 82, answer, 'screen')
}

function tests() {
  // A 33rd bit falls outside the word. Keep the 32 low bits in four octets.
  const octets = Array.from({ length: 4 }, (_, n) =>
    tile(81 + 64 * n, 48, 64, '00000000', 'lilac')).join('')
  const bits = label(160, 19, '4,294,967,296 = 2³²', 'large') +
    tile(26, 48, 24, 1, 'gold') + octets +
    bracket(49, 66, 256) + label(177, 88, '32 low bits', 'index') + label(26, 82, 'extra')
  return [
    step('Start with ten records', 'The small numbers on the display are offsets from `low`. The middle is five places past 10. Our first test expects 15 and gets it.',
      'For 10 to 20, offset 5 is highlighted. The test passes with result 15.', bench(10, 20, 'PASS    (10 + 20) / 2 = 15')),
    step('Try just one', 'There’s one record in `10..11`. Its offset is zero. Integer division rounds 21 divided by 2 down to 10, exactly the record we want.',
      'The single record at offset 0 in 10 to 11 gives a passing result of 10.', bench(10, 11, 'PASS    (10 + 11) / 2 = 10')),
    step('Slide the same ten slots', 'Keep the width at ten and move the window so it straddles 2³¹. The correct offset is still five. Can we add these endpoints in a 32-bit unsigned integer?',
      'The window runs from 2,147,483,643 up to 2,147,483,653. Offset 5 should give 2,147,483,648.',
      bench(2_147_483_643, 2_147_483_653, 'WANTED    2,147,483,648')),
    step('Count the bits', 'Adding these endpoints gives 2³². That needs 33 bits. Ordinary `+` in Rattle’s Rust dialect panics before the division. Wrapping the sum would keep 32 zeros and give a midpoint of 0.',
      'A leading one sits outside a row of 32 zeros. The sum is one past the largest u32.', bits),
  ]
}

function pairs(all) {
  const position = (i) => 53 + i * 19
  let grid = label(81, 10, 'high', 'index') + label(15, 66, 'low', 'index')
  for (let low = 0; low < 4; low++) {
    const y = 40 + low * 19
    grid += label(34, y, low) + label(position(low), 24, low)
    for (let high = 0; high < 4; high++) {
      const fill = high < low ? '#8576a6' : !all && low ? '#ded8ee' : high === low ? '#ffe49b' : '#a9ffe0'
      grid += `<g transform="translate(${position(high)} ${y})">
        <path fill="#291942" d="M-8 -8H8V8H-8z"/>
        <path fill="${fill}" d="M-6 -6H6V6H-6z"/>
        ${high < low
          ? '<path fill="#291942" d="M-4 -1H4V1H-4z"/>'
          : '<path fill="#fff9ee" d="M-6 -6h12v2H-6z"/>'}
      </g>`
    }
  }
  return grid + label(219, 26, all ? '4 + 3 + 2 + 1' : 'low = 0', 'large') +
    tile(219, 54, 118, all ? '10 pairs' : '4 pairs', 'mint') +
    label(219, 85, all ? 'Gold means equal ends' : 'high = 0, 1, 2, 3')
}

function scale() {
  const glass = `<path fill="#291942" d="M24 17h60v8h-4v14h-5v7h-8v6h-6v8h6v6h8v7h5v14h4v8H24v-8h4V73h5v-7h8v-6h6v-8h-6v-6h-8v-7h-5V25h-4z"/>
    <path fill="#a9ffe0" d="M32 25h44v11h-5v6h-8v6h-6v16h6v6h8v6h5v11H32V76h5v-6h8v-6h6V48h-6v-6h-8v-6h-5z"/>
    <path fill="#ffe49b" d="M36 32h36v4h-5v5h-8v5H49v-5h-8v-5h-5zM52 50h4v5h-4zM52 59h4v4h-4zM52 67h4v4h-4zM49 75h10v4h9v4h8v4H32v-4h8v-4h9z"/>
    <path fill="#efa453" d="M28 19h52v3H28zM28 90h52v3H28zM32 85h44v2H32z"/>
    <path fill="#fff9ee" d="M34 26h8v3h-8zM36 77h4v4h-4z"/>`
  return glass + label(199, 23, '9,223,372,039,002,259,456', 'large') +
    label(199, 43, 'pairs at 1 billion per second') + tile(199, 75, 120, '≈ 292 years', 'gold')
}

function weakContract() {
  return [
    step('Could we test every pair?', 'Start with four possible endpoints, 0 through 3. Each row fixes `low`. Read across the top row. When `low` is 0, all four values of `high` are possible.',
      'The row for low equal to 0 has four highlighted cells, one for each possible high.', pairs(false)),
    step('Count the empty ranges too', 'The helper allows `low ≤ high`. Each gold square has equal endpoints. A search would stop there, but the midpoint helper still owes an answer. How many pairs would we get with all 32 bits?',
      'Four, three, two and one valid pairs in each row make ten. Four pairs have equal endpoints.', pairs(true)),
    step('Scale up to u32', 'With 2³² possible endpoints, the row counts start at 2³² and decrease to 1. Even at a billion checks per second, testing every pair would take about 292 years.',
      'An hourglass beside the count of 9,223,372,039,002,259,456 pairs and the estimate of 292 years.', scale()),
    step('Prove a weaker promise', 'Suppose we ask only for `low ≤ result ≤ high`. Returning `low` satisfies that for every allowed pair. For `10..20` we get 10. Does that look like the middle?',
      'The pointer lands on 10, the first folder. The loose bound accepts 10.', records(10, '10 ≤ 10 ≤ 20')),
    step('Name the exact answer', 'The contract needs to say what “middle” means. Take the mathematical average of both endpoints and round down. That fixes the answer at 15, however the code computes it.',
      'The exact midpoint of 10 and 20 is 15. The pointer moves from the first folder to record 15.', records(15, 'floor((10 + 20) / 2) = 15')),
  ]
}

export const whyDiagrams = {
  'rust-bug': overflow,
  'missed-by-tests': tests,
  'weak-contract': weakContract,
}
