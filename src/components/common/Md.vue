<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ text: string; inline?: boolean }>()

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function fmt(s: string) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code class="code-inline">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-ink">$1</strong>')
}

const html = computed(() => {
  if (props.inline) return fmt(props.text)
  return props.text
    .split(/\n\s*\n/)
    .map((p) => {
      const lines = p.split('\n')
      if (lines.every((l) => /^\s*[-•] /.test(l))) {
        return '<ul class="list-disc pl-5 space-y-1">' + lines.map((l) => `<li>${fmt(l.replace(/^\s*[-•] /, ''))}</li>`).join('') + '</ul>'
      }
      return `<p>${lines.map(fmt).join('<br>')}</p>`
    })
    .join('')
})
</script>

<template>
  <span v-if="inline" v-html="html" />
  <div v-else class="space-y-3 leading-relaxed" v-html="html" />
</template>
