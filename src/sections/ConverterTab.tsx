import { useMemo, useState } from 'react'
import { ArrowDown } from 'lucide-react'
import { decimalHoursToTime, formatNumber, formatTime, normalizeExpr, timeToDecimalHours } from '@/lib/time'

// Парсинг времени для конвертера: "5:30", "5:30:15", "90" (минуты)
function parseTimeInput(raw: string): number | null {
  const s = normalizeExpr(raw.trim())
  if (!s) return null
  if (s.includes(':')) {
    const parts = s.split(':')
    if (parts.length < 2 || parts.length > 3) return null
    const [h, m, sec = '0'] = parts
    if (!/^\d+$/.test(h) || !/^\d{1,2}$/.test(m) || !/^\d{1,2}$/.test(sec)) return null
    if (Number(m) > 59 || Number(sec) > 59) return null
    return Number(h) * 3600 + Number(m) * 60 + Number(sec)
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null
  return parseFloat(s) * 60
}

export default function ConverterTab() {
  const [timeInput, setTimeInput] = useState('')
  const [decimalInput, setDecimalInput] = useState('')

  const seconds = useMemo(() => parseTimeInput(timeInput), [timeInput])
  const decimal = useMemo(() => {
    const s = decimalInput.trim().replace(',', '.')
    if (!s) return null
    if (!/^-?\d+(\.\d+)?$/.test(s)) return null
    return parseFloat(s)
  }, [decimalInput])

  const timeInvalid = timeInput.trim() !== '' && seconds === null
  const decimalInvalid = decimalInput.trim() !== '' && decimal === null

  return (
    <div className="flex flex-col gap-6 px-4 pb-6 pt-4">
      {/* Время → десятичные часы */}
      <section className="rounded-2xl bg-[var(--surface)] p-5">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-[var(--muted-fg)]">
          Время → часы
        </h2>
        <label className="mt-4 block">
          <span className="text-sm text-[var(--muted-fg)]">Время (ч:мм)</span>
          <input
            type="text"
            inputMode="decimal"
            value={timeInput}
            onChange={(e) => setTimeInput(e.target.value)}
            placeholder="5:30"
            aria-label="Время в формате часы двоеточие минуты"
            aria-invalid={timeInvalid}
            className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--key)] px-4 py-3 font-mono text-2xl text-[var(--fg)] placeholder:text-[var(--muted-fg)] placeholder:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          />
        </label>
        <div className="my-3 flex justify-center text-[var(--muted-fg)]">
          <ArrowDown className="h-5 w-5" />
        </div>
        <div className="rounded-xl bg-[var(--key)] px-4 py-3">
          {timeInvalid ? (
            <span className="text-sm text-[var(--danger)]">Формат: ч:мм, например 5:30</span>
          ) : seconds !== null ? (
            <div className="flex flex-wrap items-baseline gap-x-4">
              <span className="font-mono text-2xl font-semibold text-[var(--accent)]">
                {formatNumber(timeToDecimalHours(seconds))} ч
              </span>
              <span className="font-mono text-sm text-[var(--muted-fg)]">
                {Math.round(seconds / 60)} мин
              </span>
            </div>
          ) : (
            <span className="font-mono text-2xl text-[var(--muted-fg)] opacity-50">0 ч</span>
          )}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[var(--muted-fg)]">
          Для табелей и расчёта оплаты: 5:30 — это 5,5 часа.
        </p>
      </section>

      {/* Десятичные часы → время */}
      <section className="rounded-2xl bg-[var(--surface)] p-5">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-[var(--muted-fg)]">
          Часы → время
        </h2>
        <label className="mt-4 block">
          <span className="text-sm text-[var(--muted-fg)]">Десятичные часы</span>
          <input
            type="text"
            inputMode="decimal"
            value={decimalInput}
            onChange={(e) => setDecimalInput(e.target.value)}
            placeholder="5,5"
            aria-label="Десятичные часы"
            aria-invalid={decimalInvalid}
            className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--key)] px-4 py-3 font-mono text-2xl text-[var(--fg)] placeholder:text-[var(--muted-fg)] placeholder:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          />
        </label>
        <div className="my-3 flex justify-center text-[var(--muted-fg)]">
          <ArrowDown className="h-5 w-5" />
        </div>
        <div className="rounded-xl bg-[var(--key)] px-4 py-3">
          {decimalInvalid ? (
            <span className="text-sm text-[var(--danger)]">Введите число, например 5,5</span>
          ) : decimal !== null ? (
            <span className="font-mono text-2xl font-semibold text-[var(--accent)]">
              {formatTime(decimalHoursToTime(decimal))}
            </span>
          ) : (
            <span className="font-mono text-2xl text-[var(--muted-fg)] opacity-50">0:00</span>
          )}
        </div>
      </section>
    </div>
  )
}
