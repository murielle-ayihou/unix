<script setup lang="ts">
import { computed, markRaw, nextTick, onMounted, ref, shallowRef } from 'vue'
import { Lightbulb } from 'lucide-vue-next'
import { createShell, Interrupt, type RunRecord, type Shell } from '@/sim'
import type { VFS } from '@/sim'
import { explainError } from '@/sim/explain'
import { tokenize } from '@/sim/lexer'

type World = { fs: VFS; home: string; cwd?: string }

const props = withDefaults(
  defineProps<{
    world?: () => World
    shell?: Shell
    height?: string
    welcome?: string
    compact?: boolean
    setup?: string[]
  }>(),
  { height: 'h-80', compact: false },
)

const emit = defineEmits<{ ran: [record: RunRecord, shell: Shell] }>()

type Line = { id: number; kind: 'cmd' | 'out' | 'err' | 'in' | 'explain' | 'info'; text: string; prompt?: string; open?: boolean }

const lines = ref<Line[]>([])
const input = ref('')
const busy = ref(false)
const awaitingRead = ref(false)
const scroller = ref<HTMLElement | null>(null)
const inputEl = ref<HTMLInputElement | null>(null)
const version = ref(0)
let uid = 0
let histIndex = -1
let readResolver: ((v: string | null) => void) | null = null
let readRejecter: ((e: unknown) => void) | null = null

function push(kind: Line['kind'], text: string, extra: Partial<Line> = {}) {
  lines.value.push({ id: ++uid, kind, text, ...extra })
  if (lines.value.length > 400) lines.value.splice(0, lines.value.length - 400)
}

function write(text: string, stream: 'out' | 'err') {
  const parts = text.split('\n')
  parts.forEach((part, i) => {
    const isLast = i === parts.length - 1
    if (isLast && part === '') return
    const last = lines.value[lines.value.length - 1]
    if (last && last.kind === stream && last.open) last.text += part
    else push(stream, part, { open: true })
    if (!isLast) lines.value[lines.value.length - 1].open = false
  })
  scrollDown()
}

const shell = shallowRef<Shell>(
  markRaw(
    props.shell ??
      createShell(
        {
          write,
          readLine: () =>
            new Promise((resolve, reject) => {
              awaitingRead.value = true
              readResolver = resolve
              readRejecter = reject
              focus()
            }),
          clear: () => (lines.value = []),
        },
        props.world?.(),
      ),
  ),
)

if (props.shell) {
  // shell fourni par le parent : on branche notre affichage dessus
  props.shell.io = {
    write,
    readLine: () =>
      new Promise((resolve, reject) => {
        awaitingRead.value = true
        readResolver = resolve
        readRejecter = reject
        focus()
      }),
    clear: () => (lines.value = []),
  }
}

const prompt = computed(() => {
  void version.value
  return shell.value.prompt()
})

function scrollDown() {
  nextTick(() => {
    if (scroller.value) scroller.value.scrollTop = scroller.value.scrollHeight
  })
}

function focus() {
  nextTick(() => inputEl.value?.focus({ preventScroll: true }))
}

async function runCommand(line: string, opts: { echo?: boolean; silent?: boolean } = {}) {
  if (busy.value) return
  const sh = shell.value
  if (opts.echo !== false) push('cmd', line, { prompt: sh.prompt() })
  busy.value = true
  histIndex = -1
  try {
    await sh.run(line, { record: !opts.silent })
  } finally {
    busy.value = false
    awaitingRead.value = false
  }
  const rec = sh.lastRun
  if (rec && rec.errors) {
    const fr = explainError(rec.errors)
    if (fr) push('explain', fr)
  }
  version.value++
  scrollDown()
  if (rec && !opts.silent) emit('ran', rec, sh)
  focus()
}

async function onEnter() {
  if (awaitingRead.value && readResolver) {
    const text = input.value
    push('in', text)
    input.value = ''
    awaitingRead.value = false
    const r = readResolver
    readResolver = null
    r(text)
    scrollDown()
    return
  }
  if (busy.value) return
  const line = input.value
  input.value = ''
  if (!line.trim()) {
    push('cmd', '', { prompt: shell.value.prompt() })
    scrollDown()
    return
  }
  await runCommand(line)
}

function interrupt() {
  if (awaitingRead.value && readRejecter) {
    push('in', input.value + '^C')
    input.value = ''
    awaitingRead.value = false
    const r = readRejecter
    readRejecter = null
    readResolver = null
    r(new Interrupt())
    return
  }
  if (busy.value) {
    shell.value.interrupted = true
    return
  }
  push('cmd', input.value + '^C', { prompt: shell.value.prompt() })
  input.value = ''
  scrollDown()
}

function suspend() {
  if (busy.value && !awaitingRead.value) shell.value.suspendRequested = true
}

function endOfInput() {
  if (awaitingRead.value && readResolver && input.value === '') {
    awaitingRead.value = false
    const r = readResolver
    readResolver = null
    r(null)
  }
}

function historyMove(dir: 1 | -1) {
  const h = shell.value.history
  if (!h.length || awaitingRead.value) return
  if (histIndex === -1) histIndex = h.length
  histIndex = Math.min(h.length, Math.max(0, histIndex + (dir === -1 ? -1 : 1)))
  input.value = histIndex === h.length ? '' : h[histIndex]
  nextTick(() => inputEl.value?.setSelectionRange(input.value.length, input.value.length))
}

function commonPrefix(items: string[]) {
  if (!items.length) return ''
  let p = items[0]
  for (const s of items) while (!s.startsWith(p)) p = p.slice(0, -1)
  return p
}

function complete() {
  const sh = shell.value
  const text = input.value
  const m = /(\S*)$/.exec(text)!
  const word = m[1]
  const before = text.slice(0, text.length - word.length)
  const isFirst = before.trim() === '' || /[|;&]\s*$/.test(before)
  let candidates: string[] = []
  let base = ''
  if (isFirst && !word.includes('/')) {
    candidates = sh.knownCommands().filter((c) => c.startsWith(word)).map((c) => c + ' ')
  } else {
    const unq = word.replace(/^["']/, '')
    const slash = unq.lastIndexOf('/')
    const dirPart = slash >= 0 ? unq.slice(0, slash + 1) : ''
    const prefix = slash >= 0 ? unq.slice(slash + 1) : unq
    base = word.slice(0, word.length - unq.length) + dirPart
    try {
      const dirPath = dirPart === '' ? '.' : dirPart.replace(/^~/, sh.home)
      const node = sh.fs.get(dirPath, sh.cwd)
      if (node.type === 'dir' && sh.fs.can(node, 4)) {
        candidates = sh.fs
          .listDir(node)
          .filter((n) => n.startsWith(prefix) && (prefix.startsWith('.') || !n.startsWith('.')))
          .map((n) => {
            const child = node.children[n]
            const isDir = child.type === 'dir'
            const safe = n.includes(' ') ? n.replace(/ /g, '\\ ') : n
            return safe + (isDir ? '/' : ' ')
          })
      }
    } catch {
      candidates = []
    }
    candidates = candidates.map((c) => base + c)
  }
  if (candidates.length === 1) {
    input.value = before + candidates[0]
  } else if (candidates.length > 1) {
    const cp = commonPrefix(candidates)
    if (cp.length > word.length) input.value = before + cp
    else {
      push('cmd', text, { prompt: sh.prompt() })
      push('info', candidates.map((c) => c.slice(base.length).trimEnd()).join('    '))
      scrollDown()
    }
  }
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Tab') {
    e.preventDefault()
    if (!awaitingRead.value) complete()
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    historyMove(-1)
  } else if (e.key === 'ArrowDown') {
    e.preventDefault()
    historyMove(1)
  } else if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
    if (window.getSelection()?.toString()) return
    e.preventDefault()
    interrupt()
  } else if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) {
    e.preventDefault()
    suspend()
  } else if (e.ctrlKey && (e.key === 'd' || e.key === 'D')) {
    e.preventDefault()
    endOfInput()
  } else if (e.ctrlKey && (e.key === 'l' || e.key === 'L')) {
    e.preventDefault()
    lines.value = []
  }
}

function insert(text: string) {
  const el = inputEl.value
  if (!el) {
    input.value += text
    return
  }
  const start = el.selectionStart ?? input.value.length
  const end = el.selectionEnd ?? input.value.length
  input.value = input.value.slice(0, start) + text + input.value.slice(end)
  nextTick(() => {
    el.focus()
    el.setSelectionRange(start + text.length, start + text.length)
  })
}

const helperKeys = [
  { label: 'Tab', act: () => complete() },
  { label: '↑', act: () => historyMove(-1) },
  { label: '/', act: () => insert('/') },
  { label: '-', act: () => insert('-') },
  { label: '~', act: () => insert('~') },
  { label: '.', act: () => insert('.') },
  { label: '*', act: () => insert('*') },
  { label: '|', act: () => insert(' | ') },
  { label: '>', act: () => insert(' > ') },
  { label: '<', act: () => insert(' < ') },
  { label: '"', act: () => insert('"') },
  { label: "'", act: () => insert("'") },
  { label: '$', act: () => insert('$') },
  { label: 'Ctrl+C', act: () => interrupt() },
  { label: 'Ctrl+D', act: () => endOfInput() },
  { label: 'Ctrl+Z', act: () => suspend() },
  { label: '&', act: () => insert(' &') },
]

// Coloration de la ligne tapée
function highlight(line: string): { text: string; cls: string }[] {
  try {
    const tokens = tokenize(line)
    const out: { text: string; cls: string }[] = []
    let expectCmd = true
    let rest = line
    for (const t of tokens) {
      const raw = t.kind === 'word' ? t.raw : t.op
      const idx = rest.indexOf(raw)
      if (idx < 0) break
      if (idx > 0) out.push({ text: rest.slice(0, idx), cls: '' })
      let cls = 'text-[#fbbf77]'
      if (t.kind === 'op') {
        cls = 'text-[#7cc4ff]'
        if (['|', ';', '&&', '||', '&'].includes(t.op)) expectCmd = true
      } else if (expectCmd) {
        cls = 'text-[#4fd1a5] font-semibold'
        expectCmd = false
      } else if (raw.startsWith('-')) cls = 'text-[#c4b5fd]'
      out.push({ text: raw, cls })
      rest = rest.slice(idx + raw.length)
    }
    if (rest) out.push({ text: rest, cls: '' })
    return out
  } catch {
    return [{ text: line, cls: '' }]
  }
}

function promptParts(p: string) {
  const m = /^([^@]+@[^:]+):(.*)\$ $/.exec(p)
  if (!m) return { user: p, path: '' }
  return { user: m[1], path: m[2] }
}

onMounted(async () => {
  if (props.welcome) push('info', props.welcome)
  if (props.setup?.length) {
    for (const cmd of props.setup) await shell.value.run(cmd, { record: false })
    lines.value = props.welcome ? lines.value.slice(0, 1) : []
    version.value++
  }
})

defineExpose({
  shell,
  runCommand,
  version,
  typeCommand: (cmd: string) => {
    input.value = cmd
    focus()
  },
  focus,
})
</script>

<template>
  <div
    class="rounded-2xl overflow-hidden border border-line bg-term text-[#dfe6f3] flex flex-col shadow-[0_10px_40px_-20px_rgba(0,0,0,0.6)]"
    :class="height"
    @click="focus"
  >
    <div v-if="!compact" class="flex items-center gap-2 px-4 py-2.5 border-b border-white/5 bg-white/[0.02] shrink-0">
      <span class="w-3 h-3 rounded-full bg-[#ff5f57]" />
      <span class="w-3 h-3 rounded-full bg-[#febc2e]" />
      <span class="w-3 h-3 rounded-full bg-[#28c840]" />
      <span class="ml-3 text-xs text-white/40 font-mono truncate">bash · {{ prompt.trim().replace(/\$$/, '') }}</span>
    </div>
    <div
      ref="scroller"
      class="flex-1 overflow-y-auto px-4 py-3 font-mono text-[13.5px] leading-relaxed"
      role="log"
      aria-live="polite"
      aria-label="Sortie du terminal"
    >
      <div v-for="l in lines" :key="l.id" class="whitespace-pre-wrap break-words">
        <template v-if="l.kind === 'cmd'">
          <span class="text-[#4fd1a5]">{{ promptParts(l.prompt ?? '').user }}</span><span class="text-white/50">:</span><span class="text-[#7cc4ff]">{{ promptParts(l.prompt ?? '').path }}</span><span class="text-white/50">$ </span>
          <span v-for="(p, i) in highlight(l.text)" :key="i" :class="p.cls">{{ p.text }}</span>
        </template>
        <span v-else-if="l.kind === 'err'" class="text-[#ff8a8a]">{{ l.text }}</span>
        <span v-else-if="l.kind === 'in'" class="text-white">{{ l.text }}</span>
        <span v-else-if="l.kind === 'info'" class="text-white/55">{{ l.text }}</span>
        <div
          v-else-if="l.kind === 'explain'"
          class="my-1.5 flex gap-2 items-start rounded-lg bg-[#fbbf77]/10 border border-[#fbbf77]/25 px-3 py-2 font-sans text-[13px] text-[#fde3c0]"
        >
          <Lightbulb class="w-4 h-4 shrink-0 mt-0.5 text-[#fbbf77]" aria-hidden="true" />
          <span>{{ l.text }}</span>
        </div>
        <span v-else>{{ l.text }}</span>
      </div>
      <div class="flex items-baseline whitespace-pre">
        <template v-if="!busy && !awaitingRead">
          <span class="text-[#4fd1a5]">{{ promptParts(prompt).user }}</span><span class="text-white/50">:</span><span class="text-[#7cc4ff]">{{ promptParts(prompt).path }}</span><span class="text-white/50">$ </span>
        </template>
        <input
          v-show="!busy || awaitingRead"
          ref="inputEl"
          v-model="input"
          class="flex-1 min-w-0 bg-transparent outline-none border-none text-white caret-[#4fd1a5] focus-visible:outline-none"
          style="outline: none"
          autocomplete="off"
          autocapitalize="off"
          autocorrect="off"
          spellcheck="false"
          :aria-label="awaitingRead ? 'Saisie pour le programme' : 'Tape une commande'"
          enterkeyhint="send"
          @keydown.enter.prevent="onEnter"
          @keydown="onKey"
        />
      </div>
    </div>
    <div class="flex gap-1.5 overflow-x-auto px-2 py-2 border-t border-white/5 bg-white/[0.02] md:hidden shrink-0" @click.stop>
      <button
        v-for="k in helperKeys"
        :key="k.label"
        type="button"
        class="shrink-0 px-2.5 py-1.5 rounded-md bg-white/5 text-white/80 font-mono text-xs active:bg-white/15"
        @mousedown.prevent
        @click="k.act()"
      >
        {{ k.label }}
      </button>
    </div>
  </div>
</template>
