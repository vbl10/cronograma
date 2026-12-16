import {
  eachDate,
  getWeekday,
  minutesFromTime,
  timeFromMinutes,
} from './dates'
import type {
  ScheduleConfig,
  StudySession,
  StudySubject,
} from '../types/schedule'

interface GenerationInput {
  startDate: string
  endDate: string
  blockDurationMinutes: number
  intervals: ScheduleConfig['intervals']
  subjects: StudySubject[]
}

const createSessionId = (date: string, subjectId: string, index: number) =>
  `${date}-${subjectId}-${index}`

const allocateMinutes = (
  total: number,
  subjects: StudySubject[],
): Map<string, number> => {
  const weightSum = subjects.reduce((sum, subject) => sum + subject.weight, 0)
  const exact = subjects.map((subject) => ({
    id: subject.id,
    value: (total * subject.weight) / weightSum,
  }))
  const allocations = new Map<string, number>()

  exact.forEach(({ id, value }) => allocations.set(id, Math.floor(value)))

  let remaining = total - [...allocations.values()].reduce((sum, value) => sum + value, 0)
  const remainderOrder = [...exact].sort(
    (a, b) => b.value - Math.floor(b.value) - (a.value - Math.floor(a.value)),
  )

  for (let index = 0; remaining > 0; index += 1) {
    const subject = remainderOrder[index % remainderOrder.length]
    allocations.set(subject.id, (allocations.get(subject.id) ?? 0) + 1)
    remaining -= 1
  }

  return allocations
}

const getDaySubjectOrder = (
  subjects: StudySubject[],
  date: string,
  dayIndex: number,
): StudySubject[] => {
  if (dayIndex === 0) return subjects

  const stableHash = (value: string) => {
    let hash = 0
    for (const character of value) {
      hash = Math.imul(hash, 31) + character.charCodeAt(0)
    }
    return hash
  }

  return subjects
    .map((subject, index) => ({
      subject,
      index,
      order: stableHash(`${date}:${subject.id}`),
    }))
    .sort((a, b) => a.order - b.order || a.index - b.index)
    .map(({ subject }) => subject)
}

export const generateScheduleSessions = ({
  startDate,
  endDate,
  blockDurationMinutes,
  intervals,
  subjects,
}: GenerationInput): StudySession[] => {
  const dates = eachDate(startDate, endDate)
  const totalMinutes = dates.reduce(
    (total, date) =>
      total +
      (intervals[getWeekday(date)] ?? []).reduce(
        (dayTotal, interval) =>
          dayTotal +
          minutesFromTime(interval.end) -
          minutesFromTime(interval.start),
        0,
      ),
    0,
  )
  if (!Number.isInteger(blockDurationMinutes) || blockDurationMinutes <= 0) {
    throw new Error('A duração do bloco deve ser um número inteiro positivo.')
  }
  if (totalMinutes <= 0 || subjects.length === 0) return []

  const remaining = allocateMinutes(totalMinutes, subjects)
  const sessions: StudySession[] = []
  let studyDayIndex = 0

  dates.forEach((date) => {
    const dayIntervals = intervals[getWeekday(date)] ?? []
    const hasStudyTime = dayIntervals.some(
      (interval) =>
        minutesFromTime(interval.end) > minutesFromTime(interval.start),
    )
    const subjectsForDay = getDaySubjectOrder(
      subjects,
      date,
      studyDayIndex,
    )
    if (hasStudyTime) studyDayIndex += 1
    let nextSubjectIndex = 0
    let activeSubjectId: string | undefined
    let activeBlockRemaining = 0

    dayIntervals.forEach((interval) => {
      let intervalCursor = minutesFromTime(interval.start)
      const intervalEnd = minutesFromTime(interval.end)

      while (
        intervalCursor < intervalEnd &&
        [...remaining.values()].some((minutes) => minutes > 0)
      ) {
        if (!activeSubjectId) {
          let selectedIndex = -1
          for (let offset = 0; offset < subjectsForDay.length; offset += 1) {
            const index = (nextSubjectIndex + offset) % subjectsForDay.length
            const candidate = subjectsForDay[index]
            if ((remaining.get(candidate.id) ?? 0) > 0) {
              selectedIndex = index
              break
            }
          }
          if (selectedIndex < 0) break

          const subject = subjectsForDay[selectedIndex]
          activeSubjectId = subject.id
          activeBlockRemaining = Math.min(
            blockDurationMinutes,
            remaining.get(subject.id) ?? 0,
          )
          nextSubjectIndex = (selectedIndex + 1) % subjectsForDay.length
        }

        const subject = subjects.find((item) => item.id === activeSubjectId)
        if (!subject) {
          throw new Error('Não foi possível identificar a matéria ativa.')
        }

        const availableMinutes = remaining.get(subject.id) ?? 0
        const sessionMinutes = Math.min(
          availableMinutes,
          activeBlockRemaining,
          intervalEnd - intervalCursor,
        )
        const sessionStart = intervalCursor
        intervalCursor += sessionMinutes
        activeBlockRemaining -= sessionMinutes
        remaining.set(subject.id, availableMinutes - sessionMinutes)

        sessions.push({
          id: createSessionId(date, subject.id, sessions.length),
          date,
          subjectId: subject.id,
          subjectName: subject.name,
          start: timeFromMinutes(sessionStart),
          end: timeFromMinutes(intervalCursor),
          minutes: sessionMinutes,
          completed: false,
        })

        if (
          activeBlockRemaining === 0 ||
          (remaining.get(subject.id) ?? 0) === 0
        ) {
          activeSubjectId = undefined
        }
      }
    })
  })

  if ([...remaining.values()].some((minutes) => minutes > 0)) {
    throw new Error('Não foi possível distribuir todos os minutos disponíveis.')
  }

  return sessions
}

export const preserveCompletion = (
  generated: StudySession[],
  previous: StudySession[],
): StudySession[] => {
  const completedSubjects = new Set(
    previous
      .filter((session) => session.completed)
      .map((session) => `${session.date}:${session.subjectId}`),
  )

  return generated.map((session) => ({
    ...session,
    completed: completedSubjects.has(`${session.date}:${session.subjectId}`),
  }))
}

