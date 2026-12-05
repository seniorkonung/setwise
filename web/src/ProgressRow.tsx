import { formatNumber } from './progress'

type Props = {
  name: string
  // Набрано за окно прогресса: 7 дней по показанный день или календарную неделю
  done: number
  norm: number
  // Вклад показанного дня; только в режиме дня
  day?: number
  // Разбивка набранного, например по степеням нагрузки
  detail?: string
}

// Цель — мышца или норма кардио: набранное к норме с полосой прогресса
export function ProgressRow({ name, done, norm, day, detail }: Props) {
  const reached = norm > 0 && done >= norm
  return (
    <li className="py-2">
      <div className="flex items-baseline gap-2">
        <span className="min-w-0 flex-1 truncate">{name}</span>
        {day !== undefined && <span className="text-sm text-accent tabular-nums">+{formatNumber(day)}</span>}
        <span className={`tabular-nums ${reached ? 'font-medium text-accent' : ''}`}>
          {formatNumber(done)}
          {norm > 0 && <span className="text-stone-400"> / {formatNumber(norm)}</span>}
        </span>
      </div>
      {norm > 0 && (
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-100">
          <div className={`h-full rounded-full ${reached ? 'bg-accent' : 'bg-stone-400'}`} style={{ width: `${Math.min(100, (done / norm) * 100)}%` }} />
        </div>
      )}
      {detail && <div className="mt-0.5 text-xs text-stone-400">{detail}</div>}
    </li>
  )
}
