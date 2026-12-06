import { useCallback, useEffect, useRef, useState } from 'react'
import { Delete, Equal, History, X } from 'lucide-react'
import { evaluate, formatResult, normalizeExpr, type EvalOk } from '@/lib/time'

type HistoryEntry = { expr: string; result: string; ts: number }

const HISTORY_KEY = 'kalctime-history'
const MAX_HISTORY = 50

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : []
  } catch {
    return []
  }
}

const KEYS: { label: string; value: string; kind: 'digit' | 'op' | 'action'; span?: number }[] = [
  { label: 'C', value: 'clear', kind: 'action' },
  { label: 'back', value: 'back', kind: 'action' },
  { label: '×', value: '×', kind: 'op' },
  { label: '÷', value: '÷', kind: 'op' },
  { label: '7', value: '7', kind: 'digit' },
  { label: '8', value: '8', kind: 'digit' },
  { label: '9', value: '9', kind: 'digit' },
  { label: '−', value: '-', kind: 'op' },
  { label: '4', value: '4', kind: 'digit' },
  { label: '5', value: '5', kind: 'digit' },
  { label: '6', value: '6', kind: 'digit' },
  { label: '+', value: '+', kind: 'op' },
  { label: '1', value: '1', kind: 'digit' },
  { label: '2', value: '2', kind: 'digit' },
  { label: '3', value: '3', kind: 'digit' },
  { label: '=', value: '=', kind: 'action' },
  { label: '0', value: '0', kind: 'digit' },
  { label: ':', value: ':', kind: 'digit' },
  { label: '.', value: '.', kind: 'digit' },
]

export default function CalculatorTab() {
  const [expr, setExpr] = useState('')
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory)
  const [showHistory, setShowHistory] = useState(false)
  const [justEvaluated, setJustEvaluated] = useState(false)
  const exprRef = useRef<HTMLDivElement>(null)

  const evaluated = expr ? evaluate(expr) : null
  const liveResult: EvalOk | null = evaluated?.ok ? evaluated : null
  const liveError = evaluated && !evaluated.ok && !/Незавершённое|Пустое/.test(evaluated.error) ? evaluated.error : null

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
  }, [history])

  // Автоскролл выражения вправо при вводе
  useEffect(() => {
    const el = exprRef.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [expr])

  const commit = useCallback(() => {
    const res = evaluate(expr)
    if (!res.ok) return
    const entry = { expr: normalizeExpr(expr), result: formatResult(res), ts: Date.now() }
    setHistory((h) => [entry, ...h].slice(0, MAX_HISTORY))
    setExpr(formatResult(res))
    setJustEvaluated(true)
  }, [expr])

  const press = useCallback(
    (value: string) => {
      setJustEvaluated(false)
      if (value === 'clear') {
        setExpr('')
        return
      }
      if (value === 'back') {
        setExpr((e) => e.slice(0, -1))
        return
      }
      if (value === '=') {
        commit()
        return
      }
      setExpr((e) => {
        // Если только что посчитали и нажали цифру — начинаем заново; оператор — продолжаем от результата
        const base = justEvaluated && /[0-9:]/.test(value) ? '' : e
        const next = base + value
        // Не даём ввести два оператора подряд — заменяем
        if (/[+−×÷\-]/.test(value) && /[+−×÷\-]$/.test(base)) return base.slice(0, -1) + value
        // Двоеточие не в начале и не после оператора/двоеточия
        if (value === ':' && (/[:+−×÷\-]$/.test(base) || base === '')) return base
        // Точка — только в числе без двоеточия и не более одной
        if (value === '.') {
          const currentToken = base.match(/[^+−×÷\-]*$/)?.[0] ?? ''
          if (currentToken === '' || currentToken.includes('.') || currentToken.includes(':')) return base
        }
        return next
      })
    },
    [commit, justEvaluated],
  )

  // Физическая клавиатура
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return
      const k = ev.key
      if (/^[0-9:+*/.,-]$/.test(k)) {
        ev.preventDefault()
        press(k === ',' ? '.' : k)
      } else if (k === 'Enter' || k === '=') {
        ev.preventDefault()
        press('=')
      } else if (k === 'Backspace') {
        ev.preventDefault()
        press('back')
      } else if (k === 'Escape') {
        ev.preventDefault()
        if (showHistory) setShowHistory(false)
        else press('clear')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press, showHistory])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Дисплей */}
      <div className="relative flex flex-col justify-end gap-1 px-5 pb-4 pt-5">
        <button
          type="button"
          onClick={() => setShowHistory(true)}
          aria-label="История вычислений"
          className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full text-[var(--muted-fg)] transition-colors hover:bg-[var(--key)] hover:text-[var(--fg)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <History className="h-5 w-5" />
        </button>
        <div
          ref={exprRef}
          aria-live="polite"
          className="overflow-x-auto whitespace-nowrap font-mono text-2xl text-[var(--muted-fg)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {expr ? expr.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−') : '0:00'}
        </div>
        <div
          className={`font-mono text-5xl font-semibold tracking-tight transition-colors ${
            liveResult ? 'text-[var(--accent)]' : 'text-[var(--fg)] opacity-30'
          }`}
        >
          {liveResult ? formatResult(liveResult) : expr ? '…' : '0:00'}
        </div>
        {liveError && <div className="text-sm text-[var(--danger)]">{liveError}</div>}
      </div>

      {/* Клавиатура */}
      <div className="grid flex-1 grid-cols-4 grid-rows-5 gap-2 px-3 pb-3">
        {KEYS.slice(0, 15).map((k, i) => (
          <Key key={i} k={k} onPress={press} />
        ))}
        <Key k={KEYS[15]} onPress={press} className="row-span-2" tall />
        <Key k={KEYS[16]} onPress={press} />
        <Key k={KEYS[17]} onPress={press} />
        <Key k={KEYS[18]} onPress={press} />
      </div>

      {/* Панель истории */}
      {showHistory && (
        <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="История">
          <button
            type="button"
            aria-label="Закрыть историю"
            className="absolute inset-0 bg-black/60"
            onClick={() => setShowHistory(false)}
          />
          <div className="absolute bottom-0 right-0 top-0 flex w-full max-w-sm flex-col bg-[var(--surface)] shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="text-lg font-semibold">История</h2>
              <button
                type="button"
                aria-label="Закрыть"
                onClick={() => setShowHistory(false)}
                className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--muted-fg)] transition-colors hover:bg-[var(--key)] hover:text-[var(--fg)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 pb-4">
              {history.length === 0 && (
                <p className="px-2 py-8 text-center text-sm text-[var(--muted-fg)]">
                  Пока пусто. Посчитайте что-нибудь — например, 1:50 + 3:40.
                </p>
              )}
              <ul className="flex flex-col">
                {history.map((h) => (
                  <li key={h.ts}>
                    <button
                      type="button"
                      onClick={() => {
                        setExpr(h.result)
                        setJustEvaluated(true)
                        setShowHistory(false)
                      }}
                      className="flex w-full flex-col items-end gap-0.5 rounded-xl px-3 py-3 text-right transition-colors hover:bg-[var(--key)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    >
                      <span className="font-mono text-sm text-[var(--muted-fg)]">{h.expr}</span>
                      <span className="font-mono text-xl text-[var(--fg)]">= {h.result}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            {history.length > 0 && (
              <div className="border-t border-[var(--border)] p-3">
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="h-11 w-full rounded-xl text-sm font-medium text-[var(--danger)] transition-colors hover:bg-[var(--key)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                >
                  Очистить историю
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Key({
  k,
  onPress,
  className = '',
  tall = false,
}: {
  k: { label: string; value: string; kind: 'digit' | 'op' | 'action' }
  onPress: (v: string) => void
  className?: string
  tall?: boolean
}) {
  const base =
    'flex items-center justify-center rounded-2xl font-mono text-2xl font-medium transition-[transform,background-color] duration-100 active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--accent)] select-none touch-manipulation'
  const colors =
    k.kind === 'op'
      ? 'bg-[var(--key-op)] text-[var(--accent)] hover:bg-[var(--key-op-hover)]'
      : k.value === '='
        ? 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
        : k.kind === 'action'
          ? 'bg-[var(--key)] text-[var(--danger)] hover:bg-[var(--key-hover)]'
          : 'bg-[var(--key)] text-[var(--fg)] hover:bg-[var(--key-hover)]'
  return (
    <button
      type="button"
      onClick={() => onPress(k.value)}
      aria-label={k.value === 'back' ? 'Стереть' : k.value === 'clear' ? 'Очистить' : k.label}
      className={`${base} ${colors} ${tall ? '' : 'min-h-14'} ${className}`}
    >
      {k.value === 'back' ? <Delete className="h-6 w-6" /> : k.value === '=' ? <Equal className="h-7 w-7" /> : k.label}
    </button>
  )
}
