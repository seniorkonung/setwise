import type { Block, Exercise } from './db'
import { formatReps, formatWeight } from './progress'
import { historyOf, trendOf } from './strength'
import { TrendMark } from './StrengthChart'
import { usePage } from './usePage'

type Props = {
  exercises: Exercise[]
  blocks: Block[]
  // null — новое упражнение
  onOpen: (exerciseId: string | null) => void
  onClose: () => void
}

// Все упражнения: последний раз и изменение силы к предыдущему; сначала недавние
export function ExercisesPage({ exercises, blocks, onOpen, onClose }: Props) {
  const close = usePage(onClose)
  const rows = exercises
    .map((e) => {
      const history = historyOf(e.id, blocks)
      return { exercise: e, last: history.at(-1), trend: history.length > 1 ? trendOf(history.at(-1)!, history.at(-2)) : null }
    })
    .sort((a, b) => (b.last?.day ?? '').localeCompare(a.last?.day ?? '') || a.exercise.name.localeCompare(b.exercise.name, 'ru'))

  return (
    <div className="fixed inset-0 z-10 overflow-y-auto bg-stone-50">
      <div className="mx-auto max-w-xl px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between bg-stone-50 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
          <button type="button" className="w-16 text-left text-sm text-stone-500" onClick={close}>
            Назад
          </button>
          <h2 className="font-semibold">Упражнения</h2>
          <button type="button" className="w-16 text-right text-sm font-medium text-accent" onClick={() => onOpen(null)}>
            Новое
          </button>
        </div>

        {rows.length === 0 ? (
          <p className="px-1 text-sm text-stone-400">Упражнений пока нет — создайте первое</p>
        ) : (
          <ul className="rounded-2xl bg-white px-1 py-1 shadow-sm">
            {rows.map(({ exercise: e, last, trend }) => (
              <li key={e.id} className="border-b border-stone-100 last:border-0">
                <button type="button" className="w-full px-3 py-2.5 text-left" onClick={() => onOpen(e.id)}>
                  <div className="flex justify-between gap-3">
                    <span className="min-w-0 truncate font-medium">{e.name}</span>
                    <span className="text-sm">
                      <TrendMark trend={trend} />
                    </span>
                  </div>
                  <div className="truncate text-xs text-stone-400">{last ? `${formatWeight(last.weight)} × ${formatReps(last)}` : 'Ещё не делалось'}</div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
