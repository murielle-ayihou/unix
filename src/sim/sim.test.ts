import { describe, expect, it } from 'vitest'
import { createHeadlessShell } from './index'

async function run(lines: string[], inputs: string[] = []) {
  const t = createHeadlessShell(undefined, inputs)
  for (const l of lines) await t.sh.run(l)
  return t
}

describe('navigation', () => {
  it('pwd, cd, cd .., cd', async () => {
    const t = await run(['pwd', 'cd documents', 'pwd', 'cd ..', 'pwd', 'cd /etc', 'cd', 'pwd'])
    expect(t.stdout()).toBe('/home/alice\n/home/alice/documents\n/home/alice\n/home/alice\n')
  })
  it('cd ~ et $HOME', async () => {
    const t = await run(['cd /tmp', 'cd ~', 'pwd', 'echo "$HOME"', "echo '$HOME'"])
    expect(t.stdout()).toBe('/home/alice\n/home/alice\n$HOME\n')
  })
  it('cd vers un dossier inexistant', async () => {
    const t = await run(['cd nulle-part'])
    expect(t.stderr()).toBe('bash: cd: nulle-part: No such file or directory\n')
    expect(t.sh.lastStatus).toBe(1)
  })
  it('cd chez bob : permission refusée', async () => {
    const t = await run(['cd /home/bob'])
    expect(t.stderr()).toContain('Permission denied')
  })
})

describe('ls', () => {
  it('liste sans fichiers cachés', async () => {
    const t = await run(['ls'])
    expect(t.stdout()).not.toContain('.bashrc')
    expect(t.stdout()).toContain("'meeting notes.txt'")
  })
  it('-a, -la, -al et -l -a sont équivalents', async () => {
    const a = await run(['ls -la'])
    const b = await run(['ls -al'])
    const c = await run(['ls -l -a'])
    const d = await run(['ls --all -l'])
    expect(a.stdout()).toContain('.bashrc')
    expect(a.stdout()).toBe(b.stdout())
    expect(a.stdout()).toBe(c.stdout())
    expect(a.stdout()).toBe(d.stdout())
  })
  it('ls -l montre les droits', async () => {
    const t = await run(['ls -l names.txt'])
    expect(t.stdout()).toMatch(/^-rw-r--r-- 1 alice alice 16 Nov 20 09:00 names.txt\n$/)
  })
  it('ls -ld .', async () => {
    const t = await run(['ls -ld .'])
    expect(t.stdout()).toMatch(/^drwxr-xr-x \d+ alice alice 4096 .* \.\n$/)
  })
  it('option inconnue', async () => {
    const t = await run(['ls -z'])
    expect(t.stderr()).toContain("invalid option -- 'z'")
    expect(t.sh.lastStatus).toBe(2)
  })
})

describe('fichiers', () => {
  it('mkdir, touch, cp, mv, rm, rmdir', async () => {
    const t = await run([
      'mkdir practice',
      'touch practice/notes.txt',
      'cp practice/notes.txt practice/notes-copy.txt',
      'mv practice/notes-copy.txt practice/archive.txt',
      'ls practice',
      'rm practice/archive.txt',
      'rmdir practice',
    ])
    expect(t.stdout()).toBe('archive.txt  notes.txt\n')
    expect(t.stderr()).toBe('rmdir: failed to remove \'practice\': Directory not empty\n')
    t.reset()
    await t.sh.run('rm -r practice')
    await t.sh.run('ls practice')
    expect(t.stderr()).toContain('No such file or directory')
  })
  it('rm sur un dossier sans -r', async () => {
    const t = await run(['rm documents'])
    expect(t.stderr()).toBe("rm: cannot remove 'documents': Is a directory\n")
  })
  it('mkdir existant', async () => {
    const t = await run(['mkdir documents'])
    expect(t.stderr()).toBe("mkdir: cannot create directory 'documents': File exists\n")
  })
})

describe('lecture', () => {
  it('cat plusieurs fichiers', async () => {
    const t = await run(['cat first.txt second.txt'])
    expect(t.stdout()).toBe('Première ligne de first.txt\nPremière ligne de second.txt\n')
  })
  it('cat avec - lit le clavier', async () => {
    const t = await run(['cat first.txt - second.txt'], ['tapé au clavier'])
    expect(t.stdout()).toBe('Première ligne de first.txt\ntapé au clavier\nPremière ligne de second.txt\n')
  })
  it('head et tail', async () => {
    const t = await run(['head -n 2 notes.txt', 'tail -n 1 notes.txt', 'head -n2 names.txt'])
    expect(t.stdout()).toBe('Unix est une famille de systèmes.\nLinux est un noyau.\ntail affiche la fin.\nLinus\nAda\n')
  })
  it('diff', async () => {
    const t = await run(['diff old.txt new.txt'])
    expect(t.stdout()).toBe('2c2\n< poire\n---\n> kiwi\n3a4\n> cerise\n')
    expect(t.sh.lastStatus).toBe(1)
  })
  it('wc', async () => {
    const t = await run(['wc -l names.txt', 'wc -w names.txt'])
    expect(t.stdout()).toBe('3 names.txt\n3 names.txt\n')
  })
})

describe('guillemets et motifs', () => {
  it('espace dans un nom', async () => {
    const t = await run(['cat meeting notes.txt'])
    expect(t.stderr()).toContain('cat: meeting: No such file or directory')
    t.reset()
    await t.sh.run('cat "meeting notes.txt"')
    await t.sh.run("cat 'meeting notes.txt'")
    await t.sh.run('cat meeting\\ notes.txt')
    expect(t.stdout()).toBe('Réunion du lundi : réviser Unix.\n'.repeat(3))
  })
  it('printf montre chaque argument', async () => {
    const t = await run(["printf '<%s>\\n' *.txt"])
    expect(t.stdout()).toContain('<meeting notes.txt>\n')
    expect(t.stdout()).toContain('<a.txt>\n')
    t.reset()
    await t.sh.run("printf '<%s>\\n' '*.txt'")
    expect(t.stdout()).toBe('<*.txt>\n')
  })
  it('motif ? et [abc]', async () => {
    const t = await run(['ls /usr/bin/m?', 'echo /usr/bin/m[ac]'])
    expect(t.stdout()).toContain('/usr/bin/m4')
    expect(t.stdout()).toContain('/usr/bin/mc')
  })
  it('motif sans correspondance reste tel quel', async () => {
    const t = await run(["cat '*.txt'"])
    expect(t.stderr()).toBe('cat: *.txt: No such file or directory\n')
  })
  it('cat "$HOME/meeting notes.txt"', async () => {
    const t = await run(['cd /tmp', 'cat "$HOME/meeting notes.txt"'])
    expect(t.stdout()).toBe('Réunion du lundi : réviser Unix.\n')
  })
})

describe('droits', () => {
  it('chmod symbolique et numérique', async () => {
    const t = await run(['chmod u+x run.sh', 'ls -l run.sh', 'chmod 640 run.sh', 'ls -l run.sh', 'chmod u=rw,g=r,o= names.txt', 'ls -l names.txt'])
    const lines = t.stdout().split('\n')
    expect(lines[0]).toMatch(/^-rwxr--r--/)
    expect(lines[1]).toMatch(/^-rw-r-----/)
    expect(lines[2]).toMatch(/^-rw-r-----/)
  })
  it('chmod sur un fichier d’un autre', async () => {
    const t = await run(['chmod o+r /etc/shadow'])
    expect(t.stderr()).toContain('Operation not permitted')
  })
  it('id et whoami', async () => {
    const t = await run(['whoami', 'id'])
    expect(t.stdout()).toBe('alice\nuid=1000(alice) gid=1000(alice) groups=1000(alice),1001(students)\n')
  })
})

describe('redirections et tubes (base)', () => {
  it('> et >>', async () => {
    const t = await run(['echo 5 2 3 -1 > f5', 'cat f5 names.txt > f6', 'echo fin >> f6', 'cat f6'])
    expect(t.stdout()).toBe('5 2 3 -1\nLinus\nAda\nGrace\nfin\n')
  })
  it('sort names.txt > names.txt vide le fichier avant', async () => {
    const t = await run(['cat names.txt > copie.txt', 'cat copie.txt > copie.txt', 'wc -l copie.txt'])
    expect(t.stdout()).toBe('0 copie.txt\n')
  })
  it('ls | wc -l', async () => {
    const t = await run(['ls documents | wc -l'])
    expect(t.stdout()).toBe('2\n')
  })
  it('2> et 2>&1', async () => {
    const t = await run(['ls names.txt missing > all.txt 2>&1', 'cat all.txt'])
    expect(t.stdout()).toContain('names.txt')
    expect(t.stdout()).toContain('cannot access')
  })
})

describe('aide', () => {
  it('type', async () => {
    const t = await run(['type cd', 'type ls', 'type -a echo'])
    expect(t.stdout()).toBe('cd is a shell builtin\nls is /usr/bin/ls\necho is a shell builtin\necho is /usr/bin/echo\n')
  })
  it('man ls', async () => {
    const t = await run(['man ls'])
    expect(t.stdout()).toContain('list directory contents')
  })
  it('commande inconnue', async () => {
    const t = await run(['sl'])
    expect(t.stderr()).toBe('bash: sl: command not found\n')
    expect(t.sh.lastStatus).toBe(127)
  })
  it('$?', async () => {
    const t = await run(['true', 'echo "$?"', 'false', 'echo "$?"'])
    expect(t.stdout()).toBe('0\n1\n')
  })
})

describe('liens et chemins', () => {
  it('dirname, basename', async () => {
    const t = await run(['dirname /home/alice/notes.txt', 'basename /home/alice/notes.txt'])
    expect(t.stdout()).toBe('/home/alice\nnotes.txt\n')
  })
  it('ln et ln -s', async () => {
    const t = await run(['ln names.txt other.txt', 'echo Zoé >> other.txt', 'tail -n 1 names.txt', 'ln -s names.txt shortcut', 'cat shortcut', 'ls -l shortcut'])
    expect(t.stdout()).toContain('Zoé\n')
    expect(t.stdout()).toContain('shortcut -> names.txt')
  })
})
