<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, Award, BookOpen, BookText, ClipboardList, FlaskConical, Flame, History, Settings, SquareTerminal, Target, TriangleAlert } from 'lucide-vue-next'
import LevelCard from '@/components/common/LevelCard.vue'
import Icon from '@/components/common/Icon.vue'
import { useProgress } from '@/stores/progress'
import { allLessons, chapters, findLesson } from '@/data/chapters'
import { BADGES } from '@/data/gamification'

const progress = useProgress()
const s = progress.s

const lessons = allLessons()
const done = computed(() => s.lessonsDone.filter((id) => lessons.some((l) => l.id === id)).length)

const resume = computed(() => {
  if (s.lastLesson && !s.lessonsDone.includes(s.lastLesson)) {
    const f = findLesson(s.lastLesson)
    if (f) return { ...f, started: true }
  }
  const next = lessons.find((l) => !s.lessonsDone.includes(l.id))
  if (!next) return null
  const f = findLesson(next.id)!
  return { ...f, started: (s.blockPos[next.id] ?? 0) > 0 }
})

const chapterStats = computed(() =>
  chapters.map((c) => {
    const total = c.lessons.length
    const d = c.lessons.filter((l) => s.lessonsDone.includes(l.id)).length
    return { c, total, done: d, pct: total ? d / total : 0 }
  }),
)

const recentBadges = computed(() =>
  [...s.badges]
    .sort((a, b) => b.at - a.at)
    .slice(0, 4)
    .map((b) => BADGES.find((x) => x.id === b.id)!)
    .filter(Boolean),
)

const weak = computed(() => progress.weakCommands())

const quick = [
  { to: '/td', label: 'TD guidés', icon: ClipboardList },
  { to: '/tp', label: 'TP guidés', icon: FlaskConical },
  { to: '/memo', label: 'Mémo', icon: BookText },
  { to: '/badges', label: 'Badges', icon: Award },
  { to: '/reglages', label: 'Réglages', icon: Settings },
]

const hello = computed(() => {
  const h = new Date().getHours()
  return h < 5 ? 'Bonsoir' : h < 18 ? 'Bonjour' : 'Bonsoir'
})

function ago(t: number) {
  const m = Math.round((Date.now() - t) / 60000)
  if (m < 1) return 'à l’instant'
  if (m < 60) return `il y a ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `il y a ${h} h`
  return `il y a ${Math.round(h / 24)} j`
}
</script>

<template>
  <div class="space-y-6">
    <section>
      <p class="text-muted text-sm">{{ hello }} !</p>
      <h1 class="text-2xl md:text-3xl font-semibold tracking-tight mt-1">
        {{ s.commands === 0 ? 'Prête à taper ta première commande ?' : 'Content de te revoir.' }}
      </h1>
    </section>

    <section v-if="resume" class="card p-5 md:p-6 relative overflow-hidden">
      <div class="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-mint/10 blur-2xl" aria-hidden="true" />
      <p class="text-xs uppercase tracking-wider text-mint font-semibold">
        {{ resume.started ? 'Reprendre là où tu t’es arrêtée' : 'Prochaine leçon' }}
      </p>
      <h2 class="text-xl font-semibold mt-2">{{ resume.lesson.title }}</h2>
      <p class="text-sm text-muted mt-1">
        Chapitre {{ resume.chapter.num }} · {{ resume.chapter.title }} · {{ resume.lesson.minutes }} min
      </p>
      <RouterLink :to="`/lecon/${resume.lesson.id}`" class="btn btn-primary mt-5">
        {{ resume.started ? 'Reprendre' : 'Commencer' }}
        <ArrowRight class="w-4 h-4" aria-hidden="true" />
      </RouterLink>
    </section>
    <section v-else class="card p-6">
      <h2 class="text-xl font-semibold">Toutes les leçons disponibles sont terminées. Bravo !</h2>
      <p class="text-muted mt-1">Entraîne-toi dans le terminal libre en attendant les prochains chapitres.</p>
    </section>

    <nav class="flex gap-2 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0 pb-1" aria-label="Accès rapide">
      <RouterLink v-for="q in quick" :key="q.to" :to="q.to" class="shrink-0 flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 text-sm hover:border-mint transition-colors">
        <component :is="q.icon" class="w-4 h-4 text-mint" aria-hidden="true" />{{ q.label }}
      </RouterLink>
    </nav>

    <section class="grid grid-cols-2 md:grid-cols-4 gap-3">
      <div class="card p-4">
        <BookOpen class="w-5 h-5 text-mint" aria-hidden="true" />
        <p class="text-2xl font-semibold mt-2 tabular-nums">{{ done }}<span class="text-muted text-base">/{{ lessons.length }}</span></p>
        <p class="text-xs text-muted">leçons terminées</p>
      </div>
      <div class="card p-4">
        <Target class="w-5 h-5 text-violet" aria-hidden="true" />
        <p class="text-2xl font-semibold mt-2 tabular-nums">{{ s.exercisesDone.length }}</p>
        <p class="text-xs text-muted">exercices réussis</p>
      </div>
      <div class="card p-4">
        <SquareTerminal class="w-5 h-5 text-sky" aria-hidden="true" />
        <p class="text-2xl font-semibold mt-2 tabular-nums">{{ s.commands }}</p>
        <p class="text-xs text-muted">commandes tapées</p>
      </div>
      <div class="card p-4">
        <Flame class="w-5 h-5 text-amber" aria-hidden="true" />
        <p class="text-2xl font-semibold mt-2 tabular-nums">{{ s.streak.days }}</p>
        <p class="text-xs text-muted">{{ s.streak.days > 1 ? 'jours de suite' : 'jour de suite' }}</p>
      </div>
    </section>

    <div class="grid md:grid-cols-[1fr_18rem] gap-6">
      <section class="card p-5">
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-semibold">Ta progression</h2>
          <RouterLink to="/parcours" class="text-sm text-mint hover:underline">Voir le parcours</RouterLink>
        </div>
        <ul class="space-y-3">
          <li v-for="cs in chapterStats" :key="cs.c.id" class="flex items-center gap-3" :class="cs.total === 0 ? 'opacity-45' : ''">
            <div class="w-8 h-8 rounded-lg bg-surface-2 grid place-items-center shrink-0 text-muted">
              <Icon :name="cs.c.icon" class="w-4 h-4" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex justify-between text-sm">
                <span class="truncate">{{ cs.c.num }}. {{ cs.c.title }}</span>
                <span class="text-muted text-xs shrink-0 ml-2">{{ cs.total ? `${cs.done}/${cs.total}` : `étape ${cs.c.stage}` }}</span>
              </div>
              <div class="h-1.5 rounded-full bg-surface-2 mt-1.5 overflow-hidden">
                <div class="h-full bg-mint rounded-full transition-all duration-700" :style="{ width: cs.pct * 100 + '%' }" />
              </div>
            </div>
          </li>
        </ul>
      </section>

      <div class="space-y-6">
        <LevelCard />

        <section class="card p-5">
          <h2 class="font-semibold flex items-center gap-2 mb-3">
            <TriangleAlert class="w-4 h-4 text-amber" aria-hidden="true" /> À revoir
          </h2>
          <p v-if="!weak.length" class="text-sm text-muted">Rien pour l’instant. Les commandes où tu te trompes souvent apparaîtront ici.</p>
          <ul v-else class="space-y-2">
            <li v-for="w in weak" :key="w.name">
              <RouterLink :to="`/memo#${w.name}`" class="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2 hover:border-amber border border-transparent">
                <span class="font-mono text-sm">{{ w.name }}</span>
                <span class="text-xs text-muted">{{ w.errors }} erreurs</span>
              </RouterLink>
            </li>
          </ul>
        </section>

        <section class="card p-5">
          <div class="flex items-center justify-between mb-3">
            <h2 class="font-semibold">Badges</h2>
            <RouterLink to="/badges" class="text-sm text-mint hover:underline">Tous</RouterLink>
          </div>
          <p v-if="!recentBadges.length" class="text-sm text-muted">Ton premier badge t’attend : tape une commande !</p>
          <div v-else class="flex flex-wrap gap-2">
            <div v-for="b in recentBadges" :key="b.id" class="flex items-center gap-2 rounded-xl bg-amber-soft px-3 py-2 text-sm" :title="b.desc">
              <Icon :name="b.icon" class="w-4 h-4 text-amber" />
              {{ b.name }}
            </div>
          </div>
        </section>
      </div>
    </div>

    <section v-if="s.activity.length" class="card p-5">
      <h2 class="font-semibold flex items-center gap-2 mb-3"><History class="w-4 h-4 text-muted" aria-hidden="true" /> Dernières activités</h2>
      <ul class="divide-y divide-line">
        <li v-for="(a, i) in s.activity.slice(0, 6)" :key="i" class="py-2 flex justify-between text-sm gap-3">
          <span>{{ a.text }}</span>
          <span class="text-muted shrink-0">{{ ago(a.at) }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>
