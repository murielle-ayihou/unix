<script setup lang="ts">
import { Lock } from 'lucide-vue-next'
import LevelCard from '@/components/common/LevelCard.vue'
import Icon from '@/components/common/Icon.vue'
import { BADGES, LEVELS } from '@/data/gamification'
import { useProgress } from '@/stores/progress'

const progress = useProgress()
const got = (id: string) => progress.s.badges.find((b) => b.id === id)
const date = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
</script>

<template>
  <div>
    <h1 class="text-2xl md:text-3xl font-semibold tracking-tight">Niveaux et badges</h1>
    <p class="text-muted mt-1">Chaque badge se débloque en faisant vraiment la chose.</p>

    <div class="grid md:grid-cols-[18rem_1fr] gap-6 mt-6">
      <div class="space-y-4">
        <LevelCard />
        <div class="card p-4">
          <p class="font-semibold mb-3">Les niveaux</p>
          <ol class="space-y-2">
            <li v-for="(l, i) in LEVELS" :key="l.name" class="flex items-center gap-3 text-sm" :class="progress.level.index >= i ? '' : 'opacity-50'">
              <span class="w-6 h-6 rounded-full grid place-items-center text-xs" :class="progress.level.index >= i ? 'bg-violet text-white' : 'bg-surface-2'">{{ i + 1 }}</span>
              <span class="flex-1">{{ l.name }}</span>
              <span class="text-muted tabular-nums">{{ l.min }} XP</span>
            </li>
          </ol>
        </div>
      </div>
      <div class="grid sm:grid-cols-2 gap-3 content-start">
        <div
          v-for="b in BADGES"
          :key="b.id"
          class="card p-4 flex items-center gap-3 transition-all"
          :class="got(b.id) ? 'border-amber/50' : 'opacity-60'"
        >
          <div class="w-12 h-12 rounded-2xl grid place-items-center shrink-0" :class="got(b.id) ? 'bg-amber-soft text-amber' : 'bg-surface-2 text-muted'">
            <Icon v-if="got(b.id)" :name="b.icon" class="w-6 h-6" />
            <Lock v-else class="w-5 h-5" aria-hidden="true" />
          </div>
          <div class="min-w-0">
            <p class="font-semibold">{{ b.name }}</p>
            <p class="text-xs text-muted">{{ b.desc }}</p>
            <p v-if="got(b.id)" class="text-[11px] text-amber mt-0.5">Obtenu le {{ date(got(b.id)!.at) }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
