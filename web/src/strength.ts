import type { Block } from './db'
import { doneSets, formatNumber } from './progress'

// Сила блока по лучшему подходу: с отягощением — расчётный максимум на 1 повтор по Эпли,
// без него — лучшие повторы. Частичные повторы в силу не входят
export type Strength = { kind: 'oneRepMax' | 'reps'; value: number }

export function strengthOf(block: Block): Strength | null {
  const reps = block.sets.flatMap((s) => (s ? [s.reps] : []))
  if (reps.length === 0) return null
  if (!block.weight) return { kind: 'reps', value: Math.max(...reps) }
  return { kind: 'oneRepMax', value: Math.max(...reps.map((r) => block.weight! * (1 + r / 30))) }
}

// Расчётный максимум округляется до 0,5 кг: точнее формула не знает, а мелкие колебания — шум
const rounded = (s: Strength) => (s.kind === 'oneRepMax' ? Math.round(s.value * 2) / 2 : s.value)

export function formatStrength(s: Strength) {
  return s.kind === 'oneRepMax' ? `1ПМ ≈ ${formatNumber(rounded(s))} кг` : `лучший подход ${s.value} повт.`
}

export type Trend = { direction: 'up' | 'down' | 'same'; text: string }

// Изменение силы к прошлому разу; null — сравнивать не с чем или блоки несравнимы (с отягощением и без)
export function trendOf(current: Block, previous: Block | undefined): Trend | null {
  const now = strengthOf(current)
  const before = previous && strengthOf(previous)
  if (!now || !before || now.kind !== before.kind) return null
  const diff = rounded(now) - rounded(before)
  const unit = now.kind === 'oneRepMax' ? 'кг' : 'повт.'
  if (diff === 0) return { direction: 'same', text: 'на месте' }
  return { direction: diff > 0 ? 'up' : 'down', text: `${diff > 0 ? '+' : '−'}${formatNumber(Math.abs(diff))} ${unit}` }
}

// Блоки упражнения со сделанными подходами, от старых к новым
export function historyOf(exerciseId: string, blocks: Block[]) {
  return blocks
    .filter((b) => b.exerciseId === exerciseId && doneSets(b) > 0)
    .sort((a, b) => a.day.localeCompare(b.day) || a.createdAt - b.createdAt)
}
