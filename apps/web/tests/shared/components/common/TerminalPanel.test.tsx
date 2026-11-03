import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TerminalPanel } from '@/shared/components/common/TerminalPanel'

describe('TerminalPanel', () => {
  it('prints each status line and the prompt', () => {
    const { container } = render(
      <TerminalPanel
        title="hr_event — auth"
        lines={[{ label: 'session', value: 'none', tone: 'warning' }]}
        prompt="awaiting_login"
      />,
    )

    expect(container).toHaveTextContent('> session')
    expect(container).toHaveTextContent('none')
    expect(container).toHaveTextContent('> awaiting_login')
  })

  it('is decoration only, hidden from screen readers', () => {
    render(
      <TerminalPanel
        title="hr_event — auth"
        lines={[{ label: 'session', value: 'none' }]}
        prompt="awaiting_login"
      />,
    )

    expect(screen.queryAllByRole('term')).toHaveLength(0)
    expect(screen.getAllByRole('term', { hidden: true })).toHaveLength(1)
  })
})
