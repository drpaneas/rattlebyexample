import { arrow, bracket, crate, label, pointer, snake, step, tile } from './walk-art.mjs'

function hello() {
  function computer(phase) {
    return `<path fill="#291942" d="M124 12h134v4h4v60h-4v4H124v-4h-4V16h4zM175 80h32v9h-32zM154 89h74v6h-74z"/>
      <path fill="#b4a6cd" d="M124 16h134v60H124zM179 80h24v9h-24z"/>
      <path fill="#e4ddf0" d="M124 16h134v3H124zM124 19h3v57h-3z"/>
      <path fill="#171b34" d="M130 22h122v46H130z"/>
      <path fill="#3addbd" d="M241 71h8v3h-8z"/>
      <path fill="#ffe49b" d="M${phase === 1 ? 232 : 140} ${phase === 2 ? 48 : 30}h6v12h-6z"/>` +
      (phase ? label(184, 36, 'Hello, world!', 'station') : '') +
      snake(66, 32, 2) + label(66, 78, ['main()', 'println!', 'newline'][phase], 'large')
  }
  return [
    step('Start in main', 'The terminal is waiting. The program starts inside the braces of `main`. The first instruction calls `println!`.',
      'An empty terminal with the cursor at the start of the first line.', computer(0)),
    step('Which marks get printed?', 'The quotes tell Rattle where the text starts and ends. The comma and exclamation mark are inside the quotes, so you see both.',
      'The first line reads Hello, world! without quotes.', computer(1)),
    step('Watch the cursor', 'The `ln` in `println!` means the call also ends the line. Where would a second message begin?',
      'The cursor is now at the left edge of the next line.', computer(2)),
  ]
}

function values() {
  const thermometer = `<path fill="#291942" d="M55 14h10v3h3v53h4v5h3v13h-4v4h-5v3H54v-3h-5v-4h-4V75h3v-5h4V17h3z"/>
    <path fill="#fff9ee" d="M55 18h10v55H55z"/>
    <path fill="#9154ee" d="M57 60h6v12h4v4h4v10h-4v4H53v-4h-4V76h4v-4h4z"/>
    <path fill="#dcc1ff" d="M53 78h4v4h-4z"/>
    <path class="pointer" d="M68 26h6v2h-6zM68 42h10v2H68zM68 59h6v2h-6z"/>` +
    label(88, 43, '0') + label(88, 60, '-3', 'index')
  const rows = [
    ['celsius', '-3', 'i32'],
    ['samples', '8', 'u8'],
    ['freezing', 'true', 'bool'],
  ]
  const scenes = [
    ['Below zero', 'A reading of `-3` needs a minus sign. The `i` in `i32` tells us this integer can represent negative temperatures.'],
    ['Count the readings', 'The count is 8. A single unsigned byte, `u8`, has room for counts from 0 to 255. Could we put the temperature in that same type?'],
    ['Ask a yes or no question', '`-3` is too small for a `u8`. We keep it signed and test `-3 <= 0`. This gives a third kind of value, the Boolean `true`.'],
  ]
  return scenes.map(([title, body], i) => {
    const visible = rows.slice(0, i + 1)
    const panel = visible.map(([name, value, type], j) => {
      const y = 24 + j * 31
      return label(152, y, name) + tile(215, y, 56, value, j === i ? 'mint' : 'lilac') + label(268, y, type)
    }).join('')
    return step(title, body, visible.map(([name, value, type]) => `${name} is ${value} (${type}).`).join(' '),
      thermometer + panel)
  })
}

function score() {
  const coin = `<g transform="translate(239 21)">
    <path fill="#291942" d="M5 0h10v3h3v3h2v10h-3v3h-3v2H5v-3H2v-3H0V6h2V3h3z"/>
    <path fill="#efa453" d="M6 2h8v3h2v3h2v6h-3v3H5v-3H2V7h2V5h2z"/>
    <path fill="#ffe49b" d="M6 3h7v3h2v7h-3v2H6v-2H4V6h2z"/>
    <path fill="#fff9e6" d="M6 5h4v3H6z"/></g>`
  function game(n) {
    return label(78, 28, 'start') + tile(78, 55, 62, 10) +
      (n ? label(204, 28, 'score') + tile(204, 55, 62, n, 'mint') : '') +
      (n === 10 ? arrow(116, 55, 166) : '') +
      (n === 15 ? label(249, 30, '+5', 'large') : coin) +
      snake(n === 15 ? 249 : 143, 72, 1.5)
  }
  return [
    step('Keep a starting score', 'The player starts with 10 points. We want to show the original score at the end, so we give it a name, `start`.',
      'Only start has a value, 10. A coin is waiting.', game(0)),
    step('Copy the number', '`let mut score = start` gives the player a score they can change. Both names now hold 10. What will collecting a coin do to `start`?',
      'The number 10 is copied from start into score.', game(10)),
    step('Collect five points', 'Only `score` is on the left of `+=`. Its new value is 15. The original 10 is still there for the first half of the printout.',
      'Start still holds 10. Score has increased to 15.', game(15)),
  ]
}

function hours() {
  function clock(x, quarter) {
    return `<g transform="translate(${x} 49)">
      <path fill="#291942" d="M-12 -26h24v4h6v4h4v6h4v24h-4v6h-4v4h-6v4h-24v-4h-6v-4h-4v-6h-4v-24h4v-6h4v-4h6z"/>
      <path fill="${quarter ? '#fff9ee' : '#a9ffe0'}" d="M-10 -23h20v4h6v4h3v5h4v20h-4v5h-3v4h-6v4h-20v-4h-6v-4h-3v-5h-4v-20h4v-5h3v-4h6z"/>
      ${quarter ? '<path fill="#ffe49b" d="M0 -23h10v4h6v4h3v5h4V0H0z"/>' : ''}
      <path fill="#291942" d="M-1 -21h2v4h-2zM-1 17h2v4h-2zM-21 -1h4v2h-4zM17 -1h4v2h-4zM-2 -2h4v4h-4zM-1 -15h2V0h-2z${quarter ? 'M0 -1h15v2H0z' : ''}"/>
    </g>` + label(x, 87, quarter ? '15 min' : '60 min')
  }
  const first = clock(76, false)
  const both = first + clock(160, false)
  return [
    step('Spend an hour', 'You have 135 minutes. One full turn of the minute hand costs 60 minutes. That’s the value of `MINUTES_PER_HOUR`. How many minutes are left?',
      'One 60-minute turn out of 135 minutes.', first + label(205, 48, '135 - 60 = ?', 'large')),
    step('Can we fit another?', 'We have 75 minutes left. That’s enough for a second hour. Integer division, `135 / 60`, counts just the two complete turns.',
      'Two full turns use 120 minutes.', both + label(244, 49, '2 hours', 'large')),
    step('Keep the last quarter', 'The remaining 15 minutes make a quarter turn. The expression `135 % 60` gives us that leftover time. Both calculations use the same constant.',
      'Two complete turns and one quarter turn add up to 135 minutes.', both + clock(244, true)),
  ]
}

function arithmetic() {
  // The number line uses one SVG unit per integer up to 280. The wider
  // type continues past its visible end, even after the right edge of the sum.
  function ruler(wide, done) {
    const end = wide ? 291 : 255
    return `<g transform="translate(16 0)">
      <path fill="#291942" d="M0 42h${end}v20H0z"/>
      <path fill="#ffe49b" d="M2 44h198v16H2z"/>
      <path fill="#a9ffe0" d="M202 44h${wide ? 78 : 51}v16h-${wide ? 78 : 51}z"/>
      <path fill="#b95d64" d="M254 34h2v36h-2z"/>
      ${wide ? '<path fill="#291942" d="M291 46l7 6 -7 6z"/>' :
        '<path fill="#b95d64" d="M259 51h5v2h-5zM267 51h5v2h-5zM275 51h5v2h-5z"/>'}
      ${label(100, 52, 200, 'value')}${label(240, 24, '+80', 'large')}${label(255, 80, 255)}
      ${label(5, 80, 0)}${label(200, 80, 200)}${done ? label(280, 80, 280, 'index') : ''}
      ${label(100, 24, wide ? 'u16' : 'u8', 'large')}${bracket(200, 32, 80)}
    </g>`
  }
  return [
    step('How much room is left?', 'A byte stops at 255. Starting at 200 leaves room for 55 more. Follow the bracket to see how far an extra 80 would take us.',
      'An addition of 80 would extend 25 past the end of the byte scale.', ruler(false, false)),
    step('Extend the scale first', 'Cast both numbers to `u16`. They’re still 200 and 80, but the scale now goes all the way to 65,535. The red mark is the old limit.',
      'The same distances now fit on a wider scale.', ruler(true, false)),
    step('Now add', 'The sum lands at 280. If we wrote `(a + b) as u16`, the addition would have to fit on the short scale before we could extend it.',
      'The wider addition ends at 280, beyond the old limit of 255.', ruler(true, true)),
  ]
}

function overflow() {
  const policies = [
    ['Start at the last value', 'Here’s a counter with room for one byte. If it already reads 255, where should the next click take it?', '255', 'last'],
    ['Wrap around', '`wrapping_add(1)` works like a clock. One click past the largest value takes us back to 0.', '0', 'wrapping'],
    ['Keep white pixels white', 'For a grayscale pixel, 255 is white and 0 is black. What would wrapping do here? With `saturating_add(1)`, the pixel stays at 255.', '255', 'saturating'],
    ['Report the overflow', 'The last call also starts at 255. This time we want to know whether the number fit. There’s no byte for 256, so `checked_add(1)` returns `None`.', 'None', 'checked'],
  ]
  return policies.map(([title, body, result, name], i) => {
    const dial = `<path fill="#291942" d="M47 22h102v5h6v53h-6v5H47v-5h-6V27h6z"/>
      <path fill="#8576a6" d="M47 27h102v53H47z"/>
      <path fill="#171b34" d="M53 33h90v41H53z"/>
      <path fill="#4f4167" d="M82 33h2v41h-2zM112 33h2v41h-2z"/>` +
      [...result.padStart(3, '0')].map((c, j) => label(68 + j * 30, 54, c, 'station')).join('')
    const display = i === 3 ? tile(98, 54, 92, result, 'lilac') : dial
    const picture = display + label(230, 29, name) + tile(230, 55, 84, i ? '255 + 1' : '255') +
      (i ? arrow(182, 55, 160) : snake(230, 72, 1.25))
    return step(title, body, i ? `Adding one to 255 with ${name} addition gives ${result}.` :
      'A three-digit counter reads 255.', picture)
  })
}

function price() {
  function tag(value) {
    return `<path fill="#291942" d="M170 49h5v-6h5v-6h5v-6h99v4h4v42h-4v4h-99v-6h-5v-6h-5v-6h-5z"/>
      <path fill="#ffe49b" d="M173 51h5v-6h5v-6h5v-5h95v4h2v36h-2v4h-95v-5h-5v-6h-5v-6h-5z"/>
      <path fill="#291942" d="M182 53h6v6h-6z"/>` + label(235, 56, value, 'value')
  }
  const split = label(57, 30, 'dollars') + label(122, 30, 'cents') +
    tile(57, 56, 44, 3) + tile(122, 56, 44, 5, 'mint')
  return [
    step('Split 305 cents', 'Each group of 100 makes one dollar. We have three groups and five cents left. How should those two numbers look on the tag?',
      'Three dollars and five cents. The price tag shows a question mark.', split + tag('?')),
    step('Try it without padding', 'Printing 3, a decimal point and 5 gives `$3.5`. A customer would read that as three dollars and fifty cents. Which digit is missing?',
      'A tag reading $3.5 puts the 5 in the tenths place.', split + tag('$3.5')),
    step('Give the cents two places', 'In `{change:02}` the 2 asks for two places. The 0 fills the empty place on the left. The number is still 5, and the text is now `05`.',
      'The price tag now reads $3.05.', split + tag('$3.05')),
  ]
}

// Line up one guest over each chair. An unmatched guest is easy to spot.
function seating(guests, seats, filled = 0) {
  const x = (i) => 160 + (i - (guests - 1) / 2) * (guests > 6 ? 21 : 37)
  let picture = ''
  for (let i = 0; i < seats; i++) {
    picture += `<g transform="translate(${x(i)} 55)">
      <path fill="#291942" d="M-7 0H7v2h2v17H7v5H4v-5h-8v5h-3v-5h-2V2h2z"/>
      <path fill="#b98aff" d="M-6 2H6v10H-6zM-7 14H7v3H-7z"/>
      <path fill="#dcc1ff" d="M-6 2H6v2H-6zM-8 9h3v5h-3zM5 9h3v5H5z"/>
      <path fill="var(--title)" d="M-7 19h3v5h-3zM4 19h3v5H4z"/>
    </g>`
  }
  for (let i = 0; i < guests; i++) {
    picture += snake(x(i), i < filled ? 48 : 25)
  }
  return picture
}

function party() {
  const guests = seating(5, 4)
  return [
    step('Match guests to seats', 'Five friends want to sit together. Each needs a chair. Can you pair every guest with a seat?',
      'Five guests are lined up over four chairs. The last has no chair.', guests + label(160, 91, '5 guests, 4 seats')),
    step('Which branch runs?', 'The test `5 <= 4` is false. Follow the guest without a chair. The whole party takes the `else` branch.',
      'A bracket singles out the fifth guest. Five is greater than four.', guests + bracket(221, 45, 26) + label(160, 91, '5 <= 4   false')),
    step('Use the answer', 'The branch gives us the text `Full house`. The program stores that answer in `message`. A single print call works for either branch.',
      'The selected message is Full house.', guests + tile(160, 14, 108, 'Full house', 'gold')),
  ]
}

function ticks() {
  const scenes = [
    ['Start at 1', '`1u8..4` gives us 1 first. The print call uses that number in place of `{tick}`.'],
    ['Take the next number', 'The range supplies 2. There’s no need to change `tick` ourselves.'],
    ['Are we done yet?', 'We’ve just printed `tick 3`. The range ends at 4. Will the program print one more tick?'],
    ['Pass the finish line', 'The two dots in `1..4` leave 4 out. With no more values to hand out, the loop ends. The next line prints `go`.'],
  ]
  return scenes.map(([title, body], i) => {
    const x = (n) => 59 + 45 * n
    const flag = `<path fill="var(--title)" d="M175 25h3v53h-3z"/>
      <path fill="#6934c9" d="M178 25h16v13h-16z"/>
      <path fill="#a9ffe0" d="M178 27h7v5h-7zM185 32h7v4h-7z"/>`
    const cells = [1, 2, 3, 4].map((n, j) => crate(x(j), 56, n, j === i && i < 3 ? 'mint' : j < i || j === 3 ? 'muted' : '')).join('')
    const output = i === 3 ? 'go' : `tick ${i + 1}`
    const picture = cells + flag + bracket(x(0) - 16, 75, 122) + label(104, 91, '1..4') +
      tile(263, 56, 68, output, 'mint') + pointer(i === 3 ? 263 : x(i), 40)
    return step(title, body, `The flag stands before 4. The next line printed is ${output}.`, picture)
  })
}

function countdown() {
  function launch(n) {
    return `<path fill="#291942" d="M56 89h92v12H56z"/><path fill="#8576a6" d="M59 91h86v4H59z"/>
      <g transform="translate(78 ${n ? 29 : 6}) scale(2)">
        ${n ? '' : '<path fill="#ff8745" d="M8 30h8v4h-1v3h-2v3h-2v-3H9v-3H8z"/><path fill="#ffe49b" d="M10 30h4v4h-1v2h-2v-2h-1z"/>'}
        <path fill="#291942" d="M11 0h2v2h2v2h2v3h2v4h1v9h2v2h2v8h-3v-2h-4v2H7v-2H3v2H0v-8h2v-2h2v-9h1V7h2V4h2V2h2z"/>
        <path fill="#ffc268" d="M2 23h2v-1h1v4H2zM19 22h1v1h2v3h-3zM11 2h2v2h2v2H9V4h2z"/>
        <path fill="#fff9ee" d="M8 8h8v3h2v11H6V11h2z"/>
        <path fill="#dcc1ff" d="M14 8h2v3h2v11h-3V11h-1zM6 22h12v2H6z"/>
        <path fill="#8576a6" d="M7 24h10v2H7zM9 27h6v2H9z"/>
        <path fill="#291942" d="M10 11h4v1h2v6h-2v1h-4v-1H8v-6h2z"/>
        <path fill="#3addbd" d="M10 13h4v4h-4z"/><path fill="#ecffef" d="M10 13h2v2h-2z"/>
      </g>` + label(228, 29, 'remaining > 0') + label(228, 51, `${n} > 0`, 'large') +
      label(228, 77, n ? `print ${n}` : 'Lift off!', 'large')
  }
  const checks = [
    ['Test before printing', 'The first test is true. Print 3, then subtract 1. Which line runs next?'],
    ['Back to the test', 'The loop checks `remaining > 0` again. Two is greater than zero, so we print 2 and subtract 1.'],
    ['One more pass', 'One is the smallest value that passes the test. That leaves just enough to subtract 1. Will the next test let us print zero?'],
    ['Lift off!', 'Zero isn’t greater than zero. We skip both the print and the subtraction and go straight to the line after the loop.'],
  ]
  return checks.map(([title, body], i) => {
    const n = 3 - i
    return step(title, body, n ? `Rocket on the pad. ${n} is positive. Print ${n}.` :
      'At zero the test fails and the rocket launches.', launch(n))
  })
}

function aisle() {
  const scenes = [
    [1, 'Print the first seat', 'Seat 1 is before the barrier, so we don’t stop. It’s odd, so we don’t skip it either. The print call gets a turn.'],
    [2, 'Cross the aisle', 'Seat 2 is even. `continue` skips the print call for this seat. Where does the loop pick up?'],
    [3, 'Come back for seat 3', 'The next number is 3. It’s odd, so it gets printed. We still visit seats on both sides.'],
    [6, 'Pass three more seats', 'We skip 4, print 5 and skip 6. The next seat is odd. Will it reach the print call?'],
    [7, 'Stop at the barrier', 'Seat 7 hits `break` before we check whether it’s even. That ends the entire loop. Seats 8 and 9 never get a turn.'],
  ]
  return scenes.map(([seat, title, body]) => {
    const x = (n) => 44 + 43 * Math.floor((n - 1) / 2)
    const y = (n) => n % 2 ? 26 : 84
    const printed = [1, 3, 5].filter(n => n <= seat).join(' ')
    let picture = ''
    for (let n = 1; n <= 9; n++) {
      const color = n > seat ? 'gray' : n % 2 && n < 7 ? 'mint' : 'gold'
      picture += tile(x(n), y(n), 32, n, color)
    }
    const barrier = '<path fill="#291942" d="M147 9h9v92h-9z"/>' +
      '<path fill="#ffc268" d="M149 11h5v12h-5zM149 29h5v12h-5zM149 47h5v12h-5zM149 65h5v12h-5zM149 83h5v12h-5z"/>'
    const marker = `<path class="pointer" d="M-5 0h10L0 -5z" transform="translate(${x(seat)} ${seat % 2 ? 46 : 64}) scale(1 ${seat % 2 ? 1 : -1})"/>`
    picture += barrier + snake(x(seat), 47) + marker + label(266, 44, 'printed') + label(266, 63, printed, 'large')
    return step(title, body, `At seat ${seat}. Printed seats so far are ${printed}. The closure starts at 7.`, picture)
  })
}

function smaller() {
  const crowd = seating(12, 8)
  return [
    step('Try the first table', 'Five guests, four chairs. The call `smaller(5, 4)` gives us 4. Can we reuse the same function for a bigger table?',
      'Four of the five guests can sit at the first table.', seating(5, 4, 4) + label(160, 90, 'smaller(5, 4) = 4')),
    step('Change both inputs', 'The program calls `smaller(12, 8)`. Twelve guests came, but only eight chairs are ready. Which number limits how many can sit?',
      'Twelve guests wait in front of eight chairs.', crowd + label(160, 90, 'smaller(12, 8)')),
    step('Follow the comparison', 'Inside `smaller`, `a` is 12 and `b` is 8. The test `a < b` is false, so we take the branch that returns `b`.',
      'Eight guests take a chair and four are left standing.', seating(12, 8, 8) + label(160, 90, '12 < 8   false')),
    step('Return to the caller', 'Back in `main`, `limit` holds 8. Both tables had too few chairs. What should the same function return for 3 guests and 8 chairs?',
      'The helper returns 8 to main, where limit holds 8.', seating(12, 8, 8) + bracket(35, 83, 166) + label(252, 86, 'limit = 8')),
  ]
}

function time() {
  function pair(first, second) {
    return label(105, 26, first) + label(215, 26, second) +
      tile(105, 53, 78, 2) + tile(215, 53, 78, 5, 'mint') +
      bracket(66, 70, 188) + label(160, 86, 'time')
  }
  const display = `<path fill="#291942" d="M88 25h144v4h4v50h-4v4H88v-4h-4V29h4zM94 83h18v6H94zM208 83h18v6h-18z"/>
    <path fill="#b98aff" d="M88 29h144v50H88zM96 21h16v4H96zM116 21h16v4h-16z"/>
    <path fill="#dcc1ff" d="M88 29h144v4H88z"/>
    <path fill="#171b34" d="M94 35h132v37H94z"/>
    <g transform="translate(160 54) scale(2.5)">${label(0, 0, '2:05', 'station')}</g>`
  return [
    step('Split 125 seconds', 'Two minutes use 120 seconds. That leaves five. The function can give us both answers in a single pair.',
      '125 divided by 60 gives 2. The remainder is 5.', pair('125 / 60', '125 % 60')),
    step('Unpack from the left', 'The pair is `(2, 5)`. In `let (minutes, seconds) = time` the first name takes the first value. What would happen if we reversed the names?',
      'Minutes takes 2 from position zero and seconds takes 5 from position one.', pair('minutes', 'seconds')),
    step('Read the clock', 'Swapping the names would show `5:02`. In the program they’re in the right order. Printing adds the leading zero to the seconds.',
      'The pair appears on the clock as 2:05.', display),
  ]
}

function dialect() {
  // Show the bits from most significant to least significant, independent
  // of the order a particular computer uses to store the bytes in memory.
  function byte(x, n, tone) {
    return [...n.toString(2).padStart(8, '0')].map((c, i) =>
      tile(x + i * 17, 52, 16, c, c === '1' ? tone : 'gray')).join('')
  }
  const low = byte(181, 2, 'mint') + bracket(173, 70, 135) + label(240, 85, '2')
  const high = byte(20, 1, 'gold') + bracket(12, 70, 135) + label(79, 85, '1 × 256')
  return [
    step('Read two bytes', 'The two lit bits stand for 256 and 2. Add them to get 258. Each group of eight bits makes one byte.',
      'The high byte is 00000001. The low byte is 00000010. Together they represent 258.', high + low + label(160, 21, 'u16 = 258', 'large')),
    step('Keep the low byte', 'With this dialect selected, `value as u8` keeps the eight bits on the right. The bit worth 256 disappears. What number is left?',
      'Only the low eight bits remain. They represent 2.', low + label(240, 23, 'u8') + snake(80, 35, 2)),
    step('Make the cut explicit', 'Plain Rattle asks us to prove the value fits. We can first take the remainder after dividing by 256. That leaves exactly the low byte.',
      '258 divided by 256 leaves 2. This remainder fits in one byte.', low + label(240, 23, 'u8') + tile(74, 52, 102, '258 % 256') + arrow(131, 52, 165)),
  ]
}

function samples() {
  function row(index, value) {
    const cells = [3, value, 8].map((n, i) => {
      const x = 70 + 50 * i
      return label(x, 81, i, 'index') + crate(x, 55, n, index === i ? 'mint' : '') +
        (index === i ? pointer(x, 38) : '')
    }).join('')
    return cells + label(247, 41, 'length') + tile(247, 65, 40, 3, 'lilac')
  }
  return [
    step('Find position 1', 'There are three samples. The numbers under the crates are their indices. Which value will `samples[1] = 7` replace?',
      'The values are 3, 5 and 8 at indices 0, 1 and 2.', row(null, 5)),
    step('Count from zero', 'Index 0 holds 3. Move one place to the right to reach index 1. Its current value is 5.',
      'The pointer is over the middle crate, which holds 5.', row(1, 5)),
    step('Replace just that value', 'Now the middle crate holds 7. Both neighbors stayed put. The type `[u8; 3]` tells us the array still has exactly three slots.',
      'The values are now 3, 7 and 8. The length remains 3.', row(1, 7)),
  ]
}

function slices() {
  const x = (i) => 101 + i * 46
  function row(start, end) {
    const cells = [10, 20, 30, 0].map((n, i) => {
      const selected = i >= start && i < end
      return label(x(i), 18, i, 'index') + crate(x(i), 46, n, selected ? 'mint' : 'muted') +
        (selected ? label(x(i), 83, i - start, 'index') : '')
    }).join('')
    const size = end - start
    const range = size ? bracket(x(start) - 17, 65, 46 * size - 12) :
      `<path class="pointer" d="M${x(start) - 24} 29h2v40h-2z"/>${label(x(start) - 23, 83, 'empty')}`
    return label(48, 18, 'row') + label(48, 83, 'slice') + cells + range
  }
  return [
    step('Borrow the middle',
      '`1..3` starts at index 1 and stops just before 3. Your slice sees 20 and 30. Its first byte, `middle[0]`, is the very same byte as `row[1]`.',
      'Row indices 1 and 2 become slice indices 0 and 1, with values 20 and 30.', row(1, 3)),
    step('Borrow a single zero',
      '`3..4` gives you one byte. Its value happens to be zero. The helper has a byte to return, so you get `Some(0)`.',
      'Row index 3 becomes slice index 0, with value 0.', row(3, 4)),
    step('Stop where you started',
      '`3..3` starts and stops at the same boundary. There’s no first byte to read, so the helper returns `None`.',
      'An empty slice at the boundary before row index 3.', row(3, 3)),
  ]
}

function history() {
  function stack(pages, popped = false) {
    return `<path fill="#291942" d="M61 79h84v6H61z"/><path fill="#b98aff" d="M63 80h80v2H63z"/>` +
      pages.map((p, i) => crate(103, 65 - 28 * i, p, i ? 'mint' : '')).join('') +
      label(103, 94, 'history') + snake(55, 55, 1.5) +
      (popped ? `<path class="pointer" d="M124 36h76v-5l8 6 -8 6v-5h-76z"/>` +
        crate(232, 37, 9, 'mint') + label(232, 64, 'Some(9)') + label(232, 94, 'latest')
        : label(226, 55, 'len = ' + pages.length, 'large'))
  }
  return [
    step('Visit page 4', 'Start with an empty vector. After `push(4)`, page 4 is both the first and the last page in your history.',
      'One entry, page 4.', stack([4])),
    step('Follow a link to page 9', '`push(9)` puts the new page on top. If you press Back now, which number should come off the stack?',
      'Page 9 sits on top of page 4.', stack([4, 9])),
    step('Leave page 9', '`pop()` gives us `Some(9)`, the page we just left. Look at the stack. Which page should the browser display now?',
      'Page 9 has moved to latest. Only 4 remains in history.', stack([4], true)),
    step('Display page 4', 'The top of the stack is now page 4. Adding page 9 and then removing it restored the original history.',
      'The history contains one entry, page 4. The browser displays that page.',
      stack([4]) + pointer(103, 50) + tile(226, 84, 100, 'Page 4', 'mint')),
  ]
}

function greeting() {
  const name = tile(205, 24, 66, 'Ada', 'lilac') + label(149, 24, 'name')
  const stages = [
    ['', 'Start empty', 'The original name is already available as borrowed text. `String::new()` gives us somewhere separate to build a greeting.'],
    ['Hello, ', 'Leave a space', 'The first `push_str` copies seven bytes. Can you spot the last one? The empty square after the comma holds a space.'],
    ['Hello, Ada', 'Add the name', 'The next `push_str` copies the three bytes of `Ada` into the greeting. We can still use `name` on its own.'],
    ['Hello, Ada!', 'Finish with one character', 'The last call takes a `char`. Here `!` needs one byte. Another character might need more.'],
  ]
  return stages.map(([text, title, body], i) => {
    const width = Math.max(12, text.length * 22)
    const cells = [...text].map((c, j) => tile(50 + j * 22, 65, 22, c, j === 10 ? 'mint' : j >= 7 ? 'lilac' : 'gold')).join('')
    const picture = name + cells + bracket(39, 81, width) + label(69, 24, `${text.length} bytes`) +
      (i ? '' : label(95, 65, 'empty')) + label(160, 94, 'greeting')
    return step(title, body, `Name stays Ada. Greeting contains ${text.length} bytes${text ? ', “' + text + '”' : ''}.`, picture)
  })
}

function utf8() {
  const word = 'café!'
  const bytes = Buffer.from(word)
  function tape(start, length) {
    let offset = 0
    const x = (i) => 73 + i * 39
    return label(28, 19, 'byte') + label(28, 84, 'char') +
      [...bytes].map((n, i) => label(x(i), 19, i, 'index') +
        crate(x(i), 46, n.toString(16).toUpperCase(), i >= start && i < start + length ? 'mint' : 'muted')).join('') +
      [...word].map((c) => {
        const size = Buffer.byteLength(c)
        const left = x(offset)
        offset += size
        return bracket(left - 15, 64, size * 39 - 9) + label(left + (size - 1) * 19.5, 84, c, 'large')
      }).join('')
  }
  return [
    step('One byte for c', 'Each crate holds one byte, written in hexadecimal. The first three letters each fit in one crate. Their positions and byte offsets agree.',
      'The bytes 63, 61 and 66 encode c, a and f at offsets 0, 1 and 2.', tape(0, 3)),
    step('Two bytes for é', 'The pair `C3 A9` encodes a single `é`. The start is at offset 3. A cut at 4 would separate the two bytes.',
      'The fourth character spans byte offsets 3 and 4.', tape(3, 2)),
    step('Where does ! begin?', 'The exclamation mark is character number 4 when you count from zero, but it starts at byte 5. That’s the number `char_indices()` reports.',
      'The fifth character begins at offset 5, after the two bytes for é.', tape(5, 1)),
  ]
}

function parse() {
  const trials = [
    ['255', 'Ok(255)', 'At the limit', 'All three characters are digits. The number is as large as a `u8` can hold. What if we change just the last digit?'],
    ['256', 'too large', 'One past the limit', 'We still have a valid decimal number, but 256 needs more room. The `Err` branch prints the range error and the loop moves on.'],
    ['4x', 'bad digit', 'A different error', 'The first digit gives us 4. Then we meet `x`. Even a bigger integer type would need a decimal digit here.'],
    ['42', 'Ok(42)', 'Give the next string a turn', 'The two errors belonged to their own inputs. The last string gets a fresh attempt. Both digits are valid and 42 fits.'],
  ]
  return trials.map(([text, outcome, title, body], i) => {
    const x = (n) => 44 + 36 * n
    const digits = [...text].map((c, j) => crate(x(j), 55, c, c === 'x' ? 'muted' : '')).join('')
    const picture = digits + pointer(x(text.length - 1), 39) + arrow(140, 55, 175) +
      label(232, 24, 'u8') + tile(232, 55, 96, outcome, i === 0 || i === 3 ? 'mint' : 'lilac') +
      label(232, 82, '0 to 255')
    return step(title, body, `Parsing “${text}” as a byte gives ${outcome}.`, picture)
  })
}

function words() {
  const line = '  red   green blue  '
  const scenes = [
    ['Pick two words', 'Each dot marks a space. Read from the left. Which words will get through `take(2)`?'],
    ['Ask for the first word', 'The iterator skips the two leading spaces and gives us `red`. How many words do the next three spaces give us?'],
    ['Skip the whole gap', 'Those spaces only separate words. The next request gives us `green`. Do we need to ask the source for one more word?'],
    ['Stop before blue', '`take(2)` has handed out its two words, so it returns `None`. Look at the brackets. Each entry in the vector built by `collect()` points into the original line.'],
  ]
  return scenes.map(([title, body], i) => {
    const source = [...line].map((c, j) => label(46 + j * 12, 37, c === ' ' ? '·' : c, 'large')).join('')
    const first = bracket(64, 48, 36) + tile(82, 74, 52, 'red', 'mint')
    const second = bracket(136, 48, 60) + tile(166, 74, 60, 'green', 'mint')
    const picture = source + (i ? first : snake(46, 59, 1.5)) + (i >= 2 ? second : '') +
      (i === 3 ? tile(252, 74, 54, 'None', 'lilac') : '')
    return step(title, body, ['No slices yet.', 'The first slice covers red.', 'The two slices cover red and green.',
      'The third request returns None. Blue remains in the source.'][i], picture)
  })
}

export const introDiagrams = {
  'hello-world': hello,
  values,
  variables: score,
  constants: hours,
  arithmetic,
  overflow,
  formatting: price,
  'if-else': party,
  'for-loops': ticks,
  'while-loops': countdown,
  'break-and-continue': aisle,
  functions: smaller,
  tuples: time,
  'rust-dialect': dialect,
  arrays: samples,
  slices,
  vectors: history,
  strings: greeting,
  'utf-8': utf8,
  'number-parsing': parse,
  iterators: words,
}
