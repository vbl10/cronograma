import type { PersistedSchedules, ScheduleConfig } from '../types/schedule'

export const STORAGE_KEY = 'cronograma:schedules:v1'
export const DEFAULT_BLOCK_DURATION_MINUTES = 120

type StoredSchedule = Omit<ScheduleConfig, 'blockDurationMinutes'> & {
  blockDurationMinutes?: number
  minimumSessionMinutes?: number
}

const normalizeSchedule = (value: StoredSchedule): ScheduleConfig => {
  const { minimumSessionMinutes, ...schedule } = value
  const duration =
    value.blockDurationMinutes ?? minimumSessionMinutes

  return {
    ...schedule,
    blockDurationMinutes:
      typeof duration === 'number' &&
      Number.isInteger(duration) &&
      duration > 0
        ? duration
        : DEFAULT_BLOCK_DURATION_MINUTES,
  }
}

const isSchedule = (value: unknown): value is StoredSchedule => {
  if (!value || typeof value !== 'object') return false
  const schedule = value as Partial<StoredSchedule>
  return (
    typeof schedule.id === 'string' &&
    typeof schedule.name === 'string' &&
    typeof schedule.startDate === 'string' &&
    typeof schedule.endDate === 'string' &&
    Array.isArray(schedule.subjects) &&
    Array.isArray(schedule.sessions) &&
    (schedule.blockDurationMinutes === undefined ||
      (Number.isInteger(schedule.blockDurationMinutes) &&
        schedule.blockDurationMinutes > 0)) &&
    (schedule.minimumSessionMinutes === undefined ||
      (Number.isInteger(schedule.minimumSessionMinutes) &&
        schedule.minimumSessionMinutes > 0))
  )
}

export const loadSchedules = (
  storage: Storage = window.localStorage,
): ScheduleConfig[] => {
  const raw = storage.getItem(STORAGE_KEY)
  if (!raw) return []

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('Os dados locais estão corrompidos e não puderam ser lidos.')
  }

  const data = parsed as {
    version?: unknown
    schedules?: unknown[]
  }
  if (
    data.version !== 1 ||
    !Array.isArray(data.schedules) ||
    !data.schedules.every(isSchedule)
  ) {
    throw new Error('Os dados locais possuem um formato incompatível.')
  }

  return data.schedules.map(normalizeSchedule)
}

export const saveSchedules = (
  schedules: ScheduleConfig[],
  storage: Storage = window.localStorage,
): void => {
  const data: PersistedSchedules = { version: 1, schedules }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    throw new Error('Não foi possível salvar os dados no armazenamento local.')
  }
}

