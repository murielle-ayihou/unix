// Vérifie si l'exercice est réussi, en regardant l'état réel du faux système.
import { modeString, normalize, type RunRecord, type Shell } from '@/sim'
import type { Check } from '@/types/content'

function abs(sh: Shell, p: string) {
  return normalize(p.replace(/^~(?=\/|$)/, sh.home), sh.cwd)
}

export function evaluate(check: Check, sh: Shell, rec: RunRecord | null): boolean {
  switch (check.kind) {
    case 'cwd':
      return sh.cwd === abs(sh, check.path)
    case 'exists': {
      try {
        const n = sh.fs.get(abs(sh, check.path), '/')
        return !check.type || n.type === check.type
      } catch {
        return false
      }
    }
    case 'missing':
      return !sh.fs.exists(abs(sh, check.path), '/')
    case 'output': {
      const out = rec?.output ?? ''
      if (check.equals !== undefined && out !== check.equals) return false
      if (check.includes !== undefined && !out.includes(check.includes)) return false
      if (check.excludes !== undefined && out.includes(check.excludes)) return false
      return true
    }
    case 'used':
      return !!rec?.argv0.includes(check.name)
    case 'mode': {
      try {
        return modeString(sh.fs.get(abs(sh, check.path), '/')).slice(1) === check.mode
      } catch {
        return false
      }
    }
    case 'content': {
      try {
        const n = sh.fs.get(abs(sh, check.path), '/')
        if (n.type !== 'file') return false
        if (check.equals !== undefined && n.content !== check.equals) return false
        if (check.includes !== undefined && !n.content.includes(check.includes)) return false
        return true
      } catch {
        return false
      }
    }
    case 'status':
      return rec?.status === check.code
    case 'line':
      return !!rec?.line.includes(check.includes)
    case 'errors':
      return !!rec?.errors.includes(check.includes)
    case 'var': {
      const v = sh.vars[check.name]
      if (v === undefined) return false
      if (check.exported && !sh.exported.has(check.name)) return false
      return check.equals === undefined || v === check.equals.replace(/^~/, sh.home)
    }
    case 'words': {
      const words = new Set((rec?.output ?? '').split(/\s+/).filter(Boolean))
      return (check.includes ?? []).every((w) => words.has(w)) && !(check.excludes ?? []).some((w) => words.has(w))
    }
    case 'occurs': {
      const out = rec?.output ?? ''
      return out.split(check.text).length - 1 === check.times
    }
  }
}

export function allPass(checks: Check[], sh: Shell, rec: RunRecord | null) {
  return checks.every((c) => evaluate(c, sh, rec))
}
