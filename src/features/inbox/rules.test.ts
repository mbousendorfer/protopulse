import { describe, expect, it } from 'vitest'
import { initialState } from '../../app/state'
import { reducer } from '../../app/reducer'
import { CHECK, matches, whenText, type InboxRule } from './rules'
import type { Conversation } from '../../data/inbox'

const said = (text: string, type: Conversation['type'] = 'dm'): Conversation => ({ id: 'x', author: '@a', network: 'instagram', type, status: 'new', sentiment: 'neutral', at: 0, labels: [], messages: [{ id: 'm', from: 'them', text, at: 0 }] })
const rule = (r: Partial<InboxRule>): InboxRule => ({ id: 'r', words: [], on: true, uses: 0, origin: '', then: { op: 'review' }, ...r })

describe('rule conditions', () => {
  it('read links, emails, emoji-only and mention-only messages', () => {
    expect(CHECK.link('verify here: meta-verify-center.com/appeal')).toBe(true)
    expect(CHECK.link('see https://x.co')).toBe(true)
    expect(CHECK.link('write to anna@fernway.co please')).toBe(false)
    expect(CHECK.email('write to anna@fernway.co please')).toBe(true)
    expect(CHECK.emojis('🔥🔥 😍')).toBe(true)
    expect(CHECK.emojis('🔥 love it')).toBe(false)
    expect(CHECK.emojis('🔥')).toBe(true) // twice in a row: no regex state left behind
    expect(CHECK.mentions('@jb.alps @noa.peaks')).toBe(true)
    expect(CHECK.mentions('@jb.alps look at this')).toBe(false)
  })

  it('match with conditions alone, or words and conditions together', () => {
    expect(matches(rule({ when: ['emojis'] }), said('🙌🙌', 'comment'))).toBe(true)
    expect(matches(rule({ words: ['verify'], when: ['link'] }), said('please verify your account'))).toBe(false)
    expect(matches(rule({ words: ['verify'], when: ['link'] }), said('verify at bit.ly/xyz'))).toBe(true)
    expect(matches(rule({}), said('anything'))).toBe(false)
    expect(whenText({ words: ['verify'], when: ['link'], type: 'dm' })).toBe('says “verify” and contains a link in messages')
  })
})

describe('scam DM: Nova proposes the rule', () => {
  it('raises one card; approving adds the rule and hides the DM; the next one is hidden on arrival; Undo removes the rule', () => {
    let s = reducer(initialState(), { type: 'core/fire', eventId: 'ev-scam-dm' })
    const card = s.handoffs.find(h => h.inboxRule?.when?.includes('link'))!
    expect(card.title).toBe('New Inbox rule? Hide when a message says “verify”, “suspended” and contains a link in messages')
    const dm = s.inbox.convs.find(c => c.author === '@meta.support.center')!
    expect(dm.status).toBe('new')
    s = reducer(s, { type: 'core/resolve', id: card.id, decision: { kind: 'approve' } })
    expect(s.inbox.rules[0]).toMatchObject({ when: ['link'], origin: 'Nova suggested it after a scam DM' })
    expect(s.inbox.convs.find(c => c.id === dm.id)!.status).toBe('hidden')
    const before = s.handoffs.length
    s = reducer(s, { type: 'core/fire', eventId: 'ev-scam-dm', manual: true } as never)
    expect(s.inbox.convs.filter(c => c.author === '@meta.support.center' && c.status === 'hidden').length).toBe(2)
    expect(s.handoffs.length).toBe(before)
    const line = s.log.find(l => l.restore?.some(h => h.id === card.id))!
    s = reducer(s, { type: 'core/undo', id: line.id })
    expect(s.inbox.rules.some(r => r.when?.includes('link'))).toBe(false)
  })
})

describe('⌘K: rules with conditions', () => {
  it('“hide DMs with links that say verify” and “review comments that are only emojis”', async () => {
    const { parse } = await import('../../data/command')
    expect(parse('hide messages with links').intent).toMatchObject({ kind: 'inboxRule', words: [], when: ['link'], then: { op: 'hide' } })
    expect(parse('hide verify or suspended with a link').intent).toMatchObject({ words: ['verify', 'suspended'], when: ['link'] })
    expect(parse('review comments that are only emojis').intent).toMatchObject({ words: [], when: ['emojis'], then: { op: 'review' } })
    expect(parse('hide messages about crypto').intent).toMatchObject({ words: ['crypto'], then: { op: 'hide' } })
  })
})

import { caughtToday, TEMPLATES } from './rules'
import { now } from '../../app/core'
import { withTeam } from '../../data/inbox'
describe('rule templates', () => {
  it('each says what it would have caught today', () => {
    let s = initialState()
    const count = () => Object.fromEntries(TEMPLATES.map(t => [t.id, caughtToday(s.inbox.convs.map(withTeam), t.rule, now(s))]))
    expect(count()).toEqual({ 't-swear': 1, 't-emojis': 2, 't-mentions': 1, 't-scam': 0 })
    s = reducer(s, { type: 'core/fire', eventId: 'ev-scam-dm' })
    expect(count()['t-scam']).toBe(1)
  })
})
