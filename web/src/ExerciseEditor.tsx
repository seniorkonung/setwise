import { useState } from 'react'
import { deleteExercise, saveExercise, type Block, type Exercise } from './db'
import { loads, regions, type Load, type MuscleId } from './muscles'
import { pluralRu } from './plural'
import { doneSets, formatReps, formatWeight } from './progress'
import { usePage } from './usePage'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })

type Props = {
  // null — новое упражнение
  exercise: Exercise | null
  name: string
  blocks: Block[]
  onSaved: (id: string) => void
  onClose: () => void
}

// Упражнение: название, нагрузка на мышцы и история — прогрессия отягощения и повторов
export function ExerciseEditor({ exercise, name: initialName, blocks, onSaved, onClose }: Props) {
  const close = usePage(onClose)
  const [name, setName] = useState(initialName)
  const [muscleLoads, setMuscleLoads] = useState<Exercise['loads']>(exercise?.loads ?? {})

  const own = blocks.filter((b) => b.exerciseId === exercise?.id)
  const history = own.filter((b) => doneSets(b) > 0).sort((a, b) => b.day.localeCompare(a.day) || b.createdAt - a.createdAt)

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

        <input
          aria-label="Название"
          value={name}
          placeholder="Название"
          onChange={(e) => setName(e.target.value)}
          className="mb-5 w-full rounded-xl bg-white px-3 py-2 shadow-sm outline-none"
        />

        <h3 className="mb-2 text-xs text-stone-500">Нагрузка на мышцы: подход идёт в норму мышцы целым при высокой, ½ при средней, ¼ при низкой</h3>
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

        {history.length > 0 && (
          <>
            <h3 className="mt-5 mb-2 text-xs text-stone-500">История</h3>
            <ul className="mb-5 rounded-xl bg-white px-3 py-1 shadow-sm">
              {history.map((b) => {
                const [y, mo, d] = b.day.split('-').map(Number)
                return (
                  <li key={b.id} className="flex justify-between gap-3 border-b border-stone-100 py-2 text-sm last:border-0">
                    <span className="text-stone-500">{dateFormat.format(new Date(y, mo - 1, d)).replace(' г.', '')}</span>
                    <span className="text-right tabular-nums">
                      {formatWeight(b.weight)} × {formatReps(b)}
                    </span>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        {exercise && (
          <button type="button" className="mt-2 w-full rounded-2xl bg-red-50 py-2.5 font-medium text-red-700" onClick={() => void remove()}>
            Удалить упражнение
          </button>
        )}
      </div>
    </div>
  )
}
