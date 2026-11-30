// User view: everything one person sent, on every network, and Nova's one line about who they are.
import type { State } from '../../app/state'
import { NETWORK_LABEL } from '../../data/agents'
import { CONTACTS, withTeam, type Conversation } from '../../data/inbox'
import { gist } from '../../ui/gist'
import { virtualConvs } from './slice'

/** Same person: the same contact record, one of its handles, or the same author name. Newest first. */
export function itemsOf(s: State, c: Pick<Conversation, 'contact' | 'author'>): Conversation[] {
  const k = c.contact ? CONTACTS.find(x => x.id === c.contact) : undefined
  const names = new Set([c.author, ...(k ? [k.name, ...k.handles.map(h => h.handle)] : [])])
  return [...virtualConvs(s), ...s.inbox.convs].map(withTeam)
    .filter(x => (k && x.contact === k.id) || names.has(x.author))
    .sort((a, b) => b.at - a.at)
}

/** "Repeat customer, 2 orders (€175), 3 items on Instagram and TikTok, mostly unhappy. Before this: “…”" */
export function personOf(s: State, c: Conversation): string {
  const k = c.contact ? CONTACTS.find(x => x.id === c.contact) : undefined
  const items = itemsOf(s, c)
  const nets = [...new Set(items.map(x => NETWORK_LABEL[x.network]))]
  const late = k?.orders.filter(o => o.status === 'Late').length ?? 0
  const neg = items.filter(x => x.sentiment === 'negative').length, pos = items.filter(x => x.sentiment === 'positive').length
  const parts = [
    k ? k.tags.join(', ').toLowerCase() || (k.orders.length ? 'customer' : 'not a customer yet') : 'no customer record',
    k?.orders.length && `${k.orders.length} order${k.orders.length > 1 ? 's' : ''} (€${k.orders.reduce((a, o) => a + o.total, 0)}${late ? `, ${late} late` : ''})`,
    `${items.length} item${items.length > 1 ? 's' : ''} on ${nets.length > 1 ? `${nets.slice(0, -1).join(', ')} and ${nets.at(-1)}` : nets[0]}`,
    items.length > 1 && (neg > pos ? 'mostly unhappy' : pos > neg ? 'mostly happy' : 'mixed'),
  ].filter(Boolean).join(', ')
  const before = items.find(x => x.id !== c.id)?.messages.find(m => m.from === 'them')?.text
  return `${parts.charAt(0).toUpperCase()}${parts.slice(1)}.${before ? ` Before this: “${gist(before, 12)}”` : ''}`
}
