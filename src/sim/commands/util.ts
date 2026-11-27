import { ERROR_TEXT, FsError } from '../fs'
import type { Ctx } from '../shell'

export type OptSpec = {
  flags?: string
  values?: string
  long?: Record<string, string>
}

export type Parsed = { opts: Record<string, string | true>; operands: string[]; help: boolean }

// Analyse les options comme les outils GNU : -la, -l -a, -n 5, -n5, --all, --
export function parseOpts(ctx: Ctx, spec: OptSpec, exitOnError = true): Parsed | null {
  const opts: Record<string, string | true> = {}
  const operands: string[] = []
  const flags = spec.flags ?? ''
  const values = spec.values ?? ''
  const args = ctx.args
  let endOpts = false
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (endOpts || a === '-' || !a.startsWith('-')) {
      operands.push(a)
      continue
    }
    if (a === '--') {
      endOpts = true
      continue
    }
    if (a.startsWith('--')) {
      const name = a.slice(2)
      if (name === 'help') return { opts, operands, help: true }
      const short = spec.long?.[name]
      if (!short) {
        ctx.err(`${ctx.name}: unrecognized option '${a}'\nTry '${ctx.name} --help' for more information.\n`)
        return null
      }
      opts[short] = true
      continue
    }
    for (let j = 1; j < a.length; j++) {
      const c = a[j]
      if (values.includes(c)) {
        let v = a.slice(j + 1)
        if (v === '') {
          i++
          if (i >= args.length) {
            ctx.err(`${ctx.name}: option requires an argument -- '${c}'\nTry '${ctx.name} --help' for more information.\n`)
            return null
          }
          v = args[i]
        }
        opts[c] = v
        break
      }
      if (flags.includes(c)) {
        opts[c] = true
        continue
      }
      ctx.err(`${ctx.name}: invalid option -- '${c}'\nTry '${ctx.name} --help' for more information.\n`)
      void exitOnError
      return null
    }
  }
  return { opts, operands, help: false }
}

export function fsMessage(e: unknown): string {
  if (e instanceof FsError) return ERROR_TEXT[e.code]
  return e instanceof Error ? e.message : String(e)
}

// Lit un fichier ou l'entrée standard ('-')
export async function readInput(ctx: Ctx, path: string): Promise<string> {
  if (path === '-') return ctx.stdin.readAll()
  const node = ctx.fs.get(path, ctx.sh.cwd)
  if (node.type === 'dir') throw new Error('Is a directory')
  if (!ctx.fs.can(node, 4)) throw new FsError('EACCES')
  return node.type === 'file' ? node.content : ''
}

export function splitLines(text: string): string[] {
  if (text === '') return []
  const lines = text.split('\n')
  if (lines[lines.length - 1] === '') lines.pop()
  return lines
}

export function joinLines(lines: string[]): string {
  return lines.length ? lines.join('\n') + '\n' : ''
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatDate(ms: number): string {
  const d = new Date(ms)
  const day = String(d.getDate()).padStart(2, ' ')
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${MONTHS[d.getMonth()]} ${day} ${hh}:${mm}`
}

export function quoteName(name: string): string {
  if (/[\s'"$*?\\]/.test(name)) return `'${name.replace(/'/g, "'\\''")}'`
  return name
}
