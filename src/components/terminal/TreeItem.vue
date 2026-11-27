<script setup lang="ts">
import { computed } from 'vue'
import { ChevronRight, File, Folder, FolderOpen, Link2, Lock } from 'lucide-vue-next'
import type { Node } from '@/sim'

const props = defineProps<{
  node: Node
  name: string
  path: string
  depth: number
  cwd: string
  expanded: Set<string>
  version: number
}>()
const emit = defineEmits<{ toggle: [path: string] }>()

const isDir = computed(() => props.node.type === 'dir')
const open = computed(() => props.expanded.has(props.path))
const isCwd = computed(() => props.cwd === props.path)
const locked = computed(() => isDir.value && (props.node.mode & 0o005) === 0 && props.node.owner !== 'alice')
const children = computed(() => {
  void props.version
  if (props.node.type !== 'dir') return []
  return Object.keys(props.node.children)
    .sort((a, b) => {
      const da = props.node.type === 'dir' && (props.node as { children: Record<string, Node> }).children[a].type === 'dir'
      const db = props.node.type === 'dir' && (props.node as { children: Record<string, Node> }).children[b].type === 'dir'
      if (da !== db) return da ? -1 : 1
      return a.replace(/^\./, '').localeCompare(b.replace(/^\./, ''))
    })
    .map((n) => ({ name: n, node: (props.node as { children: Record<string, Node> }).children[n] }))
})
const childPath = (n: string) => (props.path === '/' ? '/' + n : props.path + '/' + n)
</script>

<template>
  <div role="treeitem" :aria-expanded="isDir ? open : undefined">
    <button
      type="button"
      class="w-full flex items-center gap-1.5 rounded-md pr-2 text-left transition-colors"
      :class="[isCwd ? 'bg-mint-soft text-mint' : 'hover:bg-surface-2', name.startsWith('.') ? 'opacity-55' : '']"
      :style="{ paddingLeft: depth * 14 + 4 + 'px' }"
      @click="isDir && emit('toggle', path)"
    >
      <ChevronRight v-if="isDir" class="w-3.5 h-3.5 shrink-0 transition-transform text-muted" :class="open ? 'rotate-90' : ''" aria-hidden="true" />
      <span v-else class="w-3.5 shrink-0" />
      <component
        :is="node.type === 'link' ? Link2 : isDir ? (open ? FolderOpen : Folder) : File"
        class="w-4 h-4 shrink-0"
        :class="isDir ? 'text-sky' : node.type === 'link' ? 'text-violet' : 'text-muted'"
        aria-hidden="true"
      />
      <span class="truncate">{{ name }}</span>
      <Lock v-if="locked" class="w-3 h-3 text-muted shrink-0" aria-label="accès limité" />
      <span v-if="isCwd" class="ml-auto text-[10px] font-sans uppercase tracking-wide text-mint">tu es ici</span>
    </button>
    <div v-if="isDir && open">
      <TreeItem
        v-for="c in children"
        :key="c.name"
        :node="c.node"
        :name="c.name"
        :path="childPath(c.name)"
        :depth="depth + 1"
        :cwd="cwd"
        :expanded="expanded"
        :version="version"
        @toggle="(p: string) => emit('toggle', p)"
      />
    </div>
  </div>
</template>
