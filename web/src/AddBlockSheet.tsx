import { useState } from 'react'
import { addBlock, type Block, type Exercise } from './db'
import { muscles } from './muscles'
import { doneSets, formatNumber, formatReps, formatWeight, parseNumber } from './progress'

const DEFAULT_SETS = 3

type Props = {
  day: string
  exercises: Exercise[]
  blocks: Block[]
  // Создание упражнения или правка; created — id нового упражнения, оно сразу выбирается
  onEditExercise: (exerciseId: string | null, name: string, created: (id: string) => void) => void
  onClose: () => void
}

// Добавление блока в день: упражнение, сколько подходов и отягощение. Подходы и вес по умолчанию —
// как в прошлый раз этого упражнения
export function AddBlockSheet({ day, exercises, blocks, onEditExercise, onClose }: Props) {
  const [query, setQuery] = useState('')
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [sets, setSets] = useState(DEFAULT_SETS)
  const [weight, setWeight] = useState('')

  // Последний блок каждого упражнения с сделанными подходами: по нему сортировка и значения по умолчанию
  const last = new Map<string, Block>()
  for (const b of [...blocks].sort((a, b) => a.day.localeCompare(b.day) || a.createdAt - b.createdAt)) if (doneSets(b) > 0) last.set(b.exerciseId, b)

  const q = query.trim().toLowerCase()
  const shown = exercises
    .filter((e) => e.name.toLowerCase().includes(q))
    .sort((a, b) => (last.get(b.id)?.day ?? '').localeCompare(last.get(a.id)?.day ?? '') || a.name.localeCompare(b.name, 'ru'))
  const canCreate = q !== '' && !exercises.some((e) => e.name.toLowerCase() === q)
  const parsedWeight = parseNumber(weight)
  // Выбранное упражнение могли удалить в его редакторе
  const selectedId = exercises.some((e) => e.id === pickedId) ? pickedId : null

  function select(id: string) {
    setPickedId(id)
    const previous = last.get(id)
    setSets(previous?.reps.length ?? DEFAULT_SETS)
    setWeight(previous?.weight == null ? '' : formatNumber(previous.weight))
  }

  async function add() {
    if (!selectedId || parsedWeight === undefined) return
    await addBlock(day, selectedId, sets, parsedWeight)
    onClose()
  }

  const stepClass = 'flex size-10 items-center justify-center rounded-full bg-stone-100 text-xl disabled:opacity-30'

  return (
    <div className="fixed inset-0 z-10 mx-auto flex max-w-xl flex-col justify-end bg-black/30" onClick={onClose}>
      <div className="flex h-[90dvh] flex-col rounded-t-3xl bg-white pb-[max(1rem,env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <button type="button" className="w-16 text-left text-sm text-stone-500" onClick={onClose}>
            Отмена
          </button>
          <h2 className="font-semibold">Упражнение</h2>
          <span className="w-16" />
        </div>

        <div className="px-4 pb-2">
          <input
            value={query}
            placeholder="Найти или создать упражнение"
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-2xl bg-stone-100 px-3 py-2 outline-none"
          />
        </div>

        <ul className="flex-1 overflow-y-auto px-2">
          {canCreate && (
            <li>
              <button type="button" className="w-full rounded-2xl px-3 py-3 text-left text-accent" onClick={() => onEditExercise(null, query.trim(), select)}>
                Создать «{query.trim()}»
              </button>
            </li>
          )}
          {shown.map((e) => {
            const previous = last.get(e.id)
            const names = muscles.filter((m) => e.loads[m.id] === 'high').map((m) => m.name)
            return (
              <li key={e.id} className="flex items-center">
                <button
                  type="button"
                  className={`flex min-w-0 flex-1 flex-col items-start rounded-2xl px-3 py-2.5 text-left ${selectedId === e.id ? 'bg-stone-100' : ''}`}
                  onClick={() => select(e.id)}
                >
                  <span className="font-medium">{e.name}</span>
                  <span className="truncate text-xs text-stone-400">
                    {previous ? `${formatWeight(previous.weight)} × ${formatReps(previous)}` : names.join(', ') || 'Мышцы не указаны'}
                  </span>
                </button>
                <button type="button" className="px-3 py-3 text-sm text-stone-500" onClick={() => onEditExercise(e.id, e.name, select)}>
                  Изменить
                </button>
              </li>
            )
          })}
          {shown.length === 0 && !canCreate && <li className="px-3 py-4 text-sm text-stone-400">Упражнений нет — введите название, чтобы создать</li>}
        </ul>

        {selectedId && (
          <div className="flex items-center justify-between gap-3 px-4 pt-3">
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Меньше подходов" className={stepClass} disabled={sets <= 1} onClick={() => setSets(sets - 1)}>
                −
              </button>
              <div className="w-16 text-center">
                <div className="text-2xl font-semibold tabular-nums">{sets}</div>
                <div className="text-xs text-stone-400">подходов</div>
              </div>
              <button type="button" aria-label="Больше подходов" className={stepClass} onClick={() => setSets(sets + 1)}>
                +
              </button>
            </div>
            <label className="flex items-baseline gap-1 rounded-2xl bg-stone-100 px-3 py-2">
              <input
                aria-label="Отягощение, кг"
                inputMode="decimal"
                value={weight}
                placeholder="без веса"
                onChange={(e) => setWeight(e.target.value)}
                className={`w-20 bg-transparent text-right tabular-nums outline-none ${parsedWeight === undefined ? 'text-red-600' : ''}`}
              />
              <span className="text-sm text-stone-500">кг</span>
            </label>
          </div>
        )}

        <div className="px-4 pt-3">
          <button
            type="button"
            disabled={!selectedId || parsedWeight === undefined}
            onClick={() => void add()}
            className="w-full rounded-2xl bg-accent py-3 font-medium text-white disabled:opacity-40"
          >
            Добавить в день
          </button>
        </div>
      </div>
    </div>
  )
}
