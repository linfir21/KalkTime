import { useMemo, useState } from 'react'
import { Check, Copy, Eraser, Sparkles } from 'lucide-react'
import { formatTime, sumTimeList, timeToDecimalHours, formatNumber } from '@/lib/time'

const EXAMPLE = '1:50 3:40 0:45 2:15 -0:30 1:05 2:25 0:55 3:10 1:30 0:40 2:05 1:15 0:50 2:35'

export default function SumListTab() {
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)

  const summary = useMemo(() => sumTimeList(text), [text])

  const copyTotal = async () => {
    try {
      await navigator.clipboard.writeText(formatTime(summary.totalSeconds))
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // буфер обмена недоступен — молча игнорируем
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 px-4 pb-4 pt-4">
      <p className="text-sm leading-relaxed text-[var(--muted-fg)]">
        Введите или вставьте времена — в строчку через пробел или столбиком, как удобно.
        Минус перед временем вычитает его. Число без двоеточия считается минутами.
      </p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="1:50 3:40 2:15"
        rows={5}
        aria-label="Список времён"
        className="w-full flex-1 resize-none rounded-2xl border border-[var(--border)] bg-[var(--key)] p-4 font-mono text-lg leading-relaxed text-[var(--fg)] placeholder:text-[var(--muted-fg)] placeholder:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
      />

      {summary.badTokens.length > 0 && (
        <div className="rounded-xl bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger)]">
          Не распознано: {summary.badTokens.join(', ')}
        </div>
      )}

      <div className="rounded-2xl bg-[var(--surface)] p-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-widest text-[var(--muted-fg)]">
              Итого · {summary.count} {plural(summary.count)}
            </div>
            <div className="mt-1 font-mono text-4xl font-semibold text-[var(--accent)]">
              {formatTime(summary.totalSeconds)}
            </div>
            <div className="mt-1 font-mono text-sm text-[var(--muted-fg)]">
              = {formatNumber(timeToDecimalHours(summary.totalSeconds))} ч
            </div>
          </div>
          <button
            type="button"
            onClick={copyTotal}
            disabled={summary.count === 0}
            className="flex h-11 items-center gap-2 rounded-xl bg-[var(--key)] px-4 text-sm font-medium transition-colors hover:bg-[var(--key-hover)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            {copied ? <Check className="h-4 w-4 text-[var(--accent)]" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Скопировано' : 'Копировать'}
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setText(EXAMPLE)}
          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--key)] text-sm font-medium transition-colors hover:bg-[var(--key-hover)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <Sparkles className="h-4 w-4" />
          Пример
        </button>
        <button
          type="button"
          onClick={() => setText('')}
          disabled={!text}
          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--key)] text-sm font-medium text-[var(--danger)] transition-colors hover:bg-[var(--key-hover)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <Eraser className="h-4 w-4" />
          Очистить
        </button>
      </div>
    </div>
  )
}

function plural(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return 'запись'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'записи'
  return 'записей'
}
