// Types du contenu pédagogique

export type Check =
  | { kind: 'cwd'; path: string }
  | { kind: 'exists'; path: string; type?: 'file' | 'dir' }
  | { kind: 'missing'; path: string }
  | { kind: 'output'; includes?: string; equals?: string; excludes?: string }
  | { kind: 'used'; name: string }
  | { kind: 'mode'; path: string; mode: string }
  | { kind: 'content'; path: string; equals?: string; includes?: string }
  | { kind: 'status'; code: number }
  | { kind: 'line'; includes: string }
  | { kind: 'errors'; includes: string }
  | { kind: 'var'; name: string; equals?: string; exported?: boolean }
  | { kind: 'words'; includes?: string[]; excludes?: string[] }
  | { kind: 'occurs'; text: string; times: number }

export type Exercise = {
  id: string
  prompt: string
  hints: [string, string, string]
  solution: string
  explain: string
  checks: Check[]
  setup?: string[]
  cwd?: string
}

export type Block =
  | { type: 'text'; title?: string; body: string }
  | { type: 'analogy'; body: string }
  | { type: 'command'; cmd: string; explain: string; output?: string; tips?: Record<string, string> }
  | { type: 'table'; title?: string; headers: string[]; rows: string[][] }
  | { type: 'tree'; title?: string; lines: string; caption?: string }
  | { type: 'pitfall'; body: string }
  | { type: 'tip'; body: string }
  | { type: 'exercise'; exercise: Exercise }
  | { type: 'choice'; id: string; question: string; options: string[]; answer: number; explain: string }
  | { type: 'summary'; points: string[] }

export type Lesson = {
  id: string
  title: string
  minutes: number
  source: string
  advanced?: boolean
  blocks: Block[]
}

export type Chapter = {
  id: string
  num: number
  title: string
  subtitle: string
  icon: string
  stage: number
  lessons: Lesson[]
}
