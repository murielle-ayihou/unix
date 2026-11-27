// CM2 partie 2 : find et grep. Et les outils de texte des tubes : sort, uniq, cut, tee, sed.
import { basenameOf, type Node } from '../fs'
import { EMPTY_SOURCE, globToRegex, register, type Ctx } from '../shell'
import { fsMessage, joinLines, parseOpts, readInput, splitLines } from './util'

// ---------- find ----------

type Pred = (path: string, node: Node, depth: number) => Promise<boolean>
type ExecPlus = { argv: string[]; paths: string[] }

class FindError extends Error {}

function parseFind(ctx: Ctx, tokens: string[], state: { hasAction: boolean; maxDepth: number; plus: ExecPlus[] }): Pred {
  let pos = 0
  const peek = () => tokens[pos]
  const need = (name: string) => {
    if (pos >= tokens.length) throw new FindError(`find: missing argument to \`${name}'`)
    return tokens[pos++]
  }

  const primary = (): Pred => {
    const t = tokens[pos++]
    switch (t) {
      case '-name':
      case '-iname': {
        const pat = need(t)
        const re = globToRegex(pat, [...pat].map(() => true))
        const flags = t === '-iname' ? 'i' : ''
        const rx = re ? new RegExp(re.source, flags) : null
        return async (p) => {
          const b = basenameOf(p)
          return rx ? rx.test(b) : t === '-iname' ? b.toLowerCase() === pat.toLowerCase() : b === pat
        }
      }
      case '-type': {
        const c = need(t)
        if (!['f', 'd', 'l'].includes(c)) throw new FindError(`find: Unknown argument to -type: ${c}`)
        return async (_p, n) => (c === 'f' ? n.type === 'file' : c === 'd' ? n.type === 'dir' : n.type === 'link')
      }
      case '-user': {
        const u = need(t)
        return async (_p, n) => n.owner === u
      }
      case '-size': {
        const v = need(t)
        const m = /^([+-]?)([0-9]+)([ckMG]?)$/.exec(v)
        if (!m) throw new FindError(`find: invalid -size type \`${v}'`)
        const unit = m[3] === 'c' ? 1 : m[3] === 'k' ? 1024 : m[3] === 'M' ? 1024 ** 2 : m[3] === 'G' ? 1024 ** 3 : 512
        const n = Number(m[2])
        return async (_p, node) => {
          const size = Math.ceil(ctx.fs.sizeOf(node) / unit)
          return m[1] === '+' ? size > n : m[1] === '-' ? size < n : size === n
        }
      }
      case '-mtime': {
        const v = need(t)
        const m = /^([+-]?)([0-9]+)$/.exec(v)
        if (!m) throw new FindError(`find: invalid argument \`${v}' to \`-mtime'`)
        const n = Number(m[2])
        return async (_p, node) => {
          const days = Math.floor((Date.now() - node.mtime) / 86400000)
          return m[1] === '+' ? days > n : m[1] === '-' ? days < n : days === n
        }
      }
      case '-empty':
        return async (_p, n) => (n.type === 'dir' ? Object.keys(n.children).length === 0 : n.type === 'file' && n.content === '')
      case '-maxdepth': {
        state.maxDepth = Number(need(t))
        return async () => true
      }
      case '-print':
        state.hasAction = true
        return async (p) => {
          ctx.out(p + '\n')
          return true
        }
      case '-exec': {
        state.hasAction = true
        const argv: string[] = []
        let end = ''
        while (pos < tokens.length) {
          const a = tokens[pos++]
          if (a === ';' || (a === '+' && argv[argv.length - 1] === '{}')) {
            end = a
            break
          }
          argv.push(a)
        }
        if (!end || argv.length === 0) throw new FindError("find: missing argument to `-exec'")
        if (end === '+') {
          const plus: ExecPlus = { argv: argv.slice(0, -1), paths: [] }
          state.plus.push(plus)
          return async (p) => {
            plus.paths.push(p)
            return true
          }
        }
        return async (p) => {
          const real = argv.map((a) => a.split('{}').join(p))
          const status = await ctx.sh.invoke(real, EMPTY_SOURCE, ctx.stdout, ctx.stderr)
          return status === 0
        }
      }
      case '(': {
        const e = orExpr()
        if (tokens[pos] !== ')') throw new FindError("find: invalid expression; you have too many '('")
        pos++
        return e
      }
      case '!':
      case '-not': {
        const e = unary()
        return async (p, n, d) => !(await e(p, n, d))
      }
      default:
        if (t === undefined) throw new FindError('find: expected an expression')
        if (t.startsWith('-')) throw new FindError(`find: unknown predicate \`${t}'`)
        throw new FindError(`find: paths must precede expression: \`${t}'`)
    }
  }

  const unary = (): Pred => primary()

  const andExpr = (): Pred => {
    let left = unary()
    while (pos < tokens.length && peek() !== '-o' && peek() !== '-or' && peek() !== ')') {
      if (peek() === '-a' || peek() === '-and') pos++
      const l = left
      const r = unary()
      left = async (p, n, d) => (await l(p, n, d)) && (await r(p, n, d))
    }
    return left
  }

  const orExpr = (): Pred => {
    let left = andExpr()
    while (peek() === '-o' || peek() === '-or') {
      pos++
      const l = left
      const r = andExpr()
      left = async (p, n, d) => (await l(p, n, d)) || (await r(p, n, d))
    }
    return left
  }

  if (tokens.length === 0) return async () => true
  const e = orExpr()
  if (pos < tokens.length) {
    if (tokens[pos] === ')') throw new FindError("find: invalid expression; you have used a binary operator ')' with nothing before it.")
    throw new FindError(`find: paths must precede expression: \`${tokens[pos]}'`)
  }
  return e
}

register('find', async (ctx) => {
  const args = ctx.args
  let i = 0
  const starts: string[] = []
  while (i < args.length && !args[i].startsWith('-') && args[i] !== '(' && args[i] !== '!') starts.push(args[i++])
  if (!starts.length) starts.push('.')
  const state = { hasAction: false, maxDepth: Infinity, plus: [] as ExecPlus[] }
  let pred: Pred
  try {
    pred = parseFind(ctx, args.slice(i), state)
  } catch (e) {
    ctx.err(e instanceof FindError ? e.message + '\n' : String(e) + '\n')
    return 1
  }
  let status = 0
  const visit = async (path: string, node: Node, depth: number) => {
    if (depth <= state.maxDepth) {
      const ok = await pred(path, node, depth)
      if (ok && !state.hasAction) ctx.out(path + '\n')
    }
    if (node.type === 'dir' && depth < state.maxDepth) {
      if (!ctx.fs.can(node, 4) || !ctx.fs.can(node, 1)) {
        ctx.err(`find: '${path}': Permission denied\n`)
        status = 1
        return
      }
      for (const name of ctx.fs.listDir(node)) {
        const child = node.children[name]
        await visit(path === '/' ? `/${name}` : `${path.replace(/\/$/, '')}/${name}`, child, depth + 1)
      }
    }
  }
  for (const s of starts) {
    try {
      const node = ctx.fs.get(s, ctx.sh.cwd, false)
      await visit(s, node, 0)
    } catch (e) {
      ctx.err(`find: '${s}': ${fsMessage(e)}\n`)
      status = 1
    }
  }
  for (const p of state.plus) {
    if (p.paths.length) await ctx.sh.invoke([...p.argv, ...p.paths], EMPTY_SOURCE, ctx.stdout, ctx.stderr)
  }
  return status
})

// ---------- expressions régulières (BRE de grep et sed) ----------

export function breToRegExp(pattern: string, extended: boolean, flags = ''): RegExp {
  if (extended) return new RegExp(pattern, flags)
  let out = ''
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]
    if (c === '\\' && i + 1 < pattern.length) {
      const n = pattern[i + 1]
      out += '(){}|+?'.includes(n) ? n : '\\' + n
      i++
    } else if ('(){}|+?'.includes(c)) out += '\\' + c
    else if (c === '*' && (i === 0 || out.endsWith('(') || out === '^')) out += '\\*'
    else out += c
  }
  return new RegExp(out, flags)
}

// ---------- grep ----------

register('grep', async (ctx) => {
  const p = parseOpts(ctx, { flags: 'rRnivclqEsHhw', values: 'e', long: { recursive: 'r', 'line-number': 'n', 'ignore-case': 'i', 'invert-match': 'v', count: 'c', 'files-with-matches': 'l', quiet: 'q' } })
  if (!p) return 2
  if (p.help) {
    ctx.out('grep MOTIF [FICHIER...] : affiche les lignes qui contiennent le motif. Options : -r, -n, -i, -v, -c, -l, -q, -E.\n')
    return 0
  }
  const o = p.opts
  const ops = [...p.operands]
  const pattern = typeof o.e === 'string' ? o.e : ops.shift()
  if (pattern === undefined) {
    ctx.err("Usage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.\n")
    return 2
  }
  let re: RegExp
  try {
    const base = breToRegExp(pattern, !!o.E, o.i ? 'i' : '')
    re = o.w ? new RegExp(`\\b(?:${base.source})\\b`, base.flags) : base
  } catch {
    ctx.err('grep: Unmatched ( or \\(\n')
    return 2
  }
  const recursive = !!(o.r || o.R)
  if (!ops.length) ops.push(recursive ? '.' : '-')
  const targets: string[] = []
  let errored = false
  for (const op of ops) {
    if (op === '-') {
      targets.push('-')
      continue
    }
    try {
      const node = ctx.fs.get(op, ctx.sh.cwd)
      if (node.type === 'dir') {
        if (!recursive) {
          ctx.err(`grep: ${op}: Is a directory\n`)
          errored = true
          continue
        }
        const walk = (n: Node, path: string) => {
          if (n.type !== 'dir') {
            targets.push(path)
            return
          }
          if (!ctx.fs.can(n, 4) || !ctx.fs.can(n, 1)) {
            ctx.err(`grep: ${path}: Permission denied\n`)
            errored = true
            return
          }
          for (const name of ctx.fs.listDir(n)) walk(n.children[name], `${path.replace(/\/$/, '')}/${name}`)
        }
        walk(node, op)
      } else targets.push(op)
    } catch (e) {
      ctx.err(`grep: ${op}: ${fsMessage(e)}\n`)
      errored = true
    }
  }
  const showName = !o.h && (o.H || targets.length > 1 || recursive)
  let matched = false
  for (const t of targets) {
    let text: string
    try {
      text = await readInput(ctx, t)
    } catch (e) {
      ctx.err(`grep: ${t}: ${fsMessage(e)}\n`)
      errored = true
      continue
    }
    const name = t === '-' ? '(standard input)' : t
    let count = 0
    const lines = splitLines(text)
    for (let n = 0; n < lines.length; n++) {
      const hit = re.test(lines[n]) !== !!o.v
      if (!hit) continue
      count++
      matched = true
      if (o.q) return 0
      if (o.l || o.c) continue
      ctx.out(`${showName ? name + ':' : ''}${o.n ? n + 1 + ':' : ''}${lines[n]}\n`)
    }
    if (o.c) ctx.out(`${showName ? name + ':' : ''}${count}\n`)
    if (o.l && count) ctx.out(name + '\n')
  }
  if (errored && !(o.q && matched)) return 2
  return matched ? 0 : 1
})

// ---------- sort, uniq, cut, tee ----------

async function gather(ctx: Ctx, ops: string[], name: string): Promise<string | null> {
  let text = ''
  for (const op of ops.length ? ops : ['-']) {
    try {
      text += await readInput(ctx, op)
    } catch (e) {
      ctx.err(`${name}: ${op === '-' ? 'standard input' : op}: ${fsMessage(e)}\n`)
      return null
    }
  }
  return text
}

register('sort', async (ctx) => {
  const p = parseOpts(ctx, { flags: 'nruf', values: 'kto', long: { reverse: 'r', unique: 'u', 'numeric-sort': 'n' } })
  if (!p) return 2
  const text = await gather(ctx, p.operands, 'sort')
  if (text === null) return 2
  let lines = splitLines(text)
  const sep = typeof p.opts.t === 'string' ? p.opts.t : null
  const key = (line: string) => {
    if (typeof p.opts.k !== 'string') return line
    const [start, end] = p.opts.k.split(',').map((x) => parseInt(x, 10))
    const fields = sep ? line.split(sep) : line.trim().split(/\s+/)
    return fields.slice(start - 1, end ? end : undefined).join(sep ?? ' ')
  }
  const num = (s: string) => {
    const m = /^\s*(-?[0-9]+(\.[0-9]+)?)/.exec(s)
    return m ? Number(m[1]) : 0
  }
  lines.sort((a, b) => {
    const ka = key(a)
    const kb = key(b)
    let c = p.opts.n ? num(ka) - num(kb) : 0
    if (c === 0) c = p.opts.f ? ka.toLowerCase().localeCompare(kb.toLowerCase(), 'en') : ka.localeCompare(kb, 'en')
    if (c === 0) c = a < b ? -1 : a > b ? 1 : 0
    return p.opts.r ? -c : c
  })
  if (p.opts.u) lines = lines.filter((l, i) => i === 0 || key(l) !== key(lines[i - 1]))
  const out = joinLines(lines)
  if (typeof p.opts.o === 'string') ctx.sh.openForWrite(p.opts.o, false).content = out
  else ctx.out(out)
  return 0
})

register('uniq', async (ctx) => {
  const p = parseOpts(ctx, { flags: 'cdui', long: { count: 'c', repeated: 'd', unique: 'u', 'ignore-case': 'i' } })
  if (!p) return 1
  const text = await gather(ctx, p.operands.slice(0, 1), 'uniq')
  if (text === null) return 1
  const lines = splitLines(text)
  const groups: { line: string; n: number }[] = []
  for (const l of lines) {
    const last = groups[groups.length - 1]
    const same = last && (p.opts.i ? last.line.toLowerCase() === l.toLowerCase() : last.line === l)
    if (same) last.n++
    else groups.push({ line: l, n: 1 })
  }
  const kept = groups.filter((g) => (p.opts.d ? g.n > 1 : p.opts.u ? g.n === 1 : true))
  const out = joinLines(kept.map((g) => (p.opts.c ? `${String(g.n).padStart(7)} ${g.line}` : g.line)))
  if (p.operands[1]) ctx.sh.openForWrite(p.operands[1], false).content = out
  else ctx.out(out)
  return 0
})

function parseList(spec: string): ((n: number) => boolean) | null {
  const parts = spec.split(',')
  const tests: ((n: number) => boolean)[] = []
  for (const part of parts) {
    const m = /^([0-9]*)(-?)([0-9]*)$/.exec(part)
    if (!m || (m[1] === '' && m[3] === '')) return null
    const a = m[1] ? Number(m[1]) : 1
    const b = m[2] ? (m[3] ? Number(m[3]) : Infinity) : a
    tests.push((n) => n >= a && n <= b)
  }
  return (n) => tests.some((t) => t(n))
}

register('cut', async (ctx) => {
  const p = parseOpts(ctx, { flags: 's', values: 'dfc', long: {} })
  if (!p) return 1
  const delim = typeof p.opts.d === 'string' ? p.opts.d : '\t'
  if (delim.length !== 1) {
    ctx.err('cut: the delimiter must be a single character\n')
    return 1
  }
  const spec = typeof p.opts.f === 'string' ? p.opts.f : typeof p.opts.c === 'string' ? p.opts.c : null
  if (!spec) {
    ctx.err("cut: you must specify a list of bytes, characters, or fields\nTry 'cut --help' for more information.\n")
    return 1
  }
  const sel = parseList(spec)
  if (!sel) {
    ctx.err(`cut: invalid field value '${spec}'\n`)
    return 1
  }
  const text = await gather(ctx, p.operands, 'cut')
  if (text === null) return 1
  const out = splitLines(text).flatMap((line) => {
    if (typeof p.opts.c === 'string') return [[...line].filter((_, i) => sel(i + 1)).join('')]
    if (!line.includes(delim)) return p.opts.s ? [] : [line]
    return [line.split(delim).filter((_, i) => sel(i + 1)).join(delim)]
  })
  ctx.out(joinLines(out))
  return 0
})

register('tee', async (ctx) => {
  const p = parseOpts(ctx, { flags: 'a', long: { append: 'a' } })
  if (!p) return 1
  const text = await ctx.stdin.readAll()
  let status = 0
  for (const f of p.operands) {
    try {
      ctx.sh.openForWrite(f, !!p.opts.a).content += text
    } catch (e) {
      ctx.err(`tee: ${f}: ${fsMessage(e)}\n`)
      status = 1
    }
  }
  ctx.out(text)
  return status
})

// ---------- sed (substitution) ----------

type SedCmd = { re: RegExp; rep: string; global: boolean } | { del: RegExp | null }

function parseSed(script: string): SedCmd[] | string {
  const cmds: SedCmd[] = []
  let i = 0
  while (i < script.length) {
    while (script[i] === ';' || script[i] === ' ' || script[i] === '\n') i++
    if (i >= script.length) break
    if (script[i] === 's') {
      const d = script[i + 1]
      const parts: string[] = []
      let cur = ''
      let j = i + 2
      while (j < script.length && parts.length < 2) {
        if (script[j] === '\\' && script[j + 1] === d) {
          cur += d
          j += 2
          continue
        }
        if (script[j] === d) {
          parts.push(cur)
          cur = ''
          j++
          continue
        }
        cur += script[j++]
      }
      if (parts.length < 2) return `unterminated \`s' command`
      let flags = ''
      while (j < script.length && /[gip0-9]/.test(script[j])) flags += script[j++]
      try {
        const re = breToRegExp(parts[0], false, 'g' + (flags.includes('i') ? 'i' : ''))
        const rep = parts[1].replace(/\$/g, '$$$$').replace(/\\([1-9])/g, '$$$1').replace(/(^|[^\\])&/g, '$1$$&').replace(/\\&/g, '&').replace(/\\n/g, '\n')
        cmds.push({ re, rep, global: flags.includes('g') })
      } catch {
        return 'invalid regular expression'
      }
      i = j
      continue
    }
    if (script[i] === 'd') {
      cmds.push({ del: null })
      i++
      continue
    }
    const m = /^\/((?:\\\/|[^/])*)\/d/.exec(script.slice(i))
    if (m) {
      cmds.push({ del: breToRegExp(m[1], false) })
      i += m[0].length
      continue
    }
    return `unknown command: \`${script[i]}'`
  }
  return cmds
}

export function sedApply(cmds: SedCmd[], text: string): string {
  const out: string[] = []
  for (let line of splitLines(text)) {
    let deleted = false
    for (const c of cmds) {
      if ('del' in c) {
        if (!c.del || c.del.test(line)) {
          deleted = true
          break
        }
        continue
      }
      line = c.global ? line.replace(c.re, c.rep) : line.replace(new RegExp(c.re.source, c.re.flags.replace('g', '')), c.rep)
    }
    if (!deleted) out.push(line)
  }
  return joinLines(out)
}

register('sed', async (ctx) => {
  const args = [...ctx.args]
  let inPlace = false
  const scripts: string[] = []
  const files: string[] = []
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '-i') inPlace = true
    else if (a === '-e') scripts.push(args[++i] ?? '')
    else if (a.startsWith('-') && a !== '-') {
      ctx.err(`sed: invalid option -- '${a.slice(1, 2)}'\n`)
      return 1
    } else if (!scripts.length) scripts.push(a)
    else files.push(a)
  }
  if (!scripts.length) {
    ctx.err('Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...\n')
    return 1
  }
  const cmds = parseSed(scripts.join(';'))
  if (typeof cmds === 'string') {
    ctx.err(`sed: -e expression #1, char 1: ${cmds}\n`)
    return 1
  }
  if (inPlace) {
    if (!files.length) {
      ctx.err('sed: no input files\n')
      return 1
    }
    for (const f of files) {
      try {
        const node = ctx.fs.get(f, ctx.sh.cwd)
        if (node.type !== 'file') throw new Error('Is a directory')
        if (!ctx.fs.can(node, 4) || !ctx.fs.can(node, 2)) throw new Error('Permission denied')
        node.content = sedApply(cmds, node.content)
        node.mtime = Date.now()
      } catch (e) {
        ctx.err(`sed: couldn't edit ${f}: ${fsMessage(e)}\n`)
        return 4
      }
    }
    return 0
  }
  const text = await gather(ctx, files, 'sed')
  if (text === null) return 2
  ctx.out(sedApply(cmds, text))
  return 0
})
