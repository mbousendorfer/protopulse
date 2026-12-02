import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Check, Minus, Plus, RefreshCw } from 'lucide-react'
import type { Network } from '../../app/types'
import { useStore } from '../../app/store'
import { DAY } from '../../app/time'
import { NETWORK_LABEL } from '../../data/agents'
import type { PlanItem } from '../../data/publishing'
import { targetsOf } from '../strategy/slice'
import { Btn, Empty, Mark, Modal, Net, Pill, Suggests, Thinking } from '../../ui'
import { MoreInfo } from '../../ui/More'
import { HBars } from '../../ui/charts'
import Photo from '../../ui/Photo'
import { PLAN_MONDAY } from './slice'

export default function PlanReview() {
  const { s, d } = useStore()
  const plan = s.publishing.plan
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState('')
  const [thinking, setThinking] = useState(false)
  const [confirmReject, setConfirmReject] = useState(false)
  const included = plan.items.filter(i => i.included)
  // Sage's targets, live: change the cadence in Strategy and the review follows.
  const { cadence: CADENCE } = targetsOf(s)
  const PILLARS = s.strategy.pillars.map(p => p.name)
  const nets = Object.keys(CADENCE) as Network[]
  const count = (n: Network, items: PlanItem[]) => items.filter(i => i.network === n).length
  const warnings = [
    ...nets.filter(n => count(n, included) < (CADENCE[n] ?? 0)).map(n => `${NETWORK_LABEL[n]} drops below Sage’s cadence: ${count(n, included)} of ${CADENCE[n]} posts`),
    ...PILLARS.filter(p => plan.items.some(i => i.pillar === p) && !included.some(i => i.pillar === p)).map(p => `No “${p}” post left this week`),
    ...(plan.items.some(i => i.tag === 'Campaign' && !i.included) ? [`Trail Week loses ${plan.items.filter(i => i.tag === 'Campaign' && !i.included).length} campaign post(s)`] : []),
  ]

  const request = () => {
    if (!note.trim()) return
    setThinking(true)
    setTimeout(() => { d({ type: 'publishing/planRequest', text: note.trim() }); setThinking(false); setAsking(false); setNote('') }, 1400)
  }

  if (plan.status === 'upcoming') return (
    <Empty scene="calendar" title="Atlas proposes your first weekly plan on Thursday" body="It starts from your best posts and the cadence you approve with Sage. Until then, Atlas brings ideas one at a time."
      action={<Link to="/publishing" className="btn">See Atlas’s ideas</Link>} />
  )
  if (plan.status === 'approved') return (
    <Empty icon={<Check size={18} />} title="Next week’s plan is approved" body={`${included.length} posts are scheduled for the week of 1 December. Atlas will tell you if a slot needs changing.`}
      action={<Link to="/publishing/calendar" className="btn">Open the calendar</Link>} />
  )
  if (plan.status === 'rejected') return (
    <Empty icon={<AlertTriangle size={18} />} title="You rejected next week’s plan" body="Atlas will propose posts one by one on your Desk instead, or can start a new plan now."
      action={<Btn variant="primary" onClick={() => d({ type: 'publishing/planReset' })}><RefreshCw size={14} />Ask Atlas for a new plan</Btn>} />
  )

  // The decision on the set (PROMPT §3.6) sits at the top, next to the week it decides.
  const decide = asking ? (
    thinking ? <Thinking label="Atlas is reworking the plan" /> : (
      <form className="ask-tray plan-ask" onSubmit={e => { e.preventDefault(); request() }}>
        <label htmlFor="plan-note" className="sr-only">What should Atlas change?</label>
        <input id="plan-note" className="input" autoFocus placeholder="Shorter TikTok hooks, and swap the recycled posts I unchecked" value={note} onChange={e => setNote(e.target.value)} />
        <Btn type="submit" variant="primary" disabled={!note.trim()}>Send to Atlas</Btn>
        <Btn variant="ghost" onClick={() => setAsking(false)}>Cancel</Btn>
      </form>
    )
  ) : (
    <div className="plan-decide">
      <Btn variant="ghost" className="danger" onClick={() => setConfirmReject(true)}>Reject</Btn>
      <Btn onClick={() => setAsking(true)}>Request changes</Btn>
      <Suggests agent="atlas"><Btn variant="primary" disabled={!included.length} onClick={() => d({ type: 'publishing/planApprove' })}>Approve plan ({included.length} of {plan.items.length})</Btn></Suggests>
    </div>
  )

  return (
    <div className="plan">
      <section className="card pad-lg plan-head">
        <div className="plan-top">
          <div className="grow">
            <div className="row tight t-sm muted"><Mark agent="atlas" /><span>Atlas · plan v{plan.version} · built with Echo and Sage</span></div>
            <h2>Week of 1 December · Trail Week</h2>
            <p className="muted">{plan.items.length} posts on {new Set(plan.items.map(i => i.network)).size} networks · <MoreInfo label="Pillars and mix" title="Next week’s plan, by pillar and mix">
              <div className="stack">
                <div className="section-title">Pillars <span className="faint">· posts included</span></div>
                <HBars items={PILLARS.map(p => ({ label: p, value: included.filter(i => i.pillar === p).length }))} format={v => `${v} post${v === 1 ? '' : 's'}`} />
                <div className="section-title">Mix</div>
                <ul className="mix">{(['Campaign', 'Recycled', 'Trend', 'New'] as const).map(t => <li key={t}><span>{t}</span><b className="num">{included.filter(i => i.tag === t).length}</b></li>)}</ul>
              </div>
            </MoreInfo></p>
          </div>
          {!asking && decide}
        </div>
        {asking && decide}

        {/* The week at a glance: seven days, each post a chip with its network and time. */}
        <ol className="plan-week" aria-label="The week at a glance">
          {Array.from({ length: 7 }, (_, day) => {
            const items = plan.items.filter(i => i.day === day).sort((a, b) => a.time.localeCompare(b.time))
            const date = new Date(PLAN_MONDAY + day * DAY)
            return (
              <li key={day}>
                <p className="plan-week-day"><b>{date.toLocaleDateString('en-GB', { weekday: 'short' })}</b> {date.getDate()}</p>
                <ul>
                  {items.map(i => (
                    <li key={i.id} className={`plan-chip ${i.included ? '' : 'out'}`} title={`${NETWORK_LABEL[i.network]} · ${i.time}${i.included ? '' : ' · left out'}`}>
                      <span className="plan-chip-pic">{i.media ? <Photo name={i.media} /> : <Net n={i.network} size={16} />}</span>
                      <span className="plan-chip-meta">{i.media && <Net n={i.network} size={12} />}<span className="mono">{i.time}</span></span>
                    </li>
                  ))}
                  {!items.length && <li className="plan-chip-none faint">No post</li>}
                </ul>
              </li>
            )
          })}
        </ol>

        <ul className="plan-cadence" aria-label="Cadence, included vs Sage’s target">
          {nets.map(n => {
            const c = count(n, included), t = CADENCE[n] ?? 0
            return <li key={n} className={c < t ? 'under' : ''}><Net n={n} size={16} /><span><b className="num">{c} of {t}</b> {NETWORK_LABEL[n]}</span>{c >= t ? <Check size={13} aria-label="On target" /> : <AlertTriangle size={13} aria-label="Below target" />}</li>
          })}
        </ul>
        {warnings.length > 0 && (
          <div className="plan-warn" role="status">
            <b>What changes if you approve now</b>
            <ul>{warnings.map(w => <li key={w}><AlertTriangle size={13} />{w}</li>)}</ul>
          </div>
        )}
        {plan.diff && (
          <div className="plan-diff">
            <b>What changed in v{plan.version}</b>{plan.request && <span className="faint"> · after your note “{plan.request}”</span>}
            <ul>
              {plan.diff.added.map(x => <li key={`a${x}`} className="add"><Plus size={13} />{x}</li>)}
              {plan.diff.removed.map(x => <li key={`r${x}`} className="rem"><Minus size={13} />{x}</li>)}
              {plan.diff.changed.map(x => <li key={`c${x}`} className="chg"><RefreshCw size={13} />{x}</li>)}
              {!plan.diff.added.length && !plan.diff.removed.length && !plan.diff.changed.length && <li className="faint">Nothing to change: the plan already matched your note.</li>}
            </ul>
          </div>
        )}
      </section>

      {/* The week as a list to read and uncheck: one row per post, grouped by day, the reason under the words. */}
      <section className="card plan-list" aria-label="Posts in the plan">
        {Array.from({ length: 7 }, (_, day) => {
          const items = plan.items.filter(i => i.day === day).sort((a, b) => a.time.localeCompare(b.time))
          const kept = items.filter(i => i.included).length
          return (
            <section key={day} className="plan-day" aria-labelledby={`plan-d${day}`}>
              <h3 id={`plan-d${day}`}>{new Date(PLAN_MONDAY + day * DAY).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}<span className="plan-day-n">{items.length ? `${kept} of ${items.length} post${items.length > 1 ? 's' : ''}` : 'No post'}</span></h3>
              {items.length > 0 && (
                <ul>
                  {items.map(i => (
                    <li key={i.id}>
                      <label className={`plan-item ${i.included ? '' : 'out'}`}>
                        <input type="checkbox" className="check" checked={i.included} onChange={() => d({ type: 'publishing/planToggle', id: i.id })} aria-label={`Include: ${i.text}`} />
                        <span className="plan-when"><span className="mono">{i.time}</span><Net n={i.network} /></span>
                        <span className="plan-what"><p>{i.text}</p><span className="plan-reason">{i.reason}</span></span>
                        <Pill>{i.tag}</Pill>
                        <span className="plan-photo">{i.media && <Photo name={i.media} />}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </section>

      <Modal open={confirmReject} onOpenChange={setConfirmReject} title="Reject the whole plan?"
        footer={<><span className="spacer" /><Btn variant="ghost" onClick={() => setConfirmReject(false)}>Cancel</Btn><Btn variant="danger" onClick={() => { d({ type: 'publishing/planReject' }); setConfirmReject(false) }}>Reject the plan</Btn></>}>
        <p className="muted">Nothing gets scheduled for the week of 1 December. Atlas will propose posts one by one on your Desk instead. You can ask for a new plan at any time.</p>
      </Modal>
    </div>
  )
}
