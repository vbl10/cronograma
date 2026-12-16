import type { Weekday } from '../types/schedule'

export const formatDate = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const parseLocalDate = (value: string): Date => {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export const addDays = (date: Date, days: number): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

export const eachDate = (start: string, end: string): string[] => {
  const dates: string[] = []
  let cursor = parseLocalDate(start)
  const final = parseLocalDate(end)

  while (cursor <= final) {
    dates.push(formatDate(cursor))
    cursor = addDays(cursor, 1)
  }

  return dates
}

export const getWeekday = (value: string): Weekday =>
  parseLocalDate(value).getDay() as Weekday

export const minutesFromTime = (value: string): number => {
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

export const timeFromMinutes = (value: number): string =>
  `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`

export const formatDisplayDate = (value: string): string =>
  parseLocalDate(value).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

