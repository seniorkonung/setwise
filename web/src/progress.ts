import type { Block, Exercise, SetResult } from './db'
import { loads, shareOf, type Load, type MuscleId } from './muscles'

export type MuscleSets = { total: number; byLoad: Record<Load, number> }

const empty = (): MuscleSets => ({ total: 0, byLoad: { high: 0, medium: 0, low: 0 } })

export const doneSets = (block: Block) => block.sets.filter((s) => s !== null).length

// Сделанные подходы блоков по мышцам: подход идёт в норму мышцы долей по степени нагрузки
export function setsByMuscle(blocks: Block[], exercises: Map<string, Exercise>) {
  const result = new Map<MuscleId, MuscleSets>()
  for (const block of blocks) {
    const done = doneSets(block)
    const loadsOf = exercises.get(block.exerciseId)?.loads ?? {}
    if (done === 0) continue
    for (const [muscle, load] of Object.entries(loadsOf) as [MuscleId, Load][]) {
      const sets = result.get(muscle) ?? empty()
      sets.total += done * shareOf(load)
      sets.byLoad[load] += done
      result.set(muscle, sets)
    }
  }
  return result
}

// Подходы по степеням нагрузки: «высокая 4 · средняя 2»
export function loadBreakdown(sets: MuscleSets) {
  return loads
    .filter((l) => sets.byLoad[l.id] > 0)
    .map((l) => `${l.name.toLowerCase()} ${sets.byLoad[l.id]}`)
    .join(' · ')
}

// Последний блок упражнения перед данным блоком, в котором есть сделанные подходы
export function previousBlock(block: Block, all: Block[]) {
  return all
    .filter(
      (b) => b.exerciseId === block.exerciseId && doneSets(b) > 0 && (b.day < block.day || (b.day === block.day && b.createdAt < block.createdAt)),
    )
    .sort((a, b) => a.day.localeCompare(b.day) || a.createdAt - b.createdAt)
    .at(-1)
}

const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })

export const formatNumber = (n: number) => number.format(n)

export const formatWeight = (weight: number | null) => (weight === null ? 'без отягощения' : `${formatNumber(weight)} кг`)

// Подход «10» или с частичными повторами «10+3»
export const formatSet = (set: SetResult) => (set.partials > 0 ? `${set.reps}+${set.partials}` : String(set.reps))

export const formatReps = (block: Block) =>
  block.sets
    .filter((s) => s !== null)
    .map(formatSet)
    .join(' · ')

// Число из поля ввода: запятая или точка; пусто — null, неверное — undefined
export function parseNumber(text: string) {
  const t = text.trim().replace(',', '.')
  if (t === '') return null
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : undefined
}
