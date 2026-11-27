import { describe, expect, it } from 'vitest'
import { chapters } from './chapters'
import { practiceChapters } from './practice'
import { createHeadlessShell, createWorld } from '@/sim'
import { allPass, evaluate } from '@/composables/checks'
import type { Exercise } from '@/types/content'

const exercises: Exercise[] = [...chapters, ...practiceChapters].flatMap((c) =>
  c.lessons.flatMap((l) => l.blocks.flatMap((b) => (b.type === 'exercise' ? [b.exercise] : []))),
)

// Ce que l'étudiante tape au clavier pendant les exercices interactifs
const INPUTS: Record<string, string[]> = {
  'td1-2b': ['5 2 3 -1'],
  'tp1-4d': ['bonjour%'],
  'tp1-4f': ['mon texte%'],
}

async function solve(ex: Exercise, lines: string[], inputs: string[] = []) {
  const w = createWorld()
  const t = createHeadlessShell({ ...w, cwd: ex.cwd?.replace(/^~/, w.home) ?? w.home }, inputs)
  for (const s of ex.setup ?? []) await t.sh.run(s, { record: false })
  let ok = false
  for (const line of lines) {
    await t.sh.run(line)
    if (allPass(ex.checks, t.sh, t.sh.lastRun)) ok = true
  }
  return { ok, t }
}

describe('contenu', () => {
  it('les identifiants sont uniques', () => {
    const ids = exercises.map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    const lessonIds = [...chapters, ...practiceChapters].flatMap((c) => c.lessons.map((l) => l.id))
    expect(new Set(lessonIds).size).toBe(lessonIds.length)
    const choiceIds = [...chapters, ...practiceChapters].flatMap((c) => c.lessons.flatMap((l) => l.blocks.flatMap((b) => (b.type === 'choice' ? [b.id] : []))))
    expect(new Set(choiceIds).size).toBe(choiceIds.length)
  })

  for (const ex of exercises) {
    it(`${ex.id} se réussit avec sa solution`, async () => {
      const { ok, t } = await solve(ex, ex.solution.split('\n'), INPUTS[ex.id])
      if (!ok) {
        const details = ex.checks.map((c) => `${JSON.stringify(c)} => ${evaluate(c, t.sh, t.sh.lastRun)}`).join('\n')
        throw new Error(`échec\nsortie: ${t.stdout()}\nerreurs: ${t.stderr()}\n${details}`)
      }
    })
    it(`${ex.id} ne passe pas sans rien faire`, async () => {
      const { ok } = await solve(ex, ['true'])
      expect(ok).toBe(false)
    })
  }
})

describe('autres bonnes réponses acceptées', () => {
  const alt: Record<string, string[]> = {
    'e1-1': ['ls -al'],
    'e2-2': ['cat ~/names.txt'],
    'e2-4': ['cd ~'],
    'e2-12': ["cat 'meeting notes.txt'"],
    'e3-4': ['chmod u=rw,g=r,o= names.txt', 'chmod 640 names.txt'],
    'e4-1': ['df -h .'],
    'e4-6': ['jobs -l', 'kill %1'],
    'e6-2': ['sort<names.txt'],
    'e7-4': ['sort names.txt | head -n 2 > first-two.txt'],
    'td1-1a': ['ls -d /usr/bin/m*'],
    'td1-2c': ['cat f5 ../user2/f4 > f6'],
    'tp1-3a': ['export tpfiles=$(pwd)'],
    'tp1-6c': ["ps -eo user,comm --sort=comm | grep -v '^root'"],
  }
  for (const [id, lines] of Object.entries(alt)) {
    it(id, async () => {
      const ex = exercises.find((e) => e.id === id)!
      const { ok, t } = await solve(ex, lines)
      if (!ok) throw new Error(`échec\nsortie: ${t.stdout()}\nerreurs: ${t.stderr()}`)
    })
  }
})
