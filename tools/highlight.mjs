// Small lexical highlighter. It never rewrites the text of the program.
export const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const prose = (s) => escape(s).replace(/`([^`]+)`/g, '<code>$1</code>')

const keywords = new Set(
  'fn pub as for use in let mut if else while loop break return continue impl trait struct enum match const async await move asm unsafe type where mod from abbrev record elim'.split(
    ' ',
  ),
)
const spec = new Set(
  'ghost requires ensures always canceled total_if panics_only_if result prove! grind grind_qf omega'.split(
    ' ',
  ),
)
const tokens =
  /\/\/.*|--.*|#!?\[[^\]]+\]|b?"(?:[^"\\]|\\.)*"|b?'(?:[^'\\]|\\.)'|\b\d[\d_]*(?:[ui]\d+)?\b|[A-Za-z_]\w*!?|[ℕℤλ≡↦⊥×≤→]/gu
export function highlight(line) {
  let html = '',
    pos = 0
  for (const match of line.matchAll(tokens)) {
    const word = match[0],
      start = match.index
    html += escape(line.slice(pos, start))
    pos = start + word.length
    const style =
      word.startsWith('//') || word.startsWith('--')
        ? 'comment'
        : word.startsWith('#') || spec.has(word) || /^[λ≡↦⊥×≤→]/u.test(word)
          ? 'contract'
          : /^b?["']/.test(word)
            ? 'string'
            : keywords.has(word)
              ? 'key'
              : /^\d|^(true|false)$/.test(word)
                ? 'number'
                : /^[A-Zℕℤ]|^([iuf]\d+|usize|bool|str|char)$/.test(word)
                  ? 'type'
                  : word.endsWith('!') || line[pos] === '('
                    ? 'call'
                    : null
    html += style ? `<span class="tok-${style}">${escape(word)}</span>` : escape(word)
  }
  return html + escape(line.slice(pos))
}
