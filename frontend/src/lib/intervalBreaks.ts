import { minutesFromTime, timeFromMinutes } from './dates'
import type { StudyInterval } from '../types/schedule'

export interface BreakSettings {
  maxSessionMinutes: number
  breakMinutes: number
}

export const splitIntervalWithBreaks = (
  interval: StudyInterval,
  settings: BreakSettings,
  createId: () => string,
): StudyInterval[] => {
  const { maxSessionMinutes, breakMinutes } = settings
  if (
    !Number.isInteger(maxSessionMinutes) ||
    maxSessionMinutes <= 0 ||
    !Number.isInteger(breakMinutes) ||
    breakMinutes < 0
  ) {
    throw new Error('As configurações de descanso devem ser números inteiros válidos.')
  }

  const start = minutesFromTime(interval.start)
  const end = minutesFromTime(interval.end)
  if (end <= start) {
    throw new Error('O horário final deve ser posterior ao inicial.')
  }

  const duration = end - start
  if (duration <= maxSessionMinutes) return [interval]

  const intervals: StudyInterval[] = []
  let cursor = start

  while (cursor < end) {
    const blockEnd = Math.min(cursor + maxSessionMinutes, end)
    intervals.push({
      id: intervals.length === 0 ? interval.id : createId(),
      start: timeFromMinutes(cursor),
      end: timeFromMinutes(blockEnd),
    })
    cursor = blockEnd + breakMinutes
  }

  return intervals
}
