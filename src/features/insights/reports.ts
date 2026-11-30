// Iris writes her reports from the state: the morning brief every day at 07:00, the weekly report on Mondays.
import type { State } from '../../app/state'
import { actionOf, pushHandoff, pushLog, uid } from '../../app/core'
import { groupOf } from '../../app/reducer'
import { DAY } from '../../app/time'
import { NETWORK_LABEL } from '../../data/agents'
import type { Cited, Report } from '../../data/insights'
import { calendarRange, change, fmt, kpi, tiktokViews } from './metrics'
import { anomalyList, dayKey, patchInsights, reportList, shareWithClaire, type Schedule } from './slice'
import { writeStudio } from './studio'
import { communityOf } from './community'

export { reportList, dayKey }

const at7 = (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 7, 0).getTime() }
const short = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
const c = (n: string, source: string): Cited => ({ n, source })

/** The morning brief, from the journal, the Desk and Iris's own numbers. */
export function writeBrief(s: State, t: number): Report {
  const since = s.brief.since
  const alone = s.log.filter(l => l.at > since && l.at <= t && (l.status === 'done' || l.status === 'redone'))
  // Same counts as the Desk's brief (desk/widgets.tsx): handled overnight, and the cards that need Sam.
  const handled = (s.phase === 'day1' ? 0 : 214) + s.log.filter(l => l.at > since && l.status === 'done').length
  const need = s.handoffs.filter(h => !h.lane && groupOf(h) === 'need').length
  const open = anomalyList(s).filter(a => a.open)
  const v = tiktokViews(), reach = kpi('reach')
  const top = open.slice(0, 2)
  return {
    id: `brief-${new Date(t).toISOString().slice(0, 10)}`, kind: 'brief', title: 'Morning brief', period: `Since ${short(since)}, ${new Date(since).toTimeString().slice(0, 5)}`, writtenAt: at7(t),
    summary: `Your agents handled ${handled} things while you were away. ${need} need you, and ${open.length} anomal${open.length === 1 ? 'y is' : 'ies are'} open.`,
    sections: [
      { heading: 'Overnight', paras: [[
        'Your agents handled ', c(`${handled} things`, `Activity · since ${short(since)}`), ' on their own', alone[0] ? `, the latest: “${alone[0].text}”` : '', '. ', c(`${need} cards`, 'Desk · Needs you'), ' wait for you.',
      ]] },
      { heading: 'What moved', paras: [top.length ? [
        ...top.flatMap((a, i): Cited[] => [i ? ' ' : '', `${a.title}: `, c(a.value, `${NETWORK_LABEL[a.network]} · ${a.metric}`), ` (${a.delta}).`]),
      ] : ['Nothing outside the normal range. Reach over the last 7 days is ', c(fmt.k(reach.value), 'All networks · 7 days'), '.']], chart: open.some(a => a.network === 'tiktok') && v.delta < 0 ? 'tiktok' : undefined },
    ],
  }
}

/** The weekly report, on Mondays: the last 7 days. */
export function writeWeekly(s: State, t: number): Report {
  const end = at7(t) - DAY, start = end - 6 * DAY
  const reach = kpi('reach'), er = kpi('er'), followers = kpi('followers'), replies = kpi('replies'), reply = kpi('reply')
  const down = anomalyList(s).filter(a => a.down && a.detectedAt > t - 7 * DAY)
  const period = `${new Date(start).getDate()} – ${new Date(end).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
  return {
    id: `w-${new Date(end).toISOString().slice(0, 10)}`, kind: 'weekly', title: period, period: `${period} ${new Date(end).getFullYear()}`, writtenAt: at7(t) + 60 * 60 * 1000,
    summary: `Reach ${fmt.signed(change(reach))} to ${fmt.k(reach.value)}, engagement ${fmt.pct(er.value)}.${down.length ? ` ${down.length} dip${down.length > 1 ? 's' : ''} to watch.` : ''}`,
    sections: [
      { heading: 'What worked', paras: [['Reach reached ', c(fmt.k(reach.value), 'All networks · unique reach · 7 days'), ', ', c(fmt.signed(change(reach)), `vs. ${fmt.k(reach.prev)} the week before`), '. ', c(`${fmt.int(followers.value)} new followers`, 'All networks · 7 days'), '.']], chart: 'reach' },
      { heading: 'What didn’t', paras: [down.length ? down.flatMap((a, i): Cited[] => [i ? ' ' : '', `${a.title}: `, c(a.value, `${NETWORK_LABEL[a.network]} · ${a.metric}`), '.']) : ['Nothing dropped outside its normal range.']] },
      { heading: 'By pillar', paras: [['Engagement rate by content pillar over 30 days.']], chart: 'pillars' },
      { heading: 'Community', paras: [[c(`${fmt.int(replies.value)} replies`, 'Inbox · 7 days'), ' handled, median reply time ', c(`${reply.value} minutes`, 'Inbox · median first reply · 7 days'), '. Nova settled ', c(`${communityOf(s, { networks: [] }).alonePct}% of conversations on her own`, 'Inbox · conversations Nova settled without a person'), '.']] },
    ],
  }
}

/** Due once a day, after 07:00, when the day's brief isn't written yet. */
export const reportsDue = (s: State, t: number) => s.phase !== 'day1' && dayKey(t) !== s.insights.briefDay && new Date(t).getHours() >= 7

/**
 * Write the day's brief (and Monday's weekly report), following each action's level.
 * Brief: Suggest = numbers only, Draft = waits on the Desk, Act = written. Weekly: Draft = waits on the Desk, Act = shared with Claire.
 */
export function tickReports(s: State, t: number): State {
  let next = patchInsights(s, { briefDay: dayKey(t) })
  const lvl = (a: string) => actionOf(s, 'iris', a)?.autonomy
  const brief = writeBrief(s, t)
  if (lvl('iris-brief') === 'suggest') {
    next = pushLog(next, { agent: 'iris', text: 'This morning’s numbers are ready', reason: 'Writing the brief is set to Suggest', status: 'done', link: '/insights/explore' })
  } else if (lvl('iris-brief') === 'draft') {
    next = patchInsights(next, { reports: [{ ...brief, draft: true }, ...next.insights.reports] })
    next = pushHandoff(next, { id: `h-${brief.id}`, agent: 'iris', kind: 'approval', urgency: 'today', topic: 'Brief', action: 'iris-brief', ref: brief.id, title: 'This morning’s brief is ready', context: brief.summary, why: 'Writing the brief is set to Draft.', confidence: 92, link: `/insights/reports/${brief.id}` })
  } else {
    next = patchInsights(next, { reports: [brief, ...next.insights.reports] })
  }
  // A schedule of the weekly report takes over Monday's report (see tickSchedules).
  if (new Date(t).getDay() !== 1 || s.insights.schedules.some(x => !x.paused && x.every === 'week' && x.name === 'Weekly report')) return next
  const weekly = writeWeekly(s, t)
  next = patchInsights(next, { reports: [weekly, ...next.insights.reports] })
  if (lvl('iris-report') === 'act') {
    next = shareWithClaire(next, weekly, 'Sharing the weekly report is set to Act.')
    return pushLog(next, { agent: 'iris', text: `Shared the weekly report (${weekly.title}) with Claire`, reason: 'Sharing the weekly report is set to Act', status: 'done', undoMinutes: 30, link: `/insights/reports/${weekly.id}`, unshare: weekly.id })
  }
  if (lvl('iris-report') === 'draft') {
    return pushHandoff(next, { id: `h-${weekly.id}`, agent: 'iris', kind: 'approval', urgency: 'today', topic: 'Weekly report', action: 'iris-report', ref: weekly.id, title: 'Weekly report ready to share with Claire', context: weekly.summary, why: 'Sharing reports with Claire is set to Draft.', confidence: 88, link: `/insights/reports/${weekly.id}` })
  }
  return next
}

/* ---------- Scheduled reports ---------- */

const runsOn = (every: 'week' | 'month', t: number) => (every === 'week' ? new Date(t).getDay() === 1 : new Date(t).getDate() === 1)

/** The next time a schedule runs, from `t`. */
export function nextRun(sc: Schedule, t: number): number {
  for (let i = 0; i < 40; i++) {
    const d = new Date(t + i * DAY)
    const at8 = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 8, 0).getTime()
    if (runsOn(sc.every, at8) && at8 >= t && sc.lastRun !== dayKey(at8)) return at8
  }
  return Infinity
}

const dueSchedules = (s: State, t: number) => s.insights.schedules.filter(sc => !sc.paused && new Date(t).getHours() >= 8 && runsOn(sc.every, t) && sc.lastRun !== dayKey(t))
export const schedulesDue = (s: State, t: number) => s.phase !== 'day1' && dueSchedules(s, t).length > 0

/**
 * Write each due scheduled report, then send it following “Share the weekly report with Claire”:
 * Suggest = written, Sam sends it; Draft = a Desk card; Act = Iris sends it (journal line whose Undo takes it back).
 */
export function tickSchedules(s: State, t: number): State {
  let next = s
  for (const sc of dueSchedules(s, t)) {
    const id = uid('r')
    // A monthly report covers the month that just ended, as Agorapulse's monthly send does.
    const month = sc.every === 'month' ? calendarRange(t, 'previous-month') : undefined
    const recipe = month ? { ...sc.recipe, days: month.days, offset: month.offset, period: month.period } : sc.recipe
    const r = { ...writeStudio(next, recipe, id, t), title: sc.name }
    next = patchInsights(next, { reports: [r, ...next.insights.reports], schedules: next.insights.schedules.map(x => (x.id === sc.id ? { ...x, lastRun: dayKey(t) } : x)) })
    const lvl = actionOf(next, 'iris', 'iris-report')?.autonomy
    if (sc.to === 'sam' || lvl === 'suggest') {
      next = pushLog(next, { agent: 'iris', text: `Wrote “${sc.name}”${sc.to === 'claire' ? `, ready for you to send to Claire as a ${(sc.format ?? 'pdf').toUpperCase()}` : ` (${(sc.format ?? 'pdf').toUpperCase()})`}`, reason: `Scheduled every ${sc.every === 'week' ? 'Monday' : 'month'}`, status: 'done', link: `/insights/reports/${id}` })
    } else if (lvl === 'act') {
      next = shareWithClaire(next, r, 'Sharing reports with Claire is set to Act.')
      next = pushLog(next, { agent: 'iris', text: `Sent “${sc.name}” to Claire as a ${(sc.format ?? 'pdf').toUpperCase()}`, reason: `Scheduled every ${sc.every === 'week' ? 'Monday' : 'month'}; sharing is set to Act`, status: 'done', undoMinutes: 30, link: `/insights/reports/${id}`, unshare: id })
    } else {
      next = pushHandoff(next, { id: `h-${id}`, agent: 'iris', kind: 'approval', urgency: 'today', topic: 'Weekly report', action: 'iris-report', ref: id, title: `“${sc.name}” is ready to send to Claire`, context: r.summary, why: `You scheduled it every ${sc.every === 'week' ? 'Monday' : 'month'}. Sharing with Claire is set to Draft.`, confidence: 90, link: `/insights/reports/${id}` })
    }
  }
  return next
}
