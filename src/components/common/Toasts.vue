<script setup lang="ts">
import { Award, Crown, Zap } from 'lucide-vue-next'
import { useToasts } from '@/stores/toasts'
const toasts = useToasts()
</script>

<template>
  <div class="fixed z-50 top-4 right-4 left-4 md:left-auto md:w-80 flex flex-col gap-2 pointer-events-none" aria-live="polite">
    <TransitionGroup name="pop">
      <div
        v-for="t in toasts.items"
        :key="t.id"
        class="pointer-events-auto rounded-2xl border px-4 py-3 shadow-2xl flex items-center gap-3 backdrop-blur bg-surface/95"
        :class="t.kind === 'level' ? 'border-violet' : t.kind === 'badge' ? 'border-amber' : 'border-line'"
      >
        <div
          class="w-9 h-9 rounded-xl grid place-items-center shrink-0"
          :class="t.kind === 'level' ? 'bg-violet-soft text-violet' : t.kind === 'badge' ? 'bg-amber-soft text-amber' : 'bg-mint-soft text-mint'"
        >
          <Crown v-if="t.kind === 'level'" class="w-5 h-5" aria-hidden="true" />
          <Award v-else-if="t.kind === 'badge'" class="w-5 h-5" aria-hidden="true" />
          <Zap v-else class="w-5 h-5" aria-hidden="true" />
        </div>
        <div class="min-w-0">
          <p class="font-semibold text-sm">{{ t.title }}</p>
          <p v-if="t.text" class="text-xs text-muted">{{ t.text }}</p>
        </div>
      </div>
    </TransitionGroup>
  </div>
</template>
