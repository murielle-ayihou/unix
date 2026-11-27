<script setup lang="ts">
import { computed, ref } from 'vue'
import { CheckCircle2, FolderTree, HelpCircle, RotateCcw, Target } from 'lucide-vue-next'
import TerminalPane from '@/components/terminal/TerminalPane.vue'
import FileTree from '@/components/terminal/FileTree.vue'
import CommandParts from '@/components/terminal/CommandParts.vue'
import Md from '@/components/common/Md.vue'
import { createWorld, type RunRecord, type Shell } from '@/sim'
import { allPass } from '@/composables/checks'
import { useProgress } from '@/stores/progress'
import { useSound } from '@/composables/useSound'
import type { Exercise } from '@/types/content'

const props = defineProps<{ exercise: Exercise }>()
const emit = defineEmits<{ done: [] }>()

const progress = useProgress()
const sound = useSound()
const already = computed(() => progress.s.exercisesDone.includes(props.exercise.id))
const solved = ref(false)
const revealed = ref(false)
const hintLevel = ref(0)
const attempts = ref(0)
const showTree = ref(false)
const term = ref<InstanceType<typeof TerminalPane> | null>(null)
const key = ref(0)
const treeVersion = ref(0)

const world = () => {
  const w = createWorld()
  return { ...w, cwd: props.exercise.cwd?.replace(/^~/, w.home) ?? w.home }
}

function onRan(rec: RunRecord, sh: Shell) {
  progress.recordCommand(rec)
  attempts.value++
  treeVersion.value++
  if (solved.value) return
  if (allPass(props.exercise.checks, sh, rec)) {
    solved.value = true
    sound('success')
    progress.completeExercise(props.exercise.id, attempts.value === 1 && hintLevel.value === 0)
    emit('done')
  }
}

function nextHint() {
  hintLevel.value = Math.min(3, hintLevel.value + 1)
  if (hintLevel.value === 3) {
    revealed.value = true
    emit('done')
  }
}

function restart() {
  solved.value = false
  attempts.value = 0
  key.value++
}

const termShell = computed(() => term.value?.shell as Shell | undefined)
</script>

<template>
  <div class="card p-5 md:p-6 border-mint/30">
    <div class="flex items-start gap-3 mb-4">
      <div class="w-9 h-9 rounded-xl bg-mint-soft text-mint grid place-items-center shrink-0">
        <Target class="w-5 h-5" aria-hidden="true" />
      </div>
      <div class="flex-1">
        <p class="text-xs uppercase tracking-wider text-mint font-semibold mb-1">À toi de jouer</p>
        <Md :text="exercise.prompt" />
      </div>
      <span v-if="already && !solved" class="text-xs px-2 py-1 rounded-full bg-mint-soft text-mint shrink-0">Déjà réussi</span>
    </div>

    <div class="grid gap-3" :class="showTree ? 'md:grid-cols-[1fr_15rem]' : ''">
      <TerminalPane :key="key" ref="term" :world="world" :setup="exercise.setup" height="h-64" @ran="onRan" />
      <div v-if="showTree && termShell" class="card p-3 max-h-64 overflow-auto">
        <FileTree :shell="termShell" :version="treeVersion" />
      </div>
    </div>

    <div class="flex flex-wrap gap-2 mt-3">
      <button type="button" class="btn btn-ghost text-sm py-2" :disabled="hintLevel >= 3" @click="nextHint">
        <HelpCircle class="w-4 h-4" aria-hidden="true" />
        {{ hintLevel === 0 ? 'Un indice' : hintLevel < 3 ? 'Indice suivant' : 'Indices épuisés' }}
      </button>
      <button type="button" class="btn btn-ghost text-sm py-2" @click="showTree = !showTree">
        <FolderTree class="w-4 h-4" aria-hidden="true" />
        {{ showTree ? 'Cacher les dossiers' : 'Voir les dossiers' }}
      </button>
      <button type="button" class="btn btn-ghost text-sm py-2" @click="restart">
        <RotateCcw class="w-4 h-4" aria-hidden="true" />
        Recommencer
      </button>
    </div>

    <TransitionGroup name="pop" tag="div" class="space-y-2 mt-3">
      <div v-for="i in Math.min(hintLevel, 2)" :key="'h' + i" class="rounded-xl bg-violet-soft border border-violet/25 px-4 py-3 text-sm">
        <span class="font-semibold text-violet">Indice {{ i }} :</span> <Md :text="exercise.hints[i - 1]" inline />
      </div>
    </TransitionGroup>

    <Transition name="pop">
      <div v-if="solved || revealed" class="mt-4 rounded-xl px-4 py-4" :class="solved ? 'bg-mint-soft border border-mint/30' : 'bg-surface-2 border border-line'">
        <p class="flex items-center gap-2 font-semibold mb-2" :class="solved ? 'text-mint' : 'text-ink'">
          <CheckCircle2 v-if="solved" class="w-5 h-5" aria-hidden="true" />
          {{ solved ? 'Bravo, c’est réussi !' : 'Voici la solution' }}
        </p>
        <div class="rounded-lg bg-surface px-3 py-2 mb-2 border border-line space-y-1">
          <CommandParts v-for="(c, i) in exercise.solution.split('\n')" :key="i" :cmd="c" />
        </div>
        <Md :text="exercise.explain" class="text-sm text-muted" />
        <p v-if="revealed && !solved" class="text-sm mt-2">Essaie de la taper toi-même dans le terminal pour la retenir.</p>
      </div>
    </Transition>
  </div>
</template>
