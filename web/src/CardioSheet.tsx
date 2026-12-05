import { useState } from 'react'
import { zones, type Zone } from './cardio'
import { db, type CardioSession } from './db'
import { formatNumber, parseNumber } from './progress'
import { Sheet } from './Sheet'

// Кардиотренировка дня: минуты по зонам
export function CardioCard({ session, onOpen }: { session: CardioSession; onOpen: () => void }) {
  const parts = zones.filter((z) => session.minutes[z.id] > 0).map((z) => `${z.name} ${formatNumber(session.minutes[z.id])}`)
  return (
    <li>
      <button type="button" className="flex w-full items-baseline gap-2 rounded-2xl bg-white px-4 py-3 text-left shadow-sm" onClick={onOpen}>
        <span className="min-w-0 flex-1 truncate font-medium">Кардио</span>
        <span className="text-sm text-stone-500 tabular-nums">{parts.join(' · ')} мин</span>
      </button>
    </li>
  )
}

type Props = {
  // null — новая тренировка в день day
  session: CardioSession | null
  day: string
  onClose: () => void
}

// Добавление или правка кардиотренировки: минуты в зонах переносятся с нагрудного датчика
export function CardioSheet({ session, day, onClose }: Props) {
  const [texts, setTexts] = useState(() =>
    Object.fromEntries(zones.map((z) => [z.id, session?.minutes[z.id] ? formatNumber(session.minutes[z.id]) : ''])),
  )
  const parsed = zones.map((z) => parseNumber(texts[z.id]))
  const valid = parsed.every((m) => m !== undefined) && parsed.some((m) => m)

  async function save() {
    const minutes = Object.fromEntries(zones.map((z, i) => [z.id, parsed[i] ?? 0])) as Record<Zone, number>
    await db.cardio.put({ id: session?.id ?? crypto.randomUUID(), day: session?.day ?? day, minutes, createdAt: session?.createdAt ?? Date.now() })
    onClose()
  }

  async function remove() {
    if (!session) return
    await db.cardio.delete(session.id)
    onClose()
  }

  return (
    <Sheet onClose={onClose}>
      <h2 className="text-center font-semibold">Кардио</h2>
      <p className="mt-3 text-xs text-stone-500">Минуты в зонах с датчика. Минута в Z4–Z5 идёт в активность за две</p>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {zones.map((z) => (
          <label key={z.id} className="flex flex-col items-center rounded-2xl bg-stone-100 py-2">
            <span className="text-xs text-stone-500">{z.name}</span>
            <input
              aria-label={`Минут в ${z.name}`}
              inputMode="decimal"
              value={texts[z.id]}
              placeholder="0"
              onChange={(e) => setTexts((t) => ({ ...t, [z.id]: e.target.value }))}
              className={`w-full bg-transparent text-center text-xl font-semibold tabular-nums outline-none ${parseNumber(texts[z.id]) === undefined ? 'text-red-600' : ''}`}
            />
          </label>
        ))}
      </div>

      <button type="button" disabled={!valid} className="mt-4 w-full rounded-2xl bg-accent py-3 font-medium text-white disabled:opacity-40" onClick={() => void save()}>
        {session ? 'Сохранить' : 'Добавить в день'}
      </button>
      {session && (
        <button type="button" className="mt-2 w-full rounded-2xl bg-red-50 py-2.5 text-sm text-red-700" onClick={() => void remove()}>
          Удалить тренировку
        </button>
      )}
    </Sheet>
  )
}
