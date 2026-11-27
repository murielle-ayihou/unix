import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const KEY = 'racine:settings:v1'

function load(): { theme: 'dark' | 'light'; sound: boolean } {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { theme: 'dark', sound: true, ...JSON.parse(raw) }
  } catch {
    /* stockage indisponible */
  }
  const prefersLight = typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: light)').matches
  return { theme: prefersLight ? 'light' : 'dark', sound: true }
}

export const useSettings = defineStore('settings', () => {
  const initial = load()
  const theme = ref<'dark' | 'light'>(initial.theme)
  const sound = ref(initial.sound)

  const apply = () => document.documentElement.setAttribute('data-theme', theme.value)
  apply()

  watch([theme, sound], () => {
    apply()
    try {
      localStorage.setItem(KEY, JSON.stringify({ theme: theme.value, sound: sound.value }))
    } catch {
      /* stockage indisponible */
    }
  })

  const toggleTheme = () => (theme.value = theme.value === 'dark' ? 'light' : 'dark')
  const toggleSound = () => (sound.value = !sound.value)

  return { theme, sound, toggleTheme, toggleSound }
})
