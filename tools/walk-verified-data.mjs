import { arrow, bracket, crate, label, pointer, snake, step, tile } from './walk-art.mjs'

function stack() {
  // The number of bays shows capacity. Only filled bays belong to the list.
  function pallet(values, capacity, result) {
    const x = (i) => 57 + 36 * i
    const width = 36 * capacity
    let parts = `<path fill="#291942" d="M37 73h${width + 4}v9h-5v5h-9v-5H51v5h-9v-5h-5z"/>
      <path fill="#b95d64" d="M39 75h${width}v5H39z"/>
      <path fill="#ffc268" d="M39 75h${width}v2H39z"/>`
    for (let i = 0; i < capacity; i++) {
      parts += i < values.length
        ? crate(x(i), 58, values[i], i ? 'mint' : '')
        : `<rect x="${x(i) - 15}" y="45" width="30" height="26" fill="none"
            stroke="var(--title)" stroke-width="1.5" stroke-dasharray="4 3" opacity=".6"/>`
    }
    const top = x(values.length - 1)
    return parts + pointer(top, 42) + label(top + 22, 26, 'top', 'index') +
      label(93, 97, 'capacity ' + capacity) + label(242, 22, result ? 'returned' : 'push(9)') +
      (result ? arrow(160, 58, 192) + tile(242, 58, 88, 'Some(9)', 'mint') :
        values.length === 2 ? tile(242, 58, 88, 'len = 2', 'mint') :
          arrow(219, 58, 159) + crate(242, 58, 9, 'mint')) +
      label(242, 93, '[' + values.join(', ') + ']', 'large')
  }
  return [
    step('Start with a full stack',
      'The one slot holds 4. We want to push 9, but the next slot would be outside the buffer. How much room do we need?',
      'One occupied slot holds 4. A crate marked 9 is waiting.', pallet([4], 1)),
    step('Move the live elements',
      'The growth rule gives us `2 × 1 + 1` slots. Copy 4 across and release the old buffer. We still have one live element.',
      'The larger buffer has three slots. Only the first holds a value, 4.', pallet([4], 3)),
    step('Push 9',
      'Write 9 at index 1 and increase the length to 2. The last slot is still empty. Which index should a pop read?',
      'The top is now 9 at index 1, with one spare slot to its right.', pallet([4, 9], 3)),
    step('Pop the top',
      'The length falls to 1, so we read index 1. We get 9 back. The contract restores the original list even though the capacity grew.',
      'A pop returns 9 and leaves 4 alone in a buffer of capacity 3.', pallet([4], 3, true)),
  ]
}

function sort() {
  // Color follows the tens digit through each rearrangement.
  function belt(y, name, values) {
    const wheels = Array.from({ length: 10 }, (_, i) =>
      `<path fill="#dcc1ff" d="M${93 + i * 22} 17h4v4h-4z"/>`).join('')
    return `<g transform="translate(0 ${y})">
      <path fill="#291942" d="M84 14h220v2h2v6h-2v2H84v-2h-2v-6h2z"/>
      <path fill="#8576a6" d="M85 16h218v6H85z"/>
      ${wheels}
      ${label(42, 0, name)}
      ${values.map((n, i) => crate(106 + i * 44, 0, n, n < 10 ? 'muted' : n < 20 ? 'mint' : '')).join('')}
    </g>`
  }
  const input = belt(20, 'input', [31, 17, 12, 30, 5])
  return [
    step('Keep all five crates',
      'The first row holds the input. The second row is in ascending order. How can we tell that no crate went missing?',
      'Sorting by value moves the five crates into order from 5 through 31.',
      input + belt(74, 'ordered', [5, 12, 17, 30, 31])),
    step('Catch a duplicate',
      'Try a faulty result. The first two crates both read 5 and the rest still increase. The `sorted` clause holds, but `same` catches the missing 12.',
      'An extra 5 replaces 12. The output remains ordered but fails the permutation check.',
      input + belt(74, 'faulty', [5, 5, 17, 30, 31]) + bracket(90, 100, 76)),
    step('Group by tens',
      'Now call `by_tens` on the original input. The two green crates both have key 1. Stability keeps 17 in front of 12. What happens to 31 and 30?',
      'The stable sort groups 17 before 12 and 31 before 30, keeping both tied pairs in their input order.',
      input + belt(74, 'by_tens', [5, 17, 12, 31, 30]) +
        bracket(134, 100, 76) + bracket(222, 100, 76)),
  ]
}

function allocator() {
  // One key stands for the permission in the proof. It never lives in memory.
  function key(x) {
    return `<g transform="translate(${x} 59)">
      <path fill="#291942" fill-rule="evenodd" d="M-19 -11h14v4h4v3h23v12h-7V4h-3v6H5V4h-6v3h-4v4h-14V7h-4V-7h4zM-15 -3h6v6h-6z"/>
      <path fill="#ffc268" fill-rule="evenodd" d="M-17 -9h10v4h4v3h23v8h-3V2h-7v6H7V2H-3v3h-4v4h-10V5h-4V-5h4zM-17 -5h10V5h-10z"/>
      <path fill="#fff9ee" d="M-17 -9h10v2h-10zM-3 -2h23v2H-3z"/>
    </g>`
  }
  function block(stage) {
    const owns = stage === 1
    const bytes = Array.from({ length: 4 }, (_, i) =>
      tile(118 + 28 * i, 26, 26, i, owns ? 'mint' : 'gray')).join('')
    const change = stage === 0 ? arrow(91, 59, 227) : stage === 1 ? arrow(227, 59, 91) : ''
    return bytes + label(58, 25, 'offset') + label(262, 25, '4 bytes') +
      key(owns ? 262 : 58) + change +
      label(58, 87, 'allocator') + label(262, 87, 'caller') +
      (stage === 2 ? label(160, 59, 'returned', 'large') :
        stage === 3 ? tile(160, 59, 126, 'no permission', 'lilac') + snake(262, 49, 1.25) :
          label(160, 87, owns ? 'deallocate(p, 4)' : 'Some(p)', 'large'))
  }
  return [
    step('Ask for four bytes',
      'Suppose allocation succeeds at address `p`. The key represents the right to free this particular block. It exists only in the proof.',
      'The allocator is about to give the caller a four-byte block and its permission.', block(0)),
    step('Match the block',
      'The caller now holds the four bytes and the key. To give them back together, the caller supplies the same address `p` and size 4.',
      'The caller holds the key and can return the block at p with size 4.', block(1)),
    step('Return the permission',
      'The deallocation consumes the block. The caller might still have a copy of the pointer, but what would a second call need?',
      'The key has gone back to the allocator. The caller no longer owns the bytes.', block(2)),
    step('Try to free it twice',
      'A second call would have to provide the same block again. The first call consumed the only permission. A copy of `p` cannot meet that precondition.',
      'The second request cannot proceed because the caller has no key.', block(3)),
  ]
}

export const verifiedDataDiagrams = {
  'verified-stack': stack,
  'verified-sort': sort,
  'verified-allocator': allocator,
}
