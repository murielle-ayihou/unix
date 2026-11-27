// Point d'entrée du simulateur
import './commands/files'
import './commands/info'
import './commands/system'
import './commands/search'
import { Shell, type IO } from './shell'
import { createWorld } from './seed'
import type { VFS } from './fs'

export { Shell, registry, BufferSink, StringSource, Interrupt } from './shell'
export type { IO, Stream, RunRecord } from './shell'
export { createWorld } from './seed'
export { VFS, normalize, modeString } from './fs'
export type { Node, DirNode, FileNode } from './fs'

export function createShell(io: IO, world?: { fs: VFS; home: string; cwd?: string }): Shell {
  const w = world ?? createWorld()
  const sh = new Shell(w.fs, io, w.home)
  if (world?.cwd) {
    sh.cwd = world.cwd
    sh.vars.PWD = world.cwd
  }
  return sh
}

// Shell silencieux, pour les tests et la vérification des réponses
export function createHeadlessShell(world?: { fs: VFS; home: string; cwd?: string }, inputs: string[] = []) {
  const output: { text: string; stream: 'out' | 'err' }[] = []
  const queue = [...inputs]
  const io: IO = {
    write: (text, stream) => output.push({ text, stream }),
    readLine: async () => (queue.length ? queue.shift()! : null),
    clear: () => {
      output.length = 0
    },
  }
  const sh = createShell(io, world)
  sh.timeScale = 0
  return {
    sh,
    output,
    stdout: () => output.filter((o) => o.stream === 'out').map((o) => o.text).join(''),
    stderr: () => output.filter((o) => o.stream === 'err').map((o) => o.text).join(''),
    reset: () => {
      output.length = 0
    },
  }
}
