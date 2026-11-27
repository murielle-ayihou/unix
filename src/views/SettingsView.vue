<script setup lang="ts">
import { ref } from 'vue'
import { Download, HardDrive, Moon, Sun, Trash2, Upload, Volume2, VolumeX } from 'lucide-vue-next'
import { useSettings } from '@/stores/settings'
import { useProgress } from '@/stores/progress'
import { useSound } from '@/composables/useSound'

const settings = useSettings()
const progress = useProgress()
const sound = useSound()
const confirmReset = ref(false)
const message = ref<{ ok: boolean; text: string } | null>(null)
const pendingImport = ref<string | null>(null)

function exportProgress() {
  const blob = new Blob([progress.exportJson()], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `racine-progression-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

async function onFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  pendingImport.value = await file.text()
  ;(e.target as HTMLInputElement).value = ''
}

function confirmImport() {
  const err = progress.importJson(pendingImport.value ?? '')
  message.value = err ? { ok: false, text: err } : { ok: true, text: 'Progression importée.' }
  pendingImport.value = null
}

function reset() {
  progress.reset()
  localStorage.removeItem('racine:sandbox:v1')
  confirmReset.value = false
  message.value = { ok: true, text: 'Progression remise à zéro.' }
}
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl md:text-3xl font-semibold tracking-tight">Réglages</h1>

    <section class="card divide-y divide-line">
      <div class="flex items-center justify-between p-5">
        <div>
          <p class="font-medium">Thème</p>
          <p class="text-sm text-muted">{{ settings.theme === 'dark' ? 'Sombre' : 'Clair' }}</p>
        </div>
        <button type="button" class="btn btn-ghost" @click="settings.toggleTheme()">
          <Sun v-if="settings.theme === 'dark'" class="w-4 h-4" aria-hidden="true" />
          <Moon v-else class="w-4 h-4" aria-hidden="true" />
          {{ settings.theme === 'dark' ? 'Passer en clair' : 'Passer en sombre' }}
        </button>
      </div>
      <div class="flex items-center justify-between p-5">
        <div>
          <p class="font-medium">Effets sonores</p>
          <p class="text-sm text-muted">{{ settings.sound ? 'Activés' : 'Coupés' }}</p>
        </div>
        <div class="flex gap-2">
          <button v-if="settings.sound" type="button" class="btn btn-ghost" @click="sound('success')">Tester</button>
          <button type="button" class="btn btn-ghost" @click="settings.toggleSound()">
            <Volume2 v-if="settings.sound" class="w-4 h-4" aria-hidden="true" />
            <VolumeX v-else class="w-4 h-4" aria-hidden="true" />
            {{ settings.sound ? 'Couper' : 'Activer' }}
          </button>
        </div>
      </div>
    </section>

    <section class="card p-5">
      <p class="font-medium flex items-center gap-2"><HardDrive class="w-4 h-4 text-muted" aria-hidden="true" /> Ta progression</p>
      <p class="text-sm text-muted mt-1">
        Tout est enregistré dans ce navigateur, sur cet appareil. Rien n’est envoyé sur Internet, et rien n’est synchronisé entre tes appareils. Pour changer d’appareil, exporte ta progression puis importe-la de l’autre côté.
      </p>
      <div class="flex flex-wrap gap-2 mt-4">
        <button type="button" class="btn btn-ghost" @click="exportProgress"><Download class="w-4 h-4" aria-hidden="true" /> Exporter (JSON)</button>
        <label class="btn btn-ghost cursor-pointer">
          <Upload class="w-4 h-4" aria-hidden="true" /> Importer
          <input type="file" accept="application/json,.json" class="sr-only" @change="onFile" />
        </label>
        <button v-if="!confirmReset" type="button" class="btn btn-ghost text-danger" @click="confirmReset = true">
          <Trash2 class="w-4 h-4" aria-hidden="true" /> Tout remettre à zéro
        </button>
      </div>
      <div v-if="pendingImport" class="mt-4 rounded-xl border border-amber/40 bg-amber-soft p-4 text-sm">
        <p>L’import va <strong>remplacer</strong> ta progression actuelle. On continue ?</p>
        <div class="flex gap-2 mt-3">
          <button type="button" class="btn btn-primary py-2" @click="confirmImport">Oui, importer</button>
          <button type="button" class="btn btn-ghost py-2" @click="pendingImport = null">Annuler</button>
        </div>
      </div>
      <div v-if="confirmReset" class="mt-4 rounded-xl border border-danger/40 bg-danger-soft p-4 text-sm">
        <p>Tes XP, badges, leçons et fichiers du terminal libre seront effacés. C’est définitif.</p>
        <div class="flex gap-2 mt-3">
          <button type="button" class="btn py-2 bg-danger text-white" @click="reset">Oui, tout effacer</button>
          <button type="button" class="btn btn-ghost py-2" @click="confirmReset = false">Annuler</button>
        </div>
      </div>
      <p v-if="message" class="mt-3 text-sm" :class="message.ok ? 'text-mint' : 'text-danger'" role="status">{{ message.text }}</p>
    </section>
  </div>
</template>
