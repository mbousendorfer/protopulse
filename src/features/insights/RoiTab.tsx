// Insights › ROI: what social brings to the website, from GA4 (mocked), per network, campaign and post.
import { useState, type ReactNode } from 'react'
import { BookPlus, Check } from 'lucide-react'
import { useStore } from '../../app/store'
import { NETWORK_LABEL } from '../../data/agents'
import { Btn, Empty, Meter, Metrics, Net, SectionHead, Seg, Suggests } from '../../ui'
import { HBars } from '../../ui/charts'
import { InfoPop } from '../../ui/More'
import { bestReturn, postsByRevenue, roiByNetwork, roiCampaigns, roiTotals } from './roi'

/** A number in a table with a meter beside it, so a column reads as a chart (matrix §17). */
export function DataBar({ value, max, label, children }: { value: number; max: number; label: string; children: ReactNode }) {
  return <span className="in-databar"><Meter value={value} max={max} label={label} /><span className="num">{children}</span></span>
}

const eur = (v: number) => `€${Math.round(v).toLocaleString('en-GB')}`
const int = (v: number) => Math.round(v).toLocaleString('en-GB')

export default function Roi() {
  const { s, d } = useStore()
  const [days, setDays] = useState<'7' | '30' | '90'>('30')
  const rows = roiByNetwork(+days), t = roiTotals(rows)
  const camps = roiCampaigns(s), best = bestReturn(s)
  const told = best && s.playbook.rules.some(r => r.text === best.fact)
  const posts = postsByRevenue(+days, undefined, s).slice(0, 5)
  return (
    <div className="stack lg">
      <div className="sl-bar explore-bar">
        <Seg name="roi-period" label="Period" value={days} onChange={setDays} options={[{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }]} />
        <InfoPop label="Source">Google Analytics 4: sessions whose UTM source is social, matched to the link clicks in Explore.</InfoPop>
      </div>
      <section className="card pad" aria-label="Key numbers">
        <Metrics items={[['Sessions from social', int(t.sessions)], ['Orders', int(t.conversions)], ['Revenue', eur(t.revenue)], ['Revenue per link click', `€${t.perClick.toFixed(2)}`]].map(([k, v]) => ({ label: k, value: v, note: `last ${days} days` }))} />
      </section>
      <section className="card">
        <div className="card-head"><h2>By network</h2></div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Network</th><th className="r">Link clicks</th><th className="r">Sessions</th><th className="r">Orders</th><th className="r">Revenue</th></tr></thead>
            <tbody>{rows.map(r => <tr key={r.network}><td><span className="row tight nowrap"><Net n={r.network} />{NETWORK_LABEL[r.network]}</span></td><td className="r">{int(r.clicks)}</td><td className="r">{int(r.sessions)}</td><td className="r">{int(r.conversions)}</td><td className="r"><DataBar value={r.revenue} max={rows[0]?.revenue || 1} label={`${NETWORK_LABEL[r.network]} revenue`}>{eur(r.revenue)}</DataBar></td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <div className="grid-2">
        <section className="card pad stack">
          <SectionHead as="h3" title={<>By campaign <span className="faint">· UTM campaign, since launch</span></>} />
          {/* Iris's suggestion sits on top of the table it reads (matrix §18). */}
          {best && (told ? <p className="row tight muted"><Check size={14} className="ok" />{best.fact}. Sage has it as a Playbook fact.</p>
            : <Suggests agent="iris"><p className="in-suggest-fact">{best.fact}. Sage can plan the next boosts with it.</p><Btn size="sm" variant="primary" onClick={() => d({ type: 'insights/tellSage', via: 'You asked from Insights › ROI' })}><BookPlus size={14} />Tell Sage</Btn></Suggests>)}
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Campaign</th><th className="r">Sessions</th><th className="r">Goal reached</th><th className="r">Revenue</th><th className="r">Per boost euro</th></tr></thead>
            <tbody>{camps.map(c => <tr key={c.id}><td>{c.name}</td><td className="r">{int(c.sessions)}</td><td className="r">{int(c.conversions)} {c.goal}</td><td className="r"><DataBar value={c.revenue} max={camps[0]?.revenue || 1} label={`${c.name} revenue`}>{eur(c.revenue)}</DataBar></td><td className="r">{c.perEuro ? `€${c.perEuro.toFixed(1)}` : 'No boost'}</td></tr>)}</tbody>
          </table></div>
        </section>
        <section className="card pad roi-sold">
          <SectionHead as="h3" title={<>Posts that sold <span className="faint">· revenue from their link clicks</span></>} />
          {posts.length ? <HBars items={posts.map(x => ({ label: x.p.title.split(/[,:]/)[0], value: x.revenue }))} format={eur} color="var(--a-iris)" />
            : <Empty inline title={`No post with a link in the last ${days} days.`} />}
        </section>
      </div>
    </div>
  )
}
