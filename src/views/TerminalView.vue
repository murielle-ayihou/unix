<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { FolderTree, RotateCcw, Sparkles } from 'lucide-vue-next'
import TerminalPane from '@/components/terminal/TerminalPane.vue'
import FileTree from '@/components/terminal/FileTree.vue'
import { createWorld, VFS, type RunRecord, type Shell } from '@/sim'
import { ALICE } from '@/sim/seed'
import type { DirNode } from '@/sim'
import { useProgress } from '@/stores/progress'

const KEY = 'racine:sandbox:v1'
const progress = useProgress()
const term = ref<InstanceType<typeof TerminalPane> | null>(null)
const version = ref(0)
const key = ref(0)
const showTree = ref(true)
const confirmReset = ref(false)

type Saved = { root: DirNode; cwd: string; history: string[] }

function loadSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Saved) : null
  } catch {
    return null
  }
}

const world = () => {
  const saved = loadSaved()
  if (saved) return { fs: new VFS(saved.root, structuredClone(ALICE)), home: '/home/alice', cwd: saved.cwd }
  return createWorld()
}

function save(sh: Shell) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ root: sh.fs.root, cwd: sh.cwd, history: sh.history.slice(-200) }))
  } catch {
    /* stockage plein ou indisponible */
  }
}

function onRan(rec: RunRecord, sh: Shell) {
  progress.recordCommand(rec)
  version.value++
  save(sh)
}

onMounted(() => {
  const saved = loadSaved()
  if (saved && term.value) term.value.shell.history = saved.history ?? []
})

function reset() {
  localStorage.removeItem(KEY)
  confirmReset.value = false
  key.value++
  version.value++
}

const shell = computed(() => term.value?.shell as Shell | undefined)

const ideas = [
  { cmd: 'ls -la', text: 'Tout voir, fichiers cachés compris' },
  { cmd: 'cd documents', text: 'Entrer dans un dossier' },
  { cmd: 'cat names.txt', text: 'Lire un fichier' },
  { cmd: 'mkdir projet', text: 'Créer un dossier' },
  { cmd: 'cp notes.txt projet', text: 'Copier un fichier dans un dossier' },
  { cmd: "printf '<%s>\\n' *.txt", text: 'Voir ce que Bash fait de *.txt' },
  { cmd: 'chmod u+x run.sh', text: 'Rendre un script exécutable' },
  { cmd: 'ls -ld shared', text: 'Voir les droits d’un dossier' },
  { cmd: 'cd /home/bob', text: 'Essayer d’entrer chez Bob' },
  { cmd: 'man chmod', text: 'Lire une fiche' },
]
</script>

<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div>
        <h1 class="text-2xl md:text-3xl font-semibold tracking-tight">Terminal libre</h1>
        <p class="text-muted mt-1">Un bac à sable : tu ne peux rien casser. Tes fichiers sont gardés d’une visite à l’autre.</p>
      </div>
      <div class="flex gap-2">
        <button type="button" class="btn btn-ghost text-sm py-2" @click="showTree = !showTree">
          <FolderTree class="w-4 h-4" aria-hidden="true" /> {{ showTree ? 'Cacher' : 'Montrer' }} les dossiers
        </button>
        <button v-if="!confirmReset" type="button" class="btn btn-ghost text-sm py-2" @click="confirmReset = true">
          <RotateCcw class="w-4 h-4" aria-hidden="true" /> Remettre à zéro
        </button>
        <div v-else class="flex items-center gap-2 rounded-xl border border-danger/40 bg-danger-soft px-3 py-1.5 text-sm">
          <span>Tout effacer ?</span>
          <button type="button" class="font-semibold text-danger" @click="reset">Oui</button>
          <button type="button" class="text-muted" @click="confirmReset = false">Non</button>
        </div>
      </div>
    </div>

    <div class="grid gap-4" :class="showTree ? 'lg:grid-cols-[1fr_18rem]' : ''">
      <TerminalPane
        :key="key"
        ref="term"
        :world="world"
        height="h-[60vh] min-h-[22rem]"
        welcome="Bienvenue ! Tape une commande, ou choisis une idée plus bas. Tab complète les noms, la flèche du haut rappelle la commande précédente."
        @ran="onRan"
      />
      <aside v-if="showTree && shell" class="card p-3 max-h-[60vh] overflow-auto">
        <p class="text-xs uppercase tracking-wider text-muted font-semibold px-1 mb-2">Arborescence</p>
        <FileTree :shell="shell" :version="version" />
      </aside>
    </div>

    <section class="mt-6">
      <h2 class="font-semibold flex items-center gap-2 mb-3"><Sparkles class="w-4 h-4 text-violet" aria-hidden="true" /> Des idées à essayer</h2>
      <div class="grid sm:grid-cols-2 gap-2">
        <button
          v-for="i in ideas"
          :key="i.cmd"
          type="button"
          class="text-left card px-4 py-3 hover:border-mint transition-colors"
          @click="term?.typeCommand(i.cmd)"
        >
          <code class="font-mono text-sm text-mint">{{ i.cmd }}</code>
          <p class="text-xs text-muted mt-0.5">{{ i.text }}</p>
        </button>
      </div>
    </section>
  </div>
</template>
