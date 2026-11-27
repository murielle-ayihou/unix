<script setup lang="ts">
import { ref } from 'vue'
import { AlertTriangle, BookMarked, CheckCircle2, Lightbulb, Play, Sparkles, X } from 'lucide-vue-next'
import Md from '@/components/common/Md.vue'
import CommandParts from '@/components/terminal/CommandParts.vue'
import TerminalPane from '@/components/terminal/TerminalPane.vue'
import ExerciseBlock from './ExerciseBlock.vue'
import ChoiceBlock from './ChoiceBlock.vue'
import { useProgress } from '@/stores/progress'
import type { Block } from '@/types/content'
import type { RunRecord } from '@/sim'

defineProps<{ block: Block }>()
const emit = defineEmits<{ done: [] }>()
const progress = useProgress()

const trying = ref(false)
const term = ref<InstanceType<typeof TerminalPane> | null>(null)

function tryIt(cmd: string) {
  trying.value = true
  setTimeout(() => term.value?.typeCommand(cmd), 50)
}
function onRan(rec: RunRecord) {
  progress.recordCommand(rec)
}
</script>

<template>
  <div>
    <div v-if="block.type === 'text'" class="text-[15.5px]">
      <h3 v-if="block.title" class="text-lg font-semibold mb-2">{{ block.title }}</h3>
      <Md :text="block.body" class="text-ink/90" />
    </div>

    <div v-else-if="block.type === 'analogy'" class="rounded-2xl bg-violet-soft border border-violet/25 p-5 flex gap-3">
      <Sparkles class="w-5 h-5 text-violet shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <p class="text-xs uppercase tracking-wider text-violet font-semibold mb-1.5">Une image pour comprendre</p>
        <Md :text="block.body" />
      </div>
    </div>

    <div v-else-if="block.type === 'command'" class="card p-5">
      <div class="rounded-xl bg-surface-2 border border-line px-4 py-3 flex items-start gap-3">
        <span class="font-mono text-muted select-none pt-[3px]">$</span>
        <CommandParts :cmd="block.cmd" :tips="block.tips" class="flex-1" />
        <button type="button" class="btn btn-ghost text-xs px-3 py-1.5 shrink-0" @click="tryIt(block.cmd)">
          <Play class="w-3.5 h-3.5" aria-hidden="true" /> Essayer
        </button>
      </div>
      <pre v-if="block.output" class="mt-2 rounded-xl bg-term text-[#dfe6f3] font-mono text-[13px] px-4 py-3 overflow-x-auto whitespace-pre">{{ block.output }}</pre>
      <Md :text="block.explain" class="mt-3 text-[15px]" />
      <Transition name="pop">
        <div v-if="trying" class="mt-4">
          <div class="flex justify-between items-center mb-2">
            <p class="text-sm text-muted">Appuie sur Entrée pour lancer la commande. Tu peux la modifier.</p>
            <button type="button" class="p-1.5 rounded-lg hover:bg-surface-2" aria-label="Fermer le terminal" @click="trying = false">
              <X class="w-4 h-4" />
            </button>
          </div>
          <TerminalPane ref="term" height="h-56" @ran="onRan" />
        </div>
      </Transition>
    </div>

    <div v-else-if="block.type === 'table'" class="card overflow-hidden">
      <p v-if="block.title" class="px-5 pt-4 font-semibold">{{ block.title }}</p>
      <div class="overflow-x-auto">
        <table class="w-full text-sm mt-2">
          <thead>
            <tr class="text-left text-muted border-b border-line">
              <th v-for="h in block.headers" :key="h" class="px-5 py-2.5 font-medium">{{ h }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in block.rows" :key="i" class="border-b border-line last:border-0">
              <td v-for="(c, j) in r" :key="j" class="px-5 py-2.5 align-top"><Md :text="c" inline /></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-else-if="block.type === 'tree'" class="card p-5">
      <p v-if="block.title" class="font-semibold mb-2">{{ block.title }}</p>
      <pre class="rounded-xl bg-term text-[#dfe6f3] font-mono text-[13.5px] px-4 py-3 overflow-x-auto leading-relaxed">{{ block.lines }}</pre>
      <Md v-if="block.caption" :text="block.caption" class="mt-3 text-[15px]" />
    </div>

    <div v-else-if="block.type === 'pitfall'" class="rounded-2xl bg-danger-soft border border-danger/25 p-5 flex gap-3">
      <AlertTriangle class="w-5 h-5 text-danger shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <p class="text-xs uppercase tracking-wider text-danger font-semibold mb-1.5">Piège fréquent</p>
        <Md :text="block.body" />
      </div>
    </div>

    <div v-else-if="block.type === 'tip'" class="rounded-2xl bg-amber-soft border border-amber/25 p-5 flex gap-3">
      <Lightbulb class="w-5 h-5 text-amber shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <p class="text-xs uppercase tracking-wider text-amber font-semibold mb-1.5">Astuce</p>
        <Md :text="block.body" />
      </div>
    </div>

    <ExerciseBlock v-else-if="block.type === 'exercise'" :exercise="block.exercise" @done="emit('done')" />

    <ChoiceBlock
      v-else-if="block.type === 'choice'"
      :id="block.id"
      :question="block.question"
      :options="block.options"
      :answer="block.answer"
      :explain="block.explain"
      @done="emit('done')"
    />

    <div v-else-if="block.type === 'summary'" class="card p-5 border-mint/30">
      <p class="flex items-center gap-2 text-xs uppercase tracking-wider text-mint font-semibold mb-3">
        <BookMarked class="w-4 h-4" aria-hidden="true" /> À retenir
      </p>
      <ul class="space-y-2">
        <li v-for="(p, i) in block.points" :key="i" class="flex gap-2.5">
          <CheckCircle2 class="w-5 h-5 text-mint shrink-0" aria-hidden="true" />
          <Md :text="p" inline />
        </li>
      </ul>
    </div>
  </div>
</template>
