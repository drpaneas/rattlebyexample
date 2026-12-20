import { arrow, bracket, crate, label, pointer, snake, step, tile } from './walk-art.mjs'

// Proofs ask whether a claim follows. Pair the color with a tick or a cross.
function verdict(x, y, valid) {
  const mark = valid
    ? 'M-6 -1h3v2h2v-2h2v-2h2v-2h3v3H4v2H2v2H0v2h-4V2h-2z'
    : 'M-5 -5h3v2h1v1h2v-1h1v-2h3v3H3v1H2v2h1v1h2v3H2V3H1V2h-2v1h-1v2h-3V2h2V1h1v-2h-1v-1h-2z'
  return `<g transform="translate(${x} ${y})">
    <path fill="#291942" d="M-7 -10H7v3h3V7H7v3H-7V7h-3V-7h3z"/>
    <path fill="${valid ? '#a9ffe0' : '#ff93a3'}" d="M-6 -8H6v2h2V6H6v2H-6V6h-2V-6h2z"/>
    <path fill="#291942" d="${mark}"/></g>`
}

function contract() {
  function call(x, n) {
    const allowed = n < 255
    const result = allowed ? 'returns ' + (n + 1) : 'no call'
    const valid = allowed && n + 1 === 255
    const reason = !allowed ? 'requires fails' : valid ? 'last_step ok' : 'last_step fails'
    return tile(x, 21, 86, 'next(' + n + ')') + label(x, 46, result) +
      verdict(x, 68, valid) + label(x, 91, reason)
  }
  function crossing(n, returning = false) {
    const allowed = n < 255
    const path = returning ? arrow(217, 51, 103) : arrow(103, 51, allowed ? 217 : 145)
    return label(63, 24, 'last_step') + label(257, 24, 'next') +
      tile(63, 51, 68, returning ? n + 1 : n, returning ? 'mint' : 'gold') +
      tile(257, 51, 68, allowed ? `${n} + 1` : '—', allowed ? 'lilac' : 'gray') +
      path + (allowed ? snake(160, 21, 1.5) : verdict(160, 51, false)) +
      label(106, 84, returning ? 'ensures' : 'requires', 'index') +
      label(207, 84, returning ? '255 = 254 + 1' : `${n} < 255`, 'large')
  }
  return [
    step('Who checks the input?',
      'The caller wants to pass 254 to `next`. Its first job is to prove `254 < 255`. That leaves room for one more. What can the caller expect back?',
      'The caller supplies 254, which meets the requirement.', crossing(254)),
    step('Send the promise back',
      'Now `next` owes the caller a proof. If it returns, its answer equals the input plus one. That gives `last_step` exactly the 255 it promised.',
      'The postcondition gives the caller 254 plus 1, or 255.', crossing(254, true)),
    step('Try calling with 255',
      'The caller would have to show `255 < 255`. The build rejects this call before the program runs. What happens if we go down to 253?',
      'The argument 255 fails the precondition. No call takes place.', crossing(255)),
    step('Check both promises',
      'With 253, the call is allowed and the answer is 254. Now the caller has a problem. It promised to return 255. Which line would you change to keep that promise?',
      '254 works. 255 breaks the precondition. 253 is allowed but gives 254, which breaks the caller’s promise.',
      call(57, 254) + call(160, 255) + call(263, 253)),
  ]
}

function predecessor() {
  function stairs(n) {
    const x = (i) => 48 + i * 32
    const y = (i) => 84 - i * 6
    const result = Math.max(0, n - 1)
    let blocks = ''
    for (let i = 0; i <= 7; i++) {
      const shade = i === result ? 'mint' : i === n ? 'gold' : 'gray'
      blocks += `<path fill="#8576a6" d="M${x(i) - 15} ${y(i)}h30V101h-30z"/>` +
        tile(x(i), y(i), 32, i, shade)
    }
    const direction = n ? arrow(x(n) - 6, y(n) - 17, x(result)) : ''
    return blocks + direction + snake(x(n), y(n) - 35) +
      label(132, 20, `predecessor(${n})`) + label(132, 39, `return ${result}`, 'large')
  }
  return [
    step('Take one step down',
      'Start on 7. The test `n == 0` is false, so we subtract 1 and land on 6. How low can this branch take us?',
      'Starting at 7, step down to 6.', stairs(7)),
    step('Reach the bottom',
      'One is the smallest positive input. Subtracting 1 lands exactly on zero. What if we start there?',
      'Starting at 1, step down to 0.', stairs(1)),
    step('Stay on zero',
      'At zero we return 0 immediately. No subtraction runs. Both paths finish with a value, even at the bottom of the staircase.',
      'At zero the first branch returns zero without stepping down.', stairs(0)),
  ]
}

function references() {
  function counter(stage) {
    const before = stage === 0
    const reading = stage === 2
    const dial = `<path fill="#291942" d="M136 30h48v4h4v42h-4v4h-48v-4h-4V34h4z"/>
      <path fill="#8576a6" d="M136 34h48v42h-48z"/>
      <path fill="#171b34" d="M140 38h40v34h-40z"/>
      <path fill="#dcc1ff" d="M136 34h48v2h-48zM134 52h4v6h-4zM182 52h4v6h-4z"/>
      <g transform="translate(160 55) scale(2)">${label(0, 0, before ? 8 : 9, 'station')}</g>`
    const old = reading ? snake(70, 39, 2) :
      label(70, 27, 'count.old') + tile(70, 55, 54, 8) + arrow(126, 55, 103)
    const current = before ? '' :
      label(250, 27, reading ? 'count.now' : 'count.new') + tile(250, 55, 54, 9, 'mint') + arrow(194, 55, 217)
    return label(160, 17, 'n', 'large') + dial + old + current +
      label(160, 92, reading ? 'read(&n)' : 'bump(&mut n)')
  }
  return [
    step('Remember the starting value',
      'Lend `n` to `bump`. The proof calls the starting value `count.old`. With 8 on the dial, can we safely add one?',
      'The one counter starts at 8. Its entry value is 8.', counter(0)),
    step('Turn the dial',
      'Eight is below 255, so the increment fits. When the borrow ends, `count.new` is 9. Both names describe the same counter at different times.',
      'The entry value is 8 and the exit value is 9. The dial now reads 9.', counter(1)),
    step('Read it back',
      'Now `read` borrows the counter to look at it. Its contract needs just one value, `count.now`. We get 9 back and the dial stays on 9.',
      'The shared borrow reads the current value 9.', counter(2)),
  ]
}

function clauses() {
  function coins(x, n) {
    let pile = ''
    for (let i = 0; i < n; i++) {
      pile += `<g transform="translate(${x} ${79 - 10 * i})">
        <path fill="#291942" d="M-13 0h26v2h3v8h-3v2h-26v-2h-3V2h3z"/>
        <path fill="#efa453" d="M-14 3h28v6h-28z"/>
        <path fill="#ffe49b" d="M-12 2h24v4h-24zM-10 6h3v3h-3zM6 6h3v3H6z"/>
        <path fill="#fff9ee" d="M-10 2h6v2h-6z"/></g>`
    }
    return pile + label(x, 66 - 10 * (n - 1), n, 'large')
  }
  const split = (a, b) => coins(66, a) + coins(111, b) +
    label(192, 24, 'sum', 'index') + label(192, 46, `${a} + ${b} = 7`, 'large') + verdict(254, 46, a + b === 7) +
    label(192, 66, 'ordered', 'index') + label(192, 85, `${a} ≤ ${b}`, 'large') + verdict(254, 85, a <= b)
  return [
    step('Split seven coins',
      'The first pile gets `7 / 2`, or 3. That leaves 4 for the second pile. Both promises hold. Which one would we break by swapping the piles?',
      'Piles of 3 and 4 add to 7, with the smaller one first.', split(3, 4)),
    step('Swap the piles',
      'We still have all seven coins, so `sum` holds. But now 4 comes before 3. A proof of `ordered` would fail.',
      'Piles of 4 and 3 still add to 7 but fail the order check.', split(4, 3)),
    step('Can the gap grow?',
      'What about 2 and 5? Both promises hold again. The code gives us 3 and 4, but can a caller prove the piles are nearly equal from these two clauses alone?',
      'Piles of 2 and 5 also meet both promises, despite a gap of 3.', split(2, 5)),
  ]
}

function openGoals() {
  function edge(count, showSum) {
    const x = (n) => 57 + 51 * (n - 252)
    const sum = count + 1
    let row = ''
    for (let n = 252; n <= 255; n++) {
      const tone = n === count ? 'gold' : showSum && n === sum ? 'mint' : 'gray'
      row += tile(x(n), 57, 46, n, tone)
    }
    const outside = `<path fill="none" stroke="var(--title)" stroke-width="2" stroke-dasharray="4 3"
      d="M238 45h46v24h-46z"/>` + label(x(256), 57, '256', 'large')
    const action = showSum ? arrow(x(count), 35, x(sum)) + label((x(count) + x(sum)) / 2, 22, '+1') :
      pointer(x(count), 43)
    return row + outside + action + bracket(34, 73, 199) +
      label(134, 91, 'end of u8') + label(261, 84, 'outside')
  }
  return [
    step('Look for the largest input',
      'Cover up the `requires` line for a moment. Our job is to show that adding 1 will always fit in a byte. Try the largest byte, 255.',
      'The last four byte values are 252 through 255. Start at 255.', edge(255, false)),
    step('Step past the edge',
      'The sum would be 256. That one example rules out a proof for every byte. What input must we exclude?',
      'One step beyond 255 lands on 256, outside the byte range.', edge(255, true)),
    step('Restore the bound',
      'With `count < 255`, the worst case becomes `254 + 1`. Even that fits. The arithmetic tactic `omega` can use the bound to settle the goal.',
      'The largest permitted input is now 254. Adding one reaches 255.', edge(254, true)),
  ]
}

function localProofs() {
  // Start with two full bars. Each pixel of width stands for one unit.
  function bars(stage) {
    function bar(y, width, tone) {
      return `<path fill="#291942" d="M30 ${y - 10}h259v20H30z"/>
        <path fill="#ded8ee" d="M32 ${y - 8}h255v16H32z"/>
        <path fill="${tone}" d="M32 ${y - 8}h${width}v16H32z"/>
        <path fill="#fff9ee" d="M32 ${y - 8}h${width}v2H32z"/>`
    }
    if (stage === 2) {
      return label(160, 21, 'left + right') + bar(48, 127, '#ffe49b') +
        '<path fill="#a9ffe0" d="M159 40h127v16H159z"/><path fill="#fff9ee" d="M159 40h127v2H159z"/>' +
        label(95, 48, 127, 'value') + label(222, 48, 127, 'value') +
        pointer(286, 37) + label(143, 81, '254 < 256', 'large') + verdict(202, 81, true)
    }
    const width = stage === 0 ? 255 : 127
    return label(160, 17, stage === 0 ? 'largest inputs' : 'after division') +
      bar(41, width, '#ffe49b') + bar(73, width, '#a9ffe0') +
      label(32 + width / 2, 41, stage === 0 ? 'a = 255' : 'left = 127', 'value') +
      label(32 + width / 2, 73, stage === 0 ? 'b = 255' : 'right = 127', 'value')
  }
  return [
    step('Fill both bars',
      'Set both inputs to 255. Each fills a whole byte. Adding them now would take more room than we have. Which operation happens first?',
      'Both inputs have the largest possible value, 255.', bars(0)),
    step('Halve each input',
      'Integer division drops the remainder. Even a full bar shrinks to 127, so we have an upper bound for each half.',
      'Each half occupies 127 units of a bar that can hold 255.', bars(1)),
    step('Reuse the proof',
      'The two halves fit together with one unit to spare. `prove!` asks us to establish the bound here. The next line needs that same fact, now called `known.prove`.',
      'The largest possible sum is 254, one below 255.', bars(2)),
  ]
}

function testing() {
  function check(input, expected) {
    const allowed = input % 2 === 0
    const assertion = allowed ? input / 2 + ' == ' + expected : 'no run'
    const outcome = !allowed ? 'blocked' : input / 2 === expected ? 'passes' : 'panics'
    return label(82, 17, 'build') + label(238, 17, 'test') +
      tile(82, 44, 108, 'half(' + input + ')') + tile(238, 44, 108, assertion, allowed ? 'lilac' : 'gray') +
      (allowed ? arrow(140, 44, 180) : verdict(160, 44, false)) +
      label(82, 79, allowed ? 'even' : 'odd', 'large') + label(238, 79, outcome, 'large')
  }
  function board(stage) {
    const lamps = { '#4f4167': '', '#a9ffe0': '', '#ffc268': '' }
    for (let i = 0; i < 128; i++) {
      const n = 2 * i
      const on = stage === 2 || n === 0 || n === 8
      const color = on ? '#a9ffe0' : stage === 1 && n === 2 ? '#ffc268' : '#4f4167'
      lamps[color] += `M${38 + (i % 16) * 9} ${24 + Math.floor(i / 16) * 9}h6v6h-6z`
    }
    const panel = `<path fill="#291942" d="M32 17h153v3h3v77h-3v3H32v-3h-3V20h3z"/>
      <path fill="#8576a6" d="M32 20h153v76H32z"/>
      <path fill="#171b34" d="M34 22h149v73H34z"/>` +
      Object.entries(lamps).map(([color, d]) => d && `<path fill="${color}" d="${d}"/>`).join('')
    const heading = ['tests', 'untested', 'contract'][stage]
    const value = ['0 and 8', '2', '128 inputs'][stage]
    return panel + (stage === 1 ? '<path class="pointer" d="M45 6h10v3h-2v3h-2v3h-2v-3h-2V9h-2z"/>' : '') +
      snake(241, 15, 1.5) + label(241, 53, heading) + label(241, 76, value, 'large')
  }
  return [
    step('Start with a passing test',
      'The build checks that 8 is even. When the test runs, it compares the answer with 4. Which step would catch an odd input?',
      'The build accepts the even input 8. The test compares 4 with 4 and passes.', check(8, 4)),
    step('Pass 7',
      'The caller must prove that 7 is even. The build stops here. Neither test runs.',
      'The input 7 fails the precondition during the build. Testing cannot start.', check(7, 4)),
    step('Expect 5',
      'Restore 8 and change the expected answer to 5. The call meets its precondition. This time the test runs and panics because 4 differs from 5.',
      'The build accepts 8. The test compares 4 with 5 and panics.', check(8, 5)),
    step('Look at the test inputs',
      'Restore the original tests. Each lamp represents one even byte, starting with 0, 2, 4, 6, 8. Our tests use 0 and 8. What protects the other 126 answers?',
      'Of 128 even numbers, just 0 and 8 light up for the tests.', board(0)),
    step('Try a different calculation',
      'Suppose we divide by 4 and then multiply by 2. That still gives the right answers for 0 and 8. What happens to 2 when we divide it by 4?',
      'The second lamp represents 2, an input neither test tries.', board(1)),
    step('Cover every even byte',
      'Integer division rounds down. We get `0 × 2 = 0`, yet only 1 doubles to 2. This breaks the contract, so the build stops before the tests run.',
      'All 128 lamps light up to show the inputs covered by the contract.', board(2)),
  ]
}

function twice() {
  function pair(n, showBody) {
    const fits = n < 128
    const spec = label(80, 16, 'specs.twice') +
      tile(50, 44, 44, n, 'lilac') + label(80, 44, '+', 'large') + tile(110, 44, 44, n, 'lilac') +
      bracket(28, 61, 104) + tile(80, 83, 56, n * 2, 'mint')
    if (!showBody) return spec + label(240, 16, 'double') + snake(240, 30, 2) + label(240, 82, '?', 'large')
    const body = label(240, 16, 'double') +
      tile(210, 44, 44, n) + label(240, 44, '×', 'large') + tile(270, 44, 44, 2) +
      (fits ? bracket(188, 61, 104) + tile(240, 83, 56, n * 2, 'mint') + label(160, 83, '=', 'large')
        : verdict(207, 82, false) + label(255, 82, 'blocked'))
    return spec + body
  }
  return [
    step('Start with the promise',
      'The specification adds the count to itself. For 127, that gives 254. What would the caller get if the code used multiplication instead?',
      'The specification adds two copies of 127 to get 254.', pair(127, false)),
    step('Compare the two answers',
      'Multiplying 127 by 2 gives the same 254. We also need to know it fits in a byte. Why does the contract stop us at 127?',
      'The specification and the machine calculation both give 254.', pair(127, true)),
    step('Try the next number',
      'The specification can add 128 and 128 just fine. A byte can’t hold 256, so the precondition rules out `double(128)` before it runs.',
      'The mathematical answer is 256. Calling double with 128 is forbidden.', pair(128, true)),
  ]
}

function cases() {
  function fork(x, y) {
    const less = x < y
    function branch(first) {
      const active = first === less
      const center = first ? 28 : 82
      const direction = first ? -1 : 1
      return `<path fill="${active ? 'var(--accent)' : 'var(--faint)'}" transform="translate(113 55) scale(1 ${direction})"
          d="M26 0h2v26h59v-5l7 6 -7 6v-5H26z"/>` +
        label(175, center - 11, first ? 'true' : 'false') +
        tile(250, center, 72, first ? `y = ${y}` : `x = ${x}`, active ? 'mint' : 'gray') +
        (active ? snake(296, center - 9) : '')
    }
    return tile(70, 55, 86, `${x} < ${y}`) + label(70, 26, 'x < y') + branch(true) + branch(false) +
      '<path class="pointer" d="M113 54h28v2h-28z"/>'
  }
  return [
    step('Follow the upper path',
      'With `x = 2` and `y = 5`, the test succeeds. The code returns `y`. The first proof arm knows `x < y`, so the specification picks `y` too.',
      'Two is less than five. The true branch returns y, or 5.', fork(2, 5)),
    step('Reverse the inputs',
      'Now `5 < 2` is false. The second arm knows `x` is at least as large as `y`. Returning `x` gives us 5 again.',
      'Five is greater than two. The false branch returns x, or 5.', fork(5, 2)),
    step('Which way does a tie go?',
      'Five isn’t less than five. The tie takes the lower path. The second proof arm already covers equality, so two arms are enough.',
      'Five equals five. The false branch returns x.', fork(5, 5)),
  ]
}

function ghostFields() {
  const ghost = `<g transform="translate(73 43) scale(2)">
    <path fill="#291942" d="M-5 -9H5v2h2v2h2V8H5V6H3v2h-6V6h-2v2h-4V-5h2v-2h2z"/>
    <path fill="#dcc1ff" d="M-4 -8H4v2h2v2h2V6H6V4H2v2h-4V4h-4v2h-2V-4h2v-2h2z"/>
    <path fill="#fff9ee" d="M-4 -8H4v2h-8zM-6 -6h2v2h-2z"/>
    <path fill="#291942" d="M-3 -3h2v3h-2zM3 -3h2v3H3z"/>
    <path fill="#ff93a3" d="M-6 0h3v1h-3zM5 0h2v1H5z"/></g>`
  const check = (n) => ghost + crate(73, 78, n) +
    label(191, 21, 'ghost field', 'index') + label(191, 40, `${n} % 2 = 0`, 'large') + verdict(254, 40, n % 2 === 0) +
    label(191, 66, 'new promises', 'index') + label(191, 85, `${n} = 0`, 'large') + verdict(254, 85, n === 0)
  return [
    step('One byte, two claims',
      'The crate holds just the byte 0. The ghost stands for the proof that 0 is even. The model exposes 0 to callers, exactly what `new` promised.',
      'Zero passes the evenness check and matches the constructor’s promise.', check(0)),
    step('Try storing 2',
      'Two is even, so the byte satisfies the type’s rule. The constructor promised zero, and this value breaks that promise. What if we store 3?',
      'Two passes the ghost field check but fails the promised result of zero.', check(2)),
    step('Try storing 3',
      'Three leaves a remainder of 1 when divided by 2. Now both the rule for the type and the promise of the constructor fail.',
      'Three fails both requirements. It is odd and different from zero.', check(3)),
  ]
}

function readings() {
  const values = [6, 4, 8]
  const hits = (list) => list.filter((n) => n > 4).length
  const story = [
    ['Before the first reading', 'Two readings beat the limit of 4. The running count starts at zero, so both hits are still ahead.'],
    ['Read 6', 'One hit moves from the unread list into `count`. Now predict the next row. After we read 4, what will `count` and the number of hits left be?'],
    ['Read 4', 'A reading of 4 only ties the limit. The unread list gets shorter, but it loses no hits. What will happen when the loop reads 8?'],
    ['Read 8', 'The last hit moves into `count`. Nothing remains to read. The equation now tells us that `count` alone is the answer.'],
  ]
  return story.map(([title, body], i) => {
    const count = hits(values.slice(0, i))
    const left = hits(values.slice(i))
    const x = (j) => 57 + 44 * j
    const picture = values.map((n, j) => crate(x(j), 56, n, j >= i ? '' : n > 4 ? 'mint' : 'muted')).join('') +
      (i ? pointer(x(i - 1), 40) : snake(28, 37, 1.25)) +
      (i < values.length ? bracket(x(i) - 16, 75, 44 * (3 - i) - 12) + label(x((i + 2) / 2), 91, 'unread') : '') +
      label(232, 38, 'count + hits left') + label(232, 61, `${count} + ${left} = ${count + left}`, 'large')
    return step(title, body, `After ${i} readings, count is ${count} and ${left} hits remain. The sum is 2.`, picture)
  })
}

function progress() {
  const values = [6, 4, 8]
  const checks = [
    ['Find the countdown', 'Start at index 0. Subtract the index from the length to count the unread entries. What happens to that number after the first hit?'],
    ['Step past 6', 'We found a hit. Two entries remain. The next reading is 4, which ties the limit. Should we advance the index even on a miss?'],
    ['Step past 4', 'Yes. The hit count stays at 1, but now only 8 remains. Skipping the increment on a miss would leave us at 4 forever.'],
    ['Reach the end', 'We have two hits and zero entries left. The loop below isolates the part that makes us finish. The index must advance on every pass.'],
  ]
  return checks.map(([title, body], i) => {
    const x = (n) => 43 + n * 36
    const tiles = values.map((value, n) => crate(x(n), 65, value, n < i ? 'muted' : 'mint')).join('')
    const count = values.slice(0, i).filter(value => value > 4).length
    const end = '<path fill="var(--title)" d="M142 50h3v29h-3z"/><path fill="#6934c9" d="M145 50h20v14h-20z"/>' +
      '<path fill="#ffe49b" d="M145 52h6v5h-6zM157 52h6v5h-6zM151 57h6v5h-6z"/>'
    const picture = tiles + end + pointer(x(i), 49) + label(97, 91, `index = ${i}`) +
      label(232, 33, 'length - index') + label(232, 56, `3 - ${i} = ${3 - i}`, 'large') +
      label(232, 77, 'steps left') + label(232, 95, 'hits = ' + count)
    return step(title, body, `At index ${i} in [6, 4, 8], the hit count is ${count}. ${3 - i} steps to the end.`, picture)
  })
}

function recursion() {
  // Follow the recursive specification from Loop invariants before isolating its size argument.
  const values = [6, 4, 8]
  const calls = [
    ['Count three readings', 'The first reading is 6. That gives one hit. To finish the count, we need the answer for the shorter list `[4, 8]`.'],
    ['Count two readings', 'Four ties the limit, so it contributes zero. The next call has just one reading left. Even a miss makes the list shorter.'],
    ['Count one reading', 'Eight adds one hit. What remains after we take the first reading from a list of length one?'],
    ['Reach the empty list', 'An empty list contains zero hits. This is the base case. We know the answer without making another call.'],
    ['Return to [8]', 'Add the one hit from 8 to the zero from the empty list. The answer for `[8]` is 1.'],
    ['Return to [4, 8]', 'Four contributes zero, so the answer is still 1. Can you finish the original count?'],
    ['Finish the count', 'Six adds one more hit, bringing the total to 2. The sizes fell from 3 to 2 to 1 to 0. The function `down` below isolates that countdown.'],
  ]
  return calls.map(([title, body], i) => {
    const top = Math.abs(values.length - i)
    let stack = ''
    for (let n = values.length; n >= top; n--) {
      const color = n !== top ? '#dcc1ff' : i < values.length ? '#ffe49b' : '#a9ffe0'
      const items = values.slice(values.length - n)
      stack += `<g transform="translate(66 ${10 + n * 23})">
        <path fill="#291942" d="M2 0h98v2h2v18h-2v2H2v-2H0V2h2z"/>
        <path fill="${color}" d="M2 2h98v18H2z"/>
        <path fill="#fff9ee" d="M2 2h98v2H2z"/>
        <path fill="#291942" opacity=".22" d="M2 17h98v3H2z"/>
        ${label(51, 11, '[' + items.join(', ') + ']', 'value')}</g>`
    }
    const current = values.slice(values.length - top)
    const hits = current.filter(value => value > 4).length
    const result = i < values.length ? 'size = ' + top : 'return ' + hits
    return step(title, body, `Counting [${current.join(', ')}], ${result}. ${values.length - top} larger calls waiting.`,
      stack + snake(40, 13 + top * 23) + label(233, 21 + top * 23, result, 'large'))
  })
}

export const proofDiagrams = {
  'requires-and-ensures': contract,
  'total-functions': predecessor,
  'reference-contracts': references,
  'named-clauses': clauses,
  'open-goals': openGoals,
  'local-proofs': localProofs,
  testing,
  specifications: twice,
  'branch-proof': cases,
  'ghost-fields': ghostFields,
  'loop-invariants': readings,
  'termination-measures': progress,
  'recursive-proofs': recursion,
}
