// Format « normal » de diff : 2c2, 3a4, 5d4…

type Op = { kind: '=' | '-' | '+'; a?: string; b?: string }

function lcsOps(a: string[], b: string[]): Op[] {
  const n = a.length
  const m = b.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const ops: Op[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push({ kind: '=', a: a[i] })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) ops.push({ kind: '-', a: a[i++] })
    else ops.push({ kind: '+', b: b[j++] })
  }
  while (i < n) ops.push({ kind: '-', a: a[i++] })
  while (j < m) ops.push({ kind: '+', b: b[j++] })
  return ops
}

const range = (start: number, end: number) => (start === end ? `${start}` : `${start},${end}`)

export function diffLines(a: string[], b: string[]): string {
  const ops = lcsOps(a, b)
  let out = ''
  let ia = 0
  let ib = 0
  let k = 0
  while (k < ops.length) {
    if (ops[k].kind === '=') {
      ia++
      ib++
      k++
      continue
    }
    const del: string[] = []
    const add: string[] = []
    while (k < ops.length && ops[k].kind !== '=') {
      if (ops[k].kind === '-') del.push(ops[k].a!)
      else add.push(ops[k].b!)
      k++
    }
    if (del.length && add.length) {
      out += `${range(ia + 1, ia + del.length)}c${range(ib + 1, ib + add.length)}\n`
      out += del.map((l) => `< ${l}\n`).join('') + '---\n' + add.map((l) => `> ${l}\n`).join('')
    } else if (del.length) {
      out += `${range(ia + 1, ia + del.length)}d${ib}\n` + del.map((l) => `< ${l}\n`).join('')
    } else {
      out += `${ia}a${range(ib + 1, ib + add.length)}\n` + add.map((l) => `> ${l}\n`).join('')
    }
    ia += del.length
    ib += add.length
  }
  return out
}
