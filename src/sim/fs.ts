// Faux système de fichiers en mémoire, avec propriétaires, groupes et droits.

export type FileNode = {
  type: 'file'
  content: string
  mode: number
  owner: string
  group: string
  mtime: number
  ino: number
}

export type DirNode = {
  type: 'dir'
  children: Record<string, Node>
  mode: number
  owner: string
  group: string
  mtime: number
  ino: number
}

export type LinkNode = {
  type: 'link'
  target: string
  mode: number
  owner: string
  group: string
  mtime: number
  ino: number
}

export type Node = FileNode | DirNode | LinkNode

export type FsErrorCode = 'ENOENT' | 'ENOTDIR' | 'EACCES' | 'ELOOP'

export class FsError extends Error {
  constructor(public code: FsErrorCode) {
    super(code)
  }
}

export const ERROR_TEXT: Record<FsErrorCode, string> = {
  ENOENT: 'No such file or directory',
  ENOTDIR: 'Not a directory',
  EACCES: 'Permission denied',
  ELOOP: 'Too many levels of symbolic links',
}

export type Lookup = {
  node: Node | null
  parent: DirNode
  name: string
  path: string
}

export type User = { name: string; uid: number; groups: { name: string; gid: number }[] }

let inoCounter = 1000

export function nextIno() {
  return ++inoCounter
}

export function makeDir(owner: string, group: string, mode = 0o755, mtime = Date.now()): DirNode {
  return { type: 'dir', children: {}, mode, owner, group, mtime, ino: nextIno() }
}

export function makeFile(content: string, owner: string, group: string, mode = 0o644, mtime = Date.now()): FileNode {
  return { type: 'file', content, mode, owner, group, mtime, ino: nextIno() }
}

export function splitPath(path: string): string[] {
  return path.split('/').filter((p) => p.length > 0)
}

export function joinPath(parts: string[]): string {
  return '/' + parts.join('/')
}

export function normalize(path: string, cwd: string): string {
  const base = path.startsWith('/') ? [] : splitPath(cwd)
  for (const part of splitPath(path)) {
    if (part === '.') continue
    if (part === '..') base.pop()
    else base.push(part)
  }
  return joinPath(base)
}

export function dirnameOf(path: string): string {
  if (path === '/' ) return '/'
  const trimmed = path.replace(/\/+$/, '')
  if (!trimmed.includes('/')) return '.'
  const d = trimmed.slice(0, trimmed.lastIndexOf('/'))
  return d === '' ? '/' : d
}

export function basenameOf(path: string): string {
  if (path === '/') return '/'
  const trimmed = path.replace(/\/+$/, '')
  return trimmed.slice(trimmed.lastIndexOf('/') + 1)
}

export class VFS {
  root: DirNode
  user: User

  constructor(root: DirNode, user: User) {
    this.root = root
    this.user = user
  }

  // Droits : 'r' = 4, 'w' = 2, 'x' = 1
  can(node: Node, bit: 4 | 2 | 1): boolean {
    if (this.user.name === 'root') return bit !== 1 || node.type === 'dir' || (node.mode & 0o111) !== 0
    let shift = 0
    if (node.owner === this.user.name) shift = 6
    else if (this.user.groups.some((g) => g.name === node.group)) shift = 3
    return ((node.mode >> shift) & bit) !== 0
  }

  private walk(path: string, cwd: string, followLast: boolean, depth = 0): Lookup {
    if (depth > 20) throw new FsError('ELOOP')
    const abs = normalize(path, cwd)
    const parts = splitPath(abs)
    let current: DirNode = this.root
    let currentPath: string[] = []
    if (parts.length === 0) {
      return { node: this.root, parent: this.root, name: '/', path: '/' }
    }
    for (let i = 0; i < parts.length; i++) {
      const name = parts[i]
      const isLast = i === parts.length - 1
      if (!this.can(current, 1)) throw new FsError('EACCES')
      let child: Node | undefined = current.children[name]
      if (!child) {
        if (isLast) return { node: null, parent: current, name, path: joinPath([...currentPath, name]) }
        throw new FsError('ENOENT')
      }
      if (child.type === 'link' && (!isLast || followLast)) {
        const target = normalize(child.target, joinPath(currentPath))
        const rest = parts.slice(i + 1)
        return this.walk(joinPath([...splitPath(target), ...rest]), '/', followLast, depth + 1)
      }
      if (isLast) return { node: child, parent: current, name, path: joinPath([...currentPath, name]) }
      if (child.type !== 'dir') throw new FsError('ENOTDIR')
      current = child
      currentPath = [...currentPath, name]
    }
    throw new FsError('ENOENT')
  }

  lookup(path: string, cwd: string, followLast = true): Lookup {
    return this.walk(path, cwd, followLast)
  }

  // Renvoie le nœud ou lève une erreur s'il n'existe pas
  get(path: string, cwd: string, followLast = true): Node {
    const r = this.lookup(path, cwd, followLast)
    if (!r.node) throw new FsError('ENOENT')
    return r.node
  }

  exists(path: string, cwd = '/'): boolean {
    try {
      return this.lookup(path, cwd).node !== null
    } catch {
      return false
    }
  }

  // Chemin absolu réel (liens symboliques suivis)
  realPath(path: string, cwd: string): string {
    return this.lookup(path, cwd, true).path
  }

  listDir(dir: DirNode): string[] {
    return Object.keys(dir.children).sort(compareNames)
  }

  linkCount(node: Node): number {
    if (node.type === 'dir') {
      return 2 + Object.values(node.children).filter((c) => c.type === 'dir').length
    }
    let count = 0
    const visit = (d: DirNode) => {
      for (const c of Object.values(d.children)) {
        if (c === node) count++
        if (c.type === 'dir') visit(c)
      }
    }
    visit(this.root)
    return Math.max(count, 1)
  }

  sizeOf(node: Node): number {
    if (node.type === 'dir') return 4096
    if (node.type === 'link') return node.target.length
    return new TextEncoder().encode(node.content).length
  }

  clone(): VFS {
    return new VFS(structuredClone(this.root), structuredClone(this.user))
  }
}

export function compareNames(a: string, b: string): number {
  const ka = a.replace(/^\.+/, '').toLowerCase()
  const kb = b.replace(/^\.+/, '').toLowerCase()
  if (ka === kb) return a < b ? -1 : a > b ? 1 : 0
  return ka < kb ? -1 : 1
}

export function modeString(node: Node): string {
  const t = node.type === 'dir' ? 'd' : node.type === 'link' ? 'l' : '-'
  if (node.type === 'link') return 'lrwxrwxrwx'
  const bits = ['r', 'w', 'x']
  let s = t
  for (let shift = 6; shift >= 0; shift -= 3) {
    for (let i = 0; i < 3; i++) {
      s += (node.mode >> (shift + 2 - i)) & 1 ? bits[i] : '-'
    }
  }
  return s
}
