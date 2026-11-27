<script setup lang="ts">
import { ref } from 'vue'
import { CheckCircle2, CircleHelp, XCircle } from 'lucide-vue-next'
import Md from '@/components/common/Md.vue'
import { useProgress } from '@/stores/progress'
import { useSound } from '@/composables/useSound'

const props = defineProps<{ id: string; question: string; options: string[]; answer: number; explain: string }>()
const emit = defineEmits<{ done: [] }>()
const progress = useProgress()
const sound = useSound()
const picked = ref<number | null>(null)

function pick(i: number) {
  if (picked.value !== null) return
  picked.value = i
  const ok = i === props.answer
  sound(ok ? 'success' : 'error')
  progress.completeChoice(props.id, ok)
  emit('done')
}
</script>

<template>
  <div class="card p-5 md:p-6">
    <p class="flex items-center gap-2 text-xs uppercase tracking-wider text-violet font-semibold mb-2">
      <CircleHelp class="w-4 h-4" aria-hidden="true" /> Petite question
    </p>
    <Md :text="question" class="mb-4 font-medium" />
    <div class="grid gap-2">
      <button
        v-for="(o, i) in options"
        :key="i"
        type="button"
        class="text-left rounded-xl border px-4 py-3 transition-all flex items-center gap-3"
        :class="
          picked === null
            ? 'border-line bg-surface-2 hover:border-violet hover:-translate-y-0.5'
            : i === answer
              ? 'border-mint bg-mint-soft'
              : i === picked
                ? 'border-danger bg-danger-soft'
                : 'border-line opacity-60'
        "
        :disabled="picked !== null"
        @click="pick(i)"
      >
        <span class="w-6 h-6 rounded-full border border-line grid place-items-center text-xs shrink-0">{{ String.fromCharCode(65 + i) }}</span>
        <Md :text="o" inline />
        <CheckCircle2 v-if="picked !== null && i === answer" class="w-5 h-5 text-mint ml-auto shrink-0" aria-label="bonne réponse" />
        <XCircle v-else-if="picked === i" class="w-5 h-5 text-danger ml-auto shrink-0" aria-label="mauvaise réponse" />
      </button>
    </div>
    <Transition name="pop">
      <div v-if="picked !== null" class="mt-4 text-sm rounded-xl px-4 py-3" :class="picked === answer ? 'bg-mint-soft' : 'bg-surface-2'">
        <p class="font-semibold mb-1" :class="picked === answer ? 'text-mint' : 'text-ink'">
          {{ picked === answer ? 'Exactement !' : 'Pas tout à fait.' }}
        </p>
        <Md :text="explain" />
      </div>
    </Transition>
  </div>
</template>
