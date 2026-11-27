// Le shell simulé : expansion des mots, redirections, tubes, exécution.
import { ERROR_TEXT, FsError, VFS, makeFile, normalize as normalizePath, type FileNode, type Node } from './fs'
import { SyntaxError, type Part, type WordToken } from './lexer'
import { parse, type AndOr, type Command, type List, type Pipeline, type Redir, type SimpleCommand } from './parser'

export type Stream = 'out' | 'err'

export interface IO {
  write(text: string, stream: Stream): void
  readLine(prompt?: string): Promise<string | null>
  clear(): void
}

export interface Source {
  readAll(): Promise<string>
  readLine(): Promise<string | null>
  isTerminal: boolean
}

export interface Sink {
  write(text: string): void
  isTerminal: boolean
}

export class Interrupt extends Error {}
export class Suspend extends Error {
  constructor(public remaining: number, public line: string) {
    super('suspend')
  }
}

export type Job = {
  id: number
  pid: number
  line: string
  state: 'Running' | 'Stopped' | 'Done' | 'Terminated'
  remaining: number
  promise?: Promise<void>
}

export const NULL_PATH = '/dev/null'
export class ExitSignal extends Error {
  constructor(public status: number) {
    super('exit')
  }
}

export class StringSource implements Source {
  private lines: string[]
  private pos = 0
  isTerminal = false
  constructor(text: string) {
    this.lines = text.split('\n')
    if (this.lines[this.lines.length - 1] === '') this.lines.pop()
  }
  async readAll() {
    const rest = this.lines.slice(this.pos)
    this.pos = this.lines.length
    return rest.length ? rest.join('\n') + '\n' : ''
  }
  async readLine() {
    if (this.pos >= this.lines.length) return null
    return this.lines[this.pos++]
  }
}

export class BufferSink implements Sink {
  data = ''
  isTerminal = false
  write(text: string) {
    this.data += text
  }
}

class TermSink implements Sink {
  isTerminal = true
  constructor(private io: IO, private stream: Stream) {}
  write(text: string) {
    this.io.write(text, this.stream)
  }
}

class FileSink implements Sink {
  isTerminal = false
  constructor(private node: FileNode) {}
  write(text: string) {
    this.node.content += text
    this.node.mtime = Date.now()
  }
}

class TermSource implements Source {
  isTerminal = true
  constructor(private sh: Shell) {}
  async readLine() {
    return this.sh.io.readLine()
  }
  async readAll() {
    let out = ''
    while (true) {
      const line = await this.readLine()
      if (line === null) break
      out += line + '\n'
    }
    return out
  }
}

export type Ctx = {
  name: string
  args: string[]
  stdin: Source
  stdout: Sink
  stderr: Sink
  out: (s: string) => void
  err: (s: string) => void
  sh: Shell
  fs: VFS
  job?: Job
}

export type CommandFn = (ctx: Ctx) => number | Promise<number>

export type CommandInfo = { run: CommandFn; builtin?: boolean }

export const registry: Record<string, CommandInfo> = {}

export function register(name: string, run: CommandFn, builtin = false) {
  registry[name] = { run, builtin }
}

// Hook pour l'exécution des commandes composées (étape 3)
export type CompoundRunner = (sh: Shell, cmd: Command, stdin: Source, stdout: Sink, stderr: Sink) => Promise<number>
let compoundRunner: CompoundRunner | null = null
export function setCompoundRunner(r: CompoundRunner) {
  compoundRunner = r
}

// Hook pour les calculs $(( )) (étape 3)
let arithEval: ((sh: Shell, expr: string) => number) | null = null
export function setArith(fn: (sh: Shell, expr: string) => number) {
  arithEval = fn
}

type Piece = { text: string; active: boolean; split: boolean; fields?: string[] }

export type RunRecord = { line: string; argv0: string[]; status: number; output: string; errors: string }

export class Shell {
  cwd: string
  vars: Record<string, string>
  exported = new Set<string>()
  lastStatus = 0
  history: string[] = []
  positional: string[] = []
  scriptName = 'bash'
  functions: Record<string, Command> = {}
  options = { pipefail: false }
  interrupted = false
  localStack: Record<string, string | undefined>[] = []
  jobs: Job[] = []
  notices: string[] = []
  suspendRequested = false
  // 1 = temps réel ; 0 = instantané (tests)
  timeScale = 1
  nextPid = 4300
  // trace de la dernière ligne exécutée (pour vérifier les exercices)
  lastRun: RunRecord | null = null
  private capturing = { out: '', err: '' }
  private commandsSeen: string[] = []

  constructor(public fs: VFS, public io: IO, home: string) {
    this.cwd = home
    this.vars = {
      HOME: home,
      USER: fs.user.name,
      PWD: home,
      OLDPWD: home,
      PATH: '/usr/local/bin:/usr/bin:/bin',
      SHELL: '/bin/bash',
      TERM: 'xterm-256color',
      HOSTNAME: 'racine',
      IFS: ' \t\n',
    }
    for (const k of Object.keys(this.vars)) this.exported.add(k)
  }

  get home() {
    return this.vars.HOME
  }

  prompt(): string {
    const home = this.home
    let p = this.cwd
    if (p === home) p = '~'
    else if (p.startsWith(home + '/')) p = '~' + p.slice(home.length)
    return `${this.fs.user.name}@racine:${p}$ `
  }

  getVar(name: string): string | undefined {
    if (name === '?') return String(this.lastStatus)
    if (name === '#') return String(this.positional.length)
    if (name === '$') return '4242'
    if (name === '0') return this.scriptName
    if (/^[1-9][0-9]*$/.test(name)) return this.positional[Number(name) - 1]
    if (name === '@' || name === '*') return this.positional.join(' ')
    return this.vars[name]
  }

  setVar(name: string, value: string) {
    if (readonlyVars.has(name)) throw new Error(`${name}: readonly variable`)
    this.vars[name] = value
  }

  // ---------- Expansion ----------

  private expandDollar(text: string, i: number, quoted: boolean): { value: string | null; end: number; fields?: string[] } {
    const rest = text.slice(i + 1)
    let m = /^\{([A-Za-z_][A-Za-z0-9_]*|[0-9]+|[@*#?$])(\[[^\]]*\])?\}/.exec(rest)
    if (m) {
      let name = m[1]
      if (m[2]) {
        const idx = m[2].slice(1, -1)
        const v = this.vars[`${name}[${idx === '' ? '0' : idx}]`] ?? (idx === '0' ? this.vars[name] : undefined)
        return { value: v ?? '', end: i + 1 + m[0].length }
      }
      if (name === '@' && quoted) return { value: null, end: i + 1 + m[0].length, fields: [...this.positional] }
      return { value: this.getVar(name) ?? '', end: i + 1 + m[0].length }
    }
    m = /^([A-Za-z_][A-Za-z0-9_]*|[0-9]|[@*#?$])/.exec(rest)
    if (m) {
      if (m[1] === '@' && quoted) return { value: null, end: i + 1 + m[0].length, fields: [...this.positional] }
      return { value: this.getVar(m[1]) ?? '', end: i + 1 + m[0].length }
    }
    return { value: '$', end: i + 1 }
  }

  private async expandPart(part: Part, index: number): Promise<Piece[]> {
    const pieces: Piece[] = []
    if (part.q === 's') return [{ text: part.text, active: false, split: false }]
    if (part.q === 'c') {
      const out = await this.capture(part.text)
      return [{ text: out.replace(/\n+$/, ''), active: !part.quoted, split: !part.quoted }]
    }
    if (part.q === 'a') {
      if (!arithEval) throw new Error('$(( )) : arrive à l\'étape 3')
      const expanded = await this.expandString(part.text)
      return [{ text: String(arithEval(this, expanded)), active: false, split: !part.quoted }]
    }
    const quoted = part.q === 'd'
    let text = part.text
    let buf = ''
    let i = 0
    if (!quoted && index === 0 && text.startsWith('~') && (text.length === 1 || text[1] === '/')) {
      pieces.push({ text: this.home, active: false, split: false })
      i = 1
    }
    const flush = () => {
      if (buf) pieces.push({ text: buf, active: !quoted, split: false })
      buf = ''
    }
    while (i < text.length) {
      const ch = text[i]
      if (quoted && ch === '\\' && i + 1 < text.length && '$`"\\'.includes(text[i + 1])) {
        buf += text[i + 1]
        i += 2
        continue
      }
      if (ch === '$') {
        const r = this.expandDollar(text, i, quoted)
        if (r.fields) {
          flush()
          pieces.push({ text: '', active: false, split: false, fields: r.fields })
        } else if (r.value === '$') {
          buf += '$'
        } else {
          flush()
          pieces.push({ text: r.value ?? '', active: !quoted, split: !quoted })
        }
        i = r.end
        continue
      }
      buf += ch
      i++
    }
    flush()
    if (pieces.length === 0 && quoted) pieces.push({ text: '', active: false, split: false })
    return pieces
  }

  async expandWord(word: WordToken): Promise<string[]> {
    const pieces: Piece[] = []
    for (let i = 0; i < word.parts.length; i++) pieces.push(...(await this.expandPart(word.parts[i], i)))
    const hasQuoted = word.parts.some((p) => p.q === 's' || p.q === 'd' || p.quoted)

    type Field = { chars: string; mask: boolean[]; started: boolean }
    const fields: Field[] = []
    let cur: Field = { chars: '', mask: [], started: false }
    const pushCur = () => {
      if (cur.started) fields.push(cur)
      cur = { chars: '', mask: [], started: false }
    }
    for (const p of pieces) {
      if (p.fields) {
        p.fields.forEach((f, idx) => {
          if (idx > 0) pushCur()
          cur.chars += f
          cur.mask.push(...Array(f.length).fill(false))
          cur.started = true
        })
        continue
      }
      if (p.split) {
        const ifs = this.vars.IFS ?? ' \t\n'
        for (const ch of p.text) {
          if (ifs.includes(ch)) pushCur()
          else {
            cur.chars += ch
            cur.mask.push(p.active)
            cur.started = true
          }
        }
        continue
      }
      cur.chars += p.text
      cur.mask.push(...Array(p.text.length).fill(p.active))
      if (p.text.length > 0 || !p.active) cur.started = true
    }
    pushCur()
    if (fields.length === 0 && hasQuoted && !pieces.some((p) => p.fields)) fields.push({ chars: '', mask: [], started: true })

    const result: string[] = []
    for (const f of fields) {
      const hasGlob = [...f.chars].some((c, i) => f.mask[i] && (c === '*' || c === '?' || c === '['))
      if (hasGlob) {
        const matches = this.glob(f.chars, f.mask)
        if (matches.length) {
          result.push(...matches)
          continue
        }
      }
      result.push(f.chars)
    }
    return result
  }

  async expandString(text: string): Promise<string> {
    const w: WordToken = { kind: 'word', parts: [{ text, q: 'd' }], raw: text }
    return (await this.expandWord(w)).join(' ')
  }

  async expandSingle(word: WordToken): Promise<string> {
    const pieces: Piece[] = []
    for (let i = 0; i < word.parts.length; i++) pieces.push(...(await this.expandPart(word.parts[i], i)))
    return pieces.map((p) => (p.fields ? p.fields.join(' ') : p.text)).join('')
  }

  glob(chars: string, mask: boolean[]): string[] {
    // découpe par composant de chemin
    const comps: { text: string; mask: boolean[] }[] = []
    let current = { text: '', mask: [] as boolean[] }
    for (let i = 0; i < chars.length; i++) {
      if (chars[i] === '/') {
        comps.push(current)
        current = { text: '', mask: [] }
      } else {
        current.text += chars[i]
        current.mask.push(mask[i])
      }
    }
    comps.push(current)
    const absolute = chars.startsWith('/')
    let results: string[] = [absolute ? '/' : '']
    const start = absolute ? 1 : 0
    for (let ci = start; ci < comps.length; ci++) {
      const comp = comps[ci]
      const isLast = ci === comps.length - 1
      if (comp.text === '' && isLast) {
        results = results.map((r) => r + '/')
        continue
      }
      const re = globToRegex(comp.text, comp.mask)
      const next: string[] = []
      for (const base of results) {
        const dirPath = base === '' ? '.' : base
        if (!re) {
          const candidate = joinGlob(base, comp.text)
          if (isLast) {
            if (this.fs.exists(candidate, this.cwd)) next.push(candidate)
          } else next.push(candidate)
          continue
        }
        let node: Node
        try {
          node = this.fs.get(dirPath, this.cwd)
        } catch {
          continue
        }
        if (node.type !== 'dir' || !this.fs.can(node, 4)) continue
        const showDot = comp.text.startsWith('.')
        for (const name of this.fs.listDir(node)) {
          if (name.startsWith('.') && !showDot) continue
          if (re.test(name)) next.push(joinGlob(base, name))
        }
      }
      results = next
      if (results.length === 0) return []
    }
    return results.sort()
  }

  // ---------- Exécution ----------

  async run(line: string, opts: { record?: boolean } = {}): Promise<number> {
    const record = opts.record !== false
    if (record && line.trim()) this.history.push(line)
    this.interrupted = false
    this.capturing = { out: '', err: '' }
    this.commandsSeen = []
    let list: List
    try {
      list = parse(line)
    } catch (e) {
      if (e instanceof SyntaxError) {
        this.io.write(`bash: ${e.message}\n`, 'err')
        this.capturing.err += e.message
        this.lastStatus = 2
        this.lastRun = { line, argv0: [], status: 2, output: '', errors: e.message }
        return 2
      }
      throw e
    }
    const outSink = new RecordingSink(new TermSink(this.io, 'out'), (t) => (this.capturing.out += t))
    const errSink = new RecordingSink(new TermSink(this.io, 'err'), (t) => (this.capturing.err += t))
    let status = 0
    try {
      status = await this.execList(list, new TermSource(this), outSink, errSink)
    } catch (e) {
      if (e instanceof ExitSignal) status = e.status
      else if (e instanceof Suspend) {
        const job = this.addJob(e.line, 'Stopped', e.remaining)
        this.io.write(`^Z\n[${job.id}]+  Stopped                 ${job.line}\n`, 'out')
        status = 148
      } else if (e instanceof Interrupt) {
        this.io.write('^C\n', 'out')
        status = 130
      } else {
        const msg = e instanceof Error ? e.message : String(e)
        this.io.write(`bash: ${msg}\n`, 'err')
        status = 1
      }
    }
    this.lastStatus = status
    this.suspendRequested = false
    this.flushNotices()
    this.lastRun = { line, argv0: [...this.commandsSeen], status, output: this.capturing.out, errors: this.capturing.err }
    return status
  }

  addJob(line: string, state: Job['state'], remaining = 0): Job {
    const id = (this.jobs.filter((j) => j.state === 'Running' || j.state === 'Stopped').reduce((m, j) => Math.max(m, j.id), 0) || 0) + 1
    const job: Job = { id, pid: this.nextPid++, line, state, remaining }
    this.jobs = this.jobs.filter((j) => j.state === 'Running' || j.state === 'Stopped')
    this.jobs.push(job)
    return job
  }

  flushNotices() {
    if (!this.notices.length) return
    this.io.write(this.notices.join(''), 'out')
    this.capturing.out += this.notices.join('')
    this.notices = []
  }

  // Attente interruptible : Ctrl+C arrête, Ctrl+Z suspend (avant-plan), kill termine (arrière-plan)
  async waitMs(total: number, job: Job | undefined, line: string): Promise<void> {
    let remaining = total
    const step = 100
    while (remaining > 0) {
      if (job) {
        if (job.state === 'Terminated') throw new Interrupt()
        if (job.state === 'Stopped') {
          await delay(step * this.timeScale)
          continue
        }
      } else {
        if (this.interrupted) throw new Interrupt()
        if (this.suspendRequested) {
          this.suspendRequested = false
          throw new Suspend(remaining, line)
        }
      }
      const d = Math.min(step, remaining)
      await delay(d * this.timeScale)
      remaining -= d
      if (job) job.remaining = remaining
    }
  }

  async capture(src: string): Promise<string> {
    const sink = new BufferSink()
    const err = new TermSink(this.io, 'err')
    const list = parse(src)
    await this.execList(list, new TermSource(this), sink, err)
    return sink.data
  }

  async execList(list: List, stdin: Source, stdout: Sink, stderr: Sink): Promise<number> {
    let status = this.lastStatus
    for (const item of list) {
      if (this.interrupted) throw new Interrupt()
      if (item.bg && bgHandler) {
        status = await bgHandler(this, item.node, stdout, stderr)
      } else {
        status = await this.execAndOr(item.node, stdin, stdout, stderr)
      }
      this.lastStatus = status
    }
    return status
  }

  async execAndOr(node: AndOr, stdin: Source, stdout: Sink, stderr: Sink, job?: Job): Promise<number> {
    let status = await this.execPipeline(node.first, stdin, stdout, stderr, job)
    this.lastStatus = status
    for (const r of node.rest) {
      if ((r.op === '&&' && status === 0) || (r.op === '||' && status !== 0)) {
        status = await this.execPipeline(r.pipeline, stdin, stdout, stderr, job)
        this.lastStatus = status
      }
    }
    return status
  }

  async execPipeline(p: Pipeline, stdin: Source, stdout: Sink, stderr: Sink, job?: Job): Promise<number> {
    let input: Source = stdin
    const statuses: number[] = []
    for (let i = 0; i < p.cmds.length; i++) {
      const isLast = i === p.cmds.length - 1
      const sink = isLast ? stdout : new BufferSink()
      const s = await this.execCommand(p.cmds[i], input, sink, stderr, job)
      statuses.push(s)
      if (!isLast) input = new StringSource((sink as BufferSink).data)
    }
    let status = statuses[statuses.length - 1]
    if (this.options.pipefail) {
      const failed = [...statuses].reverse().find((s) => s !== 0)
      status = failed ?? 0
    }
    if (p.negate) status = status === 0 ? 1 : 0
    return status
  }

  async openRedirs(redirs: Redir[], stdin: Source, stdout: Sink, stderr: Sink, errSink: Sink) {
    const fds: { 0: Source; 1: Sink; 2: Sink } = { 0: stdin, 1: stdout, 2: stderr }
    for (const r of redirs) {
      if (r.dupTo !== undefined) {
        if (r.fd === 1 || r.fd === 2) {
          const src = r.dupTo === 1 ? fds[1] : r.dupTo === 2 ? fds[2] : null
          if (!src) throw new RedirError(`${r.dupTo}: Bad file descriptor`)
          fds[r.fd] = src
        }
        continue
      }
      const target = await this.expandWord(r.target!)
      if (target.length !== 1) throw new RedirError(`${r.target!.raw}: ambiguous redirect`)
      const path = target[0]
      if (r.op === '<') {
        const content = this.readFileFor(path)
        fds[0] = new StringSource(content)
      } else {
        const node = this.openForWrite(path, r.op === '>>')
        const sink = new FileSink(node)
        if (r.fd === 2) fds[2] = sink
        else fds[1] = sink
      }
    }
    void errSink
    return fds
  }

  readFileFor(path: string): string {
    if (normalizePath(path, this.cwd) === NULL_PATH) return ''
    try {
      const node = this.fs.get(path, this.cwd)
      if (node.type === 'dir') throw new RedirError(`${path}: Is a directory`)
      if (!this.fs.can(node, 4)) throw new RedirError(`${path}: Permission denied`)
      return (node as FileNode).content
    } catch (e) {
      if (e instanceof FsError) throw new RedirError(`${path}: ${ERROR_TEXT[e.code]}`)
      throw e
    }
  }

  openForWrite(path: string, append: boolean): FileNode {
    if (normalizePath(path, this.cwd) === NULL_PATH) return makeFile('', 'root', 'root')
    try {
      const r = this.fs.lookup(path, this.cwd)
      if (r.node) {
        if (r.node.type === 'dir') throw new RedirError(`${path}: Is a directory`)
        if (!this.fs.can(r.node, 2)) throw new RedirError(`${path}: Permission denied`)
        const f = r.node as FileNode
        if (!append) f.content = ''
        f.mtime = Date.now()
        return f
      }
      if (!this.fs.can(r.parent, 2) || !this.fs.can(r.parent, 1)) throw new RedirError(`${path}: Permission denied`)
      const f = makeFile('', this.fs.user.name, this.fs.user.groups[0].name)
      r.parent.children[r.name] = f
      return f
    } catch (e) {
      if (e instanceof FsError) throw new RedirError(`${path}: ${ERROR_TEXT[e.code]}`)
      throw e
    }
  }

  async execCommand(cmd: Command, stdin: Source, stdout: Sink, stderr: Sink, job?: Job): Promise<number> {
    if (cmd.kind === 'compound') {
      if (!compoundRunner) throw new Error('structure non prise en charge à cette étape')
      return compoundRunner(this, cmd, stdin, stdout, stderr)
    }
    return this.execSimple(cmd, stdin, stdout, stderr, job)
  }

  async execSimple(cmd: SimpleCommand, stdin: Source, stdout: Sink, stderr: Sink, job?: Job): Promise<number> {
    const argv: string[] = []
    for (const w of cmd.words) argv.push(...(await this.expandWord(w)))

    let fds
    try {
      fds = await this.openRedirs(cmd.redirs, stdin, stdout, stderr, stderr)
    } catch (e) {
      if (e instanceof RedirError) {
        stderr.write(`bash: ${e.message}\n`)
        return 1
      }
      throw e
    }

    if (argv.length === 0) {
      for (const a of cmd.assigns) {
        const v = await this.expandSingle(a.value)
        try {
          this.setVar(a.name, v)
        } catch (e) {
          stderr.write(`bash: ${(e as Error).message}\n`)
          return 1
        }
      }
      return 0
    }

    const saved: Record<string, string | undefined> = {}
    for (const a of cmd.assigns) {
      saved[a.name] = this.vars[a.name]
      this.vars[a.name] = await this.expandSingle(a.value)
    }
    try {
      return await this.invoke(argv, fds[0], fds[1], fds[2], job)
    } finally {
      for (const [k, v] of Object.entries(saved)) {
        if (v === undefined) delete this.vars[k]
        else this.vars[k] = v
      }
    }
  }

  async invoke(argv: string[], stdin: Source, stdout: Sink, stderr: Sink, job?: Job): Promise<number> {
    const [name, ...args] = argv
    this.commandsSeen.push(name)
    if (this.interrupted) throw new Interrupt()
    const fn = this.functions[name]
    if (fn && functionRunner) return functionRunner(this, name, fn, args, stdin, stdout, stderr)
    const info = registry[name]
    const ctx: Ctx = {
      name,
      args,
      stdin,
      stdout,
      stderr,
      out: (s) => stdout.write(s),
      err: (s) => stderr.write(s),
      sh: this,
      fs: this.fs,
      job,
    }
    if (info) {
      try {
        return await info.run(ctx)
      } catch (e) {
        if (e instanceof Interrupt || e instanceof ExitSignal || e instanceof Suspend) throw e
        if (e instanceof FsError) {
          stderr.write(`${name}: ${ERROR_TEXT[e.code]}\n`)
          return 1
        }
        throw e
      }
    }
    if (name.includes('/')) {
      if (pathRunner) return pathRunner(ctx)
      stderr.write(`bash: ${name}: les scripts arrivent à l'étape 3\n`)
      return 126
    }
    stderr.write(`bash: ${name}: command not found\n`)
    return 127
  }

  // Liste des commandes connues (complétion, type)
  knownCommands(): string[] {
    return [...Object.keys(registry), ...Object.keys(this.functions)].sort()
  }
}

class RecordingSink implements Sink {
  isTerminal = true
  constructor(private inner: Sink, private rec: (t: string) => void) {}
  write(text: string) {
    this.inner.write(text)
    this.rec(text)
  }
}

export class RedirError extends Error {}

export const readonlyVars = new Set<string>()

// Hooks des étapes suivantes
type FunctionRunner = (sh: Shell, name: string, fn: Command, args: string[], stdin: Source, stdout: Sink, stderr: Sink) => Promise<number>
let functionRunner: FunctionRunner | null = null
export function setFunctionRunner(f: FunctionRunner) {
  functionRunner = f
}
let pathRunner: ((ctx: Ctx) => Promise<number>) | null = null
export function setPathRunner(f: (ctx: Ctx) => Promise<number>) {
  pathRunner = f
}
type BgHandler = (sh: Shell, node: AndOr, stdout: Sink, stderr: Sink) => Promise<number>
let bgHandler: BgHandler | null = null
export function setBgHandler(f: BgHandler) {
  bgHandler = f
}

function joinGlob(base: string, name: string): string {
  if (base === '') return name
  if (base.endsWith('/')) return base + name
  return base + '/' + name
}

export function globToRegex(text: string, mask: boolean[]): RegExp | null {
  let re = ''
  let active = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (mask[i] && c === '*') {
      re += '.*'
      active = true
    } else if (mask[i] && c === '?') {
      re += '.'
      active = true
    } else if (mask[i] && c === '[') {
      const end = text.indexOf(']', i + 2)
      if (end < 0) {
        re += '\\['
        continue
      }
      let cls = text.slice(i + 1, end)
      if (cls.startsWith('!') || cls.startsWith('^')) cls = '^' + cls.slice(1)
      re += '[' + cls.replace(/\\/g, '\\\\') + ']'
      i = end
      active = true
    } else {
      re += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    }
  }
  return active ? new RegExp('^' + re + '$') : null
}

export function delay(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms))
}

export const EMPTY_SOURCE: Source = { isTerminal: false, readAll: async () => '', readLine: async () => null }
