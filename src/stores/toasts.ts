import { defineStore } from 'pinia'
import { ref } from 'vue'

export type Toast = { id: number; kind: 'xp' | 'badge' | 'level' | 'info'; title: string; text?: string; icon?: string }

export const useToasts = defineStore('toasts', () => {
  const items = ref<Toast[]>([])
  let n = 0
  function push(t: Omit<Toast, 'id'>, ms = 3200) {
    const id = ++n
    items.value.push({ ...t, id })
    if (items.value.length > 4) items.value.shift()
    setTimeout(() => (items.value = items.value.filter((x) => x.id !== id)), ms)
  }
  return { items, push }
})
