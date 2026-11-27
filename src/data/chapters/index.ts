import type { Chapter, Lesson } from '@/types/content'
import { ch0 } from './ch0'
import { ch1 } from './ch1'
import { ch2 } from './ch2'
import { ch3 } from './ch3'
import { ch4 } from './ch4'
import { ch5 } from './ch5'
import { ch6 } from './ch6'
import { ch7 } from './ch7'
import { practiceChapters } from '../practice'

const upcoming = (num: number, title: string, subtitle: string, icon: string, stage: number): Chapter => ({
  id: `ch${num}`,
  num,
  title,
  subtitle,
  icon,
  stage,
  lessons: [],
})

export const chapters: Chapter[] = [
  ch0,
  ch1,
  ch2,
  ch3,
  ch4,
  ch5,
  ch6,
  ch7,
  upcoming(8, 'Premiers scripts et variables', 'Écrire et lancer un script', 'FileCode', 3),
  upcoming(9, 'Tests et décisions', 'test, if, case', 'GitBranch', 3),
  upcoming(10, 'Boucles et compteurs', 'for, while, until', 'Repeat', 3),
  upcoming(11, 'Les fonctions', 'Réutiliser une étape', 'Braces', 3),
  upcoming(12, 'Projet guidé : le rapport de logs', 'Le script complet du CM3', 'Rocket', 3),
]

export function findLesson(id: string): { chapter: Chapter; lesson: Lesson; index: number } | null {
  for (const chapter of [...chapters, ...practiceChapters]) {
    const index = chapter.lessons.findIndex((l) => l.id === id)
    if (index >= 0) return { chapter, lesson: chapter.lessons[index], index }
  }
  return null
}

export function nextLesson(id: string): Lesson | null {
  const practice = practiceChapters.find((c) => c.lessons.some((l) => l.id === id))
  const all = practice ? practice.lessons : chapters.flatMap((c) => c.lessons)
  const i = all.findIndex((l) => l.id === id)
  return i >= 0 && i < all.length - 1 ? all[i + 1] : null
}

export const allLessons = () => chapters.flatMap((c) => c.lessons)
