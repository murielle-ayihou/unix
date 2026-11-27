// Progression de l'étudiante : XP, niveau, leçons, exercices, badges, erreurs.
import { defineStore } from 'pinia'
import { computed, reactive, watch } from 'vue'
import { BADGES, XP, levelFor, type BadgeStats } from '@/data/gamification'
import { useToasts } from './toasts'
import { useSound } from '@/composables/useSound'
import type { RunRecord } from '@/sim'

const KEY = 'racine:progress:v1'

export type ProgressState = {
  xp: number
  lessonsDone: string[]
  chaptersDone: string[]
  blockPos: Record<string, number>
  exercisesDone: string[]
  choicesDone: string[]
  badges: { id: string; at: number }[]
  commands: number
  commandNames: string[]
  okStreak: number
  bestStreak: number
  errorsByCmd: Record<string, number>
  okByCmd: Record<string, number>
  streak: { last: string; days: number }
  activity: { at: number; text: string }[]
  lastLesson: string | null
  createdDir: boolean
  chmodOk: boolean
  wentUp: boolean
}

export function emptyState(): ProgressState {
  return {
    xp: 0,
    lessonsDone: [],
    chaptersDone: [],
    blockPos: {},
    exercisesDone: [],
    choicesDone: [],
    badges: [],
    commands: 0,
    commandNames: [],
    okStreak: 0,
    bestStreak: 0,
    errorsByCmd: {},
    okByCmd: {},
    streak: { last: '', days: 0 },
    activity: [],
    lastLesson: null,
    createdDir: false,
    chmodOk: false,
    wentUp: false,
  }
}

function load(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...emptyState(), ...JSON.parse(raw) }
  } catch {
    /* stockage indisponible */
  }
  return emptyState()
}

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function validateImport(data: unknown): data is ProgressState {
  if (!data || typeof data !== 'object') return false
  const d = data as Record<string, unknown>
  return typeof d.xp === 'number' && Array.isArray(d.lessonsDone) && Array.isArray(d.badges) && Array.isArray(d.exercisesDone)
}

export const useProgress = defineStore('progress', () => {
  const s = reactive<ProgressState>(load())
  const toasts = useToasts()
  const sound = useSound()

  watch(
    s,
    () => {
      try {
        localStorage.setItem(KEY, JSON.stringify(s))
      } catch {
        /* stockage indisponible */
      }
    },
    { deep: true },
  )

  const level = computed(() => levelFor(s.xp))

  function log(text: string) {
    s.activity.unshift({ at: Date.now(), text })
    s.activity = s.activity.slice(0, 12)
  }

  function touchDay() {
    const today = dayKey()
    if (s.streak.last === today) return
    const y = new Date()
    y.setDate(y.getDate() - 1)
    s.streak = { last: today, days: s.streak.last === dayKey(y) ? s.streak.days + 1 : 1 }
  }

  function addXp(n: number, reason?: string) {
    if (n <= 0) return
    const before = levelFor(s.xp).index
    s.xp += n
    touchDay()
    const after = levelFor(s.xp)
    if (reason) toasts.push({ kind: 'xp', title: `+${n} XP`, text: reason }, 2200)
    if (after.index > before) {
      sound('level')
      toasts.push({ kind: 'level', title: `Niveau ${after.name} !`, text: 'Tu montes de niveau. Bravo !', icon: 'Crown' }, 4500)
      log(`Nouveau niveau : ${after.name}`)
    }
    checkBadges()
  }

  function stats(): BadgeStats {
    return {
      commands: s.commands,
      commandNames: new Set(s.commandNames),
      okStreak: s.okStreak,
      bestStreak: s.bestStreak,
      lessons: s.lessonsDone.length,
      chapters: s.chaptersDone,
      exercises: s.exercisesDone.length,
      streakDays: s.streak.days,
      createdDir: s.createdDir,
      chmodOk: s.chmodOk,
      wentUp: s.wentUp,
    }
  }

  function checkBadges() {
    const st = stats()
    for (const b of BADGES) {
      if (s.badges.some((x) => x.id === b.id)) continue
      if (b.test(st)) {
        s.badges.push({ id: b.id, at: Date.now() })
        sound('badge')
        toasts.push({ kind: 'badge', title: `Badge : ${b.name}`, text: b.desc, icon: b.icon }, 4500)
        log(`Badge débloqué : ${b.name}`)
      }
    }
  }

  function recordCommand(r: RunRecord) {
    if (!r.line.trim()) return
    touchDay()
    s.commands++
    const ok = r.status === 0
    for (const name of r.argv0) {
      if (!s.commandNames.includes(name) && /^[a-z[]/.test(name)) s.commandNames.push(name)
    }
    const main = r.argv0[r.argv0.length - 1] ?? r.line.trim().split(/\s+/)[0]
    if (ok) {
      s.okStreak++
      s.bestStreak = Math.max(s.bestStreak, s.okStreak)
      for (const n of r.argv0) s.okByCmd[n] = (s.okByCmd[n] ?? 0) + 1
      if (r.argv0.includes('mkdir')) s.createdDir = true
      if (r.argv0.includes('chmod')) s.chmodOk = true
      if (/(^|[;&|]\s*)cd\s+\.\.(\/|\s|$)/.test(r.line)) s.wentUp = true
    } else {
      s.okStreak = 0
      if (main) s.errorsByCmd[main] = (s.errorsByCmd[main] ?? 0) + 1
    }
    checkBadges()
  }

  function completeExercise(id: string, firstTry: boolean) {
    if (s.exercisesDone.includes(id)) return false
    s.exercisesDone.push(id)
    addXp(XP.exercise + (firstTry ? XP.firstTry : 0), firstTry ? 'Exercice réussi du premier coup' : 'Exercice réussi')
    log('Exercice réussi')
    return true
  }

  function completeChoice(id: string, correct: boolean) {
    if (s.choicesDone.includes(id)) return
    s.choicesDone.push(id)
    if (correct) addXp(XP.choice)
  }

  function setBlockPos(lessonId: string, pos: number) {
    s.lastLesson = lessonId
    if ((s.blockPos[lessonId] ?? 0) < pos) s.blockPos[lessonId] = pos
  }

  function completeLesson(lessonId: string, title: string, chapterId: string, chapterLessonIds: string[], chapterTitle: string) {
    if (!s.lessonsDone.includes(lessonId)) {
      s.lessonsDone.push(lessonId)
      sound('complete')
      log(`Leçon terminée : ${title}`)
      addXp(XP.lesson, 'Leçon terminée')
    }
    if (!s.chaptersDone.includes(chapterId) && chapterLessonIds.every((id) => s.lessonsDone.includes(id))) {
      s.chaptersDone.push(chapterId)
      log(`Chapitre terminé : ${chapterTitle}`)
      checkBadges()
    }
  }

  function weakCommands(limit = 4) {
    return Object.entries(s.errorsByCmd)
      .map(([name, errors]) => ({ name, errors, ok: s.okByCmd[name] ?? 0 }))
      .filter((x) => x.errors >= 2 && x.errors > x.ok / 3)
      .sort((a, b) => b.errors - a.errors)
      .slice(0, limit)
  }

  function reset() {
    Object.assign(s, emptyState())
  }

  function exportJson(): string {
    return JSON.stringify({ app: 'racine', version: 1, exportedAt: new Date().toISOString(), progress: s }, null, 2)
  }

  function importJson(text: string): string | null {
    let data: unknown
    try {
      data = JSON.parse(text)
    } catch {
      return "Ce fichier n'est pas un JSON valide."
    }
    const p = (data as { progress?: unknown })?.progress
    if (!validateImport(p)) return "Ce fichier ne ressemble pas à une sauvegarde de Racine."
    Object.assign(s, { ...emptyState(), ...p })
    return null
  }

  return {
    s,
    level,
    addXp,
    recordCommand,
    completeExercise,
    completeChoice,
    completeLesson,
    setBlockPos,
    weakCommands,
    checkBadges,
    touchDay,
    reset,
    exportJson,
    importJson,
  }
})
