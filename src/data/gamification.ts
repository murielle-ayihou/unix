// Niveaux, XP et badges

export const XP = {
  lesson: 20,
  block: 2,
  exercise: 10,
  choice: 5,
  firstTry: 5,
}

export const LEVELS = [
  { name: 'Novice', min: 0 },
  { name: 'Utilisatrice', min: 200 },
  { name: 'Bidouilleuse', min: 600 },
  { name: 'Administratrice', min: 1200 },
  { name: 'Gourou Unix', min: 2000 },
]

export function levelFor(xp: number) {
  let idx = 0
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].min) idx = i
  const current = LEVELS[idx]
  const next = LEVELS[idx + 1]
  const progress = next ? (xp - current.min) / (next.min - current.min) : 1
  return { index: idx, name: current.name, next, progress, toNext: next ? next.min - xp : 0 }
}

export type BadgeStats = {
  commands: number
  commandNames: Set<string>
  okStreak: number
  bestStreak: number
  lessons: number
  chapters: string[]
  exercises: number
  streakDays: number
  createdDir: boolean
  chmodOk: boolean
  wentUp: boolean
}

export type Badge = { id: string; name: string; desc: string; icon: string; test: (s: BadgeStats) => boolean }

export const BADGES: Badge[] = [
  { id: 'first-command', name: 'Premier pas', desc: 'Taper ta première commande.', icon: 'Footprints', test: (s) => s.commands >= 1 },
  { id: 'first-lesson', name: 'Curieuse', desc: 'Terminer ta première leçon.', icon: 'BookOpen', test: (s) => s.lessons >= 1 },
  { id: 'navigator', name: 'Navigatrice', desc: 'Remonter dans un dossier parent avec cd ..', icon: 'Compass', test: (s) => s.wentUp },
  { id: 'builder', name: 'Bâtisseuse', desc: 'Créer ton premier dossier.', icon: 'FolderPlus', test: (s) => s.createdDir },
  { id: 'guardian', name: 'Gardienne', desc: 'Changer des droits avec chmod.', icon: 'ShieldCheck', test: (s) => s.chmodOk },
  { id: 'no-mistake', name: 'Sans faute', desc: '10 commandes de suite sans erreur.', icon: 'Sparkles', test: (s) => s.bestStreak >= 10 },
  { id: 'explorer', name: 'Exploratrice', desc: 'Utiliser 15 commandes différentes.', icon: 'Map', test: (s) => s.commandNames.size >= 15 },
  { id: 'chapter', name: 'Chapitre bouclé', desc: 'Terminer un chapitre entier.', icon: 'Trophy', test: (s) => s.chapters.length >= 1 },
  { id: 'trainer', name: 'Entraînée', desc: 'Réussir 10 exercices.', icon: 'Dumbbell', test: (s) => s.exercises >= 10 },
  { id: 'regular', name: 'Régulière', desc: 'Étudier 5 jours de suite.', icon: 'Flame', test: (s) => s.streakDays >= 5 },
]
