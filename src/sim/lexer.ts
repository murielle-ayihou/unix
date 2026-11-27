// Découpe une ligne de commande en mots et en opérateurs, comme Bash.

export type QuoteKind = 'n' | 's' | 'd' | 'c' | 'a'
// n = sans guillemets, s = guillemets simples ou backslash, d = guillemets doubles,
// c = substitution $( ... ), a = calcul $(( ... ))

export type Part = { text: string; q: QuoteKind; quoted?: boolean }

export type WordToken = { kind: 'word'; parts: Part[]; raw: string }
export type OpToken = { kind: 'op'; op: string }
export type Token = WordToken | OpToken

export class SyntaxError extends Error {}

const OPERATORS = ['&&', '||', ';;', '|', ';', '&', '(', ')']

export function wordText(t: WordToken): string {
  return t.parts.map((p) => p.text).join('')
}

export function isPlainWord(t: Token, value?: string): boolean {
  if (t.kind !== 'word') return false
  if (t.parts.some((p) => p.q !== 'n')) return false
  return value === undefined ? true : wordText(t) === value
}

function readBalanced(src: string, start: number, open: string, close: string): number {
  // renvoie l'index juste après la fermeture correspondante
  let depth = 1
  let i = start
  while (i < src.length) {
    const ch = src[i]
    if (ch === '\\') {
      i += 2
      continue
    }
    if (ch === "'") {
      const end = src.indexOf("'", i + 1)
      if (end < 0) throw new SyntaxError('unexpected EOF while looking for matching `\'\'')
      i = end + 1
      continue
    }
    if (ch === '"') {
      i++
      while (i < src.length && src[i] !== '"') {
        if (src[i] === '\\') i++
        i++
      }
      i++
      continue
    }
    if (src.startsWith(open, i)) depth++
    else if (src.startsWith(close, i)) {
      depth--
      if (depth === 0) return i + close.length
    }
    i++
  }
  throw new SyntaxError(`unexpected EOF while looking for matching \`${close}'`)
}

export function tokenize(src: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  let parts: Part[] = []
  let raw = ''
  let inWord = false

  const pushText = (text: string, q: QuoteKind) => {
    const last = parts[parts.length - 1]
    if (last && last.q === q && q !== 'c' && q !== 'a') last.text += text
    else parts.push({ text, q })
    inWord = true
  }

  const endWord = () => {
    if (inWord) tokens.push({ kind: 'word', parts, raw })
    parts = []
    raw = ''
    inWord = false
  }

  while (i < src.length) {
    const ch = src[i]

    // continuation de ligne
    if (ch === '\\' && src[i + 1] === '\n') {
      i += 2
      continue
    }

    if (ch === ' ' || ch === '\t') {
      endWord()
      i++
      continue
    }

    if (ch === '\n') {
      endWord()
      tokens.push({ kind: 'op', op: '\n' })
      i++
      continue
    }

    if (ch === '#' && !inWord) {
      while (i < src.length && src[i] !== '\n') i++
      continue
    }

    // redirections : [chiffre](>>|>|<)(&chiffre)?
    if (ch === '>' || ch === '<' || (!inWord && /[0-9]/.test(ch))) {
      const m = /^([0-9]?)(>>|>|<)(&[0-9])?/.exec(src.slice(i))
      if (m && !(inWord && m[1] !== '')) {
        if (src.startsWith('<<', i)) throw new SyntaxError('here-document non pris en charge')
        endWord()
        tokens.push({ kind: 'op', op: m[0] })
        i += m[0].length
        continue
      }
    }

    const op = OPERATORS.find((o) => src.startsWith(o, i))
    if (op) {
      endWord()
      tokens.push({ kind: 'op', op })
      i += op.length
      continue
    }

    if (ch === "'") {
      const end = src.indexOf("'", i + 1)
      if (end < 0) throw new SyntaxError("unexpected EOF while looking for matching `''")
      const text = src.slice(i + 1, end)
      raw += src.slice(i, end + 1)
      if (text === '') {
        parts.push({ text: '', q: 's' })
        inWord = true
      } else pushText(text, 's')
      i = end + 1
      continue
    }

    if (ch === '"') {
      let j = i + 1
      let text = ''
      let found = false
      const start = i
      const subParts: Part[] = []
      const flush = () => {
        if (text) subParts.push({ text, q: 'd' })
        text = ''
      }
      while (j < src.length) {
        const c = src[j]
        if (c === '"') {
          found = true
          break
        }
        if (c === '\\' && j + 1 < src.length && '$`"\\\n'.includes(src[j + 1])) {
          if (src[j + 1] !== '\n') text += '\\' + src[j + 1]
          j += 2
          continue
        }
        if (c === '$' && src[j + 1] === '(' && src[j + 2] === '(') {
          flush()
          const end = readBalanced(src, j + 3, '((', '))')
          subParts.push({ text: src.slice(j + 3, end - 2), q: 'a' })
          j = end
          continue
        }
        if (c === '$' && src[j + 1] === '(') {
          flush()
          const end = readBalanced(src, j + 2, '(', ')')
          subParts.push({ text: src.slice(j + 2, end - 1), q: 'c' })
          j = end
          continue
        }
        text += c
        j++
      }
      if (!found) throw new SyntaxError('unexpected EOF while looking for matching `"\'')
      flush()
      if (subParts.length === 0) subParts.push({ text: '', q: 'd' })
      // les parties 'c' et 'a' issues de guillemets doubles sont marquées comme protégées
      for (const p of subParts) {
        if (p.q === 'c' || p.q === 'a') parts.push({ text: p.text, q: p.q, quoted: true })
        else pushText(p.text, 'd')
      }
      inWord = true
      raw += src.slice(start, j + 1)
      i = j + 1
      continue
    }

    if (ch === '\\') {
      if (i + 1 < src.length) {
        pushText(src[i + 1], 's')
        raw += src.slice(i, i + 2)
        i += 2
      } else {
        i++
      }
      continue
    }

    if (ch === '$' && src[i + 1] === '(' && src[i + 2] === '(') {
      const end = readBalanced(src, i + 3, '((', '))')
      parts.push({ text: src.slice(i + 3, end - 2), q: 'a' })
      raw += src.slice(i, end)
      inWord = true
      i = end
      continue
    }

    if (ch === '$' && src[i + 1] === '(') {
      const end = readBalanced(src, i + 2, '(', ')')
      parts.push({ text: src.slice(i + 2, end - 1), q: 'c' })
      raw += src.slice(i, end)
      inWord = true
      i = end
      continue
    }

    if (ch === '`') {
      const end = src.indexOf('`', i + 1)
      if (end < 0) throw new SyntaxError('unexpected EOF while looking for matching ``\'')
      parts.push({ text: src.slice(i + 1, end), q: 'c' })
      raw += src.slice(i, end + 1)
      inWord = true
      i = end + 1
      continue
    }

    pushText(ch, 'n')
    raw += ch
    i++
  }
  endWord()
  return tokens
}
