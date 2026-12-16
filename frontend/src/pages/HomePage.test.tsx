import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { HomePage } from './HomePage'

describe('HomePage', () => {
  it('oferece uma ação clara para criar o primeiro cronograma', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()

    render(
      <HomePage
        schedules={[]}
        onCreate={onCreate}
        onOpen={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: /criar primeiro/i }))
    expect(onCreate).toHaveBeenCalledOnce()
  })
})
