import { useState } from 'react'
import { db, normAt, type Norm } from './db'
import { muscles, regions } from './muscles'
import { formatNumber, parseNumber } from './progress'
import { usePage } from './usePage'

// Нормы мышц — подходов за неделю; изменённая норма действует с текущей недели, прошлые недели
// остаются при прежней
export function NormsPage({ norms, week, onClose }: { norms: Norm[]; week: string; onClose: () => void }) {
  const close = usePage(onClose)
  const current = Object.fromEntries(muscles.map((m) => [m.id, normAt(norms, m.id, week)]))
  const [texts, setTexts] = useState(() => Object.fromEntries(muscles.map((m) => [m.id, current[m.id] ? formatNumber(current[m.id]) : ''])))
  const parsed = muscles.map((m) => ({ muscle: m.id, weekly: parseNumber(texts[m.id]) }))
  const valid = parsed.every((n) => n.weekly !== undefined)

  async function save() {
    const changed = parsed.filter((n) => (n.weekly ?? 0) !== current[n.muscle])
    await db.norms.bulkPut(changed.map((n) => ({ id: `${n.muscle}:${week}`, muscle: n.muscle, from: week, weekly: n.weekly ?? 0 })))
    close()
  }

  return (
    <div className="fixed inset-0 z-10 overflow-y-auto bg-stone-50">
      <div className="mx-auto max-w-xl px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between bg-stone-50 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
          <button type="button" className="text-sm text-stone-500" onClick={close}>
            Отмена
          </button>
          <h2 className="font-semibold">Нормы</h2>
          <button type="button" className="text-sm font-medium text-accent disabled:text-stone-300" disabled={!valid} onClick={() => void save()}>
            Сохранить
          </button>
        </div>

        <h3 className="mb-2 text-xs text-stone-500">Подходов на мышцу за неделю — с текущей недели</h3>
        {regions.map((r) => (
          <section key={r.name} className="mb-3 rounded-xl bg-white px-3 py-2 shadow-sm">
            <h4 className="py-1 text-xs text-stone-400">{r.name}</h4>
            <ul>
              {r.muscles.map((m) => (
                <li key={m.id} className="flex items-center justify-between py-1">
                  <span>{m.name}</span>
                  <input
                    aria-label={`Норма: ${m.name}`}
                    inputMode="decimal"
                    value={texts[m.id]}
                    placeholder="0"
                    onChange={(e) => setTexts((t) => ({ ...t, [m.id]: e.target.value }))}
                    className={`w-16 rounded-xl bg-stone-100 px-3 py-1.5 text-right tabular-nums outline-none ${parseNumber(texts[m.id]) === undefined ? 'ring-2 ring-red-400' : ''}`}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
