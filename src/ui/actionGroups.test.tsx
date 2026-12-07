import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { NeedCard } from './AgentPage'

// Matrix §18 « Action groups »: agent suggests → your answer → later → go to, always in this order.
describe('action groups', () => {
  const html = renderToStaticMarkup(
    <NeedCard title="Card" agent="nova" main={<button>Suggested</button>} alt={<button>Reject</button>}
      later={<button>Snooze</button>} open={<button>Open</button>} />,
  )
  const at = (s: string) => html.indexOf(s)

  it('signs the suggestion with the agent', () => {
    expect(html).toContain('Nova suggests')
    expect(at('Nova suggests')).toBeLessThan(at('Suggested'))
  })

  it('keeps the four groups in order', () => {
    const order = ['Suggested', 'aria-label="Your answer"', 'Reject', 'aria-label="Later"', 'Snooze', 'aria-label="Go to"', 'Open'].map(at)
    expect(order.every(i => i >= 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  it('drops empty groups', () => {
    const bare = renderToStaticMarkup(<NeedCard title="Card" main={<button>Do it</button>} />)
    expect(bare).not.toContain('decide-alt')
  })
})
