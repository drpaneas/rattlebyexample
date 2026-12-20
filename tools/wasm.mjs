import assert from 'node:assert/strict'

// Fixed, reviewed lessons only. Translate the function shown on the page at
// build time. The native Rattle/AnTT build is the only one that checks proofs.
export const demos = new Map([
  ['named-clauses', ['halves', [7], 'Try 8 coins, then 9. Which pile gets the extra coin?']],
  ['requires-and-ensures', ['next', [254], 'Try 255 and 253. Which call is allowed but gives the wrong answer for last_step?']],
  ['total-functions', ['predecessor', [7], 'Try zero. Which branch keeps the subtraction safe?']],
  ['testing', ['half', [8], 'Try seven. Can a call with that input reach the test assertion?']],
  ['specifications', ['double', [12], 'Compare 127 and 128. Where does the result stop fitting in a byte?']],
  ['functions', ['smaller', [12, 8], 'Swap the inputs, then make them equal. Does the answer change?']],
  ['tuples', ['split_seconds', [125], 'The pair gives minutes and seconds. Compare 59, 60 and 61 seconds.']],
  ['branch-proof', ['max', [2, 5], 'Make the numbers equal. Which branch returns the maximum?']],
  ['bit-shifts', ['mask', [3], 'Try bits 0, 7 and 8. Which positions fit in one byte?']],
  ['first-contract', ['midpoint', [2147483643, 2147483653], 'Try two equal endpoints at 4294967295. What would their sum be?']],
])

// Postfix WebAssembly instructions for the operators in these listings.
// Comparisons, division and remainder use unsigned i32 semantics.
const ops = new Map([
  ['==', [1, 0x46]], ['≡', [1, 0x46]], ['<', [1, 0x49]], ['≤', [1, 0x4d]],
  ['<<', [2, 0x74]],
  ['+', [3, 0x6a]], ['-', [3, 0x6b]],
  ['*', [4, 0x6c]], ['/', [4, 0x6e]], ['%', [4, 0x70]],
])

function expression(source, names) {
  const tokens = source.match(/<<|==|\w+|\S/g) ?? []
  let i = 0
  function expect(s) {
    assert.equal(tokens[i++], s, 'Unsupported expression ' + source)
  }
  function term() {
    const t = tokens[i++]
    if (t === '(') {
      const value = binary()
      expect(')')
      return value
    }
    if (t === 'if') {
      const condition = binary()
      expect('{')
      const yes = binary()
      expect('}')
      expect('else')
      expect('{')
      const no = binary()
      expect('}')
      return [...condition, 0x04, 0x7f, ...yes, 0x05, ...no, 0x0b]
    }
    if (names.includes(t)) return [0x20, names.indexOf(t)] // local.get
    // i32.const uses signed LEB128. The largest literal we need here is 255.
    assert(/^\d+(?:u8)?$/.test(t), 'Unsupported operand in ' + source)
    const n = parseInt(t, 10)
    assert(n <= 255)
    return n < 64 ? [0x41, n] : [0x41, (n & 127) | 128, n >> 7]
  }
  function binary(min = 1) {
    const bytes = term()
    while (ops.has(tokens[i])) {
      const [precedence, instruction] = ops.get(tokens[i])
      if (precedence < min) break
      i++
      bytes.push(...binary(precedence + 1), instruction)
    }
    return bytes
  }
  const bytes = binary()
  assert.equal(i, tokens.length, 'Unexpected tokens in ' + source)
  return bytes
}

// The two exported functions share a parameter list. All section lengths,
// parameter counts and instruction bodies fit in one unsigned LEB128 byte.
function moduleBytes(arity, count, guard, body) {
  function block(bytes) {
    assert(bytes.length < 128)
    return [bytes.length, ...bytes]
  }
  const i32s = n => [n, ...Array(n).fill(0x7f)]
  const type = n => [0x60, ...i32s(arity), ...i32s(n)]
  const entry = (name, index) => [...block([...Buffer.from(name)]), 0, index]
  const code = bytes => block([0, ...bytes, 0x0b])
  const bytes = Buffer.from([
    0, 97, 115, 109, 1, 0, 0, 0,
    1, ...block([2, ...type(1), ...type(count)]),
    3, ...block([2, 0, 1]),
    7, ...block([2, ...entry('allowed', 0), ...entry('run', 1)]),
    10, ...block([2, ...code(guard), ...code(body)]),
  ])
  assert(WebAssembly.validate(bytes))
  return bytes
}

export function demoFor({ slug, files }) {
  if (!demos.has(slug)) return
  const [name, defaults, hint] = demos.get(slug)
  // Only an unsigned signature, optional requires, zero or more ensures
  // lines, and a single expression returning a scalar or a pair.
  const signature = new RegExp(
    '^(?:pub )?fn ' + name + String.raw`\(([^)]+)\) -> (u8|u32|\(u8, u8\)|\(u32, u32\))` +
    String.raw`(?:\n    requires \{ ([^{}\n]+) \})?(?:\n    ensures [^\n]+)*\s*\{\n    ([^\n]+)\n\}$`, 'm',
  )
  const match = files[0].code.match(signature)
  assert(match, 'Unsupported live example ' + slug)
  const [, args, type, requires, source] = match
  const inputs = args.split(', ').map((param, i) => {
    const [, id, size] = param.match(/^(\w+): u(8|32)$/)
    const max = 2 ** Number(size) - 1
    assert(Number.isInteger(defaults[i]) && defaults[i] >= 0 && defaults[i] <= max)
    return { id, max, value: defaults[i] }
  })
  const names = inputs.map(input => input.id)
  const pair = type.startsWith('(')
  const values = pair ? source.match(/^\(([^,]+), ([^,]+)\)$/)?.slice(1) : [source]
  assert(values, 'Expected a pair in ' + slug)
  const guard = expression(requires ?? '1', names)
  const body = values.flatMap(value => expression(value, names))
  const bytes = moduleBytes(names.length, values.length, guard, body)
  return { name, inputs, hint, requires, wasm: bytes.toString('base64') }
}
