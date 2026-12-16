import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ScheduleForm } from './ScheduleForm'
import type { ScheduleConfig } from '../../types/schedule'

describe('ScheduleForm', () => {
  it('mostra o total de horas dos intervalos do dia', () => {
    render(
      <ScheduleForm
        schedule={{
          id: 'schedule-1',
          name: 'Vestibular',
          startDate: '2026-12-15',
          endDate: '2026-12-20',
          blockDurationMinutes: 50,
          intervals: {
            0: [
              { id: 'interval-1', start: '08:00', end: '09:30' },
              { id: 'interval-2', start: '10:00', end: '11:15' },
            ],
            1: [{ id: 'interval-3', start: '14:00', end: '15:15' }],
          },
          subjects: [{ id: 'subject-1', name: 'Matemática', weight: 1 }],
          sessions: [],
          createdAt: '2026-12-15T00:00:00.000Z',
          updatedAt: '2026-12-15T00:00:00.000Z',
        }}
        onSave={vi.fn(() => true)}
        onCancel={vi.fn()}
      />,
    )

    const sundayCard = screen.getByText('Domingo').closest('.ant-card')
    expect(sundayCard).not.toBeNull()
    expect(within(sundayCard as HTMLElement).getByText('Total: 2h 45min')).toBeVisible()
    expect(screen.getByText('Total da semana: 4h')).toBeVisible()
    expect(screen.getByText('Total do cronograma: 2h 45min')).toBeVisible()
  })

  it('replica os intervalos de um dia para os dias selecionados', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn<(schedule: ScheduleConfig) => boolean>(() => true)

    render(<ScheduleForm onSave={onSave} onCancel={vi.fn()} />)

    const sundayCard = screen.getByText('Domingo').closest('.ant-card')
    expect(sundayCard).not.toBeNull()

    await user.click(
      within(sundayCard as HTMLElement).getByRole('button', {
        name: 'Adicionar horário',
      }),
    )
    await user.click(
      within(sundayCard as HTMLElement).getByRole('button', {
        name: 'Replicar horários de Domingo',
      }),
    )

    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('checkbox', { name: 'Segunda-feira' }))
    await user.click(within(dialog).getByRole('button', { name: 'Replicar' }))

    await user.type(screen.getByPlaceholderText('Ex.: Vestibular 2027'), 'Vestibular')
    await user.type(screen.getByPlaceholderText('Nome da matéria'), 'Matemática')
    await user.click(screen.getByRole('button', { name: 'Gerar cronograma' }))

    expect(onSave).toHaveBeenCalledOnce()
    const savedSchedule = onSave.mock.calls[0]?.[0]
    if (!savedSchedule) throw new Error('O cronograma não foi salvo.')
    const sundayIntervals = savedSchedule.intervals[0]
    if (!sundayIntervals) throw new Error('Os horários de domingo não foram salvos.')
    expect(sundayIntervals).toHaveLength(1)
    const mondayIntervals = savedSchedule.intervals[1]
    if (!mondayIntervals) throw new Error('Os horários de segunda-feira não foram salvos.')
    expect(mondayIntervals).toEqual([
      expect.objectContaining({
        start: '08:00',
        end: '09:00',
      }),
    ])
    expect(mondayIntervals[0].id).not.toBe(sundayIntervals[0].id)
    expect(savedSchedule.blockDurationMinutes).toBe(120)
  })

  it('carrega e preserva a duração mínima ao editar', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn<(schedule: ScheduleConfig) => boolean>(() => true)

    render(
      <ScheduleForm
        schedule={{
          id: 'schedule-1',
          name: 'Vestibular',
          startDate: '2026-12-15',
          endDate: '2026-12-20',
          blockDurationMinutes: 75,
          intervals: {
            0: [{ id: 'interval-1', start: '08:00', end: '09:15' }],
          },
          subjects: [{ id: 'subject-1', name: 'Matemática', weight: 1 }],
          sessions: [],
          createdAt: '2026-12-15T00:00:00.000Z',
          updatedAt: '2026-12-15T00:00:00.000Z',
        }}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('spinbutton', {
        name: 'Duração do bloco',
      }),
    ).toHaveValue('75')

    await user.click(screen.getByRole('button', { name: 'Gerar cronograma' }))

    expect(onSave).toHaveBeenCalledOnce()
    expect(onSave.mock.calls[0]?.[0].blockDurationMinutes).toBe(75)
    expect(onSave.mock.calls[0]?.[0].sessions[0]).toEqual(
      expect.objectContaining({
        subjectId: 'subject-1',
        minutes: 75,
      }),
    )
  })

  it('configura e adiciona descansos ao intervalo de um dia', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn<(schedule: ScheduleConfig) => boolean>(() => true)

    render(
      <ScheduleForm
        schedule={{
          id: 'schedule-1',
          name: 'Vestibular',
          startDate: '2026-12-15',
          endDate: '2026-12-20',
          blockDurationMinutes: 50,
          intervals: {
            0: [{ id: 'interval-1', start: '08:00', end: '11:00' }],
          },
          subjects: [{ id: 'subject-1', name: 'Matemática', weight: 1 }],
          sessions: [],
          createdAt: '2026-12-15T00:00:00.000Z',
          updatedAt: '2026-12-15T00:00:00.000Z',
        }}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    )

    const sundayCard = screen.getByText('Domingo').closest('.ant-card')
    expect(sundayCard).not.toBeNull()

    await user.click(
      within(sundayCard as HTMLElement).getByRole('button', {
        name: 'Configurar descansos de Domingo',
      }),
    )

    const dialog = screen.getByRole('dialog')
    const maxSessionInput = within(dialog).getByRole('spinbutton', {
      name: 'Duração máxima da seção',
    })
    const breakInput = within(dialog).getByRole('spinbutton', {
      name: 'Duração do descanso',
    })

    await user.clear(maxSessionInput)
    await user.type(maxSessionInput, '60')
    await user.clear(breakInput)
    await user.type(breakInput, '15')
    await user.click(
      within(dialog).getByRole('button', { name: 'Salvar configuração' }),
    )
    await user.click(
      within(sundayCard as HTMLElement).getByRole('button', {
        name: 'Adicionar descansos',
      }),
    )

    const intervalInputs = within(sundayCard as HTMLElement).getAllByRole('textbox')
    expect(intervalInputs.map((input) => (input as HTMLInputElement).value)).toEqual([
      '08:00',
      '09:00',
      '09:15',
      '10:15',
      '10:30',
      '11:00',
    ])

    await user.click(screen.getByRole('button', { name: 'Gerar cronograma' }))

    expect(onSave).toHaveBeenCalledOnce()
    const savedSchedule = onSave.mock.calls[0]?.[0]
    if (!savedSchedule) throw new Error('O cronograma não foi salvo.')
    expect(savedSchedule.intervals[0]).toEqual([
      { id: 'interval-1', start: '08:00', end: '09:00' },
      expect.objectContaining({ start: '09:15', end: '10:15' }),
      expect.objectContaining({ start: '10:30', end: '11:00' }),
    ])
  })
})
