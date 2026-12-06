import { useState } from 'react'
import { ArrowLeftRight, Calculator, ListPlus, type LucideIcon } from 'lucide-react'
import CalculatorTab from '@/sections/CalculatorTab'
import SumListTab from '@/sections/SumListTab'
import ConverterTab from '@/sections/ConverterTab'

// Новые функции добавляются сюда: иконка, подпись, компонент.
type TabDef = { id: string; label: string; icon: LucideIcon; component: () => React.JSX.Element }

const TABS: TabDef[] = [
  { id: 'calc', label: 'Калькулятор', icon: Calculator, component: CalculatorTab },
  { id: 'sum', label: 'Сумма', icon: ListPlus, component: SumListTab },
  { id: 'conv', label: 'Конвертер', icon: ArrowLeftRight, component: ConverterTab },
]

export default function Home() {
  const [active, setActive] = useState(TABS[0].id)
  const ActiveComponent = TABS.find((t) => t.id === active)!.component

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-[var(--bg)] text-[var(--fg)]">
      <header className="flex items-center justify-center px-5 pb-1 pt-4">
        <h1 className="text-sm font-semibold uppercase tracking-[0.25em] text-[var(--muted-fg)]">
          KalcTime
        </h1>
      </header>

      <main className="flex min-h-0 flex-1 flex-col">
        <ActiveComponent />
      </main>

      <nav
        aria-label="Разделы"
        className="sticky bottom-0 border-t border-[var(--border)] bg-[var(--surface)] pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2"
      >
        <div className="grid grid-cols-3 gap-1 px-3">
          {TABS.map((t) => {
            const Icon = t.icon
            const isActive = t.id === active
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActive(t.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                  isActive
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--muted-fg)] hover:bg-[var(--key)] hover:text-[var(--fg)]'
                }`}
              >
                <Icon className="h-5 w-5" />
                {t.label}
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
