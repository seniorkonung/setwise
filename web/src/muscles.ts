export type MuscleId =
  | 'chest'
  | 'frontDelts'
  | 'sideDelts'
  | 'rearDelts'
  | 'lats'
  | 'traps'
  | 'midBack'
  | 'lowerBack'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'adductors'
  | 'calves'

// Мышцы зашиты в приложение; отделы — порядок и заголовки в списках
export const regions: { name: string; muscles: { id: MuscleId; name: string }[] }[] = [
  {
    name: 'Грудь и плечи',
    muscles: [
      { id: 'chest', name: 'Грудь' },
      { id: 'frontDelts', name: 'Передняя дельта' },
      { id: 'sideDelts', name: 'Средняя дельта' },
      { id: 'rearDelts', name: 'Задняя дельта' },
    ],
  },
  {
    name: 'Спина',
    muscles: [
      { id: 'lats', name: 'Широчайшие' },
      { id: 'traps', name: 'Трапеции' },
      { id: 'midBack', name: 'Середина спины' },
      { id: 'lowerBack', name: 'Разгибатели спины' },
    ],
  },
  {
    name: 'Руки',
    muscles: [
      { id: 'biceps', name: 'Бицепс' },
      { id: 'triceps', name: 'Трицепс' },
      { id: 'forearms', name: 'Предплечья' },
    ],
  },
  {
    name: 'Кор',
    muscles: [
      { id: 'abs', name: 'Пресс' },
      { id: 'obliques', name: 'Косые' },
    ],
  },
  {
    name: 'Ноги',
    muscles: [
      { id: 'glutes', name: 'Ягодицы' },
      { id: 'quads', name: 'Квадрицепс' },
      { id: 'hamstrings', name: 'Бицепс бедра' },
      { id: 'adductors', name: 'Приводящие' },
      { id: 'calves', name: 'Икры' },
    ],
  },
]

export const muscles = regions.flatMap((r) => r.muscles)

export type Load = 'high' | 'medium' | 'low'

// Подход с нагрузкой ниже высокой идёт в норму мышцы долей: share — сколько он стоит
export const loads: { id: Load; name: string; short: string; share: number }[] = [
  { id: 'high', name: 'Высокая', short: 'В', share: 1 },
  { id: 'medium', name: 'Средняя', short: 'С', share: 1 / 2 },
  { id: 'low', name: 'Низкая', short: 'Н', share: 1 / 4 },
]

export const shareOf = (load: Load) => loads.find((l) => l.id === load)!.share
