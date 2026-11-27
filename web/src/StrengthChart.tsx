import type { Block } from './db'
import { formatNumber } from './progress'
import { strengthOf, type Trend } from './strength'

const trendClass = { up: 'text-green-700', down: 'text-red-600', same: 'text-stone-400' }
const trendArrow = { up: '↑', down: '↓', same: '=' }

export function TrendMark({ trend }: { trend: Trend | null }) {
  if (!trend) return null
  return (
    <span className={`shrink-0 tabular-nums ${trendClass[trend.direction]}`}>
      {trendArrow[trend.direction]} {trend.text}
    </span>
  )
}

const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' })

const dateOf = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const W = 320
const H = 120
const PAD = 8

// График силы упражнения по тренировкам; точки — блоки того же вида, что последний
export function StrengthChart({ history }: { history: Block[] }) {
  const last = history.at(-1) && strengthOf(history.at(-1)!)
  if (!last) return null
  const points = history.flatMap((b) => {
    const s = strengthOf(b)
    return s && s.kind === last.kind ? [{ day: b.day, value: s.value }] : []
  })
  if (points.length < 2) return null

  const values = points.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  // Ровная линия — посередине, а не прижатая к краю
  const span = max - min || 1
  const xy = points.map((p, i) => ({
    x: PAD + (i / (points.length - 1)) * (W - 2 * PAD),
    y: max === min ? H / 2 : PAD + (1 - (p.value - min) / span) * (H - 2 * PAD),
  }))
  const unit = last.kind === 'oneRepMax' ? ' кг' : ''
  const format = (v: number) => formatNumber(last.kind === 'oneRepMax' ? Math.round(v * 2) / 2 : v) + unit

  return (
    <div className="rounded-xl bg-white px-3 py-2 shadow-sm">
      <div className="flex justify-between text-xs text-stone-400">
        <span>{last.kind === 'oneRepMax' ? 'Расчётный 1ПМ' : 'Лучший подход, повт.'}</span>
        <span className="tabular-nums">
          {format(min)} – {format(max)}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="my-1 w-full" role="img" aria-label="График силы">
        <polyline points={xy.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinejoin="round" />
        {xy.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3" fill="var(--color-accent)" />
        ))}
      </svg>
      <div className="flex justify-between text-xs text-stone-400">
        <span>{shortDate.format(dateOf(points[0].day))}</span>
        <span>{shortDate.format(dateOf(points.at(-1)!.day))}</span>
      </div>
    </div>
  )
}
