import { useState } from 'react'
import { deleteExercise, saveExercise, type Block, type Exercise } from './db'
import { loads, muscles, regions, type Load, type MuscleId } from './muscles'
import { pluralRu } from './plural'
import { formatReps, formatWeight } from './progress'
import { formatStrength, historyOf, strengthOf, trendOf } from './strength'
import { StrengthChart, TrendMark } from './StrengthChart'
import { usePage } from './usePage'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })
const dateWithYearFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })

// Год — только у дат прошлых лет
function formatDay(day: string) {
  const [y, m, d] = day.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return (y === new Date().getFullYear() ? dateFormat : dateWithYearFormat).format(date).replace(' г.', '')
}

type Props = {
  // null — новое упражнение
  exercise: Exercise | null
  name: string
  blocks: Block[]
  onSaved: (id: string) => void
  onClose: () => void
}

// Упражнение: динамика силы и история тренировок, ниже — название и нагрузка на мышцы. У нового
// упражнения истории нет, и нагрузка открыта сразу
export function ExerciseEditor({ exercise, name: initialName, blocks, onSaved, onClose }: Props) {
  const close = usePage(onClose)
  const [name, setName] = useState(initialName)
  const [muscleLoads, setMuscleLoads] = useState<Exercise['loads']>(exercise?.loads ?? {})

  const own = blocks.filter((b) => b.exerciseId === exercise?.id)
  const history = exercise ? historyOf(exercise.id, blocks) : []
  const loadSummary = muscles.flatMap((m) => (muscleLoads[m.id] ? [`${m.name} ${loads.find((l) => l.id === muscleLoads[m.id])!.short}`] : [])).join(', ')

  function setLoad(muscle: MuscleId, load: Load | null) {
    setMuscleLoads((l) => {
      const next = { ...l }
      if (load) next[muscle] = load
      else delete next[muscle]
      return next
    })
  }

  async function save() {
    const id = await saveExercise(exercise?.id ?? null, name.trim(), muscleLoads)
    onSaved(id)
    close()
  }

  async function remove() {
    if (!exercise) return
    const note = own.length ? ` Его ${own.length} ${pluralRu(own.length, ['блок', 'блока', 'блоков'])} пропадут из всех дней.` : ''
    if (!window.confirm(`Удалить упражнение «${exercise.name}» безвозвратно?${note}`)) return
    await deleteExercise(exercise.id)
    close()
  }

  const segmentClass = (active: boolean) => `w-9 py-1 text-xs ${active ? 'rounded-lg bg-stone-900 text-white' : 'text-stone-500'}`

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-stone-50">
      <div className="mx-auto max-w-xl px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between bg-stone-50 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
          <button type="button" className="text-sm text-stone-500" onClick={close}>
            Отмена
          </button>
          <h2 className="font-semibold">Упражнение</h2>
          <button type="button" className="text-sm font-medium text-accent disabled:text-stone-300" disabled={!name.trim()} onClick={() => void save()}>
            Сохранить
          </button>
        </div>

        {history.length > 0 && (
          <>
            <StrengthChart history={history} />
            <h3 className="mt-5 mb-2 text-xs text-stone-500">История</h3>
            <ul className="mb-5 rounded-xl bg-white px-3 py-1 shadow-sm">
              {history
                .map((b, i) => ({ block: b, trend: trendOf(b, history[i - 1]) }))
                .reverse()
                .map(({ block: b, trend }) => {
                  const strength = strengthOf(b)
                  return (
                    <li key={b.id} className="border-b border-stone-100 py-2 text-sm last:border-0">
                      <div className="flex justify-between gap-3">
                        <span className="text-stone-500">{formatDay(b.day)}</span>
                        <TrendMark trend={trend} />
                      </div>
                      <div className="flex justify-between gap-3">
                        <span className="tabular-nums">
                          {formatWeight(b.weight)} × {formatReps(b)}
                        </span>
                        {strength && <span className="shrink-0 text-stone-400">{formatStrength(strength)}</span>}
                      </div>
                    </li>
                  )
                })}
            </ul>
          </>
        )}

        <input
          aria-label="Название"
          value={name}
          placeholder="Название"
          onChange={(e) => setName(e.target.value)}
          className="mb-5 w-full rounded-xl bg-white px-3 py-2 shadow-sm outline-none"
        />

        <details open={history.length === 0} className="group mb-3">
          <summary className="mb-2 flex cursor-pointer list-none items-start justify-between gap-2 text-xs text-stone-500">
            <span>
              Нагрузка на мышцы: подход идёт в норму мышцы целым при высокой, ½ при средней. Мышцы, которые только стабилизируют, не отмечаются
              {loadSummary && <span className="mt-0.5 block text-stone-700 group-open:hidden">{loadSummary}</span>}
            </span>
            <svg viewBox="0 0 24 24" className="size-4 shrink-0 transition-transform group-open:rotate-90" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </summary>
        {regions.map((r) => (
          <section key={r.name} className="mb-3 rounded-xl bg-white px-3 py-2 shadow-sm">
            <h4 className="py-1 text-xs text-stone-400">{r.name}</h4>
            <ul>
              {r.muscles.map((m) => {
                const load = muscleLoads[m.id]
                return (
                  <li key={m.id} className="flex items-center justify-between py-1">
                    <span className={load ? 'font-medium' : 'text-stone-500'}>{m.name}</span>
                    <span className="flex rounded-xl bg-stone-100 p-0.5">
                      <button type="button" aria-label={`${m.name}: не нагружает`} className={segmentClass(!load)} onClick={() => setLoad(m.id, null)}>
                        —
                      </button>
                      {[...loads].reverse().map((l) => (
                        <button key={l.id} type="button" aria-label={`${m.name}: ${l.name.toLowerCase()} нагрузка`} className={segmentClass(load === l.id)} onClick={() => setLoad(m.id, l.id)}>
                          {l.short}
                        </button>
                      ))}
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
        </details>

        {exercise && (
          <button type="button" className="mt-2 w-full rounded-2xl bg-red-50 py-2.5 font-medium text-red-700" onClick={() => void remove()}>
            Удалить упражнение
          </button>
        )}
      </div>
    </div>
  )
}
