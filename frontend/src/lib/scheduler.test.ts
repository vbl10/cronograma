import { describe, expect, it } from 'vitest'
import { generateScheduleSessions, preserveCompletion } from './scheduler'
import type { StudySubject } from '../types/schedule'

const subjects: StudySubject[] = [
  { id: 'math', name: 'Matemática', weight: 2 },
  { id: 'history', name: 'História', weight: 1 },
]

describe('generateScheduleSessions', () => {
  it('distribui as cotas proporcionais e alterna as matérias disponíveis', () => {
    const sessions = generateScheduleSessions({
      startDate: '2026-01-05',
      endDate: '2026-01-05',
      blockDurationMinutes: 50,
      intervals: {
        1: [{ id: 'morning', start: '08:00', end: '09:30' }],
      },
      subjects,
    })

    expect(sessions.reduce((sum, session) => sum + session.minutes, 0)).toBe(90)
    expect(sessions.every((session, index) =>
      index === 0 || session.subjectId !== sessions[index - 1].subjectId,
    )).toBe(true)
    expect(sessions.map((session) => session.subjectId)).toEqual([
      'math',
      'history',
      'math',
    ])
    expect(sessions[0]).toEqual(
      expect.objectContaining({
        subjectId: 'math',
        minutes: 50,
      }),
    )
  })

  it('é determinístico e não cria sessões em dias sem estudo', () => {
    const input = {
      startDate: '2026-01-05',
      endDate: '2026-01-06',
      blockDurationMinutes: 50,
      intervals: {
        1: [{ id: 'morning', start: '08:00', end: '09:00' }],
      },
      subjects,
    }

    expect(generateScheduleSessions(input)).toEqual(generateScheduleSessions(input))
    expect(generateScheduleSessions(input).map((session) => session.date)).toEqual([
      '2026-01-05',
      '2026-01-05',
    ])
  })

  it('distribui as cotas globais restantes nos dias seguintes', () => {
    const sessions = generateScheduleSessions({
      startDate: '2026-01-05',
      endDate: '2026-01-06',
      blockDurationMinutes: 50,
      intervals: {
        1: [{ id: 'monday', start: '08:00', end: '08:30' }],
        2: [{ id: 'tuesday', start: '08:00', end: '09:00' }],
      },
      subjects,
    })

    expect(sessions.map((session) => ({
      date: session.date,
      subjectId: session.subjectId,
      minutes: session.minutes,
    }))).toEqual(expect.arrayContaining([
      { date: '2026-01-05', subjectId: 'math', minutes: 30 },
      expect.objectContaining({ date: '2026-01-06', subjectId: 'math' }),
      expect.objectContaining({ date: '2026-01-06', subjectId: 'history' }),
    ]))
    expect(sessions.filter((session) => session.date === '2026-01-06')
      .reduce((total, session) => total + session.minutes, 0)).toBe(60)
  })

  it('conclui uma matéria quando sua cota restante é menor que o mínimo', () => {
    const sessions = generateScheduleSessions({
      startDate: '2026-01-05',
      endDate: '2026-01-05',
      blockDurationMinutes: 50,
      intervals: {
        1: [{ id: 'morning', start: '08:00', end: '09:30' }],
      },
      subjects,
    })

    expect(sessions.at(-1)).toEqual(
      expect.objectContaining({
        subjectId: 'math',
        minutes: 10,
      }),
    )
  })

  it('usa a duração configurada como limite para cada bloco', () => {
    const sessions = generateScheduleSessions({
      startDate: '2026-01-05',
      endDate: '2026-01-05',
      blockDurationMinutes: 30,
      intervals: {
        1: [{ id: 'morning', start: '08:00', end: '10:00' }],
      },
      subjects: [{ id: 'math', name: 'Matemática', weight: 1 }],
    })

    expect(sessions.map((session) => session.minutes)).toEqual([30, 30, 30, 30])
  })

  it('preserva conclusão apenas para a mesma data e matéria', () => {
    const generated = generateScheduleSessions({
      startDate: '2026-01-05',
      endDate: '2026-01-05',
      blockDurationMinutes: 50,
      intervals: {
        1: [{ id: 'morning', start: '08:00', end: '09:30' }],
      },
      subjects,
    })
    const previous = generated.map((session, index) => ({
      ...session,
      completed: index === 0,
    }))

    const preserved = preserveCompletion(generated, previous)

    expect(preserved.filter((session) => session.completed)).toHaveLength(2)
    expect(preserveCompletion(generated, [
      { ...previous[0], date: '2026-01-06' },
    ])).toEqual(generated)
  })
})
