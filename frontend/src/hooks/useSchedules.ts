import { useCallback, useState } from 'react'
import { loadSchedules, saveSchedules } from '../lib/storage'
import type { ScheduleConfig } from '../types/schedule'

const readInitialSchedules = (): {
  schedules: ScheduleConfig[]
  error: string | null
} => {
  try {
    return { schedules: loadSchedules(), error: null }
  } catch (caught) {
    return {
      schedules: [],
      error:
        caught instanceof Error
          ? caught.message
          : 'Não foi possível carregar os dados locais.',
    }
  }
}

export const useSchedules = () => {
  const [initial] = useState(readInitialSchedules)
  const [schedules, setSchedules] = useState<ScheduleConfig[]>(initial.schedules)
  const [error, setError] = useState<string | null>(initial.error)

  const commit = useCallback((next: ScheduleConfig[]) => {
    try {
      saveSchedules(next)
      setSchedules(next)
      setError(null)
      return true
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Erro ao salvar.')
      return false
    }
  }, [])

  const saveSchedule = useCallback(
    (schedule: ScheduleConfig) => {
      const exists = schedules.some((item) => item.id === schedule.id)
      const next = exists
        ? schedules.map((item) => (item.id === schedule.id ? schedule : item))
        : [...schedules, schedule]
      return commit(next)
    },
    [commit, schedules],
  )

  const deleteSchedule = useCallback(
    (id: string) => commit(schedules.filter((schedule) => schedule.id !== id)),
    [commit, schedules],
  )

  const updateSession = useCallback(
    (scheduleId: string, sessionId: string, completed: boolean) => {
      const next = schedules.map((schedule) =>
        schedule.id === scheduleId
          ? {
              ...schedule,
              updatedAt: new Date().toISOString(),
              sessions: schedule.sessions.map((session) =>
                session.id === sessionId ? { ...session, completed } : session,
              ),
            }
          : schedule,
      )
      commit(next)
    },
    [commit, schedules],
  )

  return {
    schedules,
    error,
    saveSchedule,
    deleteSchedule,
    updateSession,
    clearError: () => setError(null),
  }
}

