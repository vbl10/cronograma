import { describe, expect, it } from 'vitest'
import { splitIntervalWithBreaks } from './intervalBreaks'

const createId = (() => {
  let index = 0
  return () => `generated-${++index}`
})()

describe('splitIntervalWithBreaks', () => {
  it('mantém intervalos dentro do limite máximo', () => {
    const interval = { id: 'interval-1', start: '08:00', end: '08:50' }

    expect(
      splitIntervalWithBreaks(interval, {
        maxSessionMinutes: 50,
        breakMinutes: 10,
      }, createId),
    ).toEqual([interval])
  })

  it('divide intervalos maiores e insere pausas entre os blocos', () => {
    expect(
      splitIntervalWithBreaks(
        { id: 'interval-1', start: '08:00', end: '11:00' },
        { maxSessionMinutes: 50, breakMinutes: 10 },
        createId,
      ),
    ).toEqual([
      { id: 'interval-1', start: '08:00', end: '08:50' },
      { id: 'generated-1', start: '09:00', end: '09:50' },
      { id: 'generated-2', start: '10:00', end: '10:50' },
    ])
  })

  it('permite um último bloco menor que o limite', () => {
    expect(
      splitIntervalWithBreaks(
        { id: 'interval-1', start: '08:00', end: '10:20' },
        { maxSessionMinutes: 60, breakMinutes: 10 },
        createId,
      ),
    ).toEqual([
      { id: 'interval-1', start: '08:00', end: '09:00' },
      { id: 'generated-3', start: '09:10', end: '10:10' },
    ])
  })

  it('rejeita configurações inválidas', () => {
    expect(() =>
      splitIntervalWithBreaks(
        { id: 'interval-1', start: '08:00', end: '10:00' },
        { maxSessionMinutes: 0, breakMinutes: 10 },
        createId,
      ),
    ).toThrow('configurações de descanso')
  })
})
