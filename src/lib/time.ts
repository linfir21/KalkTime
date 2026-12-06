// Ядро калькулятора времени.
// Внутреннее представление — секунды. Время: "ч:мм" или "ч:мм:сс".
// В операциях + и − число без двоеточия трактуется как минуты.
// В × и ÷ второй операнд — обычное число (множитель/делитель).

export type EvalOk = { ok: true; kind: 'time' | 'number'; seconds: number; value: number }
export type EvalErr = { ok: false; error: string }
export type EvalResult = EvalOk | EvalErr

export function normalizeExpr(expr: string): string {
  return expr
    .replace(/,/g, '.')
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/[−–]/g, '-')
    .replace(/\s+/g, '')
}

type Operand = { seconds: number; isTime: boolean }

// forceNumber: в контексте ×/÷ правый операнд должен быть числом, не временем
function parseOperand(tok: string, forceNumber: boolean): Operand | null {
  if (!tok) return null
  if (tok.includes(':')) {
    if (forceNumber) return null
    const parts = tok.split(':')
    if (parts.length < 2 || parts.length > 3) return null
    const [h, m, s = '0'] = parts
    if (!/^\d+$/.test(h) || !/^\d{1,2}$/.test(m) || !/^\d{1,2}$/.test(s)) return null
    const mi = Number(m)
    const si = Number(s)
    if (mi > 59 || si > 59) return null
    return { seconds: Number(h) * 3600 + mi * 60 + si, isTime: true }
  }
  if (!/^\d+(\.\d+)?$/.test(tok)) return null
  const n = parseFloat(tok)
  // В контексте времени число без двоеточия = минуты
  return { seconds: forceNumber ? n : n * 60, isTime: false }
}

export function evaluate(raw: string): EvalResult {
  const expr = normalizeExpr(raw)
  if (!expr) return { ok: false, error: 'Пустое выражение' }

  const tokens = expr.split(/([+\-×÷])/).filter((t) => t !== '')
  if (tokens.length === 0) return { ok: false, error: 'Пустое выражение' }

  // Унарный минус в начале: "-1:30 + 2:00"
  let negateFirst = false
  if (tokens[0] === '-') {
    negateFirst = true
    tokens.shift()
  } else if (tokens[0] === '+' || tokens[0] === '×' || tokens[0] === '÷') {
    return { ok: false, error: 'Выражение не может начинаться с оператора' }
  }
  if (tokens.length === 0 || tokens.length % 2 === 0) {
    return { ok: false, error: 'Незавершённое выражение' }
  }

  const first = parseOperand(tokens[0], false)
  if (!first) return { ok: false, error: `Не понимаю «${tokens[0]}»` }
  let acc: Operand = { seconds: negateFirst ? -first.seconds : first.seconds, isTime: first.isTime }

  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i]
    const rightTok = tokens[i + 1]
    const asNumber = op === '×' || op === '÷'
    const right = parseOperand(rightTok, asNumber && acc.isTime)
    if (!right) {
      return {
        ok: false,
        error: asNumber
          ? `После ${op} нужно число без двоеточия`
          : `Не понимаю «${rightTok}»`,
      }
    }
    switch (op) {
      case '+':
        acc = { seconds: acc.seconds + right.seconds, isTime: true }
        break
      case '-':
        acc = { seconds: acc.seconds - right.seconds, isTime: true }
        break
      case '×':
        acc = { seconds: acc.seconds * (right.isTime ? right.seconds / 60 : right.seconds), isTime: acc.isTime }
        break
      case '÷': {
        const divisor = right.isTime ? right.seconds / 60 : right.seconds
        if (divisor === 0) return { ok: false, error: 'Деление на ноль' }
        acc = { seconds: acc.seconds / divisor, isTime: acc.isTime }
        break
      }
    }
  }

  return acc.isTime
    ? { ok: true, kind: 'time', seconds: acc.seconds, value: acc.seconds }
    : { ok: true, kind: 'number', seconds: acc.seconds, value: acc.seconds / 60 }
}

export function formatTime(totalSeconds: number): string {
  const neg = totalSeconds < 0
  const s = Math.round(Math.abs(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(sec).padStart(2, '0')
  return (neg ? '−' : '') + (sec ? `${h}:${mm}:${ss}` : `${h}:${mm}`)
}

export function formatNumber(n: number): string {
  const r = Math.round(n * 100) / 100
  return String(r).replace('.', ',')
}

export function formatResult(res: EvalOk): string {
  return res.kind === 'time' ? formatTime(res.seconds) : formatNumber(res.value)
}

// Сумма списка: значения разделяются переносом строки, пробелом или точкой с запятой.
export type ListSummary = {
  totalSeconds: number
  count: number
  badTokens: string[]
}

export function sumTimeList(text: string): ListSummary {
  const tokens = text.split(/[\s;]+/).filter(Boolean)
  let total = 0
  let count = 0
  const badTokens: string[] = []
  for (const raw of tokens) {
    const token = raw.replace(/,/g, '.').replace(/[−–]/g, '-').replace(/\.+$/, '')
    const neg = token.startsWith('-')
    const body = neg ? token.slice(1) : token
    const parsed = parseOperand(body, false)
    if (!parsed) {
      badTokens.push(raw)
      continue
    }
    total += neg ? -parsed.seconds : parsed.seconds
    count += 1
  }
  return { totalSeconds: total, count, badTokens }
}

// Конвертер
export function timeToDecimalHours(seconds: number): number {
  return Math.round((seconds / 3600) * 10000) / 10000
}

export function decimalHoursToTime(hours: number): number {
  return Math.round(hours * 3600)
}
