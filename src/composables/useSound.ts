// Sons générés en code avec la Web Audio API : aucun fichier audio.
import { useSettings } from '@/stores/settings'

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

type Note = { f: number; t: number; d: number; type?: OscillatorType; g?: number }

function play(notes: Note[]) {
  const a = audio()
  if (!a) return
  const now = a.currentTime
  for (const n of notes) {
    const osc = a.createOscillator()
    const gain = a.createGain()
    osc.type = n.type ?? 'sine'
    osc.frequency.setValueAtTime(n.f, now + n.t)
    const peak = n.g ?? 0.12
    gain.gain.setValueAtTime(0.0001, now + n.t)
    gain.gain.exponentialRampToValueAtTime(peak, now + n.t + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d)
    osc.connect(gain).connect(a.destination)
    osc.start(now + n.t)
    osc.stop(now + n.t + n.d + 0.05)
  }
}

export const SOUNDS = {
  success: () => play([{ f: 660, t: 0, d: 0.12 }, { f: 990, t: 0.08, d: 0.18 }]),
  error: () => play([{ f: 220, t: 0, d: 0.16, type: 'triangle', g: 0.1 }, { f: 180, t: 0.1, d: 0.2, type: 'triangle', g: 0.08 }]),
  key: () => play([{ f: 1200, t: 0, d: 0.03, type: 'square', g: 0.015 }]),
  badge: () => play([{ f: 523, t: 0, d: 0.14 }, { f: 659, t: 0.1, d: 0.14 }, { f: 784, t: 0.2, d: 0.14 }, { f: 1047, t: 0.3, d: 0.3 }]),
  level: () =>
    play([
      { f: 392, t: 0, d: 0.16, type: 'triangle' },
      { f: 523, t: 0.12, d: 0.16, type: 'triangle' },
      { f: 659, t: 0.24, d: 0.16, type: 'triangle' },
      { f: 784, t: 0.36, d: 0.4, type: 'triangle' },
      { f: 1047, t: 0.36, d: 0.4, g: 0.06 },
    ]),
  complete: () => play([{ f: 587, t: 0, d: 0.12 }, { f: 880, t: 0.1, d: 0.25 }]),
  click: () => play([{ f: 880, t: 0, d: 0.05, g: 0.04 }]),
}

export type SoundName = keyof typeof SOUNDS

export function useSound() {
  const settings = useSettings()
  return (name: SoundName) => {
    if (settings.sound) SOUNDS[name]()
  }
}
