import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatDate } from '../lib/dates'
import type { ScheduleConfig } from '../types/schedule'
import { ScheduleDetailPage } from './ScheduleDetailPage'

const schedule: ScheduleConfig = {
  id: 'schedule-1',
  name: 'Cronograma de testes',
  startDate: '2026-12-15',
  endDate: '2026-12-16',
  blockDurationMinutes: 50,
  intervals: {},
  subjects: [{ id: 'subject-1', name: 'Matemática', weight: 1 }],
  sessions: [
    {
      id: 'session-1',
      date: '2026-12-16',
      subjectId: 'subject-1',
      subjectName: 'Matemática',
      start: '09:00',
      end: '10:00',
      minutes: 60,
      completed: false,
    },
  ],
  createdAt: '2026-12-15T00:00:00.000Z',
  updatedAt: '2026-12-15T00:00:00.000Z',
}

describe('ScheduleDetailPage', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('usa texto escuro na tag de uma sessão futura', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 15))

    const { container } = render(
      <ScheduleDetailPage
        schedule={schedule}
        onBack={vi.fn()}
        onEdit={vi.fn()}
        onToggleSession={vi.fn()}
      />,
    )

    const futureDateCell = container.querySelector<HTMLElement>(
      `[title="${formatDate(new Date(2026, 11, 16))}"]`,
    )
    expect(futureDateCell).not.toBeNull()
    fireEvent.click(futureDateCell!)

    const futureTag = screen.getByText('Futuro').closest('.ant-tag')
    expect(futureTag).toHaveClass('ant-tag-filled')
    expect(futureTag).not.toHaveAttribute('style')
  })
})
