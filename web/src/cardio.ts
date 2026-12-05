import type { CardioSession } from './db'

// Пульсовые зоны с нагрудного датчика; Z1 не учитывается — как стабилизация у мышц
export type Zone = 'z2' | 'z3' | 'z4' | 'z5'

export const zones: { id: Zone; name: string }[] = [
  { id: 'z2', name: 'Z2' },
  { id: 'z3', name: 'Z3' },
  { id: 'z4', name: 'Z4' },
  { id: 'z5', name: 'Z5' },
]

// Нормы кардио в минутах за неделю: активность — достаточно ли движения, интенсив — стимул для МПК
export type CardioTarget = 'activity' | 'intense'

export const cardioTargets: { id: CardioTarget; name: string }[] = [
  { id: 'activity', name: 'Активность' },
  { id: 'intense', name: 'Интенсив, Z4–Z5' },
]

export type CardioMinutes = { moderate: number; intense: number }

// Минуты тренировок: умеренные — Z2–Z3, интенсивные — Z4–Z5
export function cardioMinutes(sessions: CardioSession[]): CardioMinutes {
  let moderate = 0
  let intense = 0
  for (const s of sessions) {
    moderate += s.minutes.z2 + s.minutes.z3
    intense += s.minutes.z4 + s.minutes.z5
  }
  return { moderate, intense }
}

// Минута в Z4–Z5 идёт в активность за две, как у ВОЗ
export const activityMinutes = (m: CardioMinutes) => m.moderate + 2 * m.intense

export const cardioValue = (target: CardioTarget, m: CardioMinutes) => (target === 'activity' ? activityMinutes(m) : m.intense)
