import Dexie, { type EntityTable } from 'dexie'
import type { Load, MuscleId } from './muscles'

// Упражнение и мышцы, которые оно нагружает, со степенью нагрузки на каждую
export type Exercise = {
  id: string
  name: string
  loads: Partial<Record<MuscleId, Load>>
  createdAt: number
}

// Блок — упражнение в дне: подходы с одним отягощением на весь блок
export type Block = {
  id: string
  // Ключ дня 'YYYY-MM-DD'
  day: string
  exerciseId: string
  // Отягощение в кг; null — без отягощения
  weight: number | null
  // Повторы каждого подхода блока; null — подход ещё не сделан
  reps: (number | null)[]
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
  await db.blocks.add({ id: crypto.randomUUID(), day, exerciseId, weight, reps: Array(sets).fill(null), createdAt: Date.now() })
}

export async function setReps(block: Block, index: number, reps: number | null) {
  await db.blocks.update(block.id, { reps: block.reps.map((r, i) => (i === index ? reps : r)) })
}

export async function addSet(block: Block) {
  await db.blocks.update(block.id, { reps: [...block.reps, null] })
}

export async function removeSet(block: Block, index: number) {
  await db.blocks.update(block.id, { reps: block.reps.filter((_, i) => i !== index) })
}

export function normAt(norms: Norm[], muscle: MuscleId, week: string) {
  return norms.filter((n) => n.muscle === muscle && n.from <= week).sort((a, b) => a.from.localeCompare(b.from)).at(-1)?.weekly ?? 0
}
