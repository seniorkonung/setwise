import { useState } from 'react'
import { createPortal } from 'react-dom'
import { addSet, db, removeSet, setReps, type Block, type Exercise } from './db'
import { doneSets, formatNumber, formatReps, formatWeight, parseNumber } from './progress'
import { RepsSheet } from './RepsSheet'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' })

const dayDate = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// Повторы, которые подход скорее всего повторит: ближайший сделанный подход раньше в этом блоке,
// иначе тот же подход прошлого раза
function suggestReps(block: Block, index: number, previous: Block | undefined) {
  const earlier = block.reps.slice(0, index).findLast((r) => r !== null)
  if (earlier != null) return earlier
  return previous?.reps[index] ?? previous?.reps.findLast((r) => r !== null) ?? null
}

type Props = {
  block: Block
  exercise: Exercise | undefined
  // Прошлый раз этого упражнения — для прогрессии
  previous: Block | undefined
  onEditExercise: () => void
}

// Блок дня: отягощение, подходы клетками и прошлый раз для сравнения. Касание пустого подхода
// отмечает его с повторами прошлого подхода, касание сделанного — правка повторов
export function BlockCard({ block, exercise, previous, onEditExercise }: Props) {
  const [editing, setEditing] = useState<number | null>(null)

  async function remove() {
    const done = doneSets(block)
    if (done > 0 && !window.confirm(`Удалить блок «${exercise?.name}» вместе со сделанными подходами (${done})?`)) return
    await db.blocks.delete(block.id)
  }

  function tap(index: number) {
    const suggested = suggestReps(block, index, previous)
    if (block.reps[index] === null && suggested !== null) void setReps(block, index, suggested)
    else setEditing(index)
  }

  return (
    <li className="rounded-2xl bg-white px-4 py-3 shadow-sm">
      <div className="flex items-center gap-2">
        <button type="button" className="min-w-0 flex-1 truncate text-left font-medium" onClick={onEditExercise}>
          {exercise?.name ?? 'Упражнение удалено'}
        </button>
        <WeightInput key={block.weight} block={block} />
        <button type="button" aria-label="Удалить блок" className="flex size-8 shrink-0 items-center justify-center text-stone-400" onClick={() => void remove()}>
          ✕
        </button>
      </div>

      <div className="mt-2 grid grid-cols-6 gap-1.5">
        {block.reps.map((reps, i) => (
          <button
            key={i}
            type="button"
            aria-label={reps === null ? `Подход ${i + 1}: отметить` : `Подход ${i + 1}: ${reps} повторов`}
            onClick={() => tap(i)}
            className={`flex aspect-square items-center justify-center rounded-xl font-semibold tabular-nums ${
              reps === null ? 'border-2 border-stone-300 text-stone-300' : 'bg-accent text-white'
            }`}
          >
            {reps ?? i + 1}
          </button>
        ))}
        <button
          type="button"
          aria-label="Добавить подход"
          onClick={() => void addSet(block)}
          className="flex aspect-square items-center justify-center rounded-xl border-2 border-dashed border-stone-300 text-stone-400"
        >
          +
        </button>
      </div>

      {previous && (
        <p className="mt-2 text-xs text-stone-400">
          {dateFormat.format(dayDate(previous.day))}: {formatWeight(previous.weight)} × {formatReps(previous)}
        </p>
      )}

      {/* Панель — вне корня со свайпом: движение пальца в ней не листает период */}
      {editing !== null &&
        createPortal(
        <RepsSheet
          index={editing}
          reps={block.reps[editing] ?? suggestReps(block, editing, previous) ?? 10}
          done={block.reps[editing] !== null}
          onSave={(reps) => void setReps(block, editing, reps)}
          onUndo={() => void setReps(block, editing, null)}
          onRemove={() => void removeSet(block, editing)}
          onClose={() => setEditing(null)}
        />,
          document.body,
        )}
    </li>
  )
}

// Отягощение блока правится на месте и сохраняется, когда поле теряет фокус
function WeightInput({ block }: { block: Block }) {
  const [text, setText] = useState(block.weight === null ? '' : formatNumber(block.weight))
  const parsed = parseNumber(text)

  function commit() {
    if (parsed !== undefined && parsed !== block.weight) void db.blocks.update(block.id, { weight: parsed })
  }

  return (
    <label className="flex shrink-0 items-baseline gap-1 rounded-xl bg-stone-100 px-2 py-1">
      <input
        aria-label="Отягощение, кг"
        inputMode="decimal"
        value={text}
        placeholder="—"
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        className={`w-12 bg-transparent text-right tabular-nums outline-none ${parsed === undefined ? 'text-red-600' : ''}`}
      />
      <span className="text-sm text-stone-500">кг</span>
    </label>
  )
}
