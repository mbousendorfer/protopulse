// Ads (Vega): where the paid budget goes, what works, what wastes. Every change is logged with an Undo.
import { Link } from 'react-router-dom'
import { Lock, Pause, Play } from 'lucide-react'
import { useStore } from '../../app/store'
import { NETWORK_LABEL } from '../../data/agents'
import { AD_CAMPAIGNS, type Ad } from '../../data/ads'
import { Btn, Mark, Net, PageHead, Pill } from '../../ui'
import { Spark } from '../../ui/charts'
import { DataBar } from '../insights/RoiTab'
import { adTotals, boostBudget, budgetLine, cpa, cpaCap, wasting } from './slice'
import '../insights/insights.css'
import './ads.css'

const eur = (v: number) => `€${Math.round(v).toLocaleString('en-GB')}`
const STATUS: Record<Ad['status'], { label: string; tone?: 'ok' | 'caution' }> = { live: { label: 'Live', tone: 'ok' }, paused: { label: 'Paused', tone: 'caution' }, ended: { label: 'Ended' } }

export default function AdsPage() {
  const { s, d } = useStore()
  const b = boostBudget(s), t = adTotals(s), cap = cpaCap(s)
  const over = new Set(wasting(s).map(a => a.id))
  const cards = s.handoffs.filter(h => h.agent === 'vega' && !h.lane)
  return (
    <div className="page stack lg">
      <PageHead agent="vega" title="Ads" lede="Vega watches the paid budget, proposes boosts and pauses what wastes money. Nothing is spent without you." />

      <dl className="kpi-grid">
        {([['Spent this month', eur(t.spend), 'ads and boosts'], ['Boost budget left', eur(b.left), `of ${eur(b.cap ?? 0)} cap`], ['Live ads', `${t.live}`, `${eur(t.daily)} a day`], ['Cost per result cap', eur(cap), 'Vega’s guardrail']] as const).map(([k, v, sub]) => (
          <div key={k} className="kpi"><dt>{k}</dt><dd><b className="num">{v}</b></dd><span className="faint kpi-prev">{sub}</span></div>
        ))}
      </dl>

      <div className="anomaly-cause"><Mark agent="vega" /><div className="stack gap-2">
        <p>{budgetLine(s)}</p>
        {cards.length > 0 && <Link to="/" className="self-start">{cards.length} decision{cards.length > 1 ? 's' : ''} from Vega on your Desk</Link>}
      </div></div>

      {AD_CAMPAIGNS.map(c => {
        const ads = s.ads.ads.filter(a => a.campaign === c.id)
        const spend = ads.reduce((n, a) => n + a.spend, 0)
        return (
          <section key={c.id} className="card">
            <div className="card-head">
              <h2>{c.name}</h2>
              <span className="row tight muted">
                <span>Spent <b className="num">{eur(spend)}</b> of {eur(c.budget)}</span>
                {c.sage && <Link to={`/strategy/campaigns/${c.sage}`}>Campaign plan</Link>}
              </span>
            </div>
            <div className="table-wrap">
              <table className="table ads-table">
                <thead><tr><th>Ad</th><th>Status</th><th className="r">Spent</th><th className="r">Results</th><th className="r">Cost per result</th><th>Last 14 days</th><th className="r"><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>{ads.map(a => (
                  <tr key={a.id}>
                    <td><span className="ads-name"><Net n={a.network} /><span className="stack gap-2"><span>{a.name}</span><span className="faint">{a.audience} · {eur(a.daily)} a day on {NETWORK_LABEL[a.network]}</span></span></span></td>
                    <td><Pill tone={STATUS[a.status].tone} dot>{STATUS[a.status].label}</Pill></td>
                    <td className="r"><DataBar value={a.spend} max={c.budget}>{eur(a.spend)}</DataBar></td>
                    <td className="r num nowrap">{a.results} {a.result}</td>
                    <td className="r num">{a.results ? `€${cpa(a).toFixed(2)}` : '—'}{over.has(a.id) && <> <Pill tone="caution">Over cap</Pill></>}</td>
                    <td><Spark data={a.trend} w={96} h={24} label={`${a.result} per day, last 14 days`} /></td>
                    <td className="r">
                      {a.status === 'live' && <Btn size="sm" variant="ghost" onClick={() => d({ type: 'ads/pause', id: a.id })}><Pause size={14} />Pause</Btn>}
                      {a.status === 'paused' && c.status !== 'review' && <Btn size="sm" variant="ghost" onClick={() => d({ type: 'ads/resume', id: a.id })}><Play size={14} />Resume</Btn>}
                      {a.status === 'paused' && c.status === 'review' && <span className="faint">Waiting for the plan</span>}
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </section>
        )
      })}

      <section className="card pad stack">
        <div className="section-title">Boosts this month</div>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Post</th><th className="r">Budget</th><th className="r">Days</th></tr></thead>
          <tbody>{s.ads.boosts.map(x => <tr key={x.id}><td>{x.post}</td><td className="r num">{eur(x.budget)}</td><td className="r num">{x.days}</td></tr>)}</tbody>
        </table></div>
        <p className="row tight muted"><Lock size={14} />Boosts and budget moves stay on Suggest: spending money always needs a person. <Link to="/agents/vega?tab=guardrails">Guardrails</Link></p>
      </section>
    </div>
  )
}
