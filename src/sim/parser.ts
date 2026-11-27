// Transforme la liste de mots en arbre : listes, ET/OU, tubes, commandes simples.
import { SyntaxError, isPlainWord, tokenize, type Part, type Token, type WordToken } from './lexer'

export type Redir = { fd: number; op: '>' | '>>' | '<'; target?: WordToken; dupTo?: number }

export type Assign = { name: string; value: WordToken }

export type SimpleCommand = { kind: 'simple'; assigns: Assign[]; words: WordToken[]; redirs: Redir[] }

export type Command = SimpleCommand | CompoundCommand

// Les commandes composées (if, for, while…) arrivent à l'étape 3.
export type CompoundCommand = { kind: 'compound'; type: string; redirs: Redir[]; [key: string]: unknown }

export type Pipeline = { negate: boolean; cmds: Command[] }
export type AndOr = { first: Pipeline; rest: { op: '&&' | '||'; pipeline: Pipeline }[] }
export type Item = { node: AndOr; bg: boolean }
export type List = Item[]

const ASSIGN_RE = /^([A-Za-z_][A-Za-z0-9_]*)=/

export class Parser {
  pos = 0
  constructor(public tokens: Token[]) {}

  peek(): Token | undefined {
    return this.tokens[this.pos]
  }

  isOp(op: string, t = this.peek()): boolean {
    return !!t && t.kind === 'op' && t.op === op
  }

  skipNewlines() {
    while (this.isOp('\n') || this.isOp(';')) this.pos++
  }

  parseProgram(): List {
    const list = this.parseList([])
    if (this.pos < this.tokens.length) {
      const t = this.tokens[this.pos]
      throw new SyntaxError(`syntax error near unexpected token \`${t.kind === 'op' ? t.op : t.raw}'`)
    }
    return list
  }

  // Lit des éléments jusqu'à un mot-clé d'arrêt (utile pour les scripts)
  parseList(stopWords: string[]): List {
    const items: List = []
    while (true) {
      while (this.isOp('\n')) this.pos++
      const t = this.peek()
      if (!t) break
      if (t.kind === 'word' && stopWords.some((w) => isPlainWord(t, w))) break
      if (t.kind === 'op' && (t.op === ')' || t.op === ';;')) break
      const node = this.parseAndOr()
      let bg = false
      if (this.isOp('&')) {
        bg = true
        this.pos++
      } else if (this.isOp(';') || this.isOp('\n')) {
        this.pos++
      } else if (this.peek() && !this.isOp(')') && !this.isOp(';;')) {
        const n = this.peek()!
        if (!(n.kind === 'word' && stopWords.some((w) => isPlainWord(n, w)))) {
          throw new SyntaxError(`syntax error near unexpected token \`${n.kind === 'op' ? n.op : n.raw}'`)
        }
      }
      items.push({ node, bg })
    }
    return items
  }

  parseAndOr(): AndOr {
    const first = this.parsePipeline()
    const rest: AndOr['rest'] = []
    while (this.isOp('&&') || this.isOp('||')) {
      const op = (this.peek() as { op: '&&' | '||' }).op
      this.pos++
      while (this.isOp('\n')) this.pos++
      rest.push({ op, pipeline: this.parsePipeline() })
    }
    return { first, rest }
  }

  parsePipeline(): Pipeline {
    let negate = false
    const t = this.peek()
    if (t && isPlainWord(t, '!')) {
      negate = true
      this.pos++
    }
    const cmds = [this.parseCommand()]
    while (this.isOp('|')) {
      this.pos++
      while (this.isOp('\n')) this.pos++
      cmds.push(this.parseCommand())
    }
    return { negate, cmds }
  }

  parseCommand(): Command {
    const hook = compoundHook
    if (hook) {
      const c = hook(this)
      if (c) return c
    }
    return this.parseSimple()
  }

  parseRedir(cmdRedirs: Redir[]): boolean {
    const t = this.peek()
    if (!t || t.kind !== 'op') return false
    const m = /^([0-9]?)(>>|>|<)(&([0-9]))?$/.exec(t.op)
    if (!m) return false
    this.pos++
    const op = m[2] as Redir['op']
    const fd = m[1] !== '' ? Number(m[1]) : op === '<' ? 0 : 1
    if (m[4] !== undefined) {
      cmdRedirs.push({ fd, op, dupTo: Number(m[4]) })
      return true
    }
    const target = this.peek()
    if (!target || target.kind !== 'word') {
      throw new SyntaxError(`syntax error near unexpected token \`${target ? (target as { op: string }).op : 'newline'}'`)
    }
    this.pos++
    cmdRedirs.push({ fd, op, target })
    return true
  }

  parseSimple(): SimpleCommand {
    const cmd: SimpleCommand = { kind: 'simple', assigns: [], words: [], redirs: [] }
    while (true) {
      const t = this.peek()
      if (!t) break
      if (this.parseRedir(cmd.redirs)) continue
      if (t.kind === 'op') break
      if (cmd.words.length === 0) {
        const first = t.parts[0]
        const m = first && first.q === 'n' ? ASSIGN_RE.exec(first.text) : null
        if (m) {
          const rest: Part[] = [{ text: first.text.slice(m[0].length), q: 'n' }, ...t.parts.slice(1)]
          cmd.assigns.push({ name: m[1], value: { kind: 'word', parts: rest, raw: t.raw.slice(m[0].length) } })
          this.pos++
          continue
        }
      }
      cmd.words.push(t)
      this.pos++
    }
    if (cmd.words.length === 0 && cmd.assigns.length === 0 && cmd.redirs.length === 0) {
      const t = this.peek()
      throw new SyntaxError(`syntax error near unexpected token \`${t ? (t.kind === 'op' ? (t.op === '\n' ? 'newline' : t.op) : t.raw) : 'newline'}'`)
    }
    return cmd
  }
}

// Point d'extension pour les commandes composées (étape 3)
let compoundHook: ((p: Parser) => Command | null) | null = null
export function setCompoundHook(h: (p: Parser) => Command | null) {
  compoundHook = h
}

export function parse(src: string): List {
  return new Parser(tokenize(src)).parseProgram()
}
