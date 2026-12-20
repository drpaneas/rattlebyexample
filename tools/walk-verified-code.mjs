import { arrow, bracket, crate, label, step, tile } from './walk-art.mjs'

function assembly() {
  // A wider gap after lane 7 marks the boundary of the single AVX2 register.
  function lanes(done) {
    const row = Array.from({ length: 11 }, (_, i) => {
      const x = 27 + 26 * i + (i >= 8 ? 6 : 0)
      const active = i < done
      const color = active ? '#4098a6' : '#8576a6'
      return tile(x, 21, 24, i, 'gray') +
        `<path fill="${color}" d="M${x - 1} 36h2v7h4l-5 5 -5 -5h4z"/>` +
        tile(x, 64, 24, active ? i + 15 : i, active ? 'mint' : 'gold')
    }).join('')
    return row + bracket(15, 80, 206) + bracket(229, 80, 76) +
      label(118, 95, done ? '8 lanes updated' : '8 lanes') +
      label(267, 95, done === 11 ? '3 updated' : '3 waiting')
  }
  return [
    step('Split the work',
      'The upper row holds the initial values. Each source value is 5, and the scale is 3. That adds 15 to every destination. How many complete groups of eight fit?',
      'The eleven original values, 0 to 10, split into a group of eight and three leftovers.',
      lanes(0)),
    step('Fill one register',
      'Eight 32-bit lanes fill a 256-bit register. A vector multiply and add turn 0 through 7 into 15 through 22. Another group would end at 16, past the length of 11.',
      'After the vector store the first eight values are 15 through 22. The last three are still 8, 9 and 10.',
      lanes(8)),
    step('Finish one at a time',
      'The jump to `singles` sends the last three values through the scalar loop. Now the caller can use the same formula at index 10 as at index 0.',
      'All eleven values have increased by 15. The last three are now 23, 24 and 25.',
      lanes(11)),
    step('Try the largest word',
      'What if a slot holds the largest `u32` and we add 1? The mathematical sum has a 33rd bit. Both implementations have to keep the low 32 bits, giving zero.',
      'In hexadecimal, FFFFFFFF plus one gives 1 followed by eight zeros. Keeping the last eight digits yields zero.',
      label(160, 12, 'hexadecimal') + tile(57, 37, 84, 'FFFFFFFF') + label(115, 37, '+', 'large') +
      tile(141, 37, 26, 1) + arrow(162, 37, 185) + tile(205, 37, 24, 1, 'lilac') +
      tile(263, 37, 84, '00000000', 'mint') + bracket(221, 55, 84) +
      label(205, 80, 'low 32 bits') + arrow(249, 80, 267) + tile(288, 80, 26, 0, 'mint')),
  ]
}

function decompressor() {
  function allowed(y, decoded, slots, result) {
    return label(57, y, decoded, 'large') + label(129, y, slots, 'large') +
      tile(230, y, 154, result, decoded === 'invalid' ? 'lilac' : 'mint')
  }
  function buffer(size) {
    const letters = [...'ABABA']
    const fits = size >= letters.length
    const slots = Array.from({ length: Math.max(size, letters.length) }, (_, i) => {
      const x = 94 + i * 33
      const expected = i < letters.length ? tile(x, 18, 30, letters[i]) : ''
      if (i >= size) return expected + label(x, 57, '×', 'large')
      return expected + tile(x, 57, 30, fits ? letters[i] ?? '?' : '·', fits && i < 5 ? 'mint' : 'gray')
    }).join('')
    return label(42, 18, 'decoded') + label(42, 57, 'buffer') + slots +
      bracket(79, 74, size * 33 - 3) + label(42, 91, 'result') +
      label(160, 93, fits ? 'Ok(5)' : 'TooSmall', 'large')
  }
  function trailer(y, last) {
    return ['03', 'DA', '01', last].map((hex, i) =>
      tile(148 + 34 * i, y, 30, hex, i === 3 && last === '49' ? 'gold' : 'mint')).join('')
  }
  return [
    step('Read the stream',
      'This small zlib stream has a two-byte header, a DEFLATE block and a four-byte checksum. The reference decoder gives us five letters. How much room do we need?',
      'A header and compressed block followed by a checksum decode to five bytes spelling ABABA.',
      tile(33, 26, 46, '78 9C', 'lilac') + tile(138, 26, 154, '73 74 72 74 72 04 00') +
      tile(265, 26, 90, '03 DA 01 48', 'mint') + label(33, 50, 'header') +
      label(138, 50, 'DEFLATE') + label(265, 50, 'checksum') +
      [...'ABABA'].map((c, i) => crate(88 + 36 * i, 81, c)).join('')),
    step('Offer three slots',
      'The last two letters have nowhere to go. The reference accepts this stream, so the decoder must report `TooSmall`. The caller cannot rely on the contents of the three slots after an error.',
      'The five decoded bytes would exceed a three-byte buffer by two. The decoder must report TooSmall.',
      buffer(3)),
    step('Offer seven slots',
      'There’s room now. The checksum agrees and the decoder returns `Ok(5)`. Read the first five slots. The two question marks are bytes the contract leaves unspecified.',
      'A seven-byte buffer contains ABABA followed by two unspecified bytes. The result is Ok of five.',
      buffer(7)),
    step('Change one byte',
      'Keep seven slots and change only the final checksum byte. This decoder detects the mismatch and returns `Invalid`. Would a decoder with less room always reach that check?',
      'The computed checksum ends in hex 48. The changed stream ends in 49 and the comparison fails.',
      label(80, 20, 'computed') + trailer(20, '48') + label(80, 54, 'in stream') +
      trailer(54, '49') + bracket(235, 70, 30) + tile(160, 90, 90, 'Invalid', 'lilac')),
    step('What can the caller infer?',
      'The table shows what the contract allows. A decoder might fill its buffer before finding corrupt data. After `TooSmall`, a retry with more space could still reveal an invalid stream.',
      'For ABABA, three slots require TooSmall and seven require Ok(5). For invalid data, the contract permits Invalid or TooSmall at any buffer size.',
      label(57, 14, 'reference') + label(129, 14, 'slots') + label(230, 14, 'allowed results') +
      allowed(36, 'ABABA', 3, 'TooSmall') + allowed(62, 'ABABA', 7, 'Ok(5)') +
      allowed(88, 'invalid', 'any', 'Invalid or TooSmall')),
  ]
}

function compiler() {
  const expression = ['1', '2', 'add', '7', 'mul', 'neg'].map((token, i) =>
    tile(50 + 44 * i, 23, 40, token, Number(token) ? 'gold' : 'lilac')).join('')
  function terminal(x, y, value) {
    return `<g transform="translate(${x} ${y})">
      <path fill="#291942" d="M-39 -21h78v3h3v36h-3v3h-78v-3h-3v-36h3z"/>
      <path fill="#a395c9" d="M-39 -18h78v36h-78z"/>
      <path fill="#171b34" d="M-35 -14h70v28h-70z"/>
      ${label(0, 0, value, 'station')}
    </g>`
  }
  return [
    step('Separate the two compilers',
      'First Rattle builds the expression compiler. Then `exprc` takes a parsed expression and builds a new executable. The promise we’ll study starts at `Expr` in the second row.',
      'Rattle compiles source files to build exprc. Then exprc compiles a parsed expression into an x86 executable.',
      label(160, 12, 'build the compiler') +
      tile(54, 33, 84, '.rt files') + arrow(100, 33, 114) + tile(160, 33, 84, 'Rattle', 'lilac') +
      arrow(206, 33, 220) + tile(266, 33, 84, 'exprc', 'mint') +
      label(160, 63, 'compile an expression') +
      tile(54, 85, 84, 'Expr') + arrow(100, 85, 114) + tile(160, 85, 84, 'exprc', 'mint') +
      arrow(206, 85, 220) + tile(266, 85, 84, 'executable', 'lilac')),
    step('Read the expression',
      'Here each operator follows its inputs. Add 1 and 2, multiply the result by 7, then negate it. The interpreter returns the text `"-21\\n"`, including the newline.',
      'The expression reduces from 1 plus 2 to 3, then to 21, then to negative 21.',
      expression + tile(53, 78, 42, 3, 'mint') + label(101, 57, '× 7') + arrow(82, 78, 120) +
      tile(152, 78, 46, 21, 'mint') + label(203, 57, 'negate') + arrow(184, 78, 222) +
      tile(255, 78, 48, '-21', 'mint')),
    step('Encode one instruction',
      'Look at the last arithmetic operation. The assembler encodes `neg rax` in three bytes. Its proof connects these bytes to the instruction the x86 model decodes.',
      'The instruction neg rax encodes as hexadecimal 48 F7 D8. It changes the register from 21 to negative 21.',
      tile(64, 26, 88, 'neg rax', 'lilac') + arrow(119, 26, 158) +
      ['48', 'F7', 'D8'].map((b, i) => crate(188 + i * 40, 26, b)).join('') +
      label(64, 59, 'before') + tile(64, 82, 88, 'rax = 21') + arrow(120, 82, 172) +
      label(236, 59, 'after') + tile(236, 82, 100, 'rax = -21', 'mint')),
    step('Turn the value into text',
      'The linker adds code to print the signed number and exit. On the model, the program writes a minus sign, two digits and a newline. These four output bytes differ from the instruction bytes.',
      'The executable prints the four hexadecimal bytes 2D 32 31 0A for minus, 2, 1 and newline.',
      label(65, 20, 'register') + tile(65, 52, 94, 'rax = -21') + arrow(119, 52, 144) +
      label(226, 20, 'stdout') +
      ['2D', '32', '31', '0A'].map((b, i) => crate(166 + 40 * i, 52, b, 'mint') +
        label(166 + 40 * i, 85, ['-', '2', '1', '\\n'][i], 'large')).join('')),
    step('Compare both paths',
      'Both contracts use `twin.interpret`. For every expression, the executable must print the interpreter’s text and exit with zero under the stated launch and I/O assumptions. This example shows one such run.',
      'The interpreter’s string and the executable’s output both read negative 21 followed by a newline. The process exits with zero.',
      label(75, 17, 'interpreter') + terminal(75, 53, '-21\\n') +
      label(160, 53, '=', 'large') + label(245, 17, 'x86 / Linux') +
      terminal(245, 53, '-21\\n') + label(75, 91, 'returned text') + label(245, 91, 'stdout, exit 0')),
  ]
}

export const verifiedCodeDiagrams = {
  'verified-assembly': assembly,
  'verified-decompressor': decompressor,
  'verified-compiler': compiler,
}
