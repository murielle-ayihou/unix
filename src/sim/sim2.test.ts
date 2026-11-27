import { describe, expect, it } from 'vitest'
import { createHeadlessShell } from './index'

async function runAfter(before: string[], lines: string[], inputs: string[] = []) {
  const t = createHeadlessShell(undefined, inputs)
  for (const l of before) await t.sh.run(l)
  t.reset()
  for (const l of lines) await t.sh.run(l)
  return t
}

async function run(lines: string[], inputs: string[] = []) {
  const t = createHeadlessShell(undefined, inputs)
  for (const l of lines) await t.sh.run(l)
  return t
}

describe('processus', () => {
  it('ps simple montre bash et ps', async () => {
    const t = await run(['ps'])
    expect(t.stdout()).toMatch(/PID TTY +TIME CMD/)
    expect(t.stdout()).toContain('bash')
  })
  it('ps -ef', async () => {
    const t = await run(['ps -ef'])
    expect(t.stdout().split('\n')[0]).toMatch(/^UID +PID +PPID +C STIME TTY +TIME CMD$/)
    expect(t.stdout()).toContain('/sbin/init')
  })
  it('ps -eo avec tri', async () => {
    const t = await run(['ps -eo pid,comm,%cpu,%mem --sort=-%mem'])
    const lines = t.stdout().trim().split('\n')
    expect(lines[0]).toMatch(/PID COMMAND/)
    expect(lines[1]).toContain('firefox')
  })
  it('ps -A -o comm (TP 6.1)', async () => {
    const t = await run(['ps -A -o comm > aliveprocs.txt', 'cat aliveprocs.txt'])
    expect(t.stdout()).toContain('systemd\n')
    expect(t.stdout()).not.toContain('TTY')
  })
  it('ps -U root -u root -N (pas root)', async () => {
    const t = await run(['ps -U root -u root -N -o user,comm --sort=comm'])
    expect(t.stdout()).not.toMatch(/\nroot /)
    expect(t.stdout()).toContain('alice')
  })
  it('free, df, du', async () => {
    const t = await run(['free -h', 'df -h .', 'du -h --max-depth=1 "$HOME"'])
    expect(t.stdout()).toContain('Mem:')
    expect(t.stdout()).toContain('Use%')
    expect(t.stdout()).toContain('/home/alice/documents')
  })
})

describe('tâches', () => {
  it('sleep & puis jobs puis kill', async () => {
    const t = createHeadlessShell()
    t.sh.timeScale = 1
    await t.sh.run('sleep 60 &')
    expect(t.stdout()).toMatch(/^\[1\] \d+\n$/)
    t.reset()
    await t.sh.run('jobs')
    expect(t.stdout()).toContain('Running')
    expect(t.stdout()).toContain('sleep 60 &')
    t.reset()
    await t.sh.run('kill %1')
    await new Promise((r) => setTimeout(r, 150))
    await t.sh.run('jobs')
    expect(t.stdout()).toContain('Terminated')
    t.reset()
    await t.sh.run('jobs')
    expect(t.stdout()).toBe('')
  })
  it('sleep au premier plan, puis Ctrl+Z, bg, fg', async () => {
    const t = createHeadlessShell()
    t.sh.timeScale = 1
    const p = t.sh.run('sleep 2')
    await new Promise((r) => setTimeout(r, 150))
    t.sh.suspendRequested = true
    await p
    expect(t.stdout()).toContain('Stopped')
    expect(t.sh.lastStatus).toBe(148)
    t.reset()
    t.sh.timeScale = 0
    await t.sh.run('fg %1')
    expect(t.stdout()).toBe('sleep 2\n')
    expect(t.sh.lastStatus).toBe(0)
  })
  it('Ctrl+C', async () => {
    const t = createHeadlessShell()
    t.sh.timeScale = 1
    const p = t.sh.run('sleep 5')
    await new Promise((r) => setTimeout(r, 120))
    t.sh.interrupted = true
    await p
    expect(t.sh.lastStatus).toBe(130)
  })
})

describe('find', () => {
  it('find . -type f -name *.txt', async () => {
    const t = await run(["find . -type f -name '*.txt'"])
    expect(t.stdout()).toContain('./names.txt\n')
    expect(t.stdout()).toContain('./documents/cv.txt\n')
    expect(t.stdout()).not.toContain('app.log')
  })
  it('find -type d', async () => {
    const t = await run(['find . -type d'])
    expect(t.stdout()).toBe('.\n./documents\n./photos\n./shared\n')
  })
  it('find -exec', async () => {
    const t = await run(["find . -type f -name 'n*.txt' -exec wc -l {} \\;"])
    expect(t.stdout()).toContain('3 ./names.txt')
  })
  it('find -not et -o', async () => {
    const t = await run(["find documents -not \\( -name '*.txt' -o -type d \\)"])
    expect(t.stdout()).toBe('')
  })
  it('find /home avec permission refusée, et 2>/dev/null', async () => {
    const t = await run(['find /home -name secret.txt'])
    expect(t.stderr()).toContain("find: '/home/bob': Permission denied")
    t.reset()
    await t.sh.run('find /home -name secret.txt 2>/dev/null')
    expect(t.stderr()).toBe('')
  })
  it('find -user et -mtime (TP 6.5 et 6.6)', async () => {
    const t = await run(['touch nouveau.txt', 'find ~ -type f -mtime 0'])
    expect(t.stdout()).toContain('nouveau.txt')
    expect(t.stdout()).not.toContain('names.txt')
    t.reset()
    await t.sh.run('find / -type f -user "$USER" 2>/dev/null > read-only.txt')
    await t.sh.run('cat read-only.txt')
    expect(t.stdout()).toContain('/home/alice/names.txt')
    expect(t.stdout()).not.toContain('/etc/passwd')
  })
  it('mauvais prédicat', async () => {
    const t = await run(['find . -nom x'])
    expect(t.stderr()).toContain("unknown predicate `-nom'")
  })
})

describe('grep', () => {
  it('grep, -n, -r, -c, -v, -i', async () => {
    const t = await run(["grep ' ERROR ' app.log", 'grep -n DISK_FULL app.log', 'grep -c ERROR app.log', 'grep -vi error app.log'])
    expect(t.stdout()).toBe(
      '10:01 ERROR DISK_FULL\n10:02 ERROR TIMEOUT\n10:03 ERROR DISK_FULL\n2:10:01 ERROR DISK_FULL\n4:10:03 ERROR DISK_FULL\n3\n10:00 INFO STARTED\n',
    )
  })
  it('grep -r', async () => {
    const t = await run(["grep -r 'ERROR' /var/log"])
    expect(t.stdout()).toContain('/var/log/web.log:10:01 ERROR DISK_FULL')
    expect(t.stderr()).toContain('Permission denied')
  })
  it('expressions régulières', async () => {
    const t = await run(["grep 'L.*s' names.txt", "grep 'DISK.*' app.log", "grep '[1-2] ERROR' app.log"])
    expect(t.stdout()).toBe('Linus\n10:01 ERROR DISK_FULL\n10:03 ERROR DISK_FULL\n10:01 ERROR DISK_FULL\n10:02 ERROR TIMEOUT\n')
  })
  it('statut', async () => {
    const t = await run(['grep XYZ app.log', 'echo $?', 'grep ERROR nulle', 'echo $?'])
    expect(t.stdout()).toBe('1\n2\n')
  })
})

describe('redirections et tubes', () => {
  it('sort < names.txt > sorted.txt puis >>', async () => {
    const t = await run(['sort < names.txt > sorted.txt', "echo 'Zoé' >> sorted.txt", 'cat sorted.txt'])
    expect(t.stdout()).toBe('Ada\nGrace\nLinus\nZoé\n')
  })
  it('head -n 2 < names.txt', async () => {
    const t = await run(['head -n 2 < names.txt'])
    expect(t.stdout()).toBe('Linus\nAda\n')
  })
  it('ordre des redirections', async () => {
    const t = await run(['ls names.txt missing 2>&1 > out.txt'])
    expect(t.stdout()).toContain('missing')
    t.reset()
    await t.sh.run('cat out.txt')
    expect(t.stdout()).toBe('names.txt\n')
  })
  it('le pipeline du CM2', async () => {
    const t = await run(["grep ' ERROR ' app.log | cut -d ' ' -f 3 | sort | uniq -c | sort -nr"])
    expect(t.stdout()).toBe('      2 DISK_FULL\n      1 TIMEOUT\n')
  })
  it("grep ' ERROR ' < app.log | wc -l", async () => {
    const t = await run(["grep ' ERROR ' < app.log | wc -l"])
    expect(t.stdout()).toBe('3\n')
  })
  it('tee', async () => {
    const t = await run(['sort names.txt | tee sorted.txt', 'cat sorted.txt'])
    expect(t.stdout()).toBe('Ada\nGrace\nLinus\nAda\nGrace\nLinus\n')
  })
  it('sort < names.txt | head -n 2 > first-two.txt', async () => {
    const t = await run(['sort < names.txt | head -n 2 > first-two.txt', 'cat first-two.txt'])
    expect(t.stdout()).toBe('Ada\nGrace\n')
  })
  it('pipefail', async () => {
    const t = await run(['false | sort', 'echo "$?"', 'set -o pipefail', 'false | sort', 'echo "$?"'])
    expect(t.stdout()).toBe('0\n1\n')
  })
  it('who | sort; date', async () => {
    const t = await run(['who | sort; date'])
    expect(t.stdout()).toContain('alice')
    expect(t.stdout()).toMatch(/CET 20/)
  })
})

describe('TP : wget, unzip, make, prog1, prog2', () => {
  const setup = ['mkdir NUnix', 'cd NUnix', 'wget https://nunix.univ-rennes.fr/tp-files.zip', 'unzip tp-files.zip', 'mkdir tp1', 'cd files', 'export tpfiles=$(pwd)', 'cd ..', 'cp -R "$tpfiles"/* tp1', 'cd tp1', 'make']
  it('installation des fichiers', async () => {
    const t = await run(setup)
    expect(t.stderr()).toContain("saved [4823/4823]")
    t.reset()
    await t.sh.run('ls')
    expect(t.stdout()).toContain('prog1.c')
    expect(t.stdout()).toContain('prog2')
  })
  it('./prog1 avec redirections', async () => {
    const t = await runAfter(setup, ['./prog1 < d1', './prog1 < d1 > res2', 'cat res2'])
    expect(t.stdout()).toBe('BONJOUR TOUT LE MONDE\nCECI EST LE FICHIER D1\nBONJOUR TOUT LE MONDE\nCECI EST LE FICHIER D1\n')
  })
  it('./prog1 au clavier', async () => {
    const t = await runAfter(setup, ['./prog1 > res1', 'cat res1'], ['salut', 'fin%'])
    expect(t.stdout()).toBe('SALUT\nFIN\n')
  })
  it('./prog2', async () => {
    const t = await runAfter(setup, ['echo 2 | cat - d2 | ./prog2'])
    expect(t.stdout()).toBe('deuxieme partie\n')
  })
  it('ls "$tpfiles" et cat "$tpfiles/prog1.c"', async () => {
    const t = await runAfter(setup.slice(0, 8), ['ls $tpfiles', 'cat $tpfiles/prog1.c'])
    expect(t.stdout()).toContain('prog1.c')
    expect(t.stdout()).toContain('#include <stdio.h>')
  })
  it('./prog1 sans droit x', async () => {
    const t = await runAfter(setup, ['chmod u-x prog1', './prog1'])
    expect(t.stderr()).toContain('Permission denied')
  })
})

describe('divers', () => {
  it('cp -R et rm -R', async () => {
    const t = await run(['cp -R documents docs2', 'ls docs2', 'rm -R docs2', 'ls docs2'])
    expect(t.stdout()).toBe('cours.txt  cv.txt\n')
    expect(t.stderr()).toContain('No such file')
  })
  it('history -c', async () => {
    const t = await run(['ls', 'history -c', 'history'])
    expect(t.stdout().trim().endsWith('history')).toBe(true)
  })
  it('man -k', async () => {
    const t = await run(['man -k directory'])
    expect(t.stdout()).toContain('ls')
  })
  it('sed s///g', async () => {
    const t = await run(["sed 's/ERROR/ERREUR/' app.log | head -n 2", "echo 'a a a' | sed 's/a/b/g'", "echo 'a a a' | sed 's/a/b/'"])
    expect(t.stdout()).toBe('10:00 INFO STARTED\n10:01 ERREUR DISK_FULL\nb b b\nb a a\n')
  })
  it('passwd', async () => {
    const t = await run(['passwd'], ['old', 'new', 'new'])
    expect(t.stdout()).toContain('updated successfully')
  })
})
