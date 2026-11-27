// Commandes du CM1 : se déplacer, lister, créer, copier, lire, droits.
import {
  FsError,
  basenameOf,
  dirnameOf,
  makeDir,
  makeFile,
  modeString,
  normalize,
  type DirNode,
  type FileNode,
  type Node,
} from '../fs'
import { register, type Ctx } from '../shell'
import { diffLines } from './diff'
import { formatDate, fsMessage, joinLines, parseOpts, quoteName, readInput, splitLines } from './util'

const cwdOf = (ctx: Ctx) => ctx.sh.cwd

// ---------- pwd, cd ----------

register(
  'pwd',
  (ctx) => {
    ctx.out(ctx.sh.cwd + '\n')
    return 0
  },
  true,
)

register(
  'cd',
  (ctx) => {
    const args = ctx.args.filter((a) => a !== '--')
    if (args.length > 1) {
      ctx.err('bash: cd: too many arguments\n')
      return 1
    }
    let target = args[0] ?? ctx.sh.home
    let print = false
    if (target === '-') {
      target = ctx.sh.vars.OLDPWD ?? ctx.sh.cwd
      print = true
    }
    try {
      const node = ctx.fs.get(target, cwdOf(ctx))
      if (node.type !== 'dir') {
        ctx.err(`bash: cd: ${target}: Not a directory\n`)
        return 1
      }
      if (!ctx.fs.can(node, 1)) {
        ctx.err(`bash: cd: ${target}: Permission denied\n`)
        return 1
      }
      const newPath = normalize(target, cwdOf(ctx))
      ctx.sh.vars.OLDPWD = ctx.sh.cwd
      ctx.sh.cwd = newPath
      ctx.sh.vars.PWD = newPath
      if (print) ctx.out(newPath + '\n')
      return 0
    } catch (e) {
      ctx.err(`bash: cd: ${target}: ${fsMessage(e)}\n`)
      return 1
    }
  },
  true,
)

// ---------- ls ----------

type Entry = { name: string; node: Node | null; path: string }

function longLines(ctx: Ctx, entries: Entry[]): string[] {
  const rows = entries.map((e) => {
    if (!e.node) return null
    const n = e.node
    return {
      mode: modeString(n),
      links: String(ctx.fs.linkCount(n)),
      owner: n.owner,
      group: n.group,
      size: String(ctx.fs.sizeOf(n)),
      date: formatDate(n.mtime),
      name: quoteName(e.name) + (n.type === 'link' ? ` -> ${n.target}` : ''),
    }
  })
  const w = (k: 'links' | 'owner' | 'group' | 'size') => Math.max(1, ...rows.map((r) => (r ? r[k].length : 1)))
  const wl = w('links'), wo = w('owner'), wg = w('group'), ws = w('size')
  return rows.map((r, i) => {
    if (!r) return `-????????? ${'?'.padStart(wl)} ${'?'.padEnd(wo)} ${'?'.padEnd(wg)} ${'?'.padStart(ws)} ${'?'.padStart(12)} ${quoteName(entries[i].name)}`
    return `${r.mode} ${r.links.padStart(wl)} ${r.owner.padEnd(wo)} ${r.group.padEnd(wg)} ${r.size.padStart(ws)} ${r.date} ${r.name}`
  })
}

register('ls', (ctx) => {
  const p = parseOpts(ctx, { flags: 'lad', long: { all: 'a', directory: 'd' } })
  if (!p) return 2
  if (p.help) return showHelp(ctx)
  const long = !!p.opts.l
  const all = !!p.opts.a
  const dirOnly = !!p.opts.d
  const operands = p.operands.length ? p.operands : ['.']
  const terminal = ctx.stdout.isTerminal
  let status = 0
  const files: Entry[] = []
  const dirs: { name: string; node: DirNode; path: string }[] = []

  for (const op of operands) {
    try {
      const node = ctx.fs.get(op, cwdOf(ctx), !long || op.endsWith('/'))
      const resolved = node.type === 'link' && !long ? ctx.fs.get(op, cwdOf(ctx), true) : node
      if (resolved.type === 'dir' && !dirOnly) dirs.push({ name: op, node: resolved, path: normalize(op, cwdOf(ctx)) })
      else files.push({ name: op, node: resolved, path: op })
    } catch (e) {
      ctx.err(`ls: cannot access '${op}': ${fsMessage(e)}\n`)
      status = 2
    }
  }

  const print = (entries: Entry[]) => {
    if (entries.length === 0) return
    if (long) ctx.out(longLines(ctx, entries).join('\n') + '\n')
    else if (terminal) ctx.out(entries.map((e) => quoteName(e.name)).join('  ') + '\n')
    else ctx.out(entries.map((e) => e.name).join('\n') + '\n')
  }

  print(files)
  const showHeaders = operands.length > 1 || (files.length > 0 && dirs.length > 0)
  dirs.forEach((d, idx) => {
    if (idx > 0 || files.length > 0) ctx.out('\n')
    if (showHeaders) ctx.out(`${d.name}:\n`)
    if (!ctx.fs.can(d.node, 4)) {
      ctx.err(`ls: cannot open directory '${d.name}': Permission denied\n`)
      status = 2
      return
    }
    const canX = ctx.fs.can(d.node, 1)
    let names = ctx.fs.listDir(d.node)
    if (!all) names = names.filter((n) => !n.startsWith('.'))
    const entries: Entry[] = names.map((n) => ({ name: n, node: canX || !long ? d.node.children[n] : null, path: d.path + '/' + n }))
    if (all) {
      entries.unshift({ name: '..', node: d.node, path: d.path })
      entries.unshift({ name: '.', node: d.node, path: d.path })
    }
    if (long) {
      for (const e of entries) {
        if (!e.node) {
          ctx.err(`ls: cannot access '${d.name === '.' ? '' : d.name + '/'}${e.name}': Permission denied\n`)
          status = 1
        }
      }
      const total = entries.reduce((s, e) => s + (e.node && ctx.fs.sizeOf(e.node) > 0 ? 4 : 0), 0)
      ctx.out(`total ${total}\n`)
    }
    print(entries)
  })
  return status
})

// ---------- mkdir, rmdir, rm, touch ----------

register('mkdir', (ctx) => {
  const p = parseOpts(ctx, {})
  if (!p) return 1
  if (p.help) return showHelp(ctx)
  if (p.operands.length === 0) {
    ctx.err("mkdir: missing operand\nTry 'mkdir --help' for more information.\n")
    return 1
  }
  let status = 0
  for (const op of p.operands) {
    try {
      const r = ctx.fs.lookup(op, cwdOf(ctx))
      if (r.node) {
        ctx.err(`mkdir: cannot create directory '${op}': File exists\n`)
        status = 1
        continue
      }
      if (!ctx.fs.can(r.parent, 2)) throw new FsError('EACCES')
      r.parent.children[r.name] = makeDir(ctx.fs.user.name, ctx.fs.user.groups[0].name)
      r.parent.mtime = Date.now()
    } catch (e) {
      ctx.err(`mkdir: cannot create directory '${op}': ${fsMessage(e)}\n`)
      status = 1
    }
  }
  return status
})

register('rmdir', (ctx) => {
  const p = parseOpts(ctx, {})
  if (!p) return 1
  if (p.help) return showHelp(ctx)
  if (p.operands.length === 0) {
    ctx.err("rmdir: missing operand\nTry 'rmdir --help' for more information.\n")
    return 1
  }
  let status = 0
  for (const op of p.operands) {
    try {
      const r = ctx.fs.lookup(op, cwdOf(ctx), false)
      if (!r.node) throw new FsError('ENOENT')
      if (r.node.type !== 'dir') throw new FsError('ENOTDIR')
      if (Object.keys(r.node.children).length > 0) {
        ctx.err(`rmdir: failed to remove '${op}': Directory not empty\n`)
        status = 1
        continue
      }
      if (!ctx.fs.can(r.parent, 2)) throw new FsError('EACCES')
      delete r.parent.children[r.name]
    } catch (e) {
      ctx.err(`rmdir: failed to remove '${op}': ${fsMessage(e)}\n`)
      status = 1
    }
  }
  return status
})

register('rm', (ctx) => {
  const p = parseOpts(ctx, { flags: 'rRf', long: { recursive: 'r', force: 'f' } })
  if (!p) return 1
  if (p.help) return showHelp(ctx)
  const recursive = !!(p.opts.r || p.opts.R)
  const force = !!p.opts.f
  if (p.operands.length === 0) {
    if (force) return 0
    ctx.err("rm: missing operand\nTry 'rm --help' for more information.\n")
    return 1
  }
  let status = 0
  for (const op of p.operands) {
    const base = basenameOf(op)
    if (base === '.' || base === '..') {
      ctx.err(`rm: refusing to remove '.' or '..' directory: skipping '${op}'\n`)
      status = 1
      continue
    }
    if (normalize(op, cwdOf(ctx)) === '/') {
      ctx.err("rm: it is dangerous to operate recursively on '/'\n")
      status = 1
      continue
    }
    try {
      const r = ctx.fs.lookup(op, cwdOf(ctx), false)
      if (!r.node) {
        if (!force) {
          ctx.err(`rm: cannot remove '${op}': No such file or directory\n`)
          status = 1
        }
        continue
      }
      if (r.node.type === 'dir' && !recursive) {
        ctx.err(`rm: cannot remove '${op}': Is a directory\n`)
        status = 1
        continue
      }
      if (!ctx.fs.can(r.parent, 2)) {
        ctx.err(`rm: cannot remove '${op}': Permission denied\n`)
        status = 1
        continue
      }
      delete r.parent.children[r.name]
    } catch (e) {
      ctx.err(`rm: cannot remove '${op}': ${fsMessage(e)}\n`)
      status = 1
    }
  }
  return status
})

register('touch', (ctx) => {
  const p = parseOpts(ctx, {})
  if (!p) return 1
  if (p.help) return showHelp(ctx)
  if (p.operands.length === 0) {
    ctx.err("touch: missing file operand\nTry 'touch --help' for more information.\n")
    return 1
  }
  let status = 0
  for (const op of p.operands) {
    try {
      const r = ctx.fs.lookup(op, cwdOf(ctx))
      if (r.node) {
        r.node.mtime = Date.now()
        continue
      }
      if (!ctx.fs.can(r.parent, 2)) throw new FsError('EACCES')
      r.parent.children[r.name] = makeFile('', ctx.fs.user.name, ctx.fs.user.groups[0].name)
    } catch (e) {
      ctx.err(`touch: cannot touch '${op}': ${fsMessage(e)}\n`)
      status = 1
    }
  }
  return status
})

// ---------- cp, mv, ln ----------

function destinationFor(ctx: Ctx, src: string, dest: string): { parent: DirNode; name: string; existing: Node | null } {
  const r = ctx.fs.lookup(dest, cwdOf(ctx))
  if (r.node && r.node.type === 'dir') {
    const name = basenameOf(src)
    return { parent: r.node, name, existing: r.node.children[name] ?? null }
  }
  return { parent: r.parent, name: r.name, existing: r.node }
}

function copyTree(ctx: Ctx, node: Node): Node {
  const u = ctx.fs.user.name
  const g = ctx.fs.user.groups[0].name
  if (node.type === 'dir') {
    const d = makeDir(u, g, node.mode)
    for (const [n, c] of Object.entries(node.children)) d.children[n] = copyTree(ctx, c)
    return d
  }
  if (node.type === 'link') return { ...node, owner: u, group: g }
  return makeFile(node.content, u, g, node.mode)
}

register('cp', (ctx) => {
  const p = parseOpts(ctx, { flags: 'rR', long: { recursive: 'R' } })
  if (!p) return 1
  if (p.help) return showHelp(ctx)
  const ops = p.operands
  if (ops.length < 2) {
    ctx.err(ops.length === 0 ? "cp: missing file operand\n" : `cp: missing destination file operand after '${ops[0]}'\n`)
    ctx.err("Try 'cp --help' for more information.\n")
    return 1
  }
  const dest = ops[ops.length - 1]
  const sources = ops.slice(0, -1)
  if (sources.length > 1) {
    const d = ctx.fs.exists(dest, cwdOf(ctx)) ? ctx.fs.get(dest, cwdOf(ctx)) : null
    if (!d || d.type !== 'dir') {
      ctx.err(`cp: target '${dest}' is not a directory\n`)
      return 1
    }
  }
  let status = 0
  for (const src of sources) {
    try {
      const node = ctx.fs.get(src, cwdOf(ctx))
      if (node.type === 'dir') {
        if (!p.opts.r && !p.opts.R) {
          ctx.err(`cp: -r not specified; omitting directory '${src}'\n`)
          status = 1
          continue
        }
        if (!ctx.fs.can(node, 4) || !ctx.fs.can(node, 1)) {
          ctx.err(`cp: cannot access '${src}': Permission denied\n`)
          status = 1
          continue
        }
        const srcAbs = normalize(src, cwdOf(ctx))
        const destAbs = normalize(dest, cwdOf(ctx))
        if (destAbs === srcAbs || destAbs.startsWith(srcAbs + '/')) {
          ctx.err(`cp: cannot copy a directory, '${src}', into itself, '${dest}'\n`)
          status = 1
          continue
        }
        const t = destinationFor(ctx, src, dest)
        if (!ctx.fs.can(t.parent, 2)) {
          ctx.err(`cp: cannot create directory '${dest}': Permission denied\n`)
          status = 1
          continue
        }
        if (t.existing && t.existing.type === 'dir') {
          for (const [n, c] of Object.entries(node.children)) t.existing.children[n] = copyTree(ctx, c)
        } else t.parent.children[t.name] = copyTree(ctx, node)
        continue
      }
      if (!ctx.fs.can(node, 4)) {
        ctx.err(`cp: cannot open '${src}' for reading: Permission denied\n`)
        status = 1
        continue
      }
      const content = (node as FileNode).content
      const t = destinationFor(ctx, src, dest)
      if (t.existing) {
        if (t.existing === node) {
          ctx.err(`cp: '${src}' and '${dest}' are the same file\n`)
          status = 1
          continue
        }
        if (!ctx.fs.can(t.existing, 2)) throw new FsError('EACCES')
        ;(t.existing as FileNode).content = content
        t.existing.mtime = Date.now()
      } else {
        if (!ctx.fs.can(t.parent, 2)) {
          ctx.err(`cp: cannot create regular file '${dest}': Permission denied\n`)
          status = 1
          continue
        }
        t.parent.children[t.name] = makeFile(content, ctx.fs.user.name, ctx.fs.user.groups[0].name, node.mode)
      }
    } catch (e) {
      ctx.err(`cp: cannot stat '${src}': ${fsMessage(e)}\n`)
      status = 1
    }
  }
  return status
})

register('mv', (ctx) => {
  const p = parseOpts(ctx, {})
  if (!p) return 1
  if (p.help) return showHelp(ctx)
  const ops = p.operands
  if (ops.length < 2) {
    ctx.err(ops.length === 0 ? "mv: missing file operand\n" : `mv: missing destination file operand after '${ops[0]}'\n`)
    ctx.err("Try 'mv --help' for more information.\n")
    return 1
  }
  const dest = ops[ops.length - 1]
  const sources = ops.slice(0, -1)
  let status = 0
  for (const src of sources) {
    try {
      const r = ctx.fs.lookup(src, cwdOf(ctx), false)
      if (!r.node) {
        ctx.err(`mv: cannot stat '${src}': No such file or directory\n`)
        status = 1
        continue
      }
      const srcAbs = normalize(src, cwdOf(ctx))
      const destAbs = normalize(dest, cwdOf(ctx))
      if (r.node.type === 'dir' && (destAbs === srcAbs || destAbs.startsWith(srcAbs + '/'))) {
        ctx.err(`mv: cannot move '${src}' to a subdirectory of itself, '${dest}/${basenameOf(src)}'\n`)
        status = 1
        continue
      }
      const t = destinationFor(ctx, src, dest)
      if (!ctx.fs.can(r.parent, 2) || !ctx.fs.can(t.parent, 2)) {
        ctx.err(`mv: cannot move '${src}' to '${dest}': Permission denied\n`)
        status = 1
        continue
      }
      if (t.existing && t.existing.type === 'dir' && r.node.type !== 'dir') {
        ctx.err(`mv: cannot overwrite directory '${dest}' with non-directory\n`)
        status = 1
        continue
      }
      delete r.parent.children[r.name]
      t.parent.children[t.name] = r.node
      r.node.mtime = Date.now()
    } catch (e) {
      ctx.err(`mv: cannot move '${src}' to '${dest}': ${fsMessage(e)}\n`)
      status = 1
    }
  }
  return status
})

register('ln', (ctx) => {
  const p = parseOpts(ctx, { flags: 's', long: { symbolic: 's' } })
  if (!p) return 1
  if (p.help) return showHelp(ctx)
  const ops = p.operands
  if (ops.length !== 2) {
    ctx.err(ops.length === 0 ? "ln: missing file operand\n" : "ln: la forme vue en cours est : ln CIBLE NOM\n")
    return 1
  }
  const [target, name] = ops
  try {
    const r = ctx.fs.lookup(name, cwdOf(ctx), false)
    let parent = r.parent
    let linkName = r.name
    if (r.node && r.node.type === 'dir') {
      parent = r.node
      linkName = basenameOf(target)
    } else if (r.node) {
      ctx.err(`ln: failed to create ${p.opts.s ? 'symbolic' : 'hard'} link '${name}': File exists\n`)
      return 1
    }
    if (!ctx.fs.can(parent, 2)) throw new FsError('EACCES')
    if (p.opts.s) {
      parent.children[linkName] = {
        type: 'link',
        target,
        mode: 0o777,
        owner: ctx.fs.user.name,
        group: ctx.fs.user.groups[0].name,
        mtime: Date.now(),
        ino: Date.now(),
      }
    } else {
      const node = ctx.fs.get(target, cwdOf(ctx))
      if (node.type === 'dir') {
        ctx.err(`ln: ${target}: hard link not allowed for directory\n`)
        return 1
      }
      parent.children[linkName] = node
    }
    return 0
  } catch (e) {
    ctx.err(`ln: failed to access '${target}': ${fsMessage(e)}\n`)
    return 1
  }
})

// ---------- lecture de fichiers ----------

register('cat', async (ctx) => {
  const p = parseOpts(ctx, {})
  if (!p) return 1
  if (p.help) return showHelp(ctx)
  const ops = p.operands.length ? p.operands : ['-']
  let status = 0
  for (const op of ops) {
    if (op === '-' && ctx.stdin.isTerminal) {
      // lecture interactive : chaque ligne tapée est recopiée
      while (true) {
        const line = await ctx.stdin.readLine()
        if (line === null) break
        ctx.out(line + '\n')
      }
      continue
    }
    try {
      ctx.out(await readInput(ctx, op))
    } catch (e) {
      ctx.err(`cat: ${op}: ${fsMessage(e)}\n`)
      status = 1
    }
  }
  return status
})

const pager = (name: string) => async (ctx: Ctx) => {
  const p = parseOpts(ctx, {})
  if (!p) return 1
  if (p.help) return showHelp(ctx)
  if (p.operands.length === 0 && ctx.stdin.isTerminal) {
    ctx.err(`Missing filename ("${name} --help" for help)\n`)
    return 1
  }
  try {
    const text = p.operands.length ? await readInput(ctx, p.operands[0]) : await ctx.stdin.readAll()
    ctx.out(text)
    return 0
  } catch (e) {
    ctx.err(`${p.operands[0]}: ${fsMessage(e)}\n`)
    return 1
  }
}
register('less', pager('less'))
register('more', pager('more'))

const headTail = (which: 'head' | 'tail') => async (ctx: Ctx) => {
  const p = parseOpts(ctx, { values: 'n', long: {} })
  if (!p) return 1
  if (p.help) return showHelp(ctx)
  let n = 10
  if (p.opts.n !== undefined) {
    const v = String(p.opts.n)
    if (!/^[0-9]+$/.test(v)) {
      ctx.err(`${which}: invalid number of lines: '${v}'\n`)
      return 1
    }
    n = Number(v)
  }
  const ops = p.operands.length ? p.operands : ['-']
  let status = 0
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i]
    try {
      const lines = splitLines(await readInput(ctx, op))
      if (ops.length > 1) ctx.out(`${i > 0 ? '\n' : ''}==> ${op === '-' ? 'standard input' : op} <==\n`)
      const picked = which === 'head' ? lines.slice(0, n) : n === 0 ? [] : lines.slice(-n)
      ctx.out(joinLines(picked))
    } catch (e) {
      ctx.err(`${which}: cannot open '${op}' for reading: ${fsMessage(e)}\n`)
      status = 1
    }
  }
  return status
}
register('head', headTail('head'))
register('tail', headTail('tail'))

register('diff', async (ctx) => {
  const p = parseOpts(ctx, {})
  if (!p) return 2
  if (p.help) return showHelp(ctx)
  if (p.operands.length !== 2) {
    ctx.err(p.operands.length < 2 ? `diff: missing operand after '${p.operands[0] ?? 'diff'}'\n` : `diff: extra operand '${p.operands[2]}'\n`)
    ctx.err("diff: Try 'diff --help' for more information.\n")
    return 2
  }
  const texts: string[] = []
  for (const op of p.operands) {
    try {
      texts.push(await readInput(ctx, op))
    } catch (e) {
      ctx.err(`diff: ${op}: ${fsMessage(e)}\n`)
      return 2
    }
  }
  const out = diffLines(splitLines(texts[0]), splitLines(texts[1]))
  ctx.out(out)
  return out === '' ? 0 : 1
})

// ---------- affichage ----------

register(
  'echo',
  (ctx) => {
    let args = ctx.args
    let newline = true
    if (args[0] === '-n') {
      newline = false
      args = args.slice(1)
    }
    ctx.out(args.join(' ') + (newline ? '\n' : ''))
    return 0
  },
  true,
)

export function formatPrintf(format: string, args: string[]): string {
  let out = ''
  let argIndex = 0
  const unescape = (s: string) =>
    s.replace(/\\(n|t|\\|"|')/g, (_, c) => (c === 'n' ? '\n' : c === 't' ? '\t' : c))
  const once = () => {
    let used = false
    const res = format.replace(/%([-0-9]*)([sd%])/g, (_, width: string, spec: string) => {
      if (spec === '%') return '%'
      used = true
      let v = args[argIndex++] ?? (spec === 'd' ? '0' : '')
      if (spec === 'd') v = String(parseInt(v, 10) || 0)
      if (width) {
        const w = Math.abs(parseInt(width, 10))
        v = width.startsWith('-') ? v.padEnd(w) : v.padStart(w, width.startsWith('0') ? '0' : ' ')
      }
      return v
    })
    out += unescape(res)
    return used
  }
  const used = once()
  while (used && argIndex < args.length) once()
  return out
}

register(
  'printf',
  (ctx) => {
    if (ctx.args.length === 0) {
      ctx.err('printf: usage: printf format [arguments]\n')
      return 2
    }
    ctx.out(formatPrintf(ctx.args[0], ctx.args.slice(1)))
    return 0
  },
  true,
)

// ---------- chemins et comptage ----------

register('dirname', (ctx) => {
  if (ctx.args.length === 0) {
    ctx.err("dirname: missing operand\nTry 'dirname --help' for more information.\n")
    return 1
  }
  for (const a of ctx.args) ctx.out(dirnameOf(a) + '\n')
  return 0
})

register('basename', (ctx) => {
  if (ctx.args.length === 0) {
    ctx.err("basename: missing operand\nTry 'basename --help' for more information.\n")
    return 1
  }
  let b = basenameOf(ctx.args[0])
  const suffix = ctx.args[1]
  if (suffix && b.endsWith(suffix) && b !== suffix) b = b.slice(0, -suffix.length)
  ctx.out(b + '\n')
  return 0
})

register('wc', async (ctx) => {
  const p = parseOpts(ctx, { flags: 'lwc', long: { lines: 'l', words: 'w', bytes: 'c' } })
  if (!p) return 1
  if (p.help) return showHelp(ctx)
  let which = ['l', 'w', 'c'].filter((k) => p.opts[k])
  if (which.length === 0) which = ['l', 'w', 'c']
  const ops = p.operands.length ? p.operands : ['-']
  const rows: { counts: number[]; name: string }[] = []
  let status = 0
  for (const op of ops) {
    try {
      const text = await readInput(ctx, op)
      const counts: Record<string, number> = {
        l: (text.match(/\n/g) ?? []).length,
        w: text.split(/\s+/).filter((x) => x.length > 0).length,
        c: new TextEncoder().encode(text).length,
      }
      rows.push({ counts: which.map((k) => counts[k]), name: op === '-' ? '' : op })
    } catch (e) {
      ctx.err(`wc: ${op}: ${fsMessage(e)}\n`)
      status = 1
    }
  }
  if (rows.length > 1) rows.push({ counts: which.map((_, i) => rows.reduce((s, r) => s + r.counts[i], 0)), name: 'total' })
  const single = which.length === 1 && rows.length === 1
  const width = single ? 0 : Math.max(1, ...rows.flatMap((r) => r.counts.map((c) => String(c).length)))
  for (const r of rows) {
    const nums = r.counts.map((c) => String(c).padStart(width)).join(' ')
    ctx.out(nums + (r.name ? ' ' + r.name : '') + '\n')
  }
  return status
})

// ---------- identité et droits ----------

register('whoami', (ctx) => {
  ctx.out(ctx.fs.user.name + '\n')
  return 0
})

register('id', (ctx) => {
  const u = ctx.fs.user
  const g = u.groups[0]
  ctx.out(`uid=${u.uid}(${u.name}) gid=${g.gid}(${g.name}) groups=${u.groups.map((x) => `${x.gid}(${x.name})`).join(',')}\n`)
  return 0
})

export function applyChmod(mode: number, spec: string): number | null {
  if (/^[0-7]{3,4}$/.test(spec)) return parseInt(spec, 8)
  let result = mode
  for (const clause of spec.split(',')) {
    const m = /^([ugoa]*)([+\-=])([rwx]*)$/.exec(clause)
    if (!m) return null
    const who = m[1] === '' || m[1].includes('a') ? 'ugo' : m[1]
    let bits = 0
    if (m[3].includes('r')) bits |= 4
    if (m[3].includes('w')) bits |= 2
    if (m[3].includes('x')) bits |= 1
    for (const w of who) {
      const shift = w === 'u' ? 6 : w === 'g' ? 3 : 0
      if (m[2] === '+') result |= bits << shift
      else if (m[2] === '-') result &= ~(bits << shift)
      else result = (result & ~(7 << shift)) | (bits << shift)
    }
  }
  return result
}

register('chmod', (ctx) => {
  const args = ctx.args
  if (args[0] === '--help') return showHelp(ctx)
  if (args.length === 0) {
    ctx.err("chmod: missing operand\nTry 'chmod --help' for more information.\n")
    return 1
  }
  if (args.length === 1) {
    ctx.err(`chmod: missing operand after '${args[0]}'\nTry 'chmod --help' for more information.\n`)
    return 1
  }
  const [spec, ...files] = args
  if (applyChmod(0, spec) === null) {
    ctx.err(`chmod: invalid mode: '${spec}'\nTry 'chmod --help' for more information.\n`)
    return 1
  }
  let status = 0
  for (const f of files) {
    try {
      const node = ctx.fs.get(f, cwdOf(ctx))
      if (node.owner !== ctx.fs.user.name && ctx.fs.user.name !== 'root') {
        ctx.err(`chmod: changing permissions of '${f}': Operation not permitted\n`)
        status = 1
        continue
      }
      node.mode = applyChmod(node.mode, spec)!
    } catch (e) {
      ctx.err(`chmod: cannot access '${f}': ${fsMessage(e)}\n`)
      status = 1
    }
  }
  return status
})

// ---------- divers ----------

register('true', () => 0, true)
register('false', () => 1, true)

register(
  'clear',
  (ctx) => {
    ctx.sh.io.clear()
    return 0
  },
  false,
)

register(
  'history',
  (ctx) => {
    if (ctx.args[0] === '-c') {
      ctx.sh.history.length = 0
      return 0
    }
    const h = ctx.sh.history
    const width = String(h.length).length
    ctx.out(h.map((line, i) => `  ${String(i + 1).padStart(width)}  ${line}`).join('\n') + (h.length ? '\n' : ''))
    return 0
  },
  true,
)

register(
  'export',
  (ctx) => {
    for (const a of ctx.args) {
      const m = /^([A-Za-z_][A-Za-z0-9_]*)(=(.*))?$/s.exec(a)
      if (!m) {
        ctx.err(`bash: export: \`${a}': not a valid identifier\n`)
        return 1
      }
      if (m[2] !== undefined) ctx.sh.setVar(m[1], m[3])
      ctx.sh.exported.add(m[1])
    }
    return 0
  },
  true,
)

// Aide intégrée, branchée sur les fiches du cours
let helpProvider: ((name: string) => string | null) | null = null
export function setHelpProvider(f: (name: string) => string | null) {
  helpProvider = f
}

export function showHelp(ctx: Ctx): number {
  const text = helpProvider?.(ctx.name)
  ctx.out(text ?? `${ctx.name} : pas de fiche d'aide dans le cours.\n`)
  return 0
}

export { joinLines, splitLines }
