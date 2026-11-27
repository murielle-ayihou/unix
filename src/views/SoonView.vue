<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ClipboardList, FileCode2, Layers, Zap } from 'lucide-vue-next'

const props = defineProps<{ feature: 'td' | 'quiz' | 'flashcards' | 'scripts' }>()

const INFO = {
  td: { icon: ClipboardList, title: 'TD guidés', stage: 2, text: 'Les 6 exercices de ton TD, dans l’ordre, avec la méthode, trois niveaux d’indices et une correction expliquée. Les TD 1, 2 et 6 arrivent à l’étape 2, les TD 3, 4 et 5 avec les scripts à l’étape 3.' },
  quiz: { icon: Zap, title: 'Quiz', stage: 4, text: 'Des QCM et des questions où tu écris toi-même la commande, avec vérification intelligente, chronomètre facultatif et historique de tes scores.' },
  flashcards: { icon: Layers, title: 'Flashcards', stage: 4, text: '« Quelle commande pour… ? » : les cartes que tu rates reviennent plus souvent.' },
  scripts: { icon: FileCode2, title: 'Éditeur de scripts', stage: 3, text: 'Tu écris un script Bash, tu le lances, et tu vois le résultat. Avec variables, read, if, case, for, while et fonctions, comme dans ton CM3.' },
}
const info = computed(() => INFO[props.feature])
</script>

<template>
  <div class="card p-8 text-center max-w-xl mx-auto mt-6">
    <div class="w-14 h-14 rounded-2xl bg-violet-soft text-violet grid place-items-center mx-auto">
      <component :is="info.icon" class="w-7 h-7" aria-hidden="true" />
    </div>
    <h1 class="text-2xl font-semibold mt-4">{{ info.title }}</h1>
    <p class="text-xs uppercase tracking-wider text-violet font-semibold mt-1">Arrive à l’étape {{ info.stage }}</p>
    <p class="text-muted mt-4">{{ info.text }}</p>
    <RouterLink to="/parcours" class="btn btn-primary mt-6">Continuer le parcours</RouterLink>
  </div>
</template>
