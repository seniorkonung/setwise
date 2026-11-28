import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { AddBlockSheet } from './AddBlockSheet'
import { BlockCard } from './BlockCard'
import { db, normAt } from './db'
import { ErrorToast } from './ErrorToast'
import { ExerciseEditor } from './ExerciseEditor'
import { ExercisesPage } from './ExercisesPage'
import { muscles, regions, type MuscleId } from './muscles'
import { MuscleRow } from './MuscleRow'
import { NormsPage } from './NormsPage'
import { addDays, dayKey, fromDayKey, periodLabel, periodOf, startOfWeek, type Unit } from './periods'
import { doneSets, previousBlock, setsByMuscle } from './progress'
import { useSwipe } from './useSwipe'

const unitLabels: Record<Unit, string> = { day: 'День', week: 'Неделя' }

const startFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })

// Текущее время раз в минуту: в полночь текущий период сменяется без перезагрузки
function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return now
}

// Открытое упражнение: правка существующего или создание нового с названием из поиска
type EditingExercise = { id: string | null; name: string; saved: (id: string) => void }

// Блоки упражнений за день и подходы на мышцы к норме: в дне — за 7 дней по этот день, в неделе — за неделю
export default function App() {
  const now = useNow()
  const [unit, setUnit] = useState<Unit>('day')
  // Сдвиг от текущего периода; будущие периоды не показываются
  const [offset, setOffset] = useState(0)
  const { start, end } = periodOf(unit, offset, now)
  const shift = (delta: number) => setOffset((o) => Math.min(0, o + delta))

  const root = useRef<HTMLDivElement>(null)
  useSwipe(root, shift)

  // Все блоки: их мало, а прогрессии упражнений нужна вся история
  const blocks = useLiveQuery(() => db.blocks.toArray())
  const exercises = useLiveQuery(() => db.exercises.toArray())
  const norms = useLiveQuery(() => db.norms.toArray())

  const [adding, setAdding] = useState(false)
  const [editingNorms, setEditingNorms] = useState(false)
  const [browsing, setBrowsing] = useState(false)
  const [editing, setEditing] = useState<EditingExercise | null>(null)

  // Корень рисуется и до загрузки данных: к нему с первой отрисовки привязан свайп
  if (!blocks || !exercises || !norms) return <div ref={root} className="min-h-dvh" />

  const byId = new Map(exercises.map((e) => [e.id, e]))
  const shownDay = dayKey(start)
  const week = dayKey(startOfWeek(start))
  // Окно прогресса: в дне — скользящие 7 дней по показанный день, чтобы граница недели не обнуляла
  // недавние подходы; в неделе — календарная неделя для итогов
  const windowDays = Array.from({ length: 7 }, (_, i) => dayKey(addDays(unit === 'day' ? addDays(start, -6) : startOfWeek(start), i)))
  const windowSets = setsByMuscle(
    blocks.filter((b) => b.day >= windowDays[0] && b.day <= windowDays[6]),
    byId,
  )
  // Начало учёта — первый день со сделанным подходом: дни окна до него не в счёт, и норма окна
  // уменьшается по дням учёта
  const firstDay = blocks
    .filter((b) => doneSets(b) > 0)
    .map((b) => b.day)
    .sort()[0]
  const trackedDays = firstDay ? windowDays.filter((d) => d >= firstDay).length : 7
  const normOf = (muscle: MuscleId) => Math.ceil((normAt(norms, muscle, week) * trackedDays) / 7)
  const dayBlocks = blocks.filter((b) => b.day === shownDay).sort((a, b) => a.createdAt - b.createdAt)
  const daySets = setsByMuscle(dayBlocks, byId)
  const noNorms = muscles.every((m) => normAt(norms, m.id, week) === 0)

  const tabClass = (active: boolean) => `shrink-0 rounded-full px-3 py-1.5 text-sm ${active ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-700'}`
  const arrowClass = 'flex size-9 items-center justify-center rounded-full disabled:opacity-30'

  // Панели — вне корня со свайпом: движение пальца в них не листает период и не съедает нажатия
  return (
    <>
      <div ref={root} className="mx-auto flex min-h-dvh max-w-xl touch-pan-y flex-col px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2">
          {(Object.keys(unitLabels) as Unit[]).map((u) => (
            <button
              key={u}
              type="button"
              className={tabClass(unit === u)}
              onClick={() => {
                setUnit(u)
                setOffset(0)
              }}
            >
              {unitLabels[u]}
            </button>
          ))}
          <button type="button" className="ml-auto rounded-full px-2 py-1.5 text-sm text-stone-500" onClick={() => setBrowsing(true)}>
            Упражнения
          </button>
          <button type="button" className="rounded-full px-2 py-1.5 text-sm text-stone-500" onClick={() => setEditingNorms(true)}>
            Нормы
          </button>
        </div>

        <div className="-mx-2 flex items-center gap-2 py-2">
          <button type="button" aria-label="Предыдущий период" className={arrowClass} onClick={() => shift(-1)}>
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          {/* Нажатие возвращает к текущему периоду */}
          <button type="button" className="flex-1 text-center font-medium" onClick={() => setOffset(0)}>
            {periodLabel(unit, start, end, now)}
            {offset === 0 && unit === 'day' && <span className="ml-2 rounded-md bg-accent/10 px-1.5 py-0.5 text-sm text-accent">Сегодня</span>}
          </button>
          <button type="button" aria-label="Следующий период" className={arrowClass} disabled={offset === 0} onClick={() => shift(1)}>
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>

        {noNorms && (
          <button type="button" className="mb-2 rounded-2xl bg-accent/10 px-4 py-3 text-left text-sm text-accent" onClick={() => setEditingNorms(true)}>
            Задайте нормы мышц — сколько подходов на мышцу за неделю
          </button>
        )}

        {unit === 'day' ? (
          <>
            <ul className="flex flex-col gap-2">
              {dayBlocks.map((b) => (
                <BlockCard
                  key={b.id}
                  block={b}
                  exercise={byId.get(b.exerciseId)}
                  previous={previousBlock(b, blocks)}
                  onEditExercise={() => setEditing({ id: b.exerciseId, name: byId.get(b.exerciseId)?.name ?? '', saved: () => {} })}
                />
              ))}
            </ul>
            <button
              type="button"
              className="mt-2 rounded-2xl border-2 border-dashed border-stone-300 py-3 text-stone-500"
              onClick={() => setAdding(true)}
            >
              + Упражнение
            </button>

            <h2 className="mt-6 mb-1 px-1 text-sm text-stone-500">За 7 дней по этот день</h2>
          </>
        ) : null}

        {trackedDays > 0 && trackedDays < 7 && (
          <p className="mb-2 px-1 text-xs text-stone-400">
            Учёт идёт с {startFormat.format(fromDayKey(firstDay!))} — норма на {trackedDays} из 7 дней
          </p>
        )}
        {regions.map((r) => (
          <section key={r.name} className="mb-3">
            <h3 className="mb-1 px-1 text-xs text-stone-400">{r.name}</h3>
            <ul className="rounded-2xl bg-white px-4 py-1 shadow-sm">
              {r.muscles.map((m) => (
                <MuscleRow key={m.id} name={m.name} sets={windowSets.get(m.id)} norm={normOf(m.id)} day={unit === 'day' ? daySets.get(m.id) : undefined} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      {adding && (
        <AddBlockSheet
          day={shownDay}
          exercises={exercises}
          blocks={blocks}
          onEditExercise={(id, name, saved) => setEditing({ id, name, saved })}
          onClose={() => setAdding(false)}
        />
      )}
      {browsing && (
        <ExercisesPage
          exercises={exercises}
          blocks={blocks}
          onOpen={(id) => setEditing({ id, name: id ? (byId.get(id)?.name ?? '') : '', saved: () => {} })}
          onClose={() => setBrowsing(false)}
        />
      )}
      {editingNorms && <NormsPage norms={norms} week={week} onClose={() => setEditingNorms(false)} />}
      {editing && (
        <ExerciseEditor
          exercise={editing.id ? (byId.get(editing.id) ?? null) : null}
          name={editing.name}
          blocks={blocks}
          onSaved={editing.saved}
          onClose={() => setEditing(null)}
        />
      )}
      <ErrorToast />
    </>
  )
}
