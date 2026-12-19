import { arrow, bracket, label, pointer, step, tile } from './walk-art.mjs'

function contract() {
  // One plank per step between the endpoints. The outline marks the excluded end.
  function bridge(distance, position, formula) {
    const x = (n) => 40 + (n - 10) * 48
    let parts = label(40, 21, 'low', 'index') + label(280, 21, 'high', 'index') +
      '<path fill="#291942" d="M32 51h256v10H32zM38 61h5v9h-5zM277 61h5v9h-5z"/>'
    for (let n = 10; n < 15; n++) {
      const active = n < 10 + distance
      parts += `<g transform="translate(${x(n)} 53)">
        <path fill="${active ? '#3addbd' : '#b4a6cd'}" d="M1 0h46v6H1z"/>
        <path fill="${active ? '#a9ffe0' : '#e4ddf0'}" d="M1 0h46v2H1z"/>
        <path fill="#4f4167" d="M4 3h2v2H4zM42 3h2v2h-2z"/>
      </g>` + tile(x(n), 39, 34, n, position === n ? 'mint' : n === 10 ? 'gold' : 'gray')
    }
    parts += `<rect x="264" y="28" width="32" height="22" fill="none"
      stroke="var(--title)" stroke-width="1.5" stroke-dasharray="4 3"/>` + label(280, 39, 15, 'large')
    return parts + (position ? pointer(x(position), 27) : '') +
      (distance ? bracket(40, 68, 48 * distance) : '') +
      label(160, 91, formula, 'large')
  }
  return [
    step('Write the promise',
      'The range `[10, 15)` contains 10 through 14. The contract can add both endpoints as mathematical numbers, then divide by two. Integer division rounds 12½ down to 12.',
      'Five positions from 10 through 14, with 15 excluded. The mathematical midpoint is 12.',
      bridge(0, 12, '(10 + 15) / 2 = 12')),
    step('Measure the gap',
      'In the code, start by subtracting. The caller proves `low ≤ high`, so the gap cannot be negative. It also cannot exceed `high`, which already fits in a `u32`.',
      'A bracket spans all five steps from 10 to 15. The gap fits in a 32-bit word.',
      bridge(5, null, '15 − 10 = 5')),
    step('Take half the steps',
      'Five steps split into two pairs and one spare. Dividing by 2 gives two whole steps. The divisor is positive, and the answer fits because it is at most the gap.',
      'Only the first two planks are highlighted. Integer division gives 5 divided by 2 equal to 2.',
      bridge(2, null, '5 / 2 = 2')),
    step('Add the offset',
      'Start at 10 and move two places right. Even adding the entire gap would take us only to `high`. Adding half of it cannot overflow.',
      'The two highlighted planks connect 10 to 12. The sum is below 15.',
      bridge(2, 12, '10 + 2 = 12')),
    step('Check every pair',
      'Write `high` as `low + gap`. The mathematical sum contains two copies of `low` and one gap. Halving gives `low` plus half the gap rounded down, even for an odd gap.',
      'Two copies of low plus the gap, divided by two, give low plus the integer half of the gap.',
      tile(81, 24, 58, 'low') + label(120, 24, '+', 'large') + tile(159, 24, 58, 'low') +
      label(198, 24, '+', 'large') + tile(237, 24, 58, 'gap', 'mint') +
      bracket(52, 41, 136) + bracket(208, 41, 58) +
      label(120, 57, 'divide by 2') + label(237, 57, 'divide by 2') +
      tile(120, 83, 58, 'low') + label(174, 83, '+', 'large') + tile(237, 83, 82, 'gap / 2', 'mint')),
  ]
}

function failure() {
  // A 32-lamp register. A separate light on the left marks the mathematical
  // carry out of the word. No machine addition runs when the proof fails.
  const low = 2_147_483_643
  const high = 2_147_483_653
  const gap = high - low
  const offset = Math.floor(gap / 2)
  function register(y, name, n) {
    const bits = n.toString(2).padStart(33, '0')
    const lamps = [...bits.slice(1)].map((bit, i) => {
      const x = 132 + i * 5 + Math.floor(i / 8) * 4
      return `<path fill="${bit === '1' ? '#a9ffe0' : '#4f4167'}" d="M${x} -5h4V5h-4z"/>`
    }).join('')
    const extra = bits[0] === '1' ?
      '<path fill="#291942" d="M106 -9h15V9h-15z"/><path fill="#ff93a3" d="M108 -7h11V7h-11z"/>' +
      label(113, 0, '1', 'value') : ''
    return `<g transform="translate(0 ${y})">
      <path fill="#291942" d="M129 -12h177v2h2v20h-2v2H129v-2h-2v-20h2z"/>
      <path fill="#8576a6" d="M129 -10h177v20H129z"/>
      <path fill="#171b34" d="M130 -8h175V8H130z"/>
      ${lamps}${extra}${label(54, 0, n, 'large')}${label(54, -15, name, 'index')}
    </g>`
  }
  const word = bracket(127, 86, 181) + label(217, 101, '32 bits')
  return [
    step('Put the old code back',
      'Try `(low + high) / 2` in plain Rattle. Both endpoints fit in a `u32`, and the lower one comes first. Will the addition fit too?',
      'The two 32-bit registers hold 2,147,483,643 and 2,147,483,653. Both inputs fit.',
      register(28, 'low', low) + register(67, 'high', high) + word),
    step('Find the extra bit',
      'The sum is exactly 2³². It takes 33 bits to write a 1 followed by 32 zeros. The largest `u32` is one less, so the obligation `low + high < 2³²` fails.',
      'A full row of 32 ones represents the maximum 4,294,967,295. The sum 4,294,967,296 needs one extra bit on the left.',
      register(28, 'u32 maximum', 2 ** 32 - 1) + register(67, 'sum', low + high) + word +
      label(68, 93, 'extra bit', 'index') +
      '<path class="pointer" d="M101 92h11v-7h-3l4-5 4 5h-3v9h-13z"/>'),
    step('Why halving comes too late',
      'The mathematical average fits. But the machine expression needs a 32-bit sum before it can divide. The proof fails at the plus sign, so a checked build stops there.',
      'Mathematics can halve 4,294,967,296 to get 2,147,483,648. The code cannot first store that sum in a u32.',
      label(62, 14, 'math') + tile(62, 36, 98, low + high, 'lilac') +
      label(160, 22, 'divide by 2') + arrow(118, 36, 202) + tile(258, 36, 98, (low + high) / 2, 'mint') +
      label(62, 65, 'u32 code') + tile(62, 86, 98, 'low + high') +
      arrow(118, 86, 143) + tile(160, 86, 24, '×', 'lilac') + label(247, 86, 'cannot add', 'large')),
    step('Keep the inputs legal',
      'We could ban pairs with a large sum, but these bounds describe a real ten-position range. Keep the original contract. Halve the gap of 10 first and add just 5 to `low`.',
      'The gap is 10 and the offset is 5. The repaired calculation gives 2,147,483,648 in 32 bits.',
      register(28, 'gap / 2', offset) + register(67, 'low + 5', low + offset) + word),
  ]
}

function pipeline() {
  // Follow the same program while separating translation from the backend theorem.
  function chain(stage) {
    const current = [85, 125, 207, 278][stage]
    const node = (x, width, name, reached) =>
      tile(x, 47, width, name, reached < 0 ? 'gold' : stage < reached ? 'gray' : 'mint')
    return pointer(current, 33) +
      node(40, 58, 'Source', -1) + arrow(72, 47, 98) +
      node(125, 46, 'MIR', 1) + arrow(151, 47, 174) +
      node(207, 60, 'x86-64', 2) + arrow(240, 47, 248) +
      node(278, 54, 'Linux', 3) +
      bracket(11, 64, 87) + label(54, 80, 'Trusted') +
      bracket(102, 64, 203) + label(203, 80, 'Proof on the machine model') +
      label(160, 98, ['Front end translates', 'AnTT checks the proof', 'Backend emits bytes', 'Normal exit returns 0'][stage], 'index')
  }
  const bounds = label(56, 14, 'low') + label(264, 14, 'high') +
    tile(56, 34, 96, '3000000000') + tile(264, 34, 96, '4000000000') +
    '<path fill="#291942" d="M55 49h3v7h204v-7h3v10H55zM158 58h4v11h-4z"/>'
  return [
    step('Probe the middle',
      'Suppose we search from 3 billion up to, but excluding, 4 billion. The library promises that `low.midpoint(high)` gives the rounded-down average. The probe lands at 3.5 billion.',
      'The bounds are 3,000,000,000 and 4,000,000,000. The library gives a midpoint of 3,500,000,000.',
      bounds + pointer(160, 54) + tile(160, 79, 106, '3500000000', 'mint') + label(160, 101, 'mid')),
    step('Move past the probe',
      'Assume the probe was too small. A nonempty range gives `low ≤ mid < high`. Adding 1 advances the lower bound without passing the upper bound. This is the one step we verify.',
      'Adding one to the midpoint gives a new lower bound of 3,500,000,001, above low and at most high.',
      bounds + label(160, 27, 'low < high', 'index') + label(67, 64, 'mid') + label(253, 64, 'next low') +
      tile(67, 86, 106, '3500000000', 'mint') + arrow(126, 86, 194) + label(160, 76, '+ 1') +
      tile(253, 86, 106, '3500000001', 'mint')),
    step('Trust the translation',
      'The compiler’s front end translates the program to an intermediate form called MIR. We trust this translation. The proof about what the program does starts at MIR.',
      'The pointer marks the trusted translation from source to MIR. The backend theorem starts at MIR.', chain(0)),
    step('Prove the exit code',
      'Rattle turns the contracts into proof obligations about MIR. The new lower bound equals the number `main` checks for, so it returns 0. AnTT checks the proof.',
      'The pointer marks MIR, where AnTT checks the proof that main returns zero for the example.', chain(1)),
    step('Generate the bytes',
      'The backend produces an x86-64 executable. For this program without foreign code, the backend theorem connects the behavior of those bytes to the verified MIR.',
      'The pointer marks x86-64 code. The backend connects machine behavior to the verified intermediate program.', chain(2)),
    step('Read the result',
      'Under the assumptions of the x86-64 and Linux model, a normal exit reports status 0. The program prints nothing. The model’s agreement with real hardware is tested.',
      'In the Linux model the program exits normally with status zero. The claim covers one update to the lower bound.', chain(3)),
    step('Where does the proof stop?',
      'We assumed the probe was too small. The code only computes the next lower bound. To prove a whole search, we would also need to show that discarding those positions cannot lose a match.',
      'A close-up of ten positions around the split. The probe at 3,500,000,000 marks the last discarded position. The next index starts the remaining range.',
      label(84, 16, 'through mid') + label(236, 16, 'next low') +
      tile(84, 38, 100, '3500000000', 'gray') + arrow(141, 38, 179) + tile(236, 38, 100, '3500000001', 'mint') +
      '<path class="pointer" d="M83 50h2v3h60v6h-2v-4H83zM235 50h2v5H179v4h-2v-6h58z"/>' +
      Array.from({ length: 10 }, (_, i) => {
        const x = 25 + i * 27 + (i >= 5 ? 7 : 0)
        const color = i < 5 ? '#b4a6cd' : '#a9ffe0'
        return `<path fill="#291942" d="M${x} 59h23v18h-23z"/>
          <path fill="${color}" d="M${x + 2} 61h19v14h-19z"/>
          <path fill="#fff9ee" d="M${x + 2} 61h19v2h-19z"/>`
      }).join('') + bracket(25, 80, 131) + bracket(167, 80, 131) +
      label(90, 98, 'discarded') + label(232, 98, 'remaining')),
  ]
}

function inx() {
  // Two sequences use opposite incoming carry bits. A fresh setup separates them.
  const states = [
    [0x7f, 0, 'Start at 127', 'Each square holds one bit. The leftmost bit, bit 7, is clear. Carry starts clear too. Which bits flip when we increment X?'],
    [0x80, 0, 'Cross the sign boundary', 'All seven low bits flip to zero and bit 7 turns on. The result is 128, so N must be 1. The test `next > 128` would miss this exact byte.'],
    [0xfe, 1, 'Set up a second run', 'Start again with X at 254 and carry set. Bit 7 is already on. What happens to the low bit on the first increment?'],
    [0xff, 1, 'Fill the register', 'One more makes 255. Every bit is now set. An ordinary byte addition would need room for the next result, 256.'],
    [0x00, 1, 'Wrap back to zero', 'The low eight bits of 256 are all zero. Z turns on and N turns off. Carry is still 1 because it started at 1. What if it had been clear?'],
    [0x00, 0, 'Repeat with carry clear', 'Repeat the last increment from `$FF`, this time with C at 0. X still wraps to zero, but C stays clear. The carry clause covers both cases.'],
  ]
  const pins = Array.from({ length: 20 }, (_, i) =>
    `M${26 + 14 * i} 6h6v10h-6zM${26 + 14 * i} 96h6v10h-6z`).join('')
  const chip = `<path fill="#8576a6" d="${pins}"/>
    <path fill="#291942" d="M17 14h286v4h4v76h-4v4H17v-4h-4V18h4z"/>
    <path fill="#171b34" d="M17 18h286v76H17V65h5V47h-5z"/>
    <path fill="#4f4167" d="M17 18h286v2H17zM207 27h2v60h-2z"/>
    <path fill="#b4a6cd" d="M24 25h5v5h-5z"/>`
  return states.map(([x, carry, title, body], i) => {
    const hex = '$' + x.toString(16).toUpperCase().padStart(2, '0')
    const bits = x.toString(2).padStart(8, '0')
    const flags = [Number(x === 0), x >> 7, carry]
    const field = (cx, name, value, tone) =>
      tile(cx, 57, 18, value, Number(value) ? tone : 'gray') + label(cx, 80, name, 'screen')
    const picture = chip + label(61, 32, '6502', 'station') + label(149, 32, 'X = ' + hex, 'station') +
      label(254, 32, i === 0 || i === 2 ? 'SETUP' : 'INX', 'station') +
      [...bits].map((bit, j) => field(39 + j * 22, 7 - j, bit, 'mint')).join('') +
      flags.map((value, j) => field(228 + j * 26, 'ZNC'[j], value, 'gold')).join('')
    return step(title, body, `X is ${hex}, binary ${bits}. Z is ${flags[0]}, N is ${flags[1]}, C is ${carry}.`, picture)
  })
}

export const trustDiagrams = {
  'first-contract': contract,
  'first-failure': failure,
  'source-to-silicon': pipeline,
  'verified-inx': inx,
}
