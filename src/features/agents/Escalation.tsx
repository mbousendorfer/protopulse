import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import type { AgentId } from '../../app/types'
import { useStore } from '../../app/store'
import { AGENTS, agentName } from '../../data/agents'
import { Btn, Empty, Mark, Meta, SectionHead, Seg, Select, Switch } from '../../ui'
import './rules.css'

/** Ready-made escalation conditions. "N" is replaced by the number the user types. */
const CONDITIONS: { id: string; label: string; n?: string; agents: AgentId[] }[] = [
  { id: 'injury', label: 'Injury, safety or product recall', agents: ['nova', 'echo'] },
  { id: 'press', label: 'Journalists and press', agents: ['nova', 'echo'] },
  { id: 'legal', label: 'Lawyers and legal threats', agents: ['nova'] },
  { id: 'creator', label: 'Creators above N followers', n: '50k', agents: ['nova', 'echo'] },
  { id: 'refund', label: 'Refunds above €N', n: '150', agents: ['nova'] },
  { id: 'spike', label: 'More than N negative mentions in an hour', n: '20', agents: ['echo'] },
  { id: 'competitor', label: 'Anything that names a competitor', agents: ['atlas', 'echo'] },
  { id: 'budget', label: 'Spending above €N', n: '100', agents: ['iris', 'sage'] },
  { id: 'drop', label: 'A metric dropping more than N% in a week', n: '30', agents: ['iris'] },
]
type Cond = (typeof CONDITIONS)[number]
const labelOf = (c: Cond, v = c.n) => (c.n ? c.label.replace('N', v || c.n) : c.label)
const AGENT_OPTIONS = [{ value: 'all' as const, label: 'All agents' }, ...AGENTS.map(a => ({ value: a.id, label: <span className="row tight nowrap"><Mark agent={a.id} />{a.name}</span>, hint: a.dept }))]
const WHO = [{ value: 'sam' as const, label: 'You' }, { value: 'claire' as const, label: 'Claire' }]

/**
 * Agents › Escalation: the one place to edit escalation. Agent profiles and the approver status in the top bar link here.
 * Same shape as Shared rules: the agent it's filtered on and Add in the bar, the add form opens on top of the list.
 */
export default function Escalation() {
  const { s, d } = useStore()
  const [params, setParams] = useSearchParams()
  const q = params.get('agent') as AgentId
  const agent: 'all' | AgentId = AGENTS.some(a => a.id === q) ? q : 'all'
  const conditions = agent === 'all' ? CONDITIONS : CONDITIONS.filter(c => c.agents.includes(agent))
  const firstFree = (list: Cond[]) => list.find(c => !s.playbook.escalate.some(r => r.label === labelOf(c))) ?? list[0]
  const [adding, setAdding] = useState(false)
  const [cond, setCond] = useState<Cond | undefined>(() => firstFree(conditions))
  const [n, setN] = useState(cond?.n ?? '')
  const [to, setTo] = useState<'sam' | 'claire'>('sam')
  const pick = (c: Cond | undefined) => { setCond(c); setN(c?.n ?? '') }
  const shown = s.playbook.escalate.filter(e => agent === 'all' || e.agents.includes(agent))
  const label = cond ? labelOf(cond, n) : ''
  const exists = s.playbook.escalate.some(r => r.label === label)
  const filterBy = (v: 'all' | AgentId) => { setParams(v === 'all' ? {} : { agent: v }, { replace: true }); pick(firstFree(CONDITIONS.filter(c => v === 'all' || c.agents.includes(v)))) }
  const add = () => { if (!cond || exists) return; d({ type: 'playbook/escalateAdd', rule: { id: `e-${Date.now().toString(36)}`, label, to, on: true, agents: cond.agents } }); setAdding(false) }
  return (
    <div className="stack">
      <div className="sl-bar pb-bar">
        <p className="muted">Always raised to a person, whatever the autonomy.</p>
        <div className="row tight pb-tools">
          <Select label="Agent" value={agent} options={AGENT_OPTIONS} onChange={filterBy} align="end" />
          {!adding && <Btn size="sm" onClick={() => { pick(firstFree(conditions)); setAdding(true) }}><Plus size={14} />Add a rule</Btn>}
        </div>
      </div>
      <section aria-labelledby="esc-list">
        <SectionHead id="esc-list" title="Escalation rules" count={shown.length} />
        <div className="card">
          {adding && (
            <div className="pb-list-head">
              {cond ? (
                <form className="row pb-esc-add" onSubmit={e => { e.preventDefault(); add() }}>
                  <Select label="Condition" value={cond.id} options={conditions.map(c => ({ value: c.id, label: c.label.replace('N', '…'), hint: c.agents.map(agentName).join(', ') }))} onChange={id => pick(CONDITIONS.find(c => c.id === id))} />
                  {cond.n && <input className="input pb-n" inputMode="numeric" value={n} onChange={e => setN(e.target.value)} aria-label="Threshold" />}
                  <span className="muted">goes to</span>
                  <Seg name="new-esc" label="Who decides" size="sm" value={to} onChange={setTo} options={WHO} />
                  <span className="spacer" />
                  {exists && <span className="field-error" role="alert">Already in the list.</span>}
                  <Btn size="sm" variant="ghost" onClick={() => setAdding(false)}>Cancel</Btn>
                  <Btn size="sm" variant="primary" type="submit" disabled={exists}>Add</Btn>
                </form>
              ) : <Empty inline title={`No ready-made condition for ${agent === 'all' ? 'this agent' : agentName(agent)} yet.`} action={<Btn size="sm" variant="ghost" onClick={() => setAdding(false)}>Close</Btn>} />}
            </div>
          )}
          <ul className="rows">
            {!shown.length && <li className="pb-empty"><Empty inline title={`Nothing is raised by ${agent === 'all' ? 'any agent' : agentName(agent)} yet.`} /></li>}
            {shown.map(e => (
              <li key={e.id} className={`pb-esc ${e.on ? '' : 'off'}`}>
                <Switch checked={e.on} onChange={on => d({ type: 'playbook/escalate', id: e.id, on })} label={e.label} hideLabel />
                <div className="grow">
                  <b>{e.label}</b>
                  <Meta items={[`Watched by ${e.agents.map(agentName).join(' and ')}`, !e.on && 'Off']} />
                </div>
                <Seg name={`esc-${e.id}`} label={`Who decides: ${e.label}`} size="sm" value={e.to} onChange={to => d({ type: 'playbook/escalate', id: e.id, to })} options={WHO} />
                <Btn size="xs" variant="ghost" icon title="Delete" aria-label={`Delete ${e.label}`} onClick={() => d({ type: 'core/do', agent: 'nova', do: { type: 'playbook/escalateDelete', id: e.id }, undo: [{ type: 'playbook/escalateAdd', rule: e }], text: `Deleted the escalation “${e.label}”`, link: '/agents/escalation' })}><Trash2 size={12} /></Btn>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
