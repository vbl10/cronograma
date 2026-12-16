import { beforeEach, describe, expect, it } from 'vitest'
import { loadSchedules, saveSchedules, STORAGE_KEY } from './storage'
import type { ScheduleConfig } from '../types/schedule'

const schedule: ScheduleConfig = {
  id: 'schedule-1',
  name: 'Vestibular',
  startDate: '2026-01-05',
  endDate: '2026-01-10',
  blockDurationMinutes: 50,
  intervals: {},
  subjects: [],
  sessions: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('schedule storage', () => {
  beforeEach(() => localStorage.clear())

  it('salva e recupera cronogramas em formato versionado', () => {
    saveSchedules([schedule])
    expect(loadSchedules()).toEqual([schedule])
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').version).toBe(1)
  })

  it('rejeita conteúdo corrompido ou incompatível', () => {
    localStorage.setItem(STORAGE_KEY, '{invalid')
    expect(() => loadSchedules()).toThrow('corrompidos')

    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, schedules: [] }))
    expect(() => loadSchedules()).toThrow('incompatível')
  })

  it('migra a duração antiga de sessão para a duração do bloco', () => {
    const legacySchedule: Record<string, unknown> = {
      ...schedule,
      minimumSessionMinutes: 75,
    }
    delete legacySchedule.blockDurationMinutes
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, schedules: [legacySchedule] }),
    )

    expect(loadSchedules()[0]?.blockDurationMinutes).toBe(75)
  })

  it('usa a duração padrão quando o cronograma antigo não tinha configuração', () => {
    const legacySchedule: Record<string, unknown> = { ...schedule }
    delete legacySchedule.blockDurationMinutes
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, schedules: [legacySchedule] }),
    )

    expect(loadSchedules()[0]?.blockDurationMinutes).toBe(120)
  })

  it('rejeita uma duração de bloco inválida', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        schedules: [{ ...schedule, blockDurationMinutes: 0 }],
      }),
    )

    expect(() => loadSchedules()).toThrow('incompatível')
  })
})
