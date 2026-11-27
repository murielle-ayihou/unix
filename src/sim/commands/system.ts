// CM2 partie 1 et TP : processus, tâches, ressources, et outils du TP.
import { makeDir, makeFile, normalize, type DirNode, type FileNode, type Node } from '../fs'
import { EMPTY_SOURCE, register, setBgHandler, setPathRunner, type Ctx, type Job, type Shell } from '../shell'
import { fsMessage, splitLines } from './util'
import { PROG1_C, PROG2_C, MAKEFILE, D1, D2, README_TP } from './tpfiles'

// ---------- Table des processus (simulée) ----------

export type Proc = {
  pid: number
  ppid: number
  user: string
  comm: string
  args: string
  tty: string
  cpu: number
  mem: number
  vsz: number
  rss: number
  time: number
  stime: string
}

const BASE_PROCS: Proc[] = [
  { pid: 1, ppid: 0, user: 'root', comm: 'systemd', args: '/sbin/init', tty: '?', cpu: 0.0, mem: 0.3, vsz: 167800, rss: 12900, time: 4, stime: '08:58' },
  { pid: 2, ppid: 0, user: 'root', comm: 'kthreadd', args: '[kthreadd]', tty: '?', cpu: 0.0, mem: 0.0, vsz: 0, rss: 0, time: 0, stime: '08:58' },
  { pid: 412, ppid: 1, user: 'root', comm: 'systemd-journal', args: '/lib/systemd/systemd-journald', tty: '?', cpu: 0.1, mem: 0.6, vsz: 48900, rss: 21400, time: 9, stime: '08:58' },
  { pid: 655, ppid: 1, user: 'root', comm: 'cron', args: '/usr/sbin/cron -f', tty: '?', cpu: 0.0, mem: 0.1, vsz: 6700, rss: 2700, time: 0, stime: '08:58' },
  { pid: 702, ppid: 1, user: 'root', comm: 'sshd', args: 'sshd: /usr/sbin/sshd -D', tty: '?', cpu: 0.0, mem: 0.2, vsz: 15400, rss: 9100, time: 1, stime: '08:58' },
  { pid: 731, ppid: 1, user: 'messagebus', comm: 'dbus-daemon', args: '/usr/bin/dbus-daemon --system', tty: '?', cpu: 0.0, mem: 0.1, vsz: 9800, rss: 5100, time: 2, stime: '08:58' },
  { pid: 1204, ppid: 1, user: 'alice', comm: 'systemd', args: '/lib/systemd/systemd --user', tty: '?', cpu: 0.0, mem: 0.3, vsz: 19300, rss: 10600, time: 1, stime: '09:00' },
  { pid: 1311, ppid: 1204, user: 'alice', comm: 'firefox', args: '/usr/lib/firefox/firefox', tty: '?', cpu: 12.4, mem: 9.8, vsz: 3486000, rss: 392000, time: 754, stime: '09:01' },
  { pid: 1402, ppid: 1311, user: 'alice', comm: 'Web Content', args: '/usr/lib/firefox/firefox -contentproc', tty: '?', cpu: 3.1, mem: 4.2, vsz: 2610000, rss: 168000, time: 201, stime: '09:02' },
  { pid: 1530, ppid: 1204, user: 'alice', comm: 'code', args: '/usr/share/code/code', tty: '?', cpu: 2.0, mem: 6.1, vsz: 1186000, rss: 244000, time: 310, stime: '09:05' },
  { pid: 1622, ppid: 1204, user: 'alice', comm: 'gnome-terminal-', args: '/usr/libexec/gnome-terminal-server', tty: '?', cpu: 0.3, mem: 1.1, vsz: 584000, rss: 45000, time: 14, stime: '09:06' },
  { pid: 1650, ppid: 1622, user: 'alice', comm: 'bash', args: 'bash', tty: 'pts/0', cpu: 0.0, mem: 0.1, vsz: 8900, rss: 5300, time: 0, stime: '09:06' },
  { pid: 2088, ppid: 1, user: 'bob', comm: 'python3', args: 'python3 serveur.py', tty: '?', cpu: 0.8, mem: 1.4, vsz: 412000, rss: 56000, time: 88, stime: '10:12' },
  { pid: 2093, ppid: 1, user: 'root', comm: 'cron', args: '/usr/sbin/CRON -f', tty: '?', cpu: 0.0, mem: 0.0, vsz: 6900, rss: 1800, time: 0, stime: '10:15' },
]

function processes(sh: Shell, cmdName: string): Proc[] {
  const list = [...BASE_PROCS]
  for (const j of sh.jobs) {
    if (j.state !== 'Running' && j.state !== 'Stopped') continue
    const comm = j.line.split(/\s+/)[0]
    list.push({ pid: j.pid, ppid: 1650, user: sh.fs.user.name, comm, args: j.line.replace(/\s*&$/, ''), tty: 'pts/0', cpu: 0, mem: 0, vsz: 5600, rss: 1000, time: 0, stime: '10:20' })
  }
  list.push({ pid: sh.nextPid++, ppid: 1650, user: sh.fs.user.name, comm: cmdName, args: cmdName, tty: 'pts/0', cpu: 0, mem: 0.1, vsz: 10100, rss: 3500, time: 0, stime: '10:20' })
  return list
}

const fmtTime = (s: number) =>
  `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

type Field = { header: string; get: (p: Proc) => string | number; right?: boolean }
const FIELDS: Record<string, Field> = {
  pid: { header: 'PID', get: (p) => p.pid, right: true },
  ppid: { header: 'PPID', get: (p) => p.ppid, right: true },
  user: { header: 'USER', get: (p) => p.user },
  uid: { header: 'UID', get: (p) => (p.user === 'root' ? 0 : p.user === 'alice' ? 1000 : 1002), right: true },
  comm: { header: 'COMMAND', get: (p) => p.comm },
  ucmd: { header: 'CMD', get: (p) => p.comm },
  cmd: { header: 'CMD', get: (p) => p.args },
  args: { header: 'COMMAND', get: (p) => p.args },
  '%cpu': { header: '%CPU', get: (p) => p.cpu.toFixed(1), right: true },
  pcpu: { header: '%CPU', get: (p) => p.cpu.toFixed(1), right: true },
  '%mem': { header: '%MEM', get: (p) => p.mem.toFixed(1), right: true },
  pmem: { header: '%MEM', get: (p) => p.mem.toFixed(1), right: true },
  vsz: { header: 'VSZ', get: (p) => p.vsz, right: true },
  vsize: { header: 'VSZ', get: (p) => p.vsz, right: true },
  rss: { header: 'RSS', get: (p) => p.rss, right: true },
  tty: { header: 'TTY', get: (p) => p.tty },
  time: { header: 'TIME', get: (p) => fmtTime(p.time), right: true },
  cputime: { header: 'TIME', get: (p) => fmtTime(p.time), right: true },
  stime: { header: 'STIME', get: (p) => p.stime },
}
const SORT_KEY: Record<string, (p: Proc) => number | string> = {
  pid: (p) => p.pid, ppid: (p) => p.ppid, user: (p) => p.user, comm: (p) => p.comm, ucmd: (p) => p.comm, cmd: (p) => p.args,
  args: (p) => p.args, '%cpu': (p) => p.cpu, pcpu: (p) => p.cpu, '%mem': (p) => p.mem, pmem: (p) => p.mem, vsz: (p) => p.vsz,
  vsize: (p) => p.vsz, rss: (p) => p.rss, time: (p) => p.time, cputime: (p) => p.time, uid: (p) => p.user,
}

function table(rows: (string | number)[][], right: boolean[], header: boolean): string {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)))
  const out = (header ? rows : rows.slice(1)).map((r) =>
    r
      .map((c, i) => {
        const v = String(c)
        if (i === r.length - 1) return v
        return right[i] ? v.padStart(widths[i]) : v.padEnd(widths[i])
      })
      .join(' '),
  )
  return out.join('\n') + '\n'
}

register('ps', (ctx) => {
  let all = false
  let full = false
  let fields: string[] | null = null
  let header = true
  let sort: { key: string; desc: boolean }[] = []
  const users: string[] = []
  let negate = false
  const args = ctx.args
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a.startsWith('--sort')) {
      const v = a.includes('=') ? a.split('=')[1] : args[++i]
      sort = (v ?? '').split(',').filter(Boolean).map((k) => ({ key: k.replace(/^[-+]/, ''), desc: k.startsWith('-') }))
      continue
    }
    if (a === '--no-headers') {
      header = false
      continue
    }
    if (a === '--help') {
      ctx.out('ps : affiche les processus. Options vues en cours : -e, -A, -f, -o, --sort, -u, -U, -N.\n')
      return 0
    }
    if (!a.startsWith('-')) {
      ctx.err(`error: unsupported option (BSD syntax)\n`)
      return 1
    }
    for (let j = 1; j < a.length; j++) {
      const c = a[j]
      if (c === 'e' || c === 'A') all = true
      else if (c === 'f') full = true
      else if (c === 'N') negate = true
      else if (c === 'o' || c === 'u' || c === 'U') {
        const v = a.slice(j + 1) || args[++i]
        if (!v) {
          ctx.err('error: list of process IDs must follow -' + c + '\n')
          return 1
        }
        if (c === 'o') fields = [...(fields ?? []), ...v.split(',')]
        else users.push(...v.split(','))
        break
      } else {
        ctx.err(`error: unsupported option -- '${c}'\n\nUsage:\n ps [options]\n`)
        return 1
      }
    }
  }
  let list = processes(ctx.sh, 'ps')
  if (users.length) list = list.filter((p) => users.includes(p.user))
  else if (!all) list = list.filter((p) => p.tty === 'pts/0')
  if (negate) {
    const kept = new Set(list.map((p) => p.pid))
    list = processes(ctx.sh, 'ps').filter((p) => !kept.has(p.pid))
  }
  for (const s of [...sort].reverse()) {
    const key = SORT_KEY[s.key]
    if (!key) {
      ctx.err(`error: unknown sort specifier\n`)
      return 1
    }
    list.sort((a, b) => {
      const x = key(a)
      const y = key(b)
      let c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
      if (s.desc) c = -c
      return c || a.comm.localeCompare(b.comm)
    })
  }
  let cols: string[]
  if (fields) cols = fields
  else if (full) cols = ['user', 'pid', 'ppid', 'c', 'stime', 'tty', 'time', 'cmd']
  else cols = ['pid', 'tty', 'time', 'ucmd']
  const headers: string[] = []
  const getters: ((p: Proc) => string | number)[] = []
  const right: boolean[] = []
  for (const raw of cols) {
    const [name, custom] = raw.split('=')
    if (name === 'c') {
      headers.push('C')
      getters.push(() => 0)
      right.push(true)
      continue
    }
    const f = FIELDS[name]
    if (!f) {
      ctx.err(`error: unknown user-defined format specifier "${name}"\n`)
      return 1
    }
    headers.push(raw.includes('=') ? custom : full && name === 'user' ? 'UID' : f.header)
    getters.push(f.get)
    right.push(!!f.right)
  }
  const noHeader = !header || (fields !== null && fields.every((f) => f.endsWith('=')))
  const rows = [headers, ...list.map((p) => getters.map((g) => g(p)))]
  ctx.out(table(rows, right, !noHeader))
  return 0
})

register('top', (ctx) => {
  const list = processes(ctx.sh, 'top').sort((a, b) => b.cpu - a.cpu).slice(0, 10)
  ctx.out(
    'top - 10:20:00 up  1:22,  1 user,  load average: 0.42, 0.37, 0.30\n' +
      'Tasks: 142 total,   1 running, 141 sleeping,   0 stopped,   0 zombie\n' +
      '%Cpu(s): 15.2 us,  2.1 sy,  0.0 ni, 82.1 id,  0.4 wa\n' +
      'MiB Mem :   7812.5 total,   1904.2 free,   2731.6 used,   3176.7 buff/cache\n' +
      'MiB Swap:   2048.0 total,   2048.0 free,      0.0 used.   4812.3 avail Mem\n\n' +
      table(
        [['PID', 'USER', '%CPU', '%MEM', 'TIME+', 'COMMAND'], ...list.map((p) => [p.pid, p.user, p.cpu.toFixed(1), p.mem.toFixed(1), fmtTime(p.time), p.comm])],
        [true, false, true, true, true, false],
        true,
      ) +
      '\n(Dans un vrai terminal, top se met à jour en continu. On quitte avec q.)\n',
  )
  return 0
})

register('free', (ctx) => {
  const h = ctx.args.includes('-h')
  ctx.out(
    h
      ? '               total        used        free      shared  buff/cache   available\nMem:           7.6Gi       2.7Gi       1.9Gi       312Mi       3.1Gi       4.7Gi\nSwap:          2.0Gi          0B       2.0Gi\n'
      : '               total        used        free      shared  buff/cache   available\nMem:         8000000     2797200     1949800      319500     3253000     4927800\nSwap:        2097148           0     2097148\n',
  )
  return 0
})

register('df', (ctx) => {
  const h = ctx.args.includes('-h')
  const paths = ctx.args.filter((a) => !a.startsWith('-'))
  const rows = [
    ['Filesystem', h ? 'Size' : '1K-blocks', 'Used', h ? 'Avail' : 'Available', 'Use%', 'Mounted on'],
    ['/dev/sda2', h ? '98G' : '102687672', h ? '61G' : '63949212', h ? '32G' : '33479612', '66%', '/'],
    ['tmpfs', h ? '3.9G' : '4000000', h ? '2.1M' : '2112', h ? '3.9G' : '3997888', '1%', '/run'],
  ]
  if (paths.length) {
    for (const p of paths) {
      if (!ctx.fs.exists(p, ctx.sh.cwd)) {
        ctx.err(`df: ${p}: No such file or directory\n`)
        return 1
      }
    }
    ctx.out(table([rows[0], rows[1]], [false, true, true, true, true, false], true))
  } else ctx.out(table(rows, [false, true, true, true, true, false], true))
  return 0
})

function treeSize(fs: Ctx['fs'], node: Node): number {
  if (node.type !== 'dir') return Math.max(4096, Math.ceil(fs.sizeOf(node) / 4096) * 4096)
  return 4096 + Object.values(node.children).reduce((s, c) => s + treeSize(fs, c), 0)
}
const human = (bytes: number) => {
  const k = bytes / 1024
  if (k < 1024) return `${Math.round(k)}K`
  return `${(k / 1024).toFixed(1)}M`
}

register('du', (ctx) => {
  let h = false
  let maxDepth = Infinity
  let summary = false
  const ops: string[] = []
  for (let i = 0; i < ctx.args.length; i++) {
    const a = ctx.args[i]
    if (a.startsWith('--max-depth')) maxDepth = Number(a.split('=')[1] ?? ctx.args[++i])
    else if (a === '-h') h = true
    else if (a === '-s' || a === '-sh' || a === '-hs') {
      summary = true
      if (a !== '-s') h = true
    } else ops.push(a)
  }
  if (summary) maxDepth = 0
  if (!ops.length) ops.push('.')
  const fmt = (b: number) => (h ? human(b) : String(Math.round(b / 1024)))
  let status = 0
  for (const op of ops) {
    try {
      const node = ctx.fs.get(op, ctx.sh.cwd)
      const lines: string[] = []
      const visit = (n: Node, path: string, depth: number) => {
        if (n.type === 'dir') {
          if (!ctx.fs.can(n, 4) || !ctx.fs.can(n, 1)) {
            ctx.err(`du: cannot read directory '${path}': Permission denied\n`)
            status = 1
            return
          }
          for (const [name, c] of Object.entries(n.children)) if (c.type === 'dir') visit(c, `${path}/${name}`, depth + 1)
          if (depth <= maxDepth) lines.push(`${fmt(treeSize(ctx.fs, n))}\t${path}`)
        } else if (depth === 0) lines.push(`${fmt(treeSize(ctx.fs, n))}\t${path}`)
      }
      visit(node, op.replace(/\/$/, '') || '/', 0)
      ctx.out(lines.join('\n') + '\n')
    } catch (e) {
      ctx.err(`du: cannot access '${op}': ${fsMessage(e)}\n`)
      status = 1
    }
  }
  return status
})

// ---------- Tâches : sleep, &, jobs, fg, bg, kill ----------

register('sleep', async (ctx) => {
  if (!ctx.args.length) {
    ctx.err("sleep: missing operand\nTry 'sleep --help' for more information.\n")
    return 1
  }
  let total = 0
  for (const a of ctx.args) {
    const m = /^([0-9]*\.?[0-9]+)([smh]?)$/.exec(a)
    if (!m) {
      ctx.err(`sleep: invalid time interval '${a}'\n`)
      return 1
    }
    total += Number(m[1]) * (m[2] === 'm' ? 60 : m[2] === 'h' ? 3600 : 1) * 1000
  }
  await ctx.sh.waitMs(total, ctx.job, `sleep ${ctx.args.join(' ')}`)
  return 0
})

setBgHandler(async (sh, node, stdout, stderr) => {
  const words = node.first.cmds[0]
  const line = words.kind === 'simple' ? words.words.map((w) => w.raw).join(' ') : 'commande'
  const job = sh.addJob(line + ' &', 'Running')
  sh.io.write(`[${job.id}] ${job.pid}\n`, 'out')
  job.promise = (async () => {
    try {
      await sh.execAndOr(node, EMPTY_SOURCE, stdout, stderr, job)
      if (job.state === 'Running') {
        job.state = 'Done'
        sh.notices.push(`[${job.id}]+  Done                    ${line}\n`)
      }
    } catch {
      if (job.state !== 'Terminated') job.state = 'Done'
    }
  })()
  return 0
})

function findJob(ctx: Ctx, spec?: string): Job | null {
  const active = ctx.sh.jobs.filter((j) => j.state === 'Running' || j.state === 'Stopped')
  if (!spec) return active[active.length - 1] ?? null
  const m = /^%?([0-9]+)$/.exec(spec)
  if (!m) return null
  return active.find((j) => j.id === Number(m[1])) ?? null
}

register(
  'jobs',
  (ctx) => {
    const active = ctx.sh.jobs.filter((j) => j.state === 'Running' || j.state === 'Stopped')
    active.forEach((j, i) => {
      const mark = i === active.length - 1 ? '+' : i === active.length - 2 ? '-' : ' '
      const showPid = ctx.args.includes('-l') ? ` ${j.pid}` : ''
      ctx.out(`[${j.id}]${mark}${showPid}  ${j.state.padEnd(24)}${j.line}\n`)
    })
    return 0
  },
  true,
)

register(
  'fg',
  async (ctx) => {
    const job = findJob(ctx, ctx.args[0])
    if (!job) {
      ctx.err(`bash: fg: ${ctx.args[0] ?? 'current'}: no such job\n`)
      return 1
    }
    const line = job.line.replace(/\s*&$/, '')
    ctx.out(line + '\n')
    if (job.remaining <= 0 && job.state === 'Running' && job.promise) {
      job.state = 'Stopped'
    }
    const rest = job.remaining
    job.state = 'Done'
    ctx.sh.jobs = ctx.sh.jobs.filter((j) => j !== job)
    if (rest > 0) await ctx.sh.waitMs(rest, undefined, line)
    return 0
  },
  true,
)

register(
  'bg',
  (ctx) => {
    const job = findJob(ctx, ctx.args[0])
    if (!job) {
      ctx.err(`bash: bg: ${ctx.args[0] ?? 'current'}: no such job\n`)
      return 1
    }
    if (job.state === 'Running') {
      ctx.err(`bash: bg: job ${job.id} already in background\n`)
      return 0
    }
    job.state = 'Running'
    if (!job.line.endsWith('&')) job.line += ' &'
    ctx.out(`[${job.id}]+ ${job.line}\n`)
    const sh = ctx.sh
    job.promise = (async () => {
      try {
        await sh.waitMs(job.remaining, job, job.line)
        if (job.state === 'Running') {
          job.state = 'Done'
          sh.notices.push(`[${job.id}]+  Done                    ${job.line.replace(/\s*&$/, '')}\n`)
        }
      } catch {
        /* tâche arrêtée */
      }
    })()
    return 0
  },
  true,
)

register(
  'kill',
  (ctx) => {
    const targets = ctx.args.filter((a) => !/^-[A-Z0-9]+$/.test(a))
    if (!targets.length) {
      ctx.err('kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]\n')
      return 2
    }
    let status = 0
    for (const t of targets) {
      let job: Job | null = null
      if (t.startsWith('%')) job = findJob(ctx, t)
      else job = ctx.sh.jobs.find((j) => j.pid === Number(t) && (j.state === 'Running' || j.state === 'Stopped')) ?? null
      if (job) {
        job.state = 'Terminated'
        ctx.sh.notices.push(`[${job.id}]+  Terminated              ${job.line.replace(/\s*&$/, '')}\n`)
        continue
      }
      if (t.startsWith('%')) {
        ctx.err(`bash: kill: ${t}: no such job\n`)
        status = 1
        continue
      }
      const p = BASE_PROCS.find((x) => x.pid === Number(t))
      if (!p) ctx.err(`bash: kill: (${t}) - No such process\n`)
      else ctx.err(`bash: kill: (${t}) - Operation not permitted\n`)
      status = 1
    }
    return status
  },
  true,
)

register('who', (ctx) => {
  ctx.out(`${ctx.fs.user.name.padEnd(8)} pts/0        2026-11-27 09:06 (:0)\n`)
  return 0
})

register('date', (ctx) => {
  const d = new Date()
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const p = (n: number) => String(n).padStart(2, '0')
  ctx.out(`${days[d.getDay()]} ${months[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} CET ${d.getFullYear()}\n`)
  return 0
})

register('passwd', async (ctx) => {
  ctx.out(`Changing password for ${ctx.fs.user.name}.\nCurrent password: `)
  const cur = await ctx.stdin.readLine()
  if (cur === null) return 1
  ctx.out('New password: ')
  const n1 = await ctx.stdin.readLine()
  ctx.out('Retype new password: ')
  const n2 = await ctx.stdin.readLine()
  if (n1 !== n2) {
    ctx.err('Sorry, passwords do not match.\npasswd: Authentication token manipulation error\npasswd: password unchanged\n')
    return 10
  }
  ctx.out('passwd: password updated successfully\n(Simulation : aucun vrai mot de passe n’a été changé.)\n')
  return 0
})

register(
  'set',
  (ctx) => {
    const [flag, opt] = ctx.args
    if ((flag === '-o' || flag === '+o') && opt === 'pipefail') {
      ctx.sh.options.pipefail = flag === '-o'
      return 0
    }
    if (flag === '-o' && !opt) {
      ctx.out(`pipefail       ${ctx.sh.options.pipefail ? 'on' : 'off'}\n`)
      return 0
    }
    ctx.err(`bash: set: ${ctx.args.join(' ')}: option non prise en charge dans Racine\n`)
    return 1
  },
  true,
)

const printEnv = (ctx: Ctx) => {
  if (ctx.args.length) {
    const v = ctx.sh.vars[ctx.args[0]]
    if (v === undefined || !ctx.sh.exported.has(ctx.args[0])) return 1
    ctx.out(v + '\n')
    return 0
  }
  ctx.out([...ctx.sh.exported].sort().map((k) => `${k}=${ctx.sh.vars[k] ?? ''}`).join('\n') + '\n')
  return 0
}
register('printenv', printEnv)
register('env', printEnv)

// ---------- Outils du TP : wget, unzip, make, éditeurs ----------

export const TP_URL = 'https://nunix.univ-rennes.fr/tp-files.zip'
const ZIP_MARK = 'PK\u0003\u0004 archive Racine : tp-files\n'

register('wget', async (ctx) => {
  const url = ctx.args.find((a) => !a.startsWith('-'))
  if (!url) {
    ctx.err("wget: missing URL\nUsage: wget [OPTION]... [URL]...\n")
    return 1
  }
  const name = url.split('/').pop() || 'index.html'
  if (!/tp-files\.zip$/.test(url)) {
    ctx.err(`--2026-11-27 10:20:00--  ${url}\nResolving ${url.replace(/^https?:\/\//, '').split('/')[0]}... failed: Name or service not known.\nwget: unable to resolve host address\n`)
    return 4
  }
  try {
    const node = ctx.sh.openForWrite(name, false)
    node.content = ZIP_MARK
  } catch (e) {
    ctx.err(`${name}: ${fsMessage(e)}\n`)
    return 3
  }
  ctx.err(`--2026-11-27 10:20:00--  ${url}\nConnecting to nunix.univ-rennes.fr... connected.\nHTTP request sent, awaiting response... 200 OK\nLength: 4823 (4,7K) [application/zip]\nSaving to: '${name}'\n\n${name}        100%[===================>]   4,71K  --.-KB/s    in 0s\n\n'${name}' saved [4823/4823]\n`)
  return 0
})

register('unzip', (ctx) => {
  const file = ctx.args.find((a) => !a.startsWith('-'))
  if (!file) {
    ctx.err('UnZip 6.00 : il faut donner le nom de l’archive, par exemple unzip tp-files.zip\n')
    return 10
  }
  let content: string
  try {
    content = ctx.sh.readFileFor(file)
  } catch {
    ctx.err(`unzip:  cannot find or open ${file}, ${file}.zip or ${file}.ZIP.\n`)
    return 9
  }
  if (!content.startsWith('PK')) {
    ctx.err(`  End-of-central-directory signature not found.  ${file} is not a zipfile.\n`)
    return 9
  }
  const r = ctx.fs.lookup('files', ctx.sh.cwd)
  if (!ctx.fs.can(r.parent, 2)) {
    ctx.err('checkdir error:  cannot create files\n                 Permission denied\n')
    return 50
  }
  const u = ctx.fs.user.name
  const g = ctx.fs.user.groups[0].name
  const dir: DirNode = r.node && r.node.type === 'dir' ? r.node : makeDir(u, g)
  r.parent.children.files = dir
  const files: Record<string, string> = { 'prog1.c': PROG1_C, 'prog2.c': PROG2_C, Makefile: MAKEFILE, d1: D1, d2: D2, LISEZMOI: README_TP }
  ctx.out(`Archive:  ${file}\n   creating: files/\n`)
  for (const [n, c] of Object.entries(files)) {
    dir.children[n] = makeFile(c, u, g)
    ctx.out(`  inflating: files/${n}\n`)
  }
  return 0
})

register('make', (ctx) => {
  let dir: Node
  try {
    dir = ctx.fs.get('.', ctx.sh.cwd)
  } catch (e) {
    ctx.err(`make: ${fsMessage(e)}\n`)
    return 2
  }
  if (dir.type !== 'dir' || !dir.children.Makefile) {
    ctx.err('make: *** No targets specified and no makefile found.  Stop.\n')
    return 2
  }
  const u = ctx.fs.user.name
  const g = ctx.fs.user.groups[0].name
  let built = 0
  for (const prog of ['prog1', 'prog2']) {
    const src = dir.children[`${prog}.c`]
    if (!src) {
      ctx.err(`make: *** No rule to make target '${prog}.c', needed by '${prog}'.  Stop.\n`)
      return 2
    }
    if (dir.children[prog]) continue
    ctx.out(`cc -Wall -o ${prog} ${prog}.c\n`)
    dir.children[prog] = makeFile(`#!racine-${prog}\n(programme compilé à partir de ${prog}.c)\n`, u, g, 0o755)
    built++
  }
  if (!built) ctx.out("make: Nothing to be done for 'all'.\n")
  return 0
})

for (const editor of ['gedit', 'nano', 'vim', 'vi', 'emacs', 'code', 'mousepad', 'kate']) {
  register(editor, (ctx) => {
    const f = ctx.args.find((a) => !a.startsWith('-'))
    ctx.err(
      `Racine n’a pas d’éditeur de texte${f ? ` pour ouvrir ${f}` : ''}. Pour lire un fichier ici, utilise cat ou less. Les scripts s’écrivent dans l’espace Scripts (étape 3).\n`,
    )
    return 0
  })
}

// ---------- Programmes du TP (version Racine) ----------

async function readAllInput(ctx: Ctx, stopAtPercent: boolean): Promise<string> {
  if (!ctx.stdin.isTerminal) return ctx.stdin.readAll()
  let text = ''
  while (true) {
    const line = await ctx.stdin.readLine()
    if (line === null) break
    text += line + '\n'
    if (stopAtPercent && line.includes('%')) break
  }
  return text
}

export async function runProg1(ctx: Ctx): Promise<number> {
  const input = await readAllInput(ctx, true)
  const i = input.indexOf('%')
  const text = i >= 0 ? input.slice(0, i) : input
  ctx.out(text.toUpperCase() + (text.endsWith('\n') ? '' : '\n'))
  return 0
}

export async function runProg2(ctx: Ctx): Promise<number> {
  const input = await readAllInput(ctx, false)
  const m = /^\s*(-?[0-9]+)\s?/.exec(input)
  if (!m) {
    ctx.err('prog2: un entier est attendu au début de l’entrée\n')
    return 1
  }
  const n = Number(m[1])
  const parts = input.slice(m[0].length).split('%')
  if (n < 1 || n > parts.length - 1 + (parts[parts.length - 1].trim() ? 1 : 0)) {
    ctx.err(`prog2: il n’y a pas de partie numéro ${n}\n`)
    return 1
  }
  ctx.out(parts[n - 1].replace(/^\n/, '') + '\n')
  return 0
}

let scriptRunner: ((ctx: Ctx, path: string, node: FileNode) => Promise<number>) | null = null
export function setScriptRunner(f: (ctx: Ctx, path: string, node: FileNode) => Promise<number>) {
  scriptRunner = f
}

setPathRunner(async (ctx) => {
  const path = ctx.name
  let node: Node
  try {
    node = ctx.fs.get(path, ctx.sh.cwd)
  } catch (e) {
    ctx.err(`bash: ${path}: ${fsMessage(e)}\n`)
    return 127
  }
  if (node.type === 'dir') {
    ctx.err(`bash: ${path}: Is a directory\n`)
    return 126
  }
  if (!ctx.fs.can(node, 1)) {
    ctx.err(`bash: ${path}: Permission denied\n`)
    return 126
  }
  const content = node.type === 'file' ? node.content : ''
  if (content.startsWith('#!racine-prog1')) return runProg1(ctx)
  if (content.startsWith('#!racine-prog2')) return runProg2(ctx)
  if (content.startsWith('(programme compilé')) {
    ctx.out(`(${normalize(path, ctx.sh.cwd)} : programme système simulé)\n`)
    return 0
  }
  if (scriptRunner) return scriptRunner(ctx, path, node as FileNode)
  ctx.err(`bash: ${path}: l’exécution des scripts arrive à l’étape 3\n`)
  return 126
})

export { splitLines }
