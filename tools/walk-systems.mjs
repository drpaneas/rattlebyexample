import { arrow, bracket, crate, label, pointer, step, tile } from './walk-art.mjs'

function argumentsList() {
  function row(items, which, result) {
    const x = (i) => 70 + 90 * i
    return items.map((item, i) =>
      tile(x(i), 53, 78, item, i === which ? 'mint' : i < which ? 'gray' : 'gold') +
      label(x(i), 78, i ? 'argument ' + i : 'program')
    ).join('') + pointer(x(which), 39) + label(160, 94, result, 'large')
  }
  return [
    step('Skip the program path',
      'Imagine running `./demo thé cake`. The first `next_bytes()` gives us the program’s own path. Which word will the next call read?',
      'The cursor points at the program path. Two arguments follow, thé and cake.',
      row(['./demo', 'thé', 'cake'], 0, 'next_bytes()')),
    step('Count the first argument',
      'The second call gives us `thé`. The `t` and `h` take a byte each and `é` takes two. That makes four bytes. We never ask for `cake`.',
      'The second call selects thé, four bytes. Cake goes unread.',
      row(['./demo', 'thé', 'cake'], 1, '4 bytes')),
    step('Pass an empty argument',
      'Run it again with just `""`. The second slot exists, so we get `Some`. Its slice has length zero. What if we leave the argument out entirely?',
      'An empty argument occupies the first argument slot and gives a count of zero.',
      row(['./demo', '""'], 1, '0 bytes')),
    step('Leave the argument out',
      'Now the path is the whole list. The second call finds no slot and returns `None`. That’s when the program prints `No argument`.',
      'After the path, the cursor reaches the end of the argument list.',
      row(['./demo'], 1, 'No argument') + label(160, 53, 'end', 'index')),
  ]
}

function environment() {
  function lookup(key, value, found, result) {
    const line = tile(78, 45, 108, key + '=' + value, found ? 'mint' : 'gray')
    const bytes = found && value ? [...value].map((c, i) =>
      crate(169 + 37 * i, 45, c, i ? 'muted' : 'mint')).join('') + pointer(169, 30) :
      tile(224, 45, 114, found ? 'Some(empty)' : 'None', 'lilac')
    return line + arrow(135, 44, 149) + bytes +
      label(78, 78, 'exit status') + tile(224, 81, 60, result, 'mint')
  }
  return [
    step('Check every letter',
      'Look for `MODE` in an environment that only sets `MODEL`. The extra `L` makes it a different key. The lookup misses, so we return 0.',
      'MODEL is a different key. The lookup returns None and the program exits with status 0.',
      lookup('MODEL', 'other', false, 0)),
    step('Check the length',
      'This time `MODE` matches exactly, but there’s nothing after the equals sign. The length check returns 0 before we try to read a byte.',
      'MODE exists with an empty value. The program again exits with status 0.',
      lookup('MODE', '', true, 0)),
    step('Take just one byte',
      'With `MODE=fast`, index 0 holds the letter `f`. Its byte value is 102. The shell gets that number as the exit status. Nothing prints.',
      'The first byte of fast is f. Its value, 102, becomes the exit status.',
      lookup('MODE', 'fast', true, 102)),
  ]
}

function files() {
  function output(path, channel, message, status) {
    // A folded page next to a terminal. The shell receives the status separately.
    return `<path fill="#291942" d="M31 18h60v6h6v6h6v6h6v55H31z"/>
      <path fill="#fff0c1" d="M34 21h53v19h19v48H34z"/>
      <path fill="#ffc268" d="M90 26h4v6h6v5H90z"/>
      <path fill="#b95d64" d="M49 32h24v3H49zM49 43h38v3H49z"/>
      ${label(70, 65, path, 'value')}
      <path fill="#291942" d="M145 25h134v3h3v38h-3v3H145v-3h-3V28h3z"/>
      <path fill="#8576a6" d="M145 28h134v38H145z"/>
      <path fill="#171b34" d="M148 31h128v32H148z"/>
      ${label(212, 15, channel)}${label(212, 47, message, 'station')}
      ${label(212, 85, 'exit status ' + status)}${arrow(115, 47, 136)}`
  }
  const bytes = [...'hello', '\\n'].map((c, i) => crate(60 + 40 * i, 52, c, i === 5 ? 'mint' : '')).join('')
  return [
    step('Find the sixth byte',
      'Open `note.txt`. You can see five letters. The cursor moves to the next line because there’s one more byte after `o`. Does it count?',
      'Five letters spell hello. A newline occupies the sixth crate.',
      bytes + pointer(260, 37) + bracket(44, 71, 232) + label(160, 90, 'note.txt')),
    step('Read the file',
      'Yes. The newline is part of the text, so `text.len()` gives 6. The program writes the count to standard output and returns 0.',
      'Reading note.txt sends 6 bytes as text to standard output and returns status 0.',
      output('note.txt', 'stdout', '6 bytes', 0)),
    step('Try a missing file',
      'Suppose `lost.txt` doesn’t exist. The error goes to standard error. A script can detect the failure by checking for status 1.',
      'A missing file produces a diagnostic on standard error and status 1.',
      output('lost.txt', 'stderr', 'Cannot read…', 1)),
    step('Leave out the path',
      'Without a path, there’s no file to open. The program writes a usage hint to standard error and returns 2. The read never runs.',
      'A missing argument produces a usage hint on standard error and status 2.',
      output('no path', 'stderr', 'Usage…', 2)),
  ]
}

function buffer() {
  const first = 'first line\\n'
  const rest = tile(82, 59, 118, 'second line\\n', 'gray') + tile(82, 85, 118, 'third\\n', 'gray')
  const heading = label(82, 12, 'buffer') + label(238, 12, 'line') + label(238, 61, 'stdout')
  const moved = tile(238, 33, 118, first, 'mint') + arrow(104, 33, 174)
  return [
    step('Read ahead',
      'Suppose all three lines arrive in one read. Each `\\n` marks one newline byte. Which bytes should `read_until` put in `line`?',
      'The buffer holds first line, second line and third, each with a newline. Line and stdout are empty.',
      heading + tile(82, 33, 118, first) + rest + label(238, 33, 'empty') + label(238, 82, 'empty')),
    step('Stop at the first newline',
      'The first newline belongs to `line`. The next byte is the `s` in `second`. It stays in the buffer along with everything after it.',
      'First line and its newline go into line. Two lines remain buffered.',
      heading + rest + moved + label(238, 82, 'empty')),
    step('Write one line',
      '`write_all` gets only the bytes in `line`. Even though the program read ahead, the output ends exactly at the first newline.',
      'Only first line and its newline reach standard output.',
      heading + rest + moved + tile(238, 83, 118, first, 'mint')),
    step('Try a file with no newline',
      'Suppose the whole input is `hello`. We have to reach the end of the input to know the line is complete. The output contains just those five bytes.',
      'The buffer is empty at the end of the input. The line and standard output both contain hello with no newline.',
      heading + label(82, 33, 'end of input') + tile(238, 33, 118, 'hello', 'mint') +
        tile(238, 83, 118, 'hello', 'mint')),
  ]
}

function writes() {
  const text = 'abcde'
  function split(sent) {
    const x = (i) => 74 + 43 * i
    return [...text].map((c, i) => crate(x(i), 53, c, i < sent ? 'mint' : '')).join('') +
      (sent ? bracket(x(0) - 16, 72, 43 * sent - 11) + label(x((sent - 1) / 2), 87, 'sent') : '') +
      (sent < text.length ? bracket(x(sent) - 16, 72, 43 * (5 - sent) - 11) +
        label(x((4 + sent) / 2), 87, 'waiting') + pointer(x(sent), 36) : '')
  }
  return [
    step('Offer five bytes', 'The slice begins at `a`. Suppose the first write succeeds but returns 2. Which letter should the next write start with?',
      'All five bytes abcde are waiting.', split(0)),
    step('Keep the suffix', '`split_at(2)` gives two slices. The first is `ab`, already sent. Pass just the second slice, `cde`, to the next write.',
      'Bytes ab have been sent. The next write starts at c.', split(2)),
    step('Check for an empty slice', 'The second write accepts all three remaining bytes. Splitting `cde` at 3 leaves an empty suffix. The loop ends without a third write.',
      'All five bytes have been sent exactly once.', split(5)),
  ]
}

function threads() {
  // One word, two readers. The result order follows the closure order in join.
  function fork(done, joined = false) {
    return label(44, 25, 'word') + tile(44, 53, 56, 'café') +
      '<path class="pointer" d="M74 52h7V29h8v2h-6v46h6v2h-8V54h-7z"/>' +
      label(155, 13, 'new thread') + tile(155, 30, 128, 'len()', 'lilac') +
      label(155, 61, 'caller') + tile(155, 78, 128, 'chars().count()', 'lilac') +
      (joined ?
        '<path class="pointer" d="M221 29h8v50h-8v-2h6V31h-6z"/>' + arrow(229, 54, 240) +
        tile(273, 54, 62, '(5, 4)', 'mint') + label(273, 17, 'join') :
        arrow(223, 30, 241) + arrow(223, 78, 241) +
        tile(273, 30, 56, done === 2 ? '5' : '?', done === 2 ? 'mint' : 'gray') +
        tile(273, 78, 56, done ? '4' : '?', done ? 'mint' : 'gray'))
  }
  return [
    step('Lend the word twice',
      'Both closures borrow `café` from `main`. One counts bytes. The other counts Unicode scalar values. Which count will be larger?',
      'Two readers share one word. The new thread counts bytes and the caller counts characters.',
      fork(0)),
    step('Suppose the caller finishes first',
      'The caller counts `c`, `a`, `f` and `é`. Its answer is 4. Can `join` return yet?',
      'The caller has finished counting four characters. The byte count is still unknown.',
      fork(1)),
    step('Wait for the other count',
      'The new thread gets 5 because `é` takes two bytes. We now have both answers. Which one goes first in the tuple?',
      'Five bytes and four characters. Both readers have finished.',
      fork(2)),
    step('Put the answers in order',
      'The first closure supplies the first result, even if it finishes last. Both borrows have ended, so `main` can print `café` next to the counts.',
      'Join returns the pair 5, 4 in closure order. The original word is still available.',
      fork(2, true)),
  ]
}

// A closed lock sits beside the worker holding the guard.
function padlock(x, y) {
  return `<g transform="translate(${x - 11} ${y - 14})">
    <path fill="#291942" d="M3 11V4h3V1h10v3h3v7h3v16H0V11z"/>
    <path fill="#dcc1ff" d="M5 11V5h2V3h8v2h2v6h-3V6H8v5z"/>
    <path fill="#ffc268" d="M2 13h18v12H2z"/>
    <path fill="#ffe49b" d="M2 13h18v3H2zM2 16h3v6H2z"/>
    <path fill="#291942" d="M9 16h4v4h-1v3h-2v-3H9z"/>
  </g>`
}

function mutexes() {
  function log(values, holder) {
    const workers = [7, 9].map((n, i) => {
      const y = 31 + 44 * i
      return tile(59, y, 72, 'worker ' + n, n === 7 ? 'gold' : 'mint') +
        (n === holder ? padlock(111, y) : '')
    }).join('')
    const entries = values.map((n, i) => {
      const worker = values[i - i % 2]
      return crate(158 + 37 * i, 54, n, worker === 7 ? '' : 'mint')
    }).join('')
    const pairs = (values.length >= 2 ? bracket(142, 73, 69) : '') +
      (values.length === 4 ? bracket(216, 73, 69) : '')
    const intact = values.join() === '7,0,9,0' || values.join() === '9,0,7,0'
    return workers + label(211, 21, 'log') + entries + pairs +
      (values.length === 4 ? label(211, 91, 'intact = ' + intact) : '')
  }
  return [
    step('Pause after the first push',
      'Suppose the worker with 7 gets the lock first. It writes 7 and pauses. The other worker is ready. Could 9 appear next?',
      'The log contains 7. The worker that wrote it still holds the guard.',
      log([7], 7)),
    step('Finish the pair',
      'The first worker still holds the guard. The other worker has to wait while the first one writes its zero.',
      'The log begins with 7 and 0, written under the same guard.',
      log([7, 0], 7)),
    step('Pass the lock',
      'Returning from `append` drops the guard. The second worker can now take the lock and append 9 and its own zero.',
      'The second worker holds the guard. The log reads 7, 0, 9, 0.',
      log([7, 0, 9, 0], 9)),
    step('Read the finished log',
      'Once both workers finish, `join` returns and we can read all four bytes. The two pairs stayed together on this schedule.',
      'Both guards have been released. The log reads 7, 0, 9, 0 and the pairs are intact.',
      log([7, 0, 9, 0])),
    step('Imagine two separate guards',
      'Go back to the first push. Suppose worker 7 released the guard here and had to take a fresh one to write its zero. Which worker could get the lock next?',
      'In the imagined version the log holds just 7. Both workers are waiting for the free lock.',
      log([7]) + label(211, 91, 'lock free')),
  ]
}

function lockLevels() {
  function orders(levels) {
    const lock = (x, y, name, level) =>
      tile(x, y, 62, levels ? 'level ' + level : 'lock ' + name, level === 3 ? 'gold' : 'lilac')
    return label(111, 14, 'holds') + label(207, 14, 'wants') +
      label(43, 41, 'worker A') + lock(111, 41, 'X', 3) + arrow(146, 41, 172) + lock(207, 41, 'Y', 1) +
      label(43, 80, 'worker B') + lock(111, 80, 'Y', 1) + arrow(146, 80, 172) + lock(207, 80, 'X', 3) +
      label(274, 41, levels ? 'allowed' : 'waits') + label(274, 80, levels ? 'forbidden' : 'waits')
  }
  function counters(locked, atomic, held) {
    return label(91, 24, 'locked tally') + label(232, 24, 'atomic count') +
      tile(91, 55, 74, locked, 'mint') + tile(232, 55, 74, atomic) +
      (held ? padlock(37, 53) : '') +
      (locked === 100 ? label(160, 86, '100 + 100 = 200', 'large') :
        label(91, 84, held ? 'level 0 held' : 'unlocked') + label(232, 84, 'no guard'))
  }
  return [
    step('Spot the deadlock',
      'Worker A holds X and waits for Y. Worker B holds Y and waits for X. Neither will release its lock until it gets the other one. Which order should we rule out?',
      'Worker A wants the lock held by worker B, and worker B wants the lock held by worker A. Each waits for the other.',
      orders(false)),
    step('Give the two locks levels',
      'Give X level 3 and Y level 1. Each new lock must have a lower level than the one held. Worker B can no longer take X while holding Y. A chain of decreasing levels can never circle back.',
      'The order from level 3 to level 1 is allowed. The reverse order from level 1 to level 3 is forbidden.',
      orders(true)),
    step('Try one lock at level zero',
      'The program uses a level 0 lock for one tally and an atomic counter for the other. The first worker has just incremented the locked tally. When will the atomic count catch up?',
      'One worker holds the level 0 lock. The tally is 1 and the atomic count is still 0.',
      counters(1, 0, true)),
    step('Unlock before the next update',
      'The worker releases the guard, then increments the atomic counter. If the other worker has waited so far, both counters now read 1.',
      'At the end of one turn with no other updates, both counts are 1 and the lock is free.',
      counters(1, 1, false)),
    step('Add up both workers’ turns',
      'Each worker contributes 50 to each counter. The order of their turns can vary. Once both workers finish, the two counts add up to exit status 200.',
      'Both counters reach 100. Their sum is 200.',
      counters(100, 100, false)),
  ]
}

function asyncBlock() {
  function pause(ready) {
    return label(160, 17, 'Pause') +
      tile(76, 49, 92, 'poll 1', ready ? 'gray' : 'lilac') + arrow(127, 49, 193) +
      tile(244, 49, 92, 'poll 2', ready ? 'lilac' : 'gray') +
      label(76, 79, 'Pending', 'large') + label(244, 79, ready ? 'Ready(())' : '?', 'large')
  }
  function route(position, result) {
    const stops = ['create', 'await', 'add'].map((name, i) =>
      tile(64 + i * 96, 48, 76, name, i === position ? 'mint' : i < position ? 'gray' : 'gold')
    ).join('')
    return stops + arrow(105, 48, 119) + arrow(201, 48, 215) + pointer(64 + position * 96, 35) +
      bracket(122, 67, 172) + label(64, 84, 'half = 21') + label(208, 84, result)
  }
  return [
    step('Poll a future that pauses',
      'Imagine awaiting `Pause` from the next lesson. Its first poll returns `Pending`, so the block suspends at `.await`. What happens when we poll again?',
      'The first poll of Pause returns Pending. The result of the second poll is hidden.',
      pause(false)),
    step('Poll it again',
      'This time `Pause` returns `Ready(())`. Its output is the empty tuple `()`. The block can run the line after `.await`.',
      'The first poll of Pause returned Pending. The second returns Ready with an empty tuple.',
      pause(true)),
    step('Switch to the block below',
      'Now try a different future. The block captures `half`, which is 21. Creating it leaves the addition for later.',
      'The new future captures 21. Await and addition both lie ahead.',
      route(0, 'before polling')),
    step('Poll the block',
      '`run` polls the block. The empty function `nothing()` finishes as soon as the block polls it. Do we need another poll?',
      'During poll 1, nothing immediately returns Ready with an empty tuple.',
      route(1, 'poll 1   Ready(())')),
    step('Stay in the same poll',
      'The block goes straight on to `21 + 21` and returns `Ready(42)`. The runner takes out the 42 for `main`. This path needs only one poll of the block.',
      'Still in poll 1, the addition produces Ready with the value 42.',
      route(2, 'poll 1   Ready(42)')),
  ]
}

function cancellation() {
  function dispenser(next, copy, tickets, result) {
    const stubs = tickets.map((n, i) =>
      `<g transform="translate(${190 + 50 * i} 32)">
        <path fill="#291942" d="M0 0h46v10h-3v6h3v10H0V16h3v-6H0z"/>
        <path fill="#ffe49b" d="M2 2h42v6h-3v10h3v6H2v-6h3V8H2z"/>
        <path fill="#b95d64" d="M10 3h2v5h-2zM10 11h2v4h-2zM10 18h2v5h-2z"/>
        ${label(26, 13, n, 'value')}
      </g>`
    ).join('')
    return label(53, 19, 'next') + tile(53, 45, 54, next, 'mint') + label(53, 78, 'caller') +
      label(130, 19, 'copy') + tile(130, 45, 54, copy ?? '–', copy == null ? 'gray' : 'lilac') +
      (next === 12 ? arrow(100, 45, 83) : '') + label(238, 19, 'tickets') +
      (stubs || label(238, 45, 'none')) + label(193, 78, result, 'large')
  }
  return [
    step('Poll 1, before the first ticket',
      'The caller’s counter starts at 10. We make a private copy and the first call pauses. Both numbers are still 10.',
      'The caller and the future each have a counter at 10. No ticket is ready.',
      dispenser(10, 10, [], 'Pending')),
    step('Poll 2, between tickets',
      'The first call returns 10 and advances the copy to 11. The second call pauses. What would the caller get back if we stopped here?',
      'Ticket 10 is held inside the future. The private copy is 11, while the caller’s counter is still 10.',
      dispenser(10, 11, [10], 'Pending')),
    step('Drop the future now',
      'Dropping the future discards its copy and the first ticket. The caller gets the counter back at 10, just as `canceled` promised.',
      'Cancellation discards the private state. No tickets are issued and next remains 10.',
      dispenser(10, null, [], 'canceled')),
    step('Try the other ending',
      'Go back to the pause after poll 2. This time we continue. The second ticket is 11. We copy 12 back to `next` and return the sum, `10 + 11`.',
      'A third poll instead completes both tickets. Next becomes 12 and the result is 21.',
      dispenser(12, 12, [10, 11], 'Ready(21)')),
  ]
}

function masks() {
  // Position zero is the rightmost lamp. Keep all eight positions on screen.
  function lamps(value, expression) {
    const row = Array.from({ length: 8 }, (_, i) => {
      const bit = 7 - i
      const x = 34 + i * 36
      const on = (value >> bit) & 1
      return label(x, 20, bit, 'index') +
        `<g transform="translate(${x - 14} 33)">
          <path fill="#291942" d="M4 0h20v3h3v25h-4v5H5v-5H1V3h3z"/>
          <path fill="${on ? '#3addbd' : '#8576a6'}" d="M4 4h20v20H4z"/>
          <path fill="${on ? '#a9ffe0' : '#ded8ee'}" d="M6 4h16v16H6z"/>
          <path fill="#fff9ee" d="M6 4h16v2H6z"/>
          <path fill="${on ? '#ffc268' : '#8576a6'}" d="M7 28h14v3H7z"/>
          ${label(14, 14, on, 'value')}
        </g>`
    }).join('')
    return row + label(160, 84, expression, 'large')
  }
  const first = 1 << 1
  const third = 1 << 3
  const flags = first | third
  return [
    step('Start on the right',
      'The number 1 lights up the rightmost position, bit 0. Where will the light land if we shift it one place left?',
      'Bit 0 is on. The other seven bits are off.', lamps(1, '1u8')),
    step('Make the first mask',
      '`1u8 << 1` gives 2. That’s a mask for just bit 1. Now start from 1 again and shift three places.',
      'Only bit 1 is on. Its value is 2.', lamps(first, '1 << 1')),
    step('Make the second mask',
      'The new mask lights up bit 3. It’s worth 8. Which lights will stay on if we combine the two masks with OR?',
      'Only bit 3 is on. Its value is 8.', lamps(third, '1 << 3')),
    step('Keep either light',
      'OR keeps a light on wherever either mask has a 1. Read the row from left to right to get the first line of output, `00001010`.',
      'Flags has bits 3 and 1 set. The combined value is 10.', lamps(flags, 'mask(1) | mask(3)')),
    step('Test just bit 3',
      'AND keeps a light on only where both inputs have a 1. The result is 8, so `!= 0` gives `true`. The original `flags` still has both lights on.',
      'The test result is 00001000, which is nonzero.', lamps(flags & third, 'flags & mask(3)')),
  ]
}

function simd() {
  const pixels = [0, 10, 254, 255]
  function strip(values, extra) {
    return values.map((n, i) => {
      const x = 64 + i * 64
      return `<g transform="translate(${x - 21} 30)">
        <path fill="#291942" d="M0 0h42v42H0z"/>
        <path fill="#dcc1ff" d="M2 2h38v38H2z"/>
        <path fill="rgb(${n},${n},${n})" d="M4 4h34v34H4z"/>
      </g>` + label(x, 17, extra ? '+2' : 'lane ' + i, 'index') + label(x, 86, n, 'large')
    }).join('')
  }
  return [
    step('Look at four pixels',
      'Each square shows its actual shade of gray. The value 0 gives black and 255 gives white. Which two pixels are already close to the limit?',
      'Four grayscale pixels have brightness levels 0, 10, 254 and 255.', strip(pixels, false)),
    step('Add two in every lane',
      '`splat(2)` makes four copies of 2. The last two sums will be 256 and 257. What would those pixels look like if the values wrapped?',
      'One offset of 2 lines up with each of the four original pixels.', strip(pixels, true)),
    step('Wrap around to black',
      'The `+` in `pixels + offset` wraps each lane on its own. The last two sums become 0 and 1. Trying to brighten those pixels turned them almost black.',
      'Wrapping gives 2, 12, 0 and 1. All four pixels are now very dark.',
      strip(pixels.map((n) => (n + 2) % 256), false)),
    step('Stop at white',
      'Start from the original pixels again. With `saturating_add`, each sum above 255 stops at 255. The two brightest pixels stay bright.',
      'Saturation gives 2, 12, 255 and 255. The last two pixels are white.',
      strip(pixels.map((n) => Math.min(n + 2, 255)), false)),
  ]
}

function firstZero() {
  function scan(bytes, index) {
    const x = (i) => 38 + i * 41
    const end = index === bytes.length
    const cells = bytes.map((n, i) =>
      crate(x(i), 55, n, i === index ? 'mint' : i < index ? 'muted' : '') + label(x(i), 82, i, 'index')
    ).join('')
    const edge = `<path class="pointer" d="M${x(bytes.length) - 20} 33h2v44h-2z"/>`
    const read = end ? 'no read' : 'read ' + bytes[index]
    return cells + edge + pointer(x(index), 39) + (end ? label(x(index), 55, 'end') : '') +
      label(246, 30, 'index < len') + label(246, 51, `${index} < ${bytes.length}`, 'large') +
      label(246, 78, read, 'index')
  }
  const bytes = [8, 4, 0, 6]
  return [
    step('Check before loading',
      'At index 0 the loop checks `0 < 4`. The pointer starts at the first byte. Reading it gives 8. Can we rule out a zero at index 0?',
      'Index 0 lies inside the four-byte slice. The first byte is 8.', scan(bytes, 0)),
    step('Move one byte',
      'Yes. The next check gives `1 < 4`. Adding 1 to the starting pointer moves us to the byte 4. Both bytes so far are nonzero.',
      'Index 1 is also in bounds. Its byte is 4.', scan(bytes, 1)),
    step('Stop on the zero',
      'At index 2 we read 0 and break before incrementing. The two earlier reads tell us this is the first zero. The 6 goes unread.',
      'At index 2 the search finds its first zero and returns 2.', scan(bytes, 2)),
    step('What if the slice ends there?',
      'Search just `[8, 4]`. We reach index 2 again. The loop allows `index ≤ len` at the top. The read needs `index < len`, so we stop and return 2 without reading there.',
      'In the shorter slice, index 2 is the end position. There is no third byte to read.',
      scan(bytes.slice(0, 2), 2)),
  ]
}

function assembly() {
  function register(x, name, bits, tone) {
    const pins = Array.from({ length: 8 }, (_, i) =>
      `<path fill="#8576a6" d="M${x - 37 + i * 10} 30h4v7h-4zM${x - 37 + i * 10} 57h4v7h-4z"/>`
    ).join('')
    return label(x, 17, name) + pins + tile(x, 47, 96, bits, tone)
  }
  function registers(input, moved, returned) {
    const bits = input.toString(2).padStart(8, '0')
    // Show only the low byte. Higher register bits are outside the contract.
    return register(78, 'rdi', bits, 'lilac') +
      register(242, 'rax', moved ? bits : '????????', moved ? 'mint' : 'gray') +
      (moved ? arrow(131, 47, 189) : '') +
      (returned ? label(160, 84, 'return ' + input, 'large') :
        label(160, 84, moved ? 'mov rax, rdi' : 'same(' + input + ')', 'large'))
  }
  return [
    step('Try a nonzero byte',
      'Imagine calling `same(42)`. The low eight bits of `rdi` carry 42. We have no reason to rely on what’s in `rax` yet.',
      'The argument register holds binary 00101010 in its low byte. The result byte is unknown.',
      registers(42, false, false)),
    step('Read the destination first',
      'In `mov rax, rdi`, the destination comes first. The instruction copies the contents of `rdi` into `rax`. What’s left in the original register?',
      'The low bytes of both registers now read 00101010.', registers(42, true, false)),
    step('Return the low byte',
      'The input register still holds 42 in its low byte. After `ret`, the caller gets 42 from `rax`. The Rattle expression `x` gives the same answer.',
      'The caller receives 42 from the result register.', registers(42, true, true)),
    step('Trace the actual call',
      '`main` passes 0. Copying that byte gives exit status 0. The proof has to establish the same rule for all 256 possible input bytes.',
      'For the actual call, a byte of eight zero bits passes through both registers and the exit status is 0.',
      registers(0, true, true)),
  ]
}

export const systemsDiagrams = {
  'command-line-arguments': argumentsList,
  'environment-variables': environment,
  'reading-files': files,
  'buffered-input': buffer,
  'partial-writes': writes,
  threads,
  mutexes,
  'lock-levels': lockLevels,
  'async-blocks': asyncBlock,
  cancellation,
  'bit-shifts': masks,
  simd,
  'unsafe-blocks': firstZero,
  assembly,
}
