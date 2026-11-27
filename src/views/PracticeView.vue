<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { CheckCircle2, Circle, CircleDot, Clock, Lock } from 'lucide-vue-next'
import { tdChapter, tpChapter, UPCOMING_PRACTICE } from '@/data/practice'
import { useProgress } from '@/stores/progress'

const props = defineProps<{ kind: 'td' | 'tp' }>()
const progress = useProgress()
const s = progress.s

const chapter = computed(() => (props.kind === 'td' ? tdChapter : tpChapter))
const upcoming = computed(() => UPCOMING_PRACTICE[props.kind])
const status = (id: string) => (s.lessonsDone.includes(id) ? 'done' : (s.blockPos[id] ?? 0) > 0 ? 'started' : 'todo')
const exercisesOf = (id: string) => {
  const l = chapter.value.lessons.find((x) => x.id === id)!
  const ex = l.blocks.flatMap((b) => (b.type === 'exercise' ? [b.exercise.id] : []))
  return { total: ex.length, done: ex.filter((e) => s.exercisesDone.includes(e)).length }
}
</script>

<template>
  <div>
    <h1 class="text-2xl md:text-3xl font-semibold tracking-tight">{{ kind === 'td' ? 'TD guidés' : 'TP guidés' }}</h1>
    <p class="text-muted mt-1">{{ chapter.title }}. Pour chaque exercice : l’énoncé, la méthode, puis tu pratiques dans le terminal, avec trois indices si tu bloques.</p>

    <ul class="mt-6 space-y-3">
      <li v-for="l in chapter.lessons" :key="l.id">
        <RouterLink :to="`/lecon/${l.id}`" class="card p-5 flex items-center gap-4 hover:border-mint transition-colors group">
          <CheckCircle2 v-if="status(l.id) === 'done'" class="w-6 h-6 text-mint shrink-0" aria-label="terminé" />
          <CircleDot v-else-if="status(l.id) === 'started'" class="w-6 h-6 text-violet shrink-0" aria-label="commencé" />
          <Circle v-else class="w-6 h-6 text-muted shrink-0" aria-label="à faire" />
          <div class="flex-1 min-w-0">
            <p class="font-semibold group-hover:text-mint transition-colors">{{ l.title }}</p>
            <p class="text-sm text-muted">{{ l.source }} · {{ exercisesOf(l.id).done }}/{{ exercisesOf(l.id).total }} exercices réussis</p>
          </div>
          <span class="text-xs text-muted flex items-center gap-1 shrink-0"><Clock class="w-3.5 h-3.5" aria-hidden="true" />{{ l.minutes }} min</span>
        </RouterLink>
      </li>
      <li v-for="u in upcoming" :key="u.title" class="card p-5 flex items-center gap-4 opacity-55">
        <Lock class="w-6 h-6 text-muted shrink-0" aria-hidden="true" />
        <div class="flex-1">
          <p class="font-semibold">{{ u.title }}</p>
          <p class="text-sm text-muted">Arrive avec les scripts, à l’étape {{ u.stage }}</p>
        </div>
      </li>
    </ul>
  </div>
</template>
