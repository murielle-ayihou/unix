<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Shell } from '@/sim'
import TreeItem from './TreeItem.vue'

const props = defineProps<{ shell: Shell; version: number; rootPath?: string }>()

const expanded = ref<Set<string>>(new Set())

function ancestors(path: string) {
  const parts = path.split('/').filter(Boolean)
  const out = ['/']
  let cur = ''
  for (const p of parts) {
    cur += '/' + p
    out.push(cur)
  }
  return out
}

watch(
  () => [props.version, props.shell.cwd],
  () => {
    for (const a of ancestors(props.shell.cwd)) expanded.value.add(a)
    for (const a of ancestors(props.shell.home)) expanded.value.add(a)
  },
  { immediate: true },
)

const root = computed(() => {
  void props.version
  const p = props.rootPath ?? '/'
  try {
    return props.shell.fs.get(p, '/')
  } catch {
    return props.shell.fs.root
  }
})

function toggle(path: string) {
  const s = new Set(expanded.value)
  if (s.has(path)) s.delete(path)
  else s.add(path)
  expanded.value = s
}
</script>

<template>
  <div class="font-mono text-[13px] leading-6 select-none" role="tree" aria-label="Arborescence des fichiers">
    <TreeItem
      :node="root"
      :name="rootPath ?? '/'"
      :path="rootPath ?? '/'"
      :depth="0"
      :cwd="shell.cwd"
      :expanded="expanded"
      :version="version"
      @toggle="toggle"
    />
  </div>
</template>
