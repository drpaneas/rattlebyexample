import { basics } from './basics.mjs'
import { ownership } from './ownership.mjs'
import { systems } from './systems.mjs'

// Compiler checks that use the example itself without a separate AnTT model.
export const native = {
  ...basics,
  ...ownership,
  option: {
    working: 'capacity.checked_sub(booked)',
    broken: 'Some(capacity - booked)',
    claim: '`checked_sub` returns `Some(0)` for a full coach and `None` if bookings exceed capacity.',
    question: 'Can wrapping the subtraction in `Some` protect it from an overbooking?',
    reason: 'The subtraction happens first. Rattle found a capacity of 0 with 1 booking. The difference would be −1, so it cannot fit in a `u8`. Keep `checked_sub` to handle that case.',
  },
  result: {
    working: 'let left = free.checked_sub(first).ok_or("first group")?;\nleft.checked_sub(second).ok_or("second group")',
    broken: 'let left = free.checked_sub(first).ok_or("first group");\nleft.checked_sub(second).ok_or("second group")',
    claim: 'The question mark returns early on failure. On success, `left` holds the number of seats still free.',
    question: 'Remove the question mark. What does the second group try to subtract from?',
    reason: 'Without `?`, `left` is still a `Result`. Extract the seat count or return the error before subtracting again.',
  },
  'number-parsing': {
    working: 'Ok(number) => println!("value {number}"),\nErr(error) => println!("{text}: {error}"),',
    broken: 'Ok(number) => println!("value {number}"),',
    claim: 'Parsing a byte can return either a number or an error. The two arms cover both outcomes.',
    question: 'If we only want to print valid numbers, can we delete the error arm?',
    reason: 'The match still needs a rule for `Err`. To deliberately skip invalid inputs, keep an empty arm such as `Err(_) => {}`.',
  },
  'search-index': {
    slug: 'binary-search',
    working: 'if let Ok(index) = weights.binary_search(&32) {\n    println!("{}", weights[index]);\n}',
    broken: 'if let Err(index) = weights.binary_search(&32) {\n    println!("{}", weights[index]);\n}',
    prepare: ['    println!("{:?}", weights.binary_search(&22));',
      '    if let Ok(index) = weights.binary_search(&32) {\n        println!("{}", weights[index]);\n    }'],
    claim: 'Change the second lookup to a search for 32. Only `Ok` guarantees an index we can read.',
    question: 'What if we read the position where 32 would be inserted?',
    reason: 'The eight crates have indices 0 through 7. A new crate weighing 32 belongs at position 8. That is a valid insertion point, but there is no crate to read there.',
  },
  'hash-maps': {
    working: 'let current = board.get("York");',
    broken: 'let current: u8 = board.get("York");',
    claim: 'Looking up a station gives us a shared reference if the key exists. Type inference keeps that information.',
    question: 'We just inserted York. Can the next line take a platform number directly from the map?',
    reason: '`get` returns an optional reference. Match on `Some(platform)` and read `*platform` to get the number. Decide separately what to do for a missing key.',
  },
  boxes: {
    working: '    *booking = 9;\n    let confirmed = booking;',
    broken: '    let confirmed = booking;\n    *booking = 9;',
    claim: 'We update the booking while we still own the box. Then we move it to `confirmed`.',
    question: 'If we move the box first, can we still change the number through `booking`?',
    reason: 'The move leaves `confirmed` owning the box. To update the number afterward, declare `confirmed` with `mut` and write through `*confirmed`.',
  },
  generics: {
    working: 'fn choose<T: Drop>(first: T, second: T, early: bool) -> T {\n    if early { first } else { second }\n}',
    broken: 'fn choose<T>(first: T, second: T, early: bool) -> T {\n    if early { first } else { second }\n}',
    claim: '`choose` returns one value and discards the other. The `Drop` bound makes that safe for either choice.',
    question: 'Remove the bound and keep returning just one value. What happens to the unused argument?',
    reason: 'Without the bound, `T` could be a linear type. The compiler catches the loss of the unchosen value. Keep the bound or return both values to the caller.',
  },
  traits: {
    working: 'fn quote<T: Fare>(ticket: &T) -> u8 {\n    ticket.price()\n}',
    broken: 'fn quote<T: Fare>(ticket: &T) -> u8 {\n    ticket.0\n}',
    claim: 'Every type that implements `Fare` provides `price`. A rail ticket and a ferry ticket can compute it differently.',
    question: 'The rail ticket stores its price in field 0. Can `quote` read that field from every ticket?',
    reason: 'The `Fare` bound guarantees a method. It says nothing about a field named `0`. The ferry has no fields at all. Call `ticket.price()` to let each type supply its own answer.',
  },
  'named-impls': {
    working: 'impl Fare for Route as OffPeak {\n    fn price(&self) -> u8 { self.reduced }\n}',
    broken: 'impl Fare for Route {\n    fn price(&self) -> u8 { self.reduced }\n}',
    claim: 'The name `OffPeak` lets the caller select the reduced price for a single quote.',
    question: 'If both implementations are unnamed, which price should an ordinary call use?',
    reason: 'The second implementation needs its own name. Otherwise it competes with the existing default for the same trait and type.',
  },
  closures: {
    working: 'let fits = |seats: u8| seats >= group;',
    broken: 'let fits = |seats: u8| seats - group;',
    claim: '`both` needs a yes or no answer from each call to the closure.',
    question: 'Can the closure report the number of spare seats instead?',
    reason: 'The subtraction gives a byte. The bound on `F` requires a function returning `bool`. Compare the counts to supply the predicate that `both` expects.',
  },
  ...systems,
  'rust-dialect': {
    working: '#![dialect(Rust)]\n\nfn low_byte(value: u16) -> u8 {\n    value as u8\n}\n\nfn main() {\n    println!("{}", low_byte(258));\n}',
    broken: 'fn low_byte(value: u16) -> u8 {\n    value as u8\n}\n\n#[unconfined]\nfn main() {\n    println!("{}", low_byte(258));\n}',
    claim: 'In Rattle’s Rust dialect, casting to `u8` keeps the low eight bits. For 258, that gives 2.',
    question: 'Switch to plain Rattle and keep the cast. Does every possible input fit in a byte?',
    reason: 'The compiler finds 256, the first value that exceeds the byte range. To keep the low byte, use `(value % 256) as u8`. The remainder always fits.',
  },
  'rust-bug': {
    working: 'let sum = low.wrapping_add(high);\nprintln!("{}", sum / 2);',
    broken: 'let sum = low.checked_add(high);\nprintln!("{}", sum / 2);',
    claim: 'The wrapping sum is a number. The division compiles even though the wrapped value sends the search to the wrong record.',
    question: 'A checked addition can detect overflow. Can we still divide its result directly by two?',
    reason: '`checked_add` returns an `Option`. For these endpoints it would return `None`. Handle that case or compute the midpoint without adding the endpoints.',
  },
  'missed-by-tests': {
    working: '#![dialect(Rust)]\n\npub fn midpoint(low: u32, high: u32) -> u32 {\n    (low + high) / 2\n}',
    broken: 'pub fn midpoint(low: u32, high: u32) -> u32 {\n    (low + high) / 2\n}',
    claim: 'This module permits a panic on overflow. The two small tests pass.',
    question: 'Keep both tests and remove the dialect attribute. Must the addition now fit for just those tests or for every call?',
    reason: 'The compiler checks every allowed call before the tests run. No precondition orders the endpoints, so it can choose 4,294,967,295 and 1. Their sum needs 33 bits.',
  },
}
