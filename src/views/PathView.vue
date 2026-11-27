<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { CheckCircle2, Circle, CircleDot, Clock } from 'lucide-vue-next'
import Icon from '@/components/common/Icon.vue'
import { chapters } from '@/data/chapters'
import { useProgress } from '@/stores/progress'

const progress = useProgress()
const s = progress.s

const status = (id: string) => (s.lessonsDone.includes(id) ? 'done' : (s.blockPos[id] ?? 0) > 0 ? 'started' : 'todo')
const chapterDone = (ids: string[]) => ids.filter((id) => s.lessonsDone.includes(id)).length
</script>

<template>
  <div>
    <h1 class="text-2xl md:text-3xl font-semibold tracking-tight">Ton parcours</h1>
    <p class="text-muted mt-1">Les chapitres suivent l’ordre de tes cours. Avance à ton rythme.</p>

    <ol class="mt-8 relative">
      <div class="absolute left-[23px] top-4 bottom-4 w-px bg-line" aria-hidden="true" />
      <li v-for="c in chapters" :key="c.id" class="relative pl-16 pb-8 last:pb-0">
        <div
          class="absolute left-0 top-0 w-12 h-12 rounded-2xl grid place-items-center border"
          :class="
            c.lessons.length === 0
              ? 'bg-surface border-line text-muted'
              : chapterDone(c.lessons.map((l) => l.id)) === c.lessons.length
                ? 'bg-mint text-[#06261b] border-mint'
                : 'bg-surface border-mint/40 text-mint'
          "
        >
          <Icon :name="c.icon" class="w-5 h-5" />
        </div>
        <div class="card p-5" :class="c.lessons.length === 0 ? 'opacity-55' : ''">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-xs text-muted">Chapitre {{ c.num }}</p>
              <h2 class="text-lg font-semibold">{{ c.title }}</h2>
              <p class="text-sm text-muted">{{ c.subtitle }}</p>
            </div>
            <span v-if="c.lessons.length" class="text-xs text-muted shrink-0 mt-1 tabular-nums">
              {{ chapterDone(c.lessons.map((l) => l.id)) }}/{{ c.lessons.length }}
            </span>
            <span v-else class="text-[11px] px-2 py-1 rounded-lg bg-surface-2 border border-line text-muted shrink-0">Étape {{ c.stage }}</span>
          </div>
          <ul v-if="c.lessons.length" class="mt-4 space-y-1.5">
            <li v-for="l in c.lessons" :key="l.id">
              <RouterLink
                :to="`/lecon/${l.id}`"
                class="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-surface-2 group"
              >
                <CheckCircle2 v-if="status(l.id) === 'done'" class="w-5 h-5 text-mint shrink-0" aria-label="terminée" />
                <CircleDot v-else-if="status(l.id) === 'started'" class="w-5 h-5 text-violet shrink-0" aria-label="commencée" />
                <Circle v-else class="w-5 h-5 text-muted shrink-0" aria-label="à faire" />
                <span class="flex-1 text-[15px] group-hover:text-mint transition-colors">
                  {{ l.title }}
                  <span v-if="l.advanced" class="ml-1 text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-violet-soft text-violet align-middle">pour aller plus loin</span>
                </span>
                <span class="text-xs text-muted flex items-center gap-1 shrink-0"><Clock class="w-3.5 h-3.5" aria-hidden="true" />{{ l.minutes }} min</span>
              </RouterLink>
            </li>
          </ul>
          <p v-else class="mt-3 text-sm text-muted">Ce chapitre arrive avec l’étape {{ c.stage }} de l’application.</p>
        </div>
      </li>
    </ol>
  </div>
</template>
