// Who approves: Claire on the seeded workspace; on Day 1, only the approver invited at sign-up, once she has joined.
import type { State } from '../../app/state'
import { now } from '../../app/core'
import { MIN } from '../../app/time'

/** Minutes after the team starts before the approver invited at sign-up accepts. */
export const JOIN_MIN = 4

export type Approver = { email: string; status: 'active' | 'pending' | 'none'; joinsAt?: number }

export function approverOf(s: State): Approver {
  if (s.phase !== 'day1') return { email: 'claire.dubois@fernway.co', status: 'active' }
  const email = s.setup.validator
  if (!email) return { email: '', status: 'none' }
  const joinsAt = (s.setup.startedAt ?? now(s)) + JOIN_MIN * MIN
  return { email, status: now(s) >= joinsAt ? 'active' : 'pending', joinsAt }
}

/** Invitations sent at sign-up, as Settings lists them. */
export function invitationsOf(s: State): { email: string; as: string; status: 'Pending' | 'Joined' }[] {
  if (s.phase !== 'day1') return []
  const ap = approverOf(s)
  return [
    ...(ap.email ? [{ email: ap.email, as: 'Approver: press, legal and budget go to her', status: ap.status === 'active' ? 'Joined' as const : 'Pending' as const }] : []),
    ...s.setup.invites.map(email => ({ email, as: 'Invited to connect social profiles', status: 'Pending' as const })),
  ]
}
