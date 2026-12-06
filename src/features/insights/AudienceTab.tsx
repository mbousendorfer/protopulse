// Insights › Audience: who follows Fernway, per network, and what Iris would brief Atlas about it.
import { useState } from 'react'
import { Check, Send } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import { NETWORK_LABEL } from '../../data/agents'
import { AGE_BANDS, NETWORKS_SOCIAL, type NetFilter } from '../../data/insights'
import { Btn, BtnLink, Filters, Metrics, SectionHead, Suggests } from '../../ui'
import { HBars, LineChart, StackBar } from '../../ui/charts'
import { audienceOf, audienceTips, followerSeries } from './audience'
import { kpi } from './metrics'

const int = (v: number) => Math.round(v).toLocaleString('en-GB')

export default function AudienceTab() {
  const { s, d } = useStore()
  const now = useNow(60_000)
  const [net, setNet] = useState<NetFilter>('all')
  const a = audienceOf(net)
  const series = followerSeries(net, now)
  const newFollowers = net === 'all' ? kpi('followers').value : kpi('followers', 7, net).value
  const tips = audienceTips().filter(t => net === 'all' || t.network === net)
  return (
    <div className="stack lg">
      <div className="sl-bar explore-bar">
        <Filters label="Network" value={net} onChange={setNet} items={[{ value: 'all', label: 'All networks' }, ...NETWORKS_SOCIAL.map(n => ({ value: n as NetFilter, label: NETWORK_LABEL[n] }))]} />
      </div>
      {/* The top country is the first bar of Countries below: not repeated as a number. */}
      <section className="card pad" aria-label="Key numbers">
        <Metrics items={[{ label: 'Followers', value: int(a.followers) }, { label: 'New followers, 7 days', value: int(newFollowers) }, { label: 'Under 25', value: `${a.under25}%` }]} />
      </section>
      {tips.map(t => {
        const state = s.insights.tips[t.network]
        const card = s.handoffs.find(h => h.ref === `aud:${t.network}`)
        return (
          <section key={t.network} className="card pad stack" aria-label={`Iris on your ${t.network} audience`}>
            <Suggests agent="iris">
              <p className="in-suggest-fact">{t.finding}. I’d brief Atlas: “{t.brief}”.</p>
              {state === 'briefed' ? <span className="row tight muted"><Check size={14} className="ok" />Atlas has the brief. His first draft is on your Desk.</span>
                : card ? <BtnLink size="sm" to={`/?card=${card.id}`}>Review on Desk</BtnLink>
                : <Btn size="sm" variant="primary" onClick={() => d({ type: 'insights/audienceBrief', network: t.network, via: 'You asked from Insights › Audience' })}><Send size={14} />Brief Atlas{state === 'dismissed' ? ' anyway' : ''}</Btn>}
            </Suggests>
          </section>
        )
      })}
      <section className="card pad">
        <SectionHead as="h3" title={<>Followers <span className="faint">· {net === 'all' ? 'all networks' : NETWORK_LABEL[net]}, last 30 days</span></>} />
        <LineChart label="Followers, last 30 days" labels={series.map(x => new Date(x.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }))} series={[{ name: 'Followers', data: series.map(x => x.v), color: 'var(--a-iris)' }]} h={180} format={v => `${+(v / 1000).toFixed(1)}k`} />
      </section>
      <div className="grid-2">
        <section className="card pad stack">
          <SectionHead as="h3" title="Age" />
          <HBars items={AGE_BANDS.map((b, i) => ({ label: b, value: a.age[i] }))} format={v => `${v}%`} highlight={a.peak} color="var(--a-iris)" />
          <SectionHead as="h3" title="Gender" />
          <StackBar parts={[{ label: 'Women', value: a.gender.women, color: 'var(--a-iris)' }, { label: 'Men', value: a.gender.men, color: 'color-mix(in srgb, var(--a-iris) 45%, transparent)' }, { label: 'Other or not said', value: a.gender.other, color: 'var(--line-strong)' }]} />
        </section>
        <section className="card pad stack">
          <SectionHead as="h3" title="Countries" />
          <HBars items={a.countries.map(([c, p]) => ({ label: c, value: p }))} format={v => `${v}%`} color="var(--a-iris)" />
          <p className="muted">Top cities: {a.cities.join(', ')}</p>
        </section>
      </div>
    </div>
  )
}
