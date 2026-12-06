// Listening's shapes: the mood bar and one card per competitor (Competitors tab).
import { Link } from 'react-router-dom'
import { useNow, useStore } from '../../app/store'
import { ago } from '../../app/time'
import { Delta, Meta, Metrics, Pill } from '../../ui'
import { Spark, StackBar } from '../../ui/charts'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { competitorMood, competitorsOf, eventsOf, openEvents, shareOfVoice, sovTrend } from './model'
import { IMPACT_TONE } from './Needs'

/** Positive / neutral / negative as one bar (matrix §17: the shared StackBar), each part named under it. */
export function MoodBar({ positive, negative }: { positive: number; negative: number }) {
  return <StackBar parts={[
    { label: 'Positive', value: positive, color: 'var(--ok)' },
    { label: 'Neutral', value: Math.max(0, 100 - positive - negative), color: 'var(--lift-2)' },
    { label: 'Negative', value: negative, color: 'var(--alert)' },
  ]} />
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
      {cards.map(c => {
        const waiting = open.find(e => e.competitor === c.id)
        const last = waiting ?? events.find(e => e.competitor === c.id)
        const t = trend[c.id] ?? []
        const delta = t.length ? t[t.length - 1] - t[0] : 0
        const mood = competitorMood(c.id)
        return (
          <li key={c.id}>
            <Link to={`/listening/competitors/profile/${c.id}`} className="card hoverable ls-comp">
              <div className="ls-comp-head">
                <SocialAvatar name={c.name} org size={40} />
                <div className="grow"><b>{c.name}</b><Meta items={[c.handle, c.price]} /></div>
              </div>
              {last ? <div className="ls-comp-move">{waiting && <Pill tone={IMPACT_TONE[waiting.impact] ?? 'caution'}>Needs a move</Pill>}<p className="ls-comp-title">{last.title}</p><Meta items={[last.type, ago(last.at, now)]} /></div>
                : <p className="meta">No move spotted yet</p>}
              <div className="ls-comp-nums">
                <Metrics items={[{ label: 'Share of voice', value: `${sov[c.id] ?? 0}%`, delta: <Delta v={`${delta > 0 ? '+' : ''}${delta} pts`} down={delta < 0} invert />,
                  note: <Spark data={t} w={120} h={24} fill={false} color="var(--chart)" label={`${c.name} share of voice, last 6 weeks`} /> }]} />
                <div className="ls-comp-mood"><span className="meta">Sentiment</span><MoodBar positive={mood.positive} negative={mood.negative} /></div>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
