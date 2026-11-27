import Dexie, { type EntityTable } from 'dexie'
import type { Load, MuscleId } from './muscles'

// Упражнение и мышцы, которые оно нагружает, со степенью нагрузки на каждую
export type Exercise = {
  id: string
  name: string
  loads: Partial<Record<MuscleId, Load>>
  createdAt: number
}

// Сделанный подход: повторы и частичные повторы после отказа в его конце; 0 — без частичных
export type SetResult = { reps: number; partials: number }

// Блок — упражнение в дне: подходы с одним отягощением на весь блок
export type Block = {
  id: string
  // Ключ дня 'YYYY-MM-DD'
  day: string
  exerciseId: string
  // Отягощение в кг; null — без отягощения
  weight: number | null
  // Подходы блока; null — подход ещё не сделан
  sets: (SetResult | null)[]
  createdAt: number
}

// Норма мышцы — подходов за неделю, действует с недели from до следующей записи мышцы:
// прошлые недели считаются по нормам, которые действовали тогда
export type Norm = {
  // Мышца и неделя from: за неделю у мышцы одна запись
  id: string
  muscle: MuscleId
  // Ключ понедельника недели
  from: string
  weekly: number
}

export const db = new Dexie('setwise') as Dexie & {
  exercises: EntityTable<Exercise, 'id'>
  blocks: EntityTable<Block, 'id'>
  norms: EntityTable<Norm, 'id'>
}

db.version(1).stores({
  exercises: 'id',
  blocks: 'id, day, exerciseId',
  norms: 'id',
})

// Подход хранит частичные повторы: повторы подходов переходят в подходы без частичных
db.version(2)
  .stores({})
  .upgrade((tx) =>
    tx
      .table('blocks')
      .toCollection()
      .modify((block) => {
        block.sets = (block.reps as (number | null)[]).map((reps) => (reps === null ? null : { reps, partials: 0 }))
        delete block.reps
      }),
  )

// Низкой нагрузки больше нет: стабилизация почти не растит мышцу, и её подходы завышали прогресс.
// Мышцы с низкой нагрузкой снимаются с упражнений
db.version(3)
  .stores({})
  .upgrade((tx) =>
    tx
      .table('exercises')
      .toCollection()
      .modify((exercise) => {
        for (const [muscle, load] of Object.entries(exercise.loads)) if (load === 'low') delete exercise.loads[muscle]
      }),
  )

export async function saveExercise(id: string | null, name: string, loads: Exercise['loads']) {
  if (id) {
    await db.exercises.update(id, { name, loads })
    return id
  }
  const exercise: Exercise = { id: crypto.randomUUID(), name, loads, createdAt: Date.now() }
  await db.exercises.add(exercise)
  return exercise.id
}

export async function deleteExercise(id: string) {
  await db.transaction('rw', db.exercises, db.blocks, async () => {
    await db.blocks.where('exerciseId').equals(id).delete()
    await db.exercises.delete(id)
  })
}

export async function addBlock(day: string, exerciseId: string, sets: number, weight: number | null) {
  await db.blocks.add({ id: crypto.randomUUID(), day, exerciseId, weight, sets: Array(sets).fill(null), createdAt: Date.now() })
}

export async function setResult(block: Block, index: number, result: SetResult | null) {
  await db.blocks.update(block.id, { sets: block.sets.map((s, i) => (i === index ? result : s)) })
}

export async function addSet(block: Block) {
  await db.blocks.update(block.id, { sets: [...block.sets, null] })
}

export async function removeSet(block: Block, index: number) {
  await db.blocks.update(block.id, { sets: block.sets.filter((_, i) => i !== index) })
}

export function normAt(norms: Norm[], muscle: MuscleId, week: string) {
  return norms.filter((n) => n.muscle === muscle && n.from <= week).sort((a, b) => a.from.localeCompare(b.from)).at(-1)?.weekly ?? 0
}
