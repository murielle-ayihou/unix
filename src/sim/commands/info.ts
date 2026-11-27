// man, help, info, apropos, type : l'aide, branchée sur les fiches du cours.
import { commandDocs, docsByName, manPage } from '@/data/commands'
import { register, registry } from '../shell'
import { setHelpProvider } from './files'

// Commandes qui existent à la fois dans Bash et en programme externe
const ALSO_EXTERNAL = new Set(['echo', 'printf', 'true', 'false', 'pwd', 'test', '[', 'kill'])

setHelpProvider((name) => manPage(name))

function apropos(ctx: Parameters<Parameters<typeof register>[1]>[0], word: string) {
  const w = word.toLowerCase()
  const hits = commandDocs.filter((d) => d.en.toLowerCase().includes(w) || d.name.includes(w) || d.summary.toLowerCase().includes(w))
  if (hits.length === 0) {
    ctx.err(`${word}: nothing appropriate.\n`)
    return 16
  }
  ctx.out(hits.map((d) => `${d.name.padEnd(10)} (1)  - ${d.en}`).join('\n') + '\n')
  return 0
}

register('man', (ctx) => {
  if (ctx.args[0] === '-k') {
    if (!ctx.args[1]) {
      ctx.err('apropos what?\n')
      return 1
    }
    return apropos(ctx, ctx.args[1])
  }
  if (ctx.args.length === 0) {
    ctx.err('What manual page do you want?\nFor example, try \'man man\'.\n')
    return 1
  }
  const page = manPage(ctx.args[0])
  if (!page) {
    ctx.err(`No manual entry for ${ctx.args[0]}\n`)
    return 16
  }
  ctx.out(page + '\n(Dans le vrai man, appuie sur q pour quitter.)\n')
  return 0
})

register(
  'help',
  (ctx) => {
    const name = ctx.args[0]
    if (!name) {
      ctx.out('GNU bash. Tape help suivi d’une commande intégrée, par exemple : help cd\n')
      return 0
    }
    const info = registry[name]
    if (!info || !info.builtin) {
      ctx.err(`bash: help: no help topics match \`${name}'.  Try \`help help' or \`man -k ${name}' or \`info ${name}'.\n`)
      return 1
    }
    ctx.out(manPage(name) ?? `${name} : commande intégrée à Bash.\n`)
    return 0
  },
  true,
)

register('info', (ctx) => {
  const topic = ctx.args[0]
  if (!topic || topic === 'coreutils') {
    ctx.out(
      'GNU Coreutils\n\nLes outils de base du système :\n' +
        commandDocs
          .filter((d) => !d.builtin)
          .map((d) => `  * ${d.name}: ${d.en}`)
          .join('\n') +
        '\n',
    )
    return 0
  }
  const page = manPage(topic)
  if (page) {
    ctx.out(page)
    return 0
  }
  ctx.err(`info: No menu item '${topic}' in node '(dir)Top'\n`)
  return 1
})

register('apropos', (ctx) => {
  const word = ctx.args[0]
  if (!word) {
    ctx.err('apropos what?\n')
    return 1
  }
  return apropos(ctx, word)
})

register(
  'type',
  (ctx) => {
    let args = ctx.args
    const all = args[0] === '-a'
    if (all) args = args.slice(1)
    let status = 0
    for (const name of args) {
      const lines: string[] = []
      if (ctx.sh.functions[name]) lines.push(`${name} is a function`)
      const info = registry[name]
      if (info?.builtin) lines.push(`${name} is a shell builtin`)
      if (info && (!info.builtin || ALSO_EXTERNAL.has(name))) {
        if (!info.builtin || all) lines.push(`${name} is /usr/bin/${name}`)
      }
      if (lines.length === 0) {
        ctx.err(`bash: type: ${name}: not found\n`)
        status = 1
        continue
      }
      ctx.out((all ? lines : lines.slice(0, 1)).join('\n') + '\n')
    }
    return status
  },
  true,
)

export { docsByName }
