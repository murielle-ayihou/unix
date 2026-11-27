<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowLeft, ArrowRight, BookOpen, Check, PartyPopper } from 'lucide-vue-next'
import LessonBlock from '@/components/lesson/LessonBlock.vue'
import { findLesson, nextLesson } from '@/data/chapters'
import { useProgress } from '@/stores/progress'
import { useSound } from '@/composables/useSound'
import { XP } from '@/data/gamification'

const props = defineProps<{ id: string }>()
const progress = useProgress()
const sound = useSound()

const found = computed(() => findLesson(props.id))
const lesson = computed(() => found.value?.lesson)
const blocks = computed(() => lesson.value?.blocks ?? [])
const alreadyDone = computed(() => progress.s.lessonsDone.includes(props.id))

const shown = ref(1)
const doneBlocks = ref(new Set<number>())
const finished = ref(false)
const blockEls = ref<HTMLElement[]>([])

onMounted(() => {
  if (!lesson.value) return
  shown.value = alreadyDone.value ? blocks.value.length : Math.min(blocks.value.length, Math.max(1, progress.s.blockPos[props.id] ?? 1))
  progress.setBlockPos(props.id, shown.value)
})

function passable(i: number) {
  const b = blocks.value[i]
  if (!b) return true
  if (b.type === 'exercise') return doneBlocks.value.has(i) || progress.s.exercisesDone.includes(b.exercise.id)
  if (b.type === 'choice') return doneBlocks.value.has(i) || progress.s.choicesDone.includes(b.id)
  return true
}

const canContinue = computed(() => passable(shown.value - 1))
const atEnd = computed(() => shown.value >= blocks.value.length)
const pct = computed(() => (blocks.value.length ? shown.value / blocks.value.length : 0))
const next = computed(() => nextLesson(props.id))

function markDone(i: number) {
  const s = new Set(doneBlocks.value)
  s.add(i)
  doneBlocks.value = s
}

async function goOn() {
  if (!canContinue.value) return
  sound('click')
  shown.value++
  progress.setBlockPos(props.id, shown.value)
  progress.addXp(XP.block)
  await nextTick()
  blockEls.value[shown.value - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function finish() {
  const f = found.value!
  progress.completeLesson(
    props.id,
    f.lesson.title,
    f.chapter.id,
    f.chapter.lessons.map((l) => l.id),
    f.chapter.title,
  )
  finished.value = true
  nextTick(() => document.getElementById('lesson-end')?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
}
</script>

<template>
  <div v-if="!found" class="card p-6">
    <p>Cette leçon n’existe pas.</p>
    <RouterLink to="/parcours" class="btn btn-ghost mt-4">Retour au parcours</RouterLink>
  </div>

  <div v-else>
    <div class="sticky top-[61px] md:top-0 z-20 -mx-4 md:-mx-8 px-4 md:px-8 py-3 bg-bg/90 backdrop-blur border-b border-line mb-6">
      <div class="flex items-center gap-3">
        <RouterLink :to="found.chapter.id === 'td' ? '/td' : found.chapter.id === 'tp' ? '/tp' : '/parcours'" class="p-2 -ml-2 rounded-xl hover:bg-surface-2" aria-label="Retour">
          <ArrowLeft class="w-5 h-5" />
        </RouterLink>
        <div class="flex-1 min-w-0">
          <p class="text-xs text-muted truncate">{{ found.chapter.id === 'td' || found.chapter.id === 'tp' ? found.chapter.title : `Chapitre ${found.chapter.num} · ${found.chapter.title}` }}</p>
          <div class="h-1.5 rounded-full bg-surface-2 mt-1.5 overflow-hidden" role="progressbar" :aria-valuenow="Math.round(pct * 100)" aria-valuemin="0" aria-valuemax="100" aria-label="Avancement dans la leçon">
            <div class="h-full rounded-full bg-mint transition-all duration-500" :style="{ width: pct * 100 + '%' }" />
          </div>
        </div>
        <span class="text-xs text-muted tabular-nums">{{ shown }}/{{ blocks.length }}</span>
      </div>
    </div>

    <header class="mb-8">
      <h1 class="text-2xl md:text-3xl font-semibold tracking-tight">{{ found.lesson.title }}</h1>
      <p class="text-sm text-muted mt-2 flex items-center gap-2">
        <BookOpen class="w-4 h-4" aria-hidden="true" /> {{ found.lesson.source }} · {{ found.lesson.minutes }} min
      </p>
    </header>

    <div class="space-y-6">
      <TransitionGroup name="pop">
        <div v-for="(b, i) in blocks.slice(0, shown)" :key="i" ref="blockEls" class="scroll-mt-28">
          <LessonBlock :block="b" @done="markDone(i)" />
        </div>
      </TransitionGroup>
    </div>

    <div class="mt-8 flex flex-col items-center gap-2">
      <template v-if="!atEnd">
        <button type="button" class="btn btn-primary px-8" :disabled="!canContinue" :class="!canContinue ? 'opacity-40 cursor-not-allowed' : ''" @click="goOn">
          Continuer <ArrowRight class="w-4 h-4" aria-hidden="true" />
        </button>
        <p v-if="!canContinue" class="text-xs text-muted text-center">Réponds à la question ou réussis l’exercice pour continuer. Les indices t’aident si tu bloques.</p>
      </template>
      <template v-else-if="!finished && !alreadyDone">
        <button type="button" class="btn btn-primary px-8" :disabled="!canContinue" :class="!canContinue ? 'opacity-40 cursor-not-allowed' : ''" @click="finish">
          <Check class="w-4 h-4" aria-hidden="true" /> Terminer la leçon
        </button>
      </template>
    </div>

    <Transition name="pop">
      <div v-if="finished || (alreadyDone && atEnd)" id="lesson-end" class="card mt-8 p-6 text-center border-mint/40">
        <div class="w-14 h-14 rounded-2xl bg-mint-soft text-mint grid place-items-center mx-auto">
          <PartyPopper class="w-7 h-7" aria-hidden="true" />
        </div>
        <h2 class="text-xl font-semibold mt-4">{{ finished ? 'Leçon terminée !' : 'Tu as déjà terminé cette leçon' }}</h2>
        <p class="text-muted mt-1">{{ finished ? `+${XP.lesson} XP. Une notion de plus dans ta poche.` : 'Tu peux la relire autant que tu veux.' }}</p>
        <div class="flex flex-wrap gap-2 justify-center mt-5">
          <RouterLink v-if="next" :to="`/lecon/${next.id}`" class="btn btn-primary">
            Leçon suivante : {{ next.title }} <ArrowRight class="w-4 h-4" aria-hidden="true" />
          </RouterLink>
          <RouterLink to="/terminal" class="btn btn-ghost">S’entraîner dans le terminal</RouterLink>
        </div>
      </div>
    </Transition>
  </div>
</template>
