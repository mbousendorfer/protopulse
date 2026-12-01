// Listening's shapes: the mood bar and one card per competitor (Competitors tab).
import { Link } from 'react-router-dom'
import { useNow, useStore } from '../../app/store'
import { ago } from '../../app/time'
import { Delta, Pill } from '../../ui'
import { Spark } from '../../ui/charts'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { competitorMood, competitorsOf, eventsOf, openEvents, shareOfVoice, sovTrend } from './model'
import { IMPACT_TONE } from './Needs'

/** Positive / neutral / negative as one bar, its two telling parts named under it. */
export function MoodBar({ positive, negative, label }: { positive: number; negative: number; label: string }) {
  const neutral = Math.max(0, 100 - positive - negative)
  return (
    <div className="ls-mood-bar">
      <div className="stackbar" style={{ height: 8 }} role="img" aria-label={`${label}: ${positive}% positive, ${neutral}% neutral, ${negative}% negative`}>
        <i style={{ width: `${positive}%`, background: 'var(--ok)' }} />
        <i style={{ width: `${neutral}%`, background: 'var(--lift-2)' }} />
        <i style={{ width: `${negative}%`, background: 'var(--alert)' }} />
      </div>
      <span className="ls-mood-key"><span><i className="pos" />{positive}% positive</span><span><i className="neg" />{negative}% negative</span></span>
    </div>
  )
}

/** Competitors › one card per brand: who, the latest move, share of voice and its trend, how people talk about them.
 *  A brand with a move waiting for you comes first, the strongest move first. */
export function CompetitorCards() {
  const { s } = useStore()
  const now = useNow()
  const sov = shareOfVoice(s)
  const trend = sovTrend(s)
  const watched = competitorsOf(s).filter(c => s.listening.watch.find(w => w.id === c.id)?.tracking)
  const events = eventsOf(s).sort((a, b) => b.at - a.at)
  const open = openEvents(s)
  const rank = (id: string) => { const e = open.find(x => x.competitor === id); return e ? ['High', 'Medium', 'Low'].indexOf(e.impact) : 9 }
  const cards = [...watched].sort((a, b) => rank(a.id) - rank(b.id) || (sov[b.id] ?? 0) - (sov[a.id] ?? 0))
  return (
    <ul className="ls-comp-grid" aria-label="Competitors">
      {cards.map((c, i) => {
        const waiting = open.find(e => e.competitor === c.id)
        const last = waiting ?? events.find(e => e.competitor === c.id)
        const t = trend[c.id] ?? []
        const delta = t.length ? t[t.length - 1] - t[0] : 0
        const mood = competitorMood(c.id)
        return (
          <li key={c.id}>
            <Link to={`/listening/competitors/profile/${c.id}`} className={`card ls-comp ${waiting && i === 0 ? "first" : ""}`}>
              <div className="ls-comp-head">
                <SocialAvatar name={c.name} org size={40} />
                <span className="grow"><b>{c.name}</b><span className="ls-comp-sub">{c.handle} · {c.price}</span></span>
              </div>
              {last ? <p className="ls-comp-move">{waiting === last && <Pill tone={IMPACT_TONE[last.impact] ?? "caution"}>Needs a move</Pill>}<span className="chip">{last.type}</span><span className="ls-comp-title">{last.title}</span><span className="ls-comp-sub">{ago(last.at, now)}</span></p>
                : <p className="ls-comp-move ls-comp-sub">No move spotted yet</p>}
              <div className="ls-comp-nums">
                <div>
                  <span className="ls-ov-k">Share of voice</span>
                  <span className="ls-ov-v"><b className="num">{sov[c.id] ?? 0}%</b><Delta v={`${delta > 0 ? '+' : ''}${delta} pts`} down={delta < 0} invert /></span>
                  <Spark data={t} w={120} h={24} fill={false} color="var(--chart)" label={`${c.name} share of voice, last 6 weeks`} />
                </div>
                <div>
                  <span className="ls-ov-k">Sentiment</span>
                  <MoodBar positive={mood.positive} negative={mood.negative} label={`How people talk about ${c.name}`} />
                </div>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
