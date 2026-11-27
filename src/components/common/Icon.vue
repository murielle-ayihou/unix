<script setup lang="ts">
import {
  Activity, ArrowRightLeft, Award, ClipboardList, FlaskConical, BookOpen, Braces, Compass, Cpu, Crown, Dumbbell, FileCode, Flame, FolderPlus,
  FolderTree, Footprints, GitBranch, Info, Map, Repeat, Rocket, Search, ShieldCheck, Sparkles, Sprout, Star, Trophy, Workflow,
} from 'lucide-vue-next'
import type { Component } from 'vue'

const ICONS: Record<string, Component> = {
  Activity, ArrowRightLeft, Award, ClipboardList, FlaskConical, BookOpen, Braces, Compass, Cpu, Crown, Dumbbell, FileCode, Flame, FolderPlus,
  FolderTree, Footprints, GitBranch, Info, Map, Repeat, Rocket, Search, ShieldCheck, Sparkles, Sprout, Star, Trophy, Workflow,
}

defineProps<{ name: string }>()
</script>

<template>
  <component :is="ICONS[name] ?? Star" aria-hidden="true" />
</template>
