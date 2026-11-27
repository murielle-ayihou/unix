<script setup lang="ts">
import { computed, ref } from 'vue'
import { tokenize } from '@/sim/lexer'

const props = defineProps<{ cmd: string; tips?: Record<string, string>; legend?: boolean }>()

type Part = { text: string; kind: 'cmd' | 'opt' | 'arg' | 'op' | 'space'; tip?: string }

const DEFAULT_TIPS: Record<string, string> = {
  cmd: 'La commande : ce que tu demandes de faire.',
  opt: 'Une option : elle change la façon de faire.',
  arg: 'Un argument : sur quoi la commande travaille.',
  op: 'Un symbole spécial, lu par le shell.',
}

const parts = computed<Part[]>(() => {
  const out: Part[] = []
  try {
    const tokens = tokenize(props.cmd)
    let rest = props.cmd
    let expectCmd = true
    let prevWasValueOpt = false
    for (const t of tokens) {
      const raw = t.kind === 'word' ? t.raw : t.op
      const idx = rest.indexOf(raw)
      if (idx < 0) break
      if (idx > 0) out.push({ text: rest.slice(0, idx), kind: 'space' })
      let kind: Part['kind'] = 'arg'
      if (t.kind === 'op') {
        kind = 'op'
        if (['|', ';', '&&', '||', '&'].includes(t.op)) expectCmd = true
      } else if (expectCmd) {
        kind = 'cmd'
        expectCmd = false
      } else if (raw.startsWith('-') && raw !== '-') kind = 'opt'
      else if (prevWasValueOpt && /^[0-9]+$/.test(raw)) kind = 'opt'
      prevWasValueOpt = kind === 'opt' && /^-n$/.test(raw)
      out.push({ text: raw, kind, tip: props.tips?.[raw] ?? DEFAULT_TIPS[kind] })
      rest = rest.slice(idx + raw.length)
    }
    if (rest) out.push({ text: rest, kind: 'space' })
  } catch {
    out.push({ text: props.cmd, kind: 'arg' })
  }
  return out
})

const CLS: Record<Part['kind'], string> = {
  cmd: 'text-mint font-semibold',
  opt: 'text-violet',
  arg: 'text-amber',
  op: 'text-sky font-semibold',
  space: '',
}

const active = ref<number | null>(null)
</script>

<template>
  <div>
    <div class="font-mono text-[15px] leading-loose flex flex-wrap">
      <template v-for="(p, i) in parts" :key="i">
        <span v-if="p.kind === 'space'" class="whitespace-pre">{{ p.text }}</span>
        <span
          v-else
          tabindex="0"
          class="relative cursor-help rounded px-0.5 transition-colors hover:bg-surface-2 focus:bg-surface-2 outline-none"
          :class="CLS[p.kind]"
          @mouseenter="active = i"
          @mouseleave="active = null"
          @focus="active = i"
          @blur="active = null"
          @click.stop="active = active === i ? null : i"
        >
          {{ p.text }}
          <span
            v-if="active === i && p.tip"
            role="tooltip"
            class="absolute left-0 top-full mt-1 z-20 w-60 rounded-lg border border-line bg-surface px-3 py-2 font-sans text-xs font-normal text-ink shadow-xl"
          >
            {{ p.tip }}
          </span>
        </span>
      </template>
    </div>
    <div v-if="legend" class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      <span><span class="inline-block w-2 h-2 rounded-full bg-mint mr-1.5" />commande</span>
      <span><span class="inline-block w-2 h-2 rounded-full bg-violet mr-1.5" />option</span>
      <span><span class="inline-block w-2 h-2 rounded-full bg-amber mr-1.5" />argument</span>
      <span><span class="inline-block w-2 h-2 rounded-full bg-sky mr-1.5" />symbole du shell</span>
    </div>
  </div>
</template>
