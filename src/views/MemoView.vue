<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { AlertTriangle, Search } from 'lucide-vue-next'
import CommandParts from '@/components/terminal/CommandParts.vue'
import { commandDocs } from '@/data/commands'
import { chapters } from '@/data/chapters'

const route = useRoute()
const q = ref('')
const chapter = ref<number | null>(null)

const filtered = computed(() => {
  const t = q.value.trim().toLowerCase()
  return commandDocs.filter(
    (d) =>
      (chapter.value === null || d.chapter === chapter.value) &&
      (!t || d.name.includes(t) || d.summary.toLowerCase().includes(t) || d.en.includes(t)),
  )
})

const usedChapters = [...new Set(commandDocs.map((d) => d.chapter))].sort()
const chapterTitle = (n: number) => chapters.find((c) => c.num === n)?.title ?? ''

onMounted(() => {
  const h = route.hash.slice(1)
  if (h) setTimeout(() => document.getElementById('cmd-' + h)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200)
})
</script>

<template>
  <div>
    <h1 class="text-2xl md:text-3xl font-semibold tracking-tight">Mémo des commandes</h1>
    <p class="text-muted mt-1">Une fiche par commande vue en cours. Les autres arrivent avec les prochaines étapes.</p>

    <div class="mt-6 relative">
      <Search class="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input
        v-model="q"
        type="search"
        placeholder="Chercher une commande ou une action (ex. copier)"
        class="w-full rounded-2xl bg-surface border border-line pl-11 pr-4 py-3 outline-none focus:border-mint"
        aria-label="Chercher une commande"
      />
    </div>
    <div class="flex flex-wrap gap-2 mt-3">
      <button type="button" class="px-3 py-1.5 rounded-full text-sm border" :class="chapter === null ? 'bg-mint-soft border-mint text-mint' : 'border-line text-muted'" @click="chapter = null">Toutes</button>
      <button
        v-for="n in usedChapters"
        :key="n"
        type="button"
        class="px-3 py-1.5 rounded-full text-sm border"
        :class="chapter === n ? 'bg-mint-soft border-mint text-mint' : 'border-line text-muted'"
        @click="chapter = n"
      >
        {{ n }}. {{ chapterTitle(n) }}
      </button>
    </div>

    <p v-if="!filtered.length" class="mt-8 text-muted">Aucune commande ne correspond.</p>

    <div class="mt-6 grid gap-4">
      <article v-for="d in filtered" :id="'cmd-' + d.name" :key="d.name" class="card p-5 scroll-mt-24">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="font-mono text-lg font-semibold text-mint">{{ d.name }}</h2>
            <p class="mt-1">{{ d.summary }}</p>
          </div>
          <span class="text-[11px] text-muted shrink-0 text-right">{{ d.source }}<br />{{ d.builtin ? 'intégrée à Bash' : 'programme externe' }}</span>
        </div>
        <p class="mt-3 text-sm text-muted">Forme générale</p>
        <p class="font-mono text-sm mt-1">{{ d.syntax }}</p>
        <ul v-if="d.options.length" class="mt-3 space-y-1 text-sm">
          <li v-for="o in d.options" :key="o.flag"><span class="font-mono text-violet">{{ o.flag }}</span> : {{ o.desc }}</li>
        </ul>
        <div class="mt-4 space-y-2">
          <div v-for="e in d.examples" :key="e.cmd" class="rounded-xl bg-surface-2 border border-line px-4 py-2.5">
            <CommandParts :cmd="e.cmd" />
            <p class="text-sm text-muted">{{ e.explain }}</p>
          </div>
        </div>
        <p v-if="d.pitfall" class="mt-3 text-sm flex gap-2 text-danger"><AlertTriangle class="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />{{ d.pitfall }}</p>
      </article>
    </div>
  </div>
</template>
