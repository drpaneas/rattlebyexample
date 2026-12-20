import { label, snake, pointer, crate, bracket, step, tile, arrow } from './walk-art.mjs'

// A notched ticket. The perforation stays on the right as the ticket moves.
function ticket(x, y, text, paid = false) {
  return `<g transform="translate(${x} ${y})">
    <path fill="#291942" d="M-42 -17h84v2h2v11h-4v8h4v11h-2v2h-84v-2h-2V4h4v-8h-4v-11h2z"/>
    <path fill="${paid ? '#a9ffe0' : '#ffe49b'}" d="M-42 -15h84v9h-4V6h4v9h-84V6h4V-6h-4z"/>
    <path fill="#fff9ee" d="M-42 -15h84v2h-84z"/>
    <path fill="${paid ? '#4098a6' : '#b95d64'}" d="M-42 12h84v3h-84zM28 -15h2v4h-2zM28 -8h2v4h-2zM28 -1h2v4h-2zM28 6h2v4h-2z"/>
    ${label(-5, 0, text, 'value')}
  </g>`
}

function train(x, y) {
  return `<g transform="translate(${x} ${y})">
    <path fill="#291942" d="M-38 -32h4v-3h46v3h6v4h5v6h5v6h7v4h3v9h-76z"/>
    <path fill="#b98aff" d="M-35 -29h49v4h6v6h5v6h7v4h3v3h-70z"/>
    <path fill="#dcc1ff" d="M-32 -33h42v2h-42zM-35 -29h47v2h-47z"/>
    <path fill="#291942" d="M-31 -25h14v11h-14zM-13 -25H1v11h-14zM6 -25h12v5h5v6H6zM-29 -6h12v6h-12zM17 -6h12v6H17z"/>
    <path fill="#a9ffe0" d="M-29 -23h10v7h-10zM-11 -23h10v7h-10zM8 -23h8v5h5v2H8z"/>
    <path fill="#fff9ee" d="M-29 -23h4v2h-4zM-11 -23h4v2h-4zM8 -23h4v2H8z"/>
    <path fill="#ffe49b" d="M-35 -11h58v3h-58zM27 -12h5v3h-5z"/>
    <path fill="#8576a6" d="M-25 -5h4v3h-4zM21 -5h4v3h-4z"/>
  </g>`
}

function tracks(x, y, width) {
  return `<g transform="translate(${x} ${y})">
    <path fill="#291942" d="M0 0h${width}v5H0z"/>
    <path fill="#8576a6" d="M0 1h${width}v2H0z"/>
    <path fill="#4f4167" d="${Array.from({ length: Math.floor(width / 12) }, (_, i) => `M${3 + 12 * i} 5h6v3h-6z`).join('')}"/>
  </g>`
}

function ownership() {
  const names = ['draft', 'ticket', 'issued']
  function stamp(owner, paid) {
    const x = (n) => 62 + 98 * n
    return names.map((name, i) => label(x(i), 88, name, i === owner ? 'index' : '')).join('') +
      `<path fill="#8576a6" d="M18 72h284v4H18z"/>` +
      pointer(x(owner), 36) + ticket(x(owner), 54, paid ? 'B12 paid' : 'B12', paid)
  }
  return [
    step('Start with one ticket', 'The name `draft` owns the string `"B12"`. How many tickets will there be once the machine takes it?',
      'One unstamped ticket belongs to draft.', stamp(0, false)),
    step('Hand it over', 'Still one. Calling `stamp(draft)` moves the string into the parameter `ticket`. We can’t use `draft` again.',
      'The B12 ticket has moved from draft to ticket.', stamp(1, false)),
    step('Add the stamp', 'Inside the machine, `mut ticket` lets us append `" paid"`. The space at the front keeps the stamp separate from the seat number.',
      'The machine now owns B12 paid.', stamp(1, true)),
    step('Take it back', 'The last line of `stamp` hands the string back to `main`. Which name can we print now? Only `issued` owns the ticket.',
      'The one stamped ticket now belongs to issued.', stamp(2, true)),
  ]
}

function shared() {
  function readers(i) {
    function ruler(name, y, limit, checked) {
      const cells = Array.from({ length: limit }, (_, n) =>
        `<path fill="${checked && n < 6 ? '#a9ffe0' : '#dcc1ff'}" stroke="#291942" d="M${149 + n * 13} ${y - 6}h11v12h-11z"/>`).join('')
      return label(199, y - 16, `${name} (${limit} bytes)`) + cells +
        (checked ? bracket(148, y + 9, 78) + label(274, y, 6 <= limit ? 'true' : 'false', 'large') : '')
    }
    return label(70, 26, 'station') + ticket(70, 54, 'Oxford') + label(70, 83, '6 bytes') +
      '<path class="pointer" d="M116 53h10V29h2v46h-2V55h-10z"/>' + arrow(127, 30, 144) + arrow(127, 74, 144) +
      ruler('sign', 30, 8, i >= 1) + ruler('printer', 74, 4, i >= 2)
  }
  return [
    step('Lend the name twice', 'Each letter of `Oxford` takes one byte. Both readers borrow the same string. Which one has room for all six bytes?',
      'The sign has eight spaces and the printer has four. Both refer to Oxford.', readers(0)),
    step('Check the sign', 'The line under the spaces measures the name. Six bytes fit in eight spaces, with two left over. The first call returns `true`.',
      'Oxford fits in six of the eight spaces on the sign.', readers(1)),
    step('Check the printer', 'The same line sticks out by two spaces. This call returns `false`. We can still print the full name because `station` kept ownership.',
      'Oxford is two bytes too long for the printer. The original string is unchanged.', readers(2)),
  ]
}

function mutable() {
  function board(i) {
    return `<path fill="#291942" d="M35 17h92v59H35zM45 76h7v25h-7zM110 76h7v25h-7z"/>
      <path fill="#8576a6" d="M38 20h86v53H38zM47 76h2v25h-2zM112 76h2v25h-2z"/>
      <path fill="#171b34" d="M41 23h80v47H41z"/>
      ${label(81, 35, 'platform', 'screen')}${label(81, 55, i >= 2 ? 7 : 3, 'station')}` +
      (i === 1 ? '<path class="pointer" d="M134 54h30v18h-2V56h-28z"/>' + arrow(162, 71, 193) :
        i === 2 ? arrow(193, 34, 134) : '') +
      crate(215, 34, 7, i === 2 ? 'mint' : '') + label(264, 34, 'next') +
      (i ? crate(215, 71, 3, 'mint') + label(264, 71, i === 3 ? 'before' : 'previous') : '')
  }
  return [
    step('Borrow the board', 'The caller lends `reroute` exclusive access to platform 3. We want to switch to 7. What should we save first?',
      'The board reads 3 and the next platform is 7.', board(0)),
    step('Read through the borrow', 'Reading `*platform` copies the byte 3 into `previous`. That copy will survive the next edit.',
      'The board still reads 3. A separate copy of 3 is stored in previous.', board(1)),
    step('Write through the borrow', 'Now `*platform` is on the left of the assignment. Writing 7 here changes the caller’s board. What will `reroute` return?',
      'The board now reads 7. The saved number is still 3.', board(2)),
    step('Give the board back', 'The function returns the saved 3. The loan is over, so the caller can read the updated board and print `3 to 7`.',
      'The caller has before equal to 3 and platform equal to 7.', board(3)),
  ]
}

function structs() {
  const fields = (joined) =>
    label(175, 20, 'destination') + label(258, 20, 'platform') +
    ticket(175, 50, 'Dover', joined) + crate(258, 50, 4, 'mint') +
    (joined ? bracket(130, 73, 152) + label(206, 90, 'Departure') :
      label(175, 82, 'String') + label(258, 82, 'u8'))
  return [
    step('Pack two different types', 'A destination needs text. The platform needs just a byte. How could we keep the two together without turning 4 into a string?',
      'Dover has type String. Platform 4 has type u8.', snake(69, 32, 2) + fields(false)),
    step('Build one departure', 'The short form `destination` moves the local string into the field with the same name. The other field gets the number 4.',
      'One train owns both a destination and a platform.', train(67, 63) + tracks(20, 63, 96) + label(67, 82, 'train') + fields(true)),
    step('Read the fields by name', 'The dot selects a field. Formatting `train.destination` borrows the text, so the train still owns Dover after the announcement.',
      'Reading the two fields gives Dover on platform 4.', train(67, 63) + tracks(20, 63, 96) +
        label(208, 22, 'train.destination') + label(208, 87, 'train.platform') +
        tile(208, 54, 166, 'Dover on platform 4', 'mint')),
  ]
}

function methods() {
  function ride(x, call, result) {
    return tracks(16, 75, 288) + train(x, 75) +
      '<path fill="#291942" d="M24 83h106v20H24z"/><path fill="#ffc268" d="M26 85h102v3H26z"/>' +
      label(77, 95, 'platform', 'screen') + label(100, 23, call, 'large') + tile(234, 23, 76, result, 'mint')
  }
  return [
    step('Check the platform', '`Train::new()` starts the train at the platform. Reading `at_platform` through `&self` gives `true`. Does that make the train move?',
      'The train is at the platform and is_here returns true.', ride(77, 'is_here()', 'true')),
    step('Send the train out', 'Only `depart` changes the field. It takes `&mut self` and sets `at_platform` to `false`. What will the next check say?',
      'As the train leaves, depart writes false to at_platform.', ride(184, 'at_platform', 'false')),
    step('Check again', 'The exclusive borrow ended when `depart` returned. A fresh shared borrow now sees `false` on the very same train.',
      'The train is away from the platform and is_here returns false.', ride(254, 'is_here()', 'false')),
  ]
}

function linear() {
  const pass = ticket(86, 54, 'Pass(12)') + label(86, 85, 'one pass')
  return [
    step('Issue a pass', 'A passenger has one pass for seat 12. Would reading the number off the pass be enough to collect it?',
      'One intact pass for seat 12.', pass + snake(229, 36, 2)),
    step('Try reading the number', 'Reading `pass.0` copies 12. The pass is still intact. If we returned now, the compiler would flag the unused pass.',
      'Reading the number leaves a whole pass and a separate byte containing 12.', pass + arrow(137, 54, 206) +
        crate(230, 54, 12, 'mint') + label(230, 85, 'one byte')),
    step('Unpack it instead', 'In the program, `collect` takes the pass and `let Pass(seat) = pass` takes it apart. Only the seat number comes back. There’s no pass to collect twice.',
      'The wrapper has been consumed. The seat number 12 remains.', snake(86, 36, 2) + label(86, 85, 'no pass left') +
        arrow(137, 54, 206) + crate(230, 54, 12, 'mint') + label(230, 85, 'seat')),
    step('What if we issue two?', 'Imagine creating `Pass(12)` twice. We could collect each pass once and still have two people claiming the same seat. Which rule would the booking system need to add?',
      'Two different passes carry the same seat number, 12.',
      ticket(86, 54, 'Pass(12)') + ticket(234, 54, 'Pass(12)') + label(86, 85, 'first pass') + label(234, 85, 'second pass')),
  ]
}

function copy() {
  const seat = crate(55, 55, 12) + label(55, 85, 'seat')
  const receipt = ticket(176, 55, 'Mira 12') + label(176, 85, 'receipt')
  return [
    step('Make a receipt', 'Putting `seat` into the receipt copies the whole `Seat(12)` value. Can we still use the original to print another slip?',
      'Both seat and Mira’s receipt hold seat number 12.', seat + arrow(79, 55, 124) + receipt),
    step('Keep a second slip', 'Yes. The same binding supplies another copy for `slip`. Count the seat numbers now. How many times did we copy the name?',
      'Seat, receipt and slip all have 12. Only the receipt owns Mira.', seat + receipt +
        '<path class="pointer" d="M54 35V20h220v2H56v13zM272 20h2v11h-2zM268 30h10l-5 6z"/>' +
        crate(273, 55, 12, 'mint') + label(273, 85, 'slip')),
    step('Follow the name', 'Only the receipt owns `"Mira"`. At the end of `main`, dropping the receipt releases the string’s storage. Copying a seat needed no second name.',
      'One receipt owns the only string buffer, released when the receipt drops.',
      ticket(72, 53, 'Mira 12') + label(72, 83, 'receipt') + arrow(123, 53, 148) +
      [...'Mira'].map((c, i) => crate(171 + 34 * i, 53, c, 'mint')).join('') + label(222, 83, 'one buffer')),
  ]
}

function arrivals() {
  const cases = [
    ['Cancelled', 'cancelled'],
    ['In(0)', 'here'],
    ['In(_)', 'on the way'],
  ]
  function match(input, chosen) {
    const y = (n) => 21 + 34 * n
    const start = Math.min(55, y(chosen))
    const path = `<path class="pointer" d="M104 54h12v2h-12zM114 ${start - 1}h2v${Math.abs(55 - y(chosen)) + 2}h-2z"/>`
    return pointer(63, 41) + tile(63, 55, 78, input) + path + arrow(115, y(chosen), 132) +
      cases.map(([pattern, text], i) => tile(179, y(i), 86, pattern, i === chosen ? 'mint' : 'gray') +
        label(260, y(i), text, i === chosen ? 'index' : '')).join('')
  }
  return [
    step('Five minutes away', 'Test the patterns from the top. Our train is running and has five minutes to go, so the first two patterns fail. The underscore in `In(_)` accepts the 5.',
      'In(5) reaches the last arm and gives on the way.', match('In(5)', 2)),
    step('Which match wins?', 'Zero fits two patterns. `In(0)` comes first, so the message is `here`. What if we put `In(_)` first?',
      'In(0) matches the second arm before the last arm and gives here.', match('In(0)', 1)),
    step('No arrival time', 'Moving `In(_)` up would hide the zero case. It could never catch `Cancelled`, though. That variant carries no minute count at all.',
      'Cancelled matches the first arm, which gives cancelled.', match('Cancelled', 0)),
  ]
}

// Seat backs show the available places. A small head marks each occupied seat.
function chair(x, y, group = 0) {
  const color = ['#a9ffe0', '#ffe49b', '#dcc1ff'][group]
  return `<g transform="translate(${x} ${y})">
    <path fill="#291942" d="M-9 -10H9v2h2V2h2v10h-2v3H7v-3H-7v3h-4v-3h-2V2h2V-8h2z"/>
    <path fill="${color}" d="M-9 -8H9V5H-9zM-11 5h22v5h-22z"/>
    <path fill="#fff9ee" d="M-9 -8H9v2H-9zM-9 5H9v2H-9z"/>
    ${group ? '<path fill="#291942" d="M-3 -14h6v2h2v7H3v2h-6v-2h-2v-7h2zM-5 -2H5v2h2v5H-7V0h2z"/>' +
      '<path fill="#ffc268" d="M-3 -10h6v5h-6z"/>' : ''}
  </g>`
}

const seatX = (i) => 44 + 31 * i
function coach(first, second = 0) {
  return Array.from({ length: 8 }, (_, i) =>
    chair(seatX(i), 52, i < first ? 1 : i < first + second ? 2 : 0)).join('')
}

function vacancies() {
  function row(booked) {
    const free = 8 - booked
    return label(154, 19, `${booked} bookings`, 'large') + coach(booked) +
      (free < 0 ? snake(290, 32) + label(290, 58, '+1') : '') +
      (free > 0 ? bracket(seatX(booked) - 13, 71, 31 * free - 5) : '') +
      label(154, 88, free < 0 ? 'None' : `Some(${free})`, 'large')
  }
  return [
    step('Eight people, eight seats', 'Every passenger has a place. Subtracting 8 from 8 works, and the answer is exactly zero. We get `Some(0)`.',
      'All eight seats are full. Zero seats are free.', row(8)),
    step('One passenger too many', 'Where would the ninth person sit? A free seat count of −1 won’t fit in a `u8`. The checked subtraction gives `None`.',
      'Eight people have seats and one has nowhere to sit. The answer is None.', row(9)),
    step('Start with five bookings', 'Count the empty seats. The pattern `Some(n)` gives the number inside the result a name. Here `n` is 3, so we print `3 seats free`.',
      'Five seats are occupied and three are free. The answer is Some(3).', row(5)),
  ]
}

function reservations() {
  function group(start, size, name) {
    return bracket(seatX(start) - 13, 71, 31 * size - 5) + label(seatX(start + (size - 1) / 2), 88, name)
  }
  return [
    step('Seat the first three', 'Three people fit, leaving `Ok(5)`. The `?` takes the 5 out for the next subtraction. Will a second group of four fit?',
      'Three of eight seats are taken. Five are free for the second group.', label(154, 19, '8 - 3 = 5', 'large') +
        coach(3) + group(0, 3, 'first') + group(3, 5, '5 free')),
    step('Seat the next four', 'The second request fits too. One seat remains, so the caller receives `Ok(1)`. The next call starts fresh with all eight seats.',
      'Three seats go to the first group, four to the second. One remains.', label(154, 19, 'Ok(1)', 'large') +
        coach(3, 4) + group(0, 3, 'first') + group(3, 4, 'second')),
    step('Try nine people first', 'Nine can’t fit. The `?` returns `Err("first group")` at once. Even though the second group wants just one seat, its request never runs.',
      'The first group needs nine seats. Only eight are available, so the second request is skipped.',
      label(154, 19, 'Err("first group")', 'large') + coach(0) + group(0, 8, '8 free, first needs 9')),
    step('Try three, then six', 'Each group could ride alone. Together they need nine places. The first request leaves five seats, so this time the error names the second group.',
      'After three seats are taken, the second group needs six but only five remain.',
      label(154, 19, 'Err("second group")', 'large') + coach(3) + group(0, 3, 'first') + group(3, 5, '5 free, need 6')),
  ]
}

// With eight entries the library halves the window exactly. These two
// targets take the same path until the last comparison at the base index.
function search() {
  const weights = [3, 5, 8, 12, 20, 20, 24, 31]
  const x = (i) => 34 + i * 36
  function row(start, size, probe, insert = false) {
    return weights.map((weight, i) => {
      const active = i >= start && i < start + size
      return crate(x(i), 57, weight, !active ? 'muted' : i === probe ? 'mint' : '') +
        label(x(i), 82, i, 'index')
    }).join('') + pointer(x(probe), 41) +
    (insert ? label(x(probe), 10, '22', 'index') : bracket(x(start) - 16, 90, size * 36 - 4))
  }
  return [
    step('Start in the middle',
      'We want the last 20. The middle index is `0 + 8 / 2 = 4`. It’s a match, so we can drop everything before it. Could there be another 20 farther right?',
      'Weights 3, 5, 8, 12, 20, 20, 24, 31. Probe index 4, weight 20.', row(0, 8, 4)),
    step('Four crates left',
      'Now start at 4 and move halfway across the four remaining crates. Index `4 + 4 / 2 = 6` holds 24. This crate and everything to its right are too heavy.',
      'Indices 4 through 7 remain. Probe index 6, weight 24.', row(4, 4, 6)),
    step('Two crates left',
      'Which index comes next? Halfway across two crates is one step. Index `4 + 2 / 2 = 5` also holds a 20. We can forget the earlier match.',
      'Indices 4 and 5 remain. Probe index 5, weight 20.', row(4, 2, 5)),
    step('One crate left',
      'The final comparison gives `Ok(5)`. We narrowed the search from 8 crates to 4, then 2, then 1. With 16 crates we’d need just one more halving. That’s logarithmic growth, written `O(log n)`.',
      'The last matching crate weighs 20 kg and sits at index 5.', row(5, 1, 5)),
    step('Check the last match',
      'For this sorted row, the library promises that every crate after the returned index is heavier than 20 kg. Which crate rules out index 4?',
      'Both 20 kg crates are highlighted. The second one rules out index 4 as the last match.',
      row(4, 2, 4) + label(78, 20, '20 < 20 ?', 'large') + label(256, 21, 'also 20', 'index') + arrow(239, 30, 214)),
    step('Where would 22 go?',
      'Searching for 22 also ends at index `5`. Its weight of 20 is too light. Insert just after it, before 24. That’s what `Err(6)` means.',
      'A new 22 kg crate would go between indices 5 and 6.', row(5, 2, 5.5, true)),
  ]
}

function choose() {
  function switchTrack(type, first, second, early, reveal) {
    const selected = early ? 0 : 1
    const y = 37 + 40 * selected
    const names = [first, second]
    const inputs = names.map((value, i) => tile(65, 37 + i * 40, 80, value,
      !reveal ? 'gold' : i === selected ? 'mint' : 'gray')).join('')
    return label(65, 17, 'T = ' + type) + inputs +
      `<path class="pointer" d="M111 ${y - 1}h49v2h-49zM158 ${Math.min(y, 57) - 1}h2v22h-2z"/>` +
      arrow(158, 57, 193) + label(239, 26, 'early = ' + early) +
      tile(239, 57, 82, reveal ? names[selected] : '?', reveal ? 'mint' : 'lilac') +
      label(239, 87, 'T = ' + type)
  }
  return [
    step('Follow the switch', 'For the first call, both inputs are strings. So the result must be a string too. Which town will `early = true` send back?',
      'York is the first string, Leeds the second. The switch is set to the first.', switchTrack('String', 'York', 'Leeds', true, false)),
    step('Choose York', 'York moves back to the caller. What happens to Leeds? The bound `T: Drop` lets the unchosen value go out of scope.',
      'The first string, York, is returned. Leeds is dropped.', switchTrack('String', 'York', 'Leeds', true, true)),
    step('Choose a platform', 'Now all three occurrences of `T` stand for `u8`. With `early` set to `false`, the same function takes the second branch and returns 5.',
      'The inputs and result are bytes. The switch selects the second byte, 5.', switchTrack('u8', 2, 5, false, true)),
  ]
}

function ferry(x, y) {
  return `<g transform="translate(${x} ${y})">
    <path fill="#291942" d="M-17 -40h12v10h24v13h19v5h-4v5h-5v5h-54v-4h-5v-6h-4v-5h10v-13h7z"/>
    <path fill="#ffc268" d="M-15 -38h8v8h-8zM-31 -15h66v2h-66z"/>
    <path fill="#fff9ee" d="M-22 -28h39v11h-39z"/>
    <path fill="#4098a6" d="M-19 -25h8v5h-8zM-6 -25h8v5h-8zM7 -25h7v5H7z"/>
    <path fill="#b98aff" d="M-28 -11h60v3h-5v4h-50v-4h-5z"/>
    <path fill="#4098a6" d="M-46 -2h20v2h14v-2h22v2h16v-2h20v3H32v2H16V1H-6v2h-24V1h-16z"/>
    <path fill="#a9ffe0" d="M-38 5h16v2h-16zM-6 7h8v2h-8zM20 5h19v2H20z"/>
  </g>`
}

function traits() {
  const rail = train(72, 72) + tracks(24, 72, 96) + label(72, 21, 'Rail(9)', 'large')
  const boat = ferry(72, 72) + label(72, 21, 'Ferry', 'large')
  const quote = (price) => arrow(127, 54, 158) + tile(195, 54, 64, 'price()', 'lilac') + arrow(233, 54, 253) +
    crate(274, 54, price, 'mint')
  return [
    step('Ask for a price', 'A rail ticket stores a number. A ferry ticket has no fields at all. How can `quote` ask both of them the same question?',
      'A rail ticket for 9 and a ferry ticket with no number both offer a price method.',
      rail + ferry(248, 72) + label(248, 21, 'Ferry', 'large') + tile(160, 54, 68, 'price()', 'lilac')),
    step('Read the rail ticket', 'The `Fare` trait promises a `price` method. For `Rail(9)`, the method reads the ticket’s first field and gives us 9.',
      'Rail’s price method reads the stored 9.', rail + quote(9)),
    step('Board the ferry', 'The ferry’s method always returns 6. The code inside `quote` stays the same because it only needs the method the trait promises.',
      'Ferry’s price method returns a fixed 6.', boat + quote(6)),
  ]
}

function named() {
  function booth(which, again = false) {
    const fares = [[10, 'regular'], [6, 'reduced']]
    const y = (i) => 24 + 40 * i
    const table = fares.map(([price, fare], i) => label(69, y(i), fare) +
      crate(119, y(i), price, which === i ? 'mint' : '')).join('')
    return table + bracket(38, 81, 97) + label(86, 94, 'one route') +
      (which === undefined ? snake(226, 36, 2) :
        arrow(143, y(which), 178) + tile(227, y(which), 86, which ? 'OffPeak' : 'default', 'lilac') +
        label(226, which ? 31 : 70, 'price = ' + fares[which][0], 'large') +
        (again ? label(226, 91, 'third call') : ''))
  }
  return [
    step('One route, two fares', 'We’ll pass the same route to `quote` twice. It holds both prices. Which one do we get if we call `quote(&route)`?',
      'A single route stores a regular fare of 10 and a reduced fare of 6.', booth()),
    step('Use the default', 'With no name supplied, Rattle uses the default implementation of `Fare` for `Route`. Its method reads `regular`.',
      'The default implementation selects the regular fare of 10.', booth(0)),
    step('Ask for OffPeak', 'The name in `quote::<OffPeak>(&route)` selects the method that reads `reduced`. We pay 6. What would one more plain `quote(&route)` give us?',
      'OffPeak selects the reduced fare of 6. Both original prices remain on the route.', booth(1)),
    step('Try a third call', 'If we added `quote(&route)` again, we’d get 10. The name `OffPeak` affects only the call where we supply it. Both prices are still on the route.',
      'An additional call without a name would use the default and return 10 again.', booth(0, true)),
  ]
}

function closures() {
  function leg(seats) {
    const group = [0, 1, 2, 3].map(i => snake(43 + i * 29, 21)).join('')
    const places = Array.from({ length: seats }, (_, i) => chair(43 + i * 29, 62)).join('')
    return group + bracket(31, 39, 111) + places + label(226, 25, 'group = 4', 'large') +
      (seats ? label(226, 54, `${seats} >= 4`, 'large') + tile(226, 80, 68, seats >= 4 ? 'true' : 'false', seats >= 4 ? 'mint' : 'gold') :
        label(86, 68, '4 passengers') + label(226, 60, 'seats >= group'))
  }
  return [
    step('Remember the group', 'The closure `fits` borrows `group` from `main`. That gives us one side of the comparison. Each call will supply the seat count.',
      'The closure remembers a group of four passengers and waits for a seat count.', leg(0)),
    step('Five seats on the first leg', 'The first call is `fits(5)`. All four passengers fit. Is that enough to book the trip?',
      'Five seats for four passengers. The first call returns true.', leg(5)),
    step('Three seats on the second leg', 'The second call is `fits(3)`. The group is still four, so one passenger has nowhere to sit. The test fails and `both` returns `false`.',
      'Three seats for the same four passengers. The second call returns false and the whole trip fails.', leg(3)),
  ]
}

function boxes() {
  function heap(i) {
    const name = i === 3 ? 'confirmed' : 'booking'
    const original = i ? label(65, 76, 'original') + crate(119, 76, 4) : ''
    return tile(90, 29, 90, name, 'lilac') + arrow(142, 29, 216) + original +
      '<path fill="#291942" d="M222 11h56v57h-56z"/><path fill="#8576a6" d="M225 14h50v51h-50z"/>' +
      crate(250, 39, i < 2 ? 4 : 9, 'mint') + label(250, 83, 'heap') +
      (i === 1 ? '<path class="pointer" d="M213 54h9v2h-7v21h-2z"/>' + arrow(215, 76, 144) : '')
  }
  return [
    step('Follow the box', 'The box owns a byte on the heap. Follow the arrow from `booking` and you’ll find a 4. What does `*booking` read?',
      'Booking owns a heap allocation containing 4.', heap(0)),
    step('Copy the byte', 'Reading through the box gives `original` its own 4. We copied a byte. There is still just one box.',
      'Original holds a copy of 4. The heap still contains 4.', heap(1)),
    step('Change the booking', 'Writing through `*booking` changes the byte on the heap to 9. Which number does `original` hold now?',
      'Original remains 4 while the heap now holds 9.', heap(2)),
    step('Move the box', 'Watch the name at the tail of the arrow. Now `confirmed` owns the same allocation. Reading `original` and `*confirmed` gives `4 to 9`.',
      'Confirmed now points to the same 9 on the heap. Original still holds 4.', heap(3)),
  ]
}

function departures() {
  function board(platform, result) {
    return `<path fill="#291942" d="M37 18h150v4h4v52h-4v4H37v-4h-4V22h4zM49 78h8v23h-8zM167 78h8v23h-8z"/>
      <path fill="#8576a6" d="M37 22h150v52H37zM51 78h3v23h-3zM169 78h3v23h-3z"/>
      <path fill="#171b34" d="M40 25h144v46H40z"/>
      <path fill="#4f4167" d="M40 43h144v2H40zM123 25h2v46h-2z"/>
      ${label(81, 35, 'Train', 'screen')}${label(154, 35, 'Platform', 'screen')}
      ${label(81, 58, 'York', 'station')}${label(154, 58, platform, 'station')}
      ${snake(245, 23, 2)}${label(245, 72, result, 'large')}`
  }
  return [
    step('Add York', 'Use `"York"` to find the row and 4 for the platform. This key is new, so `insert` has no old platform to give back.',
      'The board has one entry, York on platform 4. Insertion returns None.', board(4, 'None')),
    step('Change platforms', 'The key is still `"York"`. The board changes in place, and the old platform comes back as `Some(4)`. How many rows are on the board now?',
      'The only entry is now York on platform 7. The previous platform was 4.', board(7, 'Some(4)')),
    step('Check the new platform', 'There’s still one row. Looking up York with `get` lets you read 7 while the board keeps its entry.',
      'Looking up York returns a reference to platform 7.', board(7, 'Some(7)')),
    step('Look up Leeds', 'There’s no entry for Leeds. This `None` means the lookup missed. The board still has just the York train.',
      'Looking up Leeds returns None. York remains on platform 7.', board(7, 'None')),
  ]
}

export const dataDiagrams = {
  ownership,
  'shared-borrows': shared,
  'mutable-borrows': mutable,
  structs,
  methods,
  'linear-types': linear,
  'drop-and-copy': copy,
  'enums-and-match': arrivals,
  option: vacancies,
  result: reservations,
  'binary-search': search,
  generics: choose,
  traits,
  'named-impls': named,
  closures,
  boxes,
  'hash-maps': departures,
}
