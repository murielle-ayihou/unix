<script setup lang="ts">
import { Crown } from 'lucide-vue-next'
import { useProgress } from '@/stores/progress'

defineProps<{ compact?: boolean }>()
const progress = useProgress()
</script>

<template>
  <div class="rounded-2xl bg-surface-2 border border-line p-3.5">
    <div class="flex items-center gap-2.5">
      <div class="w-9 h-9 rounded-xl bg-violet-soft text-violet grid place-items-center shrink-0">
        <Crown class="w-5 h-5" aria-hidden="true" />
      </div>
      <div class="min-w-0 flex-1">
        <p class="text-xs text-muted">Niveau {{ progress.level.index + 1 }}</p>
        <p class="font-semibold truncate">{{ progress.level.name }}</p>
      </div>
      <p class="text-sm font-semibold text-mint tabular-nums">{{ progress.s.xp }} XP</p>
    </div>
    <div class="mt-3 h-2 rounded-full bg-bg overflow-hidden" role="progressbar" :aria-valuenow="Math.round(progress.level.progress * 100)" aria-valuemin="0" aria-valuemax="100" aria-label="Progression vers le niveau suivant">
      <div class="h-full rounded-full bg-gradient-to-r from-mint to-violet transition-all duration-700" :style="{ width: progress.level.progress * 100 + '%' }" />
    </div>
    <p v-if="!compact && progress.level.next" class="text-[11px] text-muted mt-1.5">
      Encore {{ progress.level.toNext }} XP pour devenir {{ progress.level.next.name }}
    </p>
  </div>
</template>
