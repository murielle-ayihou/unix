<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import {
  Award, BookText, ClipboardList, FileCode2, FlaskConical, House, Layers, Moon, Route, Settings, SquareTerminal, Sun, Volume2, VolumeX, Zap,
} from 'lucide-vue-next'
import Logo from '@/components/common/Logo.vue'
import LevelCard from '@/components/common/LevelCard.vue'
import Toasts from '@/components/common/Toasts.vue'
import { useSettings } from '@/stores/settings'
import { useProgress } from '@/stores/progress'

const settings = useSettings()
const progress = useProgress()
const route = useRoute()

const nav = [
  { to: '/', label: 'Accueil', icon: House },
  { to: '/parcours', label: 'Parcours', icon: Route },
  { to: '/terminal', label: 'Terminal', icon: SquareTerminal },
  { to: '/scripts', label: 'Scripts', icon: FileCode2, soon: 3 },
  { to: '/td', label: 'TD guidés', icon: ClipboardList },
  { to: '/tp', label: 'TP guidés', icon: FlaskConical },
  { to: '/quiz', label: 'Quiz', icon: Zap, soon: 4 },
  { to: '/flashcards', label: 'Flashcards', icon: Layers, soon: 4 },
  { to: '/memo', label: 'Mémo', icon: BookText },
  { to: '/badges', label: 'Badges', icon: Award },
  { to: '/reglages', label: 'Réglages', icon: Settings },
]

const mobileNav = [nav[0], nav[1], nav[2], { ...nav[4], label: 'TD' }, { ...nav[5], label: 'TP' }]

const isActive = (to: string) => (to === '/' ? route.path === '/' : route.path.startsWith(to) || (to === '/parcours' && route.path.startsWith('/lecon')))
const fullWidth = computed(() => route.name === 'terminal')
</script>

<template>
  <div class="min-h-dvh md:flex">
    <a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn btn-primary">Aller au contenu</a>

    <!-- Barre latérale (ordinateur) -->
    <aside class="hidden md:flex flex-col w-64 shrink-0 h-dvh sticky top-0 border-r border-line bg-surface/60 px-4 py-5">
      <RouterLink to="/" class="px-2 mb-6" aria-label="Accueil Racine"><Logo /></RouterLink>
      <nav class="flex-1 overflow-y-auto space-y-0.5" aria-label="Navigation principale">
        <RouterLink
          v-for="n in nav"
          :key="n.to"
          :to="n.to"
          class="group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14.5px] transition-colors"
          :class="isActive(n.to) ? 'bg-mint-soft text-mint font-medium' : 'text-muted hover:text-ink hover:bg-surface-2'"
          :aria-current="isActive(n.to) ? 'page' : undefined"
        >
          <component :is="n.icon" class="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
          <span class="flex-1">{{ n.label }}</span>
          <span v-if="n.soon" class="text-[10px] px-1.5 py-0.5 rounded-md bg-surface-2 border border-line text-muted">étape {{ n.soon }}</span>
        </RouterLink>
      </nav>
      <div class="space-y-3 pt-4">
        <LevelCard compact />
        <div class="flex gap-2">
          <button type="button" class="btn btn-ghost flex-1 py-2 text-sm" :aria-label="settings.theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'" @click="settings.toggleTheme()">
            <Sun v-if="settings.theme === 'dark'" class="w-4 h-4" aria-hidden="true" />
            <Moon v-else class="w-4 h-4" aria-hidden="true" />
          </button>
          <button type="button" class="btn btn-ghost flex-1 py-2 text-sm" :aria-label="settings.sound ? 'Couper le son' : 'Activer le son'" @click="settings.toggleSound()">
            <Volume2 v-if="settings.sound" class="w-4 h-4" aria-hidden="true" />
            <VolumeX v-else class="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>

    <!-- En-tête (téléphone) -->
    <header class="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b border-line bg-bg/90 backdrop-blur">
      <RouterLink to="/" aria-label="Accueil Racine"><Logo /></RouterLink>
      <div class="flex items-center gap-1.5">
        <RouterLink to="/badges" class="text-xs font-semibold text-mint bg-mint-soft rounded-full px-3 py-1.5 tabular-nums">{{ progress.s.xp }} XP</RouterLink>
        <button type="button" class="p-2 rounded-xl hover:bg-surface-2" :aria-label="settings.sound ? 'Couper le son' : 'Activer le son'" @click="settings.toggleSound()">
          <Volume2 v-if="settings.sound" class="w-5 h-5" aria-hidden="true" />
          <VolumeX v-else class="w-5 h-5" aria-hidden="true" />
        </button>
        <button type="button" class="p-2 rounded-xl hover:bg-surface-2" :aria-label="settings.theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'" @click="settings.toggleTheme()">
          <Sun v-if="settings.theme === 'dark'" class="w-5 h-5" aria-hidden="true" />
          <Moon v-else class="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </header>

    <main id="main" class="flex-1 min-w-0 pb-24 md:pb-10">
      <div class="mx-auto px-4 md:px-8 py-6 md:py-8" :class="fullWidth ? 'max-w-7xl' : 'max-w-4xl'">
        <RouterView v-slot="{ Component, route: r }">
          <Transition name="fade" mode="out-in">
            <component :is="Component" :key="r.fullPath" />
          </Transition>
        </RouterView>
      </div>
    </main>

    <!-- Navigation du bas (téléphone) -->
    <nav class="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-line bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]" aria-label="Navigation principale">
      <div class="grid grid-cols-5">
        <RouterLink
          v-for="n in mobileNav"
          :key="n.to"
          :to="n.to"
          class="flex flex-col items-center gap-1 py-2.5 text-[11px]"
          :class="isActive(n.to) ? 'text-mint' : 'text-muted'"
          :aria-current="isActive(n.to) ? 'page' : undefined"
        >
          <component :is="n.icon" class="w-5 h-5" aria-hidden="true" />
          {{ n.label }}
        </RouterLink>
      </div>
    </nav>

    <Toasts />
  </div>
</template>
