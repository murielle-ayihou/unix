// Le monde de départ : une petite machine Linux, comme dans le cours.
import { VFS, makeDir, makeFile, type DirNode, type User } from './fs'

const T = new Date(2026, 10, 20, 9, 0).getTime()

export const ALICE: User = {
  name: 'alice',
  uid: 1000,
  groups: [
    { name: 'alice', gid: 1000 },
    { name: 'students', gid: 1001 },
  ],
}

type Spec = { [name: string]: Spec | string | { content: string; mode?: number; owner?: string; group?: string } | { dir: Spec; mode?: number; owner?: string; group?: string } }

function build(spec: Spec, owner: string, group: string, mode = 0o755): DirNode {
  const dir = makeDir(owner, group, mode, T)
  for (const [name, value] of Object.entries(spec)) {
    if (typeof value === 'string') {
      dir.children[name] = makeFile(value, owner, group, 0o644, T)
    } else if ('content' in value && typeof value.content === 'string') {
      const v = value as { content: string; mode?: number; owner?: string; group?: string }
      dir.children[name] = makeFile(v.content, v.owner ?? owner, v.group ?? group, v.mode ?? 0o644, T)
    } else if ('dir' in value && typeof value.dir === 'object') {
      const v = value as { dir: Spec; mode?: number; owner?: string; group?: string }
      dir.children[name] = build(v.dir, v.owner ?? owner, v.group ?? group, v.mode ?? 0o755)
    } else {
      dir.children[name] = build(value as Spec, owner, group)
    }
  }
  return dir
}

const BIN_NAMES = [
  'apropos', 'basename', 'bash', 'cat', 'chmod', 'cp', 'cut', 'date', 'df', 'diff', 'dirname', 'du', 'echo', 'find',
  'free', 'grep', 'head', 'id', 'info', 'less', 'ln', 'ls', 'm4', 'mail.mailutils', 'make', 'man', 'mawk', 'mpv', 'mtr', 'mc', 'mcheck.py',
  'mcookie', 'md5sum', 'mesg', 'mkdir', 'mkfifo', 'mktemp', 'more', 'mount', 'mount.nfs', 'mt', 'mtrace.pl', 'mv', 'printf',
  'ps', 'pwd', 'rm', 'rmdir', 'sed', 'sleep', 'sort', 'tail', 'tee', 'top', 'touch', 'true', 'false', 'type', 'uniq', 'wc',
  'whoami',
]

export function createWorld(): { fs: VFS; home: string } {
  const bin: Spec = {}
  for (const n of BIN_NAMES) bin[n] = { content: '(programme compilé)\n', mode: 0o755 }

  const root = build(
    {
      bin: { dir: {}, mode: 0o755 },
      dev: { dir: { sdb1: { content: '', mode: 0o660, group: 'disk' }, null: { content: '', mode: 0o666 } } },
      etc: {
        dir: {
          hostname: 'racine\n',
          passwd: 'root:x:0:0:root:/root:/bin/bash\nalice:x:1000:1000:Alice:/home/alice:/bin/bash\nbob:x:1002:1002:Bob:/home/bob:/bin/bash\n',
          shadow: { content: 'root:*:20000:0:99999:7:::\n', mode: 0o640, group: 'shadow' },
          'rc.conf': { content: '# configuration de démarrage\n', mode: 0o640 },
          'bash.bashrc': '# configuration de Bash pour tous les utilisateurs\n',
        },
      },
      home: {
        dir: {
          alice: {
            owner: 'alice',
            group: 'alice',
            mode: 0o755,
            dir: {
              '.bashrc': { content: '# ma configuration de Bash\nalias ll="ls -l"\n', owner: 'alice', group: 'alice' },
              'notes.txt': {
                content: 'Unix est une famille de systèmes.\nLinux est un noyau.\nBash est un shell.\nUn shell lit mes commandes.\nLe terminal affiche le résultat.\nls liste un dossier.\ncd change de dossier.\npwd affiche le dossier courant.\nmkdir crée un dossier.\ncat affiche un fichier.\nhead affiche le début.\ntail affiche la fin.\n',
                owner: 'alice',
                group: 'alice',
              },
              'names.txt': { content: 'Linus\nAda\nGrace\n', owner: 'alice', group: 'alice' },
              'app.log': {
                content: '10:00 INFO STARTED\n10:01 ERROR DISK_FULL\n10:02 ERROR TIMEOUT\n10:03 ERROR DISK_FULL\n',
                owner: 'alice',
                group: 'alice',
              },
              'meeting notes.txt': { content: 'Réunion du lundi : réviser Unix.\n', owner: 'alice', group: 'alice' },
              'a.txt': { content: 'Contenu de a.txt\n', owner: 'alice', group: 'alice' },
              'first.txt': { content: 'Première ligne de first.txt\n', owner: 'alice', group: 'alice' },
              'second.txt': { content: 'Première ligne de second.txt\n', owner: 'alice', group: 'alice' },
              'old.txt': { content: 'pomme\npoire\nbanane\n', owner: 'alice', group: 'alice' },
              'new.txt': { content: 'pomme\nkiwi\nbanane\ncerise\n', owner: 'alice', group: 'alice' },
              'run.sh': { content: '#!/bin/bash\necho "Hello, MIAGE"\n', owner: 'alice', group: 'alice', mode: 0o644 },
              documents: {
                owner: 'alice',
                group: 'alice',
                dir: {
                  'cv.txt': { content: 'Alice, étudiante en L3 MIAGE.\n', owner: 'alice', group: 'alice' },
                  'cours.txt': { content: 'CM1 : fichiers, chemins et droits.\n', owner: 'alice', group: 'alice' },
                },
              },
              photos: { owner: 'alice', group: 'alice', dir: {} },
              shared: {
                owner: 'alice',
                group: 'students',
                mode: 0o740,
                dir: { 'notes.txt': { content: 'Notes partagées du groupe.\n', owner: 'alice', group: 'students', mode: 0o640 } },
              },
            },
          },
          bob: {
            owner: 'bob',
            group: 'bob',
            mode: 0o750,
            dir: { 'secret.txt': { content: 'Le journal intime de Bob.\n', owner: 'bob', group: 'bob', mode: 0o600 } },
          },
        },
      },
      media: { dir: {} },
      mnt: { dir: {} },
      opt: { dir: {} },
      proc: { dir: { uptime: '12345.67 23456.78\n', meminfo: 'MemTotal:  8000000 kB\nMemAvailable:  5200000 kB\n' } },
      root: { dir: {}, mode: 0o700 },
      run: { dir: {} },
      sys: { dir: {} },
      tmp: { dir: {}, mode: 0o777 },
      usr: {
        dir: {
          bin: { dir: bin },
          lib: { dir: {} },
          local: { dir: { bin: { dir: {} } } },
          share: { dir: {} },
        },
      },
      var: {
        dir: {
          lib: { dir: {} },
          log: {
            dir: {
              syslog: { content: 'Nov 20 09:00:01 racine systemd[1]: Started Daily cleanup.\n', mode: 0o640, group: 'adm' },
              'auth.log': { content: 'Nov 20 09:00:02 racine sshd: Accepted password for alice\n', mode: 0o640, group: 'adm' },
              'web.log': '10:00 INFO STARTED\n10:01 ERROR DISK_FULL\n10:02 WARN SLOW_REQUEST\n10:04 INFO GET https://www.univ-rennes1.fr/\n',
            },
          },
        },
      },
    },
    'root',
    'root',
  )
  return { fs: new VFS(root, structuredClone(ALICE)), home: '/home/alice' }
}
