import { describe, expect, it } from 'vitest'
import { initialState } from '../../app/state'
import { communityOf } from './community'
import { writeSection } from './studio'

describe('Community management, from the Inbox', () => {
  it('reads the mix, Nova’s share and what waits from s.inbox, and moves when the Inbox does', () => {
    const s = initialState()
    const cm = communityOf(s, { networks: [] })
    expect(cm.total).toBe(s.inbox.convs.filter(c => !c.removed).length)
    expect(cm.types.reduce((t, x) => t + x.n, 0)).toBe(cm.total)
    expect(cm.alonePct).toBeGreaterThan(0)
    // Sam takes every waiting conversation: nothing waits any more.
    const done = { ...s, inbox: { ...s.inbox, convs: s.inbox.convs.map(c => (['escalated', 'draft', 'new'].includes(c.status) ? { ...c, status: 'you' as const } : c)) } }
    expect(communityOf(done, { networks: [] }).waiting).toBe(0)
    const sec = writeSection(s, { days: 7, networks: [], audience: 'sam', sections: ['community'] }, 'community')
    expect(JSON.stringify(sec.paras)).toContain(`${cm.alonePct}% of conversations on her own`)
    expect(JSON.stringify(writeSection(done, { days: 7, networks: [], audience: 'sam', sections: ['community'] }, 'community').paras)).toContain('Nothing waits')
  })
})
