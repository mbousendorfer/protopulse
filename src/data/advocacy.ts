// Advocacy (Agorapulse's "ambassador" module): the people who share Fernway's posts, and the lists Sage keeps.
import { T } from '../app/time'

export type AdvocateType = 'internal' | 'external'
export type Locale = 'en' | 'fr' | 'de' | 'es'
/** Where the advocate comes from: it decides their type and which lists Sage files them in. */
export type Team = 'workshop' | 'guides' | 'support' | 'office' | 'customer' | 'creator'
export type AdvStats = { received: number; shared: number; visits: number; shares: number; likes: number; comments: number }
export type Advocate = {
  id: string; name: string; email: string; locale: Locale; type: AdvocateType; team: Team
  invite: 'pending' | 'confirmed'; invitedAt: number; lastContacted?: number
  /** One line on where they come from (« Thanked by Nova for a photo on 12 Nov »). */
  origin: string
  stats: AdvStats
  /** Social handle, for people Nova or Echo met. */
  handle?: string
  /** Sage resent the invitation (once); -1 = raised on the Desk, not sent. */
  resentAt?: number
}
/**
 * A diffusion list. `teams`: the advocates Sage files in it once their invitation is confirmed.
 * `out`: people Sam took out by hand, whom Sage never adds back.
 */
export type DList = { id: string; name: string; desc: string; members: string[]; teams: Team[]; out: string[] }

export const LOCALE_LABEL: Record<Locale, string> = { en: 'English', fr: 'French', de: 'German', es: 'Spanish' }
export const TEAM_LABEL: Record<Team, string> = { workshop: 'Repair workshop', guides: 'Mountain guides', support: 'Customer support', office: 'Annecy office', customer: 'Customer', creator: 'Creator' }
export const TYPE_OF: Record<Team, AdvocateType> = { workshop: 'internal', guides: 'internal', support: 'internal', office: 'internal', customer: 'external', creator: 'external' }

const st = (received: number, shared: number, visits: number, likes = Math.round(visits / 6), comments = Math.round(visits / 25)): AdvStats =>
  ({ received, shared, visits, shares: shared + Math.floor(shared / 3), likes, comments })
const a = (id: string, name: string, team: Team, locale: Locale, stats: AdvStats, o: { invite?: 'pending'; invitedDay?: number; lastDay?: number; origin?: string; email?: string } = {}): Advocate => ({
  id, name, team, locale, type: TYPE_OF[team], stats,
  email: o.email ?? `${name.toLowerCase().split(' ')[0].normalize('NFD').replace(/[^a-z]/g, '')}@fernway.co`,
  invite: o.invite ?? 'confirmed', invitedAt: T(10, 0, o.invitedDay ?? -60),
  lastContacted: o.invite ? undefined : T(9, 30, o.lastDay ?? -8),
  origin: o.origin ?? TEAM_LABEL[team],
})

// 25 internal (workshop, guides, support, Annecy office) and 15 external (customers Nova thanked, creators Echo found).
export const ADVOCATES: Advocate[] = [
  a('adv-lea', 'Léa Moreau', 'workshop', 'fr', st(3, 3, 142)),
  a('adv-hugo', 'Hugo Bernard', 'workshop', 'fr', st(3, 3, 118)),
  a('adv-ines', 'Inès Garnier', 'workshop', 'fr', st(3, 2, 64)),
  a('adv-tom', 'Tom Rousseau', 'workshop', 'en', st(3, 1, 21)),
  a('adv-maya', 'Maya Petit', 'workshop', 'fr', st(3, 2, 47)),
  a('adv-jonas', 'Jonas Weber', 'workshop', 'de', st(2, 1, 30), { invitedDay: -40 }),
  a('adv-camille', 'Camille Fabre', 'guides', 'fr', st(3, 3, 210)),
  a('adv-matteo', 'Matteo Rossi', 'guides', 'en', st(3, 2, 96)),
  a('adv-anna', 'Anna Keller', 'guides', 'de', st(3, 3, 174)),
  a('adv-lucas', 'Lucas Martin', 'guides', 'fr', st(3, 1, 38)),
  a('adv-sofia', 'Sofía Navarro', 'guides', 'es', st(2, 2, 81), { invitedDay: -40 }),
  a('adv-noah', 'Noah Dubois', 'guides', 'fr', st(3, 0, 0)),
  a('adv-elise', 'Élise Laurent', 'support', 'fr', st(3, 2, 55)),
  a('adv-ben', 'Ben Carter', 'support', 'en', st(3, 3, 72)),
  a('adv-clara', 'Clara Vogel', 'support', 'de', st(3, 1, 19)),
  a('adv-raph', 'Raphaël Girard', 'support', 'fr', st(3, 0, 0)),
  a('adv-zoe', 'Zoé Lambert', 'office', 'fr', st(3, 3, 133)),
  a('adv-adam', 'Adam Fontaine', 'office', 'fr', st(3, 2, 60)),
  a('adv-chloe', 'Chloé Mercier', 'office', 'fr', st(3, 1, 26)),
  a('adv-oscar', 'Oscar Lindqvist', 'office', 'en', st(3, 2, 44)),
  a('adv-julie', 'Julie Roux', 'office', 'fr', st(3, 0, 0)),
  a('adv-marc', 'Marc Lefèvre', 'office', 'fr', st(2, 1, 12), { invitedDay: -40 }),
  a('adv-nina', 'Nina Schulz', 'office', 'de', st(0, 0, 0), { invite: 'pending', invitedDay: -2 }),
  a('adv-paul', 'Paul Bonnet', 'workshop', 'fr', st(0, 0, 0), { invite: 'pending', invitedDay: -1 }),
  a('adv-eva', 'Eva Costa', 'guides', 'es', st(0, 0, 0), { invite: 'pending', invitedDay: -5 }),
  a('adv-sarah', 'Sarah Lindgren', 'creator', 'en', st(2, 2, 388, 120, 14), { origin: 'Found by Echo: 84k followers, posts the Ridge unpaid', email: 'sarah@sarahhikes.com', invitedDay: -30 }),
  a('adv-kai', 'Kai Brennan', 'creator', 'en', st(2, 1, 152, 44, 6), { origin: 'Found by Echo: trail runner, 31k followers', email: 'kai@kaioutside.com', invitedDay: -30 }),
  a('adv-marie', 'Marie Chevalier', 'creator', 'fr', st(2, 2, 236, 70, 9), { origin: 'Found by Echo: bivouac photographer, 22k followers', email: 'contact@mariebivouac.fr', invitedDay: -30 }),
  a('adv-felix', 'Felix Hartmann', 'creator', 'de', st(1, 0, 0), { origin: 'Found by Echo: hut-to-hut vlogger', email: 'felix@huettenweg.de', invitedDay: -20 }),
  a('adv-olivia', 'Olivia Grant', 'customer', 'en', st(2, 2, 58), { origin: 'Thanked by Nova for a Ridge photo on 4 Nov', email: 'olivia.grant@gmail.com', invitedDay: -25 }),
  a('adv-theo', 'Théo Marchand', 'customer', 'fr', st(2, 1, 22), { origin: 'Repair programme customer, his 6-year-old Ridge', email: 'theo.marchand@orange.fr', invitedDay: -25 }),
  a('adv-lina', 'Lina Haddad', 'customer', 'fr', st(2, 2, 41), { origin: 'Thanked by Nova for a Lac Blanc photo on 9 Nov', email: 'lina.haddad@free.fr', invitedDay: -25 }),
  a('adv-jakob', 'Jakob Meier', 'customer', 'de', st(2, 0, 0), { origin: 'Repair programme customer', email: 'jakob.meier@gmx.de', invitedDay: -25 }),
  a('adv-emma', 'Emma Wilson', 'customer', 'en', st(1, 1, 17), { origin: 'Thanked by Nova for a GR20 photo on 15 Nov', email: 'emma.w@outlook.com', invitedDay: -12 }),
  a('adv-diego', 'Diego Ruiz', 'customer', 'es', st(1, 0, 0), { origin: 'Repair programme customer', email: 'diego.ruiz@gmail.com', invitedDay: -12 }),
  a('adv-chris', 'Chris Taylor', 'customer', 'en', st(1, 1, 9), { origin: 'Thanked by Nova for a summit photo on 18 Nov', email: 'chris.taylor@gmail.com', invitedDay: -12 }),
  a('adv-alice', 'Alice Perrin', 'customer', 'fr', st(0, 0, 0), { invite: 'pending', origin: 'Thanked by Nova for a Ridge photo on 22 Nov', email: 'alice.perrin@gmail.com', invitedDay: -3 }),
  a('adv-luca', 'Luca Bianchi', 'creator', 'en', st(0, 0, 0), { invite: 'pending', origin: 'Found by Echo: via ferrata climber, 12k followers', email: 'luca@lucaclimbs.it', invitedDay: -4 }),
  a('adv-hanna', 'Hanna Berg', 'customer', 'en', st(0, 0, 0), { invite: 'pending', origin: 'Repair programme customer', email: 'hanna.berg@gmail.com', invitedDay: -6 }),
  a('adv-samir', 'Samir Aziz', 'creator', 'fr', st(0, 0, 0), { invite: 'pending', origin: 'Found by Echo: gear reviewer, 47k followers', email: 'samir@gearbivouac.fr', invitedDay: -2 }),
]

const confirmedIn = (teams: Team[]) => ADVOCATES.filter(x => x.invite === 'confirmed' && teams.includes(x.team)).map(x => x.id)
export const LISTS: DList[] = [
  { id: 'l-workshop', name: 'Workshop team', desc: 'The repair workshop. First on anything about repairs.', teams: ['workshop'], members: confirmedIn(['workshop']), out: [] },
  { id: 'l-guides', name: 'Trail guides', desc: 'Mountain guides who test the gear. Trail and safety posts.', teams: ['guides'], members: confirmedIn(['guides']), out: [] },
  { id: 'l-team', name: 'Whole team', desc: 'Everyone at Fernway.', teams: ['workshop', 'guides', 'support', 'office'], members: confirmedIn(['workshop', 'guides', 'support', 'office']), out: [] },
  { id: 'l-fans', name: 'Customers and creators', desc: 'People outside Fernway who share it. Never paid.', teams: ['customer', 'creator'], members: confirmedIn(['customer', 'creator']), out: [] },
]

/** Participation: campaigns shared ÷ campaigns received, as Agorapulse ranks its leaderboard (no points). */
export const participation = (x: Advocate) => (x.stats.received ? Math.round((x.stats.shared / x.stats.received) * 100) : 0)

/** The lists an advocate should be in and isn't: confirmed, their team matches, and Sam never took them out. */
export function missingFrom(lists: DList[], advocates: Advocate[]): { list: string; advocate: string }[] {
  return lists.flatMap(l => advocates
    .filter(x => x.invite === 'confirmed' && l.teams.includes(x.team) && !l.members.includes(x.id) && !l.out.includes(x.id))
    .map(x => ({ list: l.id, advocate: x.id })))
}

/** The leaderboard: share %, then shares, then visits. Only those who received a campaign. */
export function leaderboard(advocates: Advocate[]) {
  return advocates.filter(x => x.stats.received > 0)
    .sort((p, q) => participation(q) - participation(p) || q.stats.shares - p.stats.shares || q.stats.visits - p.stats.visits)
}

/* ---------- Advocacy campaigns ("kits": Agorapulse's Advocacy campaigns) ---------- */

export type Share = 'linkedin' | 'facebook' | 'x'
export type KitCopy = { network: Share; text: string; by: 'atlas' | 'sage' }
/** One advocate who got the email: when they opened, clicked, what they shared, the visits it brought. */
export type Recipient = { id: string; opened?: number; clicked?: number; shared?: Share[]; sharedAt?: number; visits: number; reminded?: number; removed?: boolean }
export type Kit = {
  id: string; name: string; status: 'draft' | 'active' | 'archived'
  /** The pillar, used as Agorapulse's Topic. */
  topic: string
  url: string; about: string; copies: KitCopy[]; lists: string[]
  start: number; end: number; createdAt: number
  /** Sage's reason, shown on the card and the page. */
  why: string
  /** Sage's campaign it belongs to, if any. */
  campaignId?: string
  /** Agorapulse's « Post » content: an Atlas post shared as is. The emails leave when it's published. */
  postId?: string
  /** When the emails leave (start + the 10-minute Undo window), and when they left. */
  sendAt?: number; sent?: number
  recipients: Recipient[]
  /** Left out at send time: contacted this week (guardrail) or invitation pending. */
  left?: string[]
  /** Seeded past kits: their results are already in the advocates' totals. */
  seeded?: boolean
  /** Sage's reminder: sent at, or skipped (nobody to remind, or raised as a card). */
  remindedAt?: number; remindSkipped?: boolean
}

const hash = (x: string) => ([...x].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 10007, 7) % 1000) / 1000
/** Seeded results for a past kit: each person opens, clicks and shares according to their own history. */
function pastRecipients(kit: string, lists: string[], sent: number): Recipient[] {
  const ids = [...new Set(LISTS.filter(l => lists.includes(l.id)).flatMap(l => l.members))]
  return ADVOCATES.filter(x => ids.includes(x.id) && x.invitedAt < sent && x.stats.received > 0).map(x => {
    const r = hash(kit + x.id), p = participation(x) / 100
    const shared = r < p ? (['linkedin', 'facebook', 'x'] as Share[]).filter((_, i) => hash(kit + x.id + i) < 0.6 || i === 0) : undefined
    return { id: x.id, opened: sent + Math.round(r * 6) * 3600_000, clicked: r < Math.min(1, p + 0.2) ? sent + 8 * 3600_000 : undefined, shared, visits: shared ? Math.round(x.stats.visits / Math.max(1, x.stats.shared) * (0.7 + r * 0.6)) : 0 }
  })
}
const pastKit = (id: string, name: string, topic: string, url: string, lists: string[], day: number, days: number, why: string, copies: [Share, string][]): Kit => ({
  id, name, status: 'archived', seeded: true, topic, url, about: name, lists, start: T(9, 0, day), end: T(23, 59, day + days), createdAt: T(8, 0, day - 1), sendAt: T(9, 10, day), sent: T(9, 10, day),
  why, copies: copies.map(([network, text]) => ({ network, text, by: 'atlas' as const })), recipients: pastRecipients(id, lists, T(9, 10, day)),
})
export const KITS: Kit[] = [
  pastKit('kit-repair', 'Repair Friday kit', 'Repair & care', 'fernway.co/repair-friday?utm_campaign=repair-friday', ['l-team', 'l-fans'], -33, 8,
    'Repair Friday needed reach beyond your followers.',
    [['linkedin', 'We don’t do Black Friday. We repair. Free repairs for any Fernway bag, forever. fernway.co/repair-friday'], ['facebook', 'The greenest bag is the one you already own. Free repairs, forever. fernway.co/repair-friday'], ['x', 'Repair instead of buy: free repairs for any Fernway bag. fernway.co/repair-friday']]),
  pastKit('kit-storm', 'Storm Jacket rain test', 'Gear that lasts', 'fernway.co/storm?utm_campaign=storm-jacket', ['l-guides', 'l-workshop'], -15, 7,
    'The guides tested the Storm Jacket on the GR20; their word carries.',
    [['linkedin', 'Three days of GR20 rain in the Storm Jacket. PFC-free, still dry. fernway.co/storm'], ['facebook', 'Our guides wore the Storm Jacket through three days of rain. fernway.co/storm']]),
]
