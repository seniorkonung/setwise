import { useState } from 'react'
import type { SetResult } from './db'
import { Sheet } from './Sheet'

type Props = {
  index: number
  set: SetResult
  // Подход уже сделан: его можно вернуть в несделанные
  done: boolean
  onSave: (set: SetResult) => void
  onUndo: () => void
  onRemove: () => void
  onClose: () => void
}

// Частичных по умолчанию, когда их включают у подхода без них
const DEFAULT_PARTIALS = 3

export function RepsSheet({ index, set, done, onSave, onUndo, onRemove, onClose }: Props) {
  const [reps, setReps] = useState(set.reps)
  const [partials, setPartials] = useState(set.partials)
  const act = (action: () => void) => () => {
    action()
    onClose()
  }
  const stepClass = 'flex size-12 items-center justify-center rounded-full bg-stone-100 text-2xl disabled:opacity-30'
  const smallStepClass = 'flex size-9 items-center justify-center rounded-full bg-stone-100 text-xl disabled:opacity-30'

  return (
    <Sheet onClose={onClose}>
      <h2 className="text-center font-semibold">Подход {index + 1}</h2>
      <div className="flex items-center justify-center gap-6 py-4">
        <button type="button" aria-label="Меньше повторов" className={stepClass} disabled={reps <= 1} onClick={() => setReps(reps - 1)}>
          −
        </button>
        <div className="w-20 text-center">
          <div className="text-4xl font-semibold tabular-nums">{reps}</div>
          <div className="text-xs text-stone-400">повторов</div>
        </div>
        <button type="button" aria-label="Больше повторов" className={stepClass} onClick={() => setReps(reps + 1)}>
          +
        </button>
      </div>

      {/* Частичные повторы после отказа в конце подхода */}
      <div className="mb-4 flex h-11 items-center justify-between rounded-2xl bg-stone-50 px-3">
        <span className="text-sm text-stone-600">Частичные после отказа</span>
        {partials === 0 ? (
          <button type="button" className="rounded-xl bg-stone-900 px-3 py-1.5 text-sm text-white" onClick={() => setPartials(DEFAULT_PARTIALS)}>
            + {DEFAULT_PARTIALS}
          </button>
        ) : (
          <span className="flex items-center gap-3">
            <button type="button" aria-label="Меньше частичных" className={smallStepClass} onClick={() => setPartials(partials - 1)}>
              −
            </button>
            <span className="w-6 text-center text-lg font-semibold tabular-nums">{partials}</span>
            <button type="button" aria-label="Больше частичных" className={smallStepClass} onClick={() => setPartials(partials + 1)}>
              +
            </button>
          </span>
        )}
      </div>

      <button type="button" className="w-full rounded-2xl bg-accent py-3 font-medium text-white" onClick={act(() => onSave({ reps, partials }))}>
        {done ? 'Сохранить' : 'Отметить подход'}
      </button>
      <div className="mt-2 flex gap-2">
        {done && (
          <button type="button" className="flex-1 rounded-2xl bg-stone-100 py-2.5 text-sm text-stone-700" onClick={act(onUndo)}>
            Не сделан
          </button>
        )}
        <button type="button" className="flex-1 rounded-2xl bg-red-50 py-2.5 text-sm text-red-700" onClick={act(onRemove)}>
          Убрать подход
        </button>
      </div>
    </Sheet>
  )
}
