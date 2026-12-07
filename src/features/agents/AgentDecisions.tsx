import { useState } from 'react'
import type { AgentId, Decision, Handoff } from '../../app/types'
import { useStore } from '../../app/store'
import { pronoun } from '../../app/reducer'
import { agentName } from '../../data/agents'
import { Btn, Mark, Suggests } from '../../ui'
import { ActGroups } from '../../ui/AgentPage'
import { DecisionRow } from '../../ui/Decisions'
import { autonomyRequests } from './needs'
import { EvidenceList } from '../desk/Evidence'

type Decide = (h: Handoff, d: Decision, text: string) => void

/** The request set apart: a move up with the strongest case (matrix §15). Moves back down stay rows. */
const featuredOf = (requests: Handoff[]) =>
  [...requests].filter(h => h.promote!.to === 'act').sort((a, b) => (b.confidence ?? 0) - (a.confidence ?? 0))[0]

/**
 * Autonomy requests, decided on the spot (PROMPT §6.7): on Agents › Team for the whole team, on the profile for one agent.
 * The strongest request is a card with its proof in view; the others are rows. Nothing waiting: nothing shown.
 */
export function Requests({ agent }: { agent?: AgentId }) {
  const { s, d } = useStore()
  const requests = autonomyRequests(s.handoffs, agent)
  if (!requests.length) return null
  const decide: Decide = (h, decision, text) => d({ type: 'core/resolve', id: h.id, decision, notice: text })
  const top = featuredOf(requests)
  const rest = requests.filter(h => h !== top)
  return (
    <div className="stack">
      {top && <FeaturedRequest h={top} decide={decide} />}
      {rest.length > 0 && (
        <section className="card" aria-label="Other requests">
          <ul className="rows">{rest.map(h => <RequestRow key={h.id} h={h} decide={decide} />)}</ul>
        </section>
      )}
    </div>
  )
}

function FeaturedRequest({ h, decide }: { h: Handoff; decide: Decide }) {
  const name = agentName(h.agent)
  const proof = h.preview?.type === 'evidence' ? h.preview.items : []
  return (
    <section className="card req-feature" data-req={h.agent} tabIndex={-1} aria-labelledby={`req-${h.id}`}>
      <div className="req-head">
        <Mark agent={h.agent} size="md" />
        <div className="grow">
          <h2 id={`req-${h.id}`}>{h.title}</h2>
          <p>{h.context}</p>
        </div>
      </div>
      {proof.length > 0 && <div className="req-proof" aria-label="The proof"><EvidenceList items={proof} /></div>}
      <section className="decide req-acts" aria-label="Your decision">
        <div className="decide-main">
          <Suggests agent={h.agent} label={`${name} asks`}>
            <Btn variant="primary" onClick={() => decide(h, { kind: 'approve' }, `${name} now does it on ${pronoun(h.agent)} own.`)}>Allow</Btn>
            <Btn title="Goes back to Draft after 7 days, with a report" onClick={() => decide(h, { kind: 'trial' }, `${name} tries it for a week, then goes back to Draft with a report.`)}>Try for a week</Btn>
          </Suggests>
        </div>
        <ActGroups answer={<Btn onClick={() => decide(h, { kind: 'reject', reason: 'Not yet' }, `Not yet. ${name} keeps drafting and will ask again.`)}>Not yet</Btn>} />
      </section>
    </section>
  )
}

function RequestRow({ h, decide }: { h: Handoff; decide: Decide }) {
  const [proof, setProof] = useState(false)
  const up = h.promote!.to === 'act'
  const name = agentName(h.agent)
  const items = h.preview?.type === 'evidence' ? h.preview.items : []
  return (
    <DecisionRow lead={<span data-req={h.agent} tabIndex={-1}><Mark agent={h.agent} size="md" /></span>} title={h.title}
      line={<>{h.context}{items.length > 0 && <> <button type="button" className="link-btn" aria-expanded={proof} onClick={() => setProof(!proof)}>{proof ? 'Hide the proof' : 'See the proof'}</button></>}</>}
      detail={proof && <div className="dec-proof"><EvidenceList items={items} /></div>}
      // On a row, as on CardActs (matrix §18): the agent's ask first, marked, then your other answers, the refusal last.
      acts={up ? <>
        <Btn size="sm" className="suggested" title={`Suggested by ${name}`} onClick={() => decide(h, { kind: 'approve' }, `${name} now does it on ${pronoun(h.agent)} own.`)}><Mark agent={h.agent} />Allow</Btn>
        <Btn size="sm" variant="ghost" title="Goes back to Draft after 7 days, with a report" onClick={() => decide(h, { kind: 'trial' }, `${name} tries it for a week, then goes back to Draft with a report.`)}>Try for a week</Btn>
        <Btn size="sm" variant="ghost" onClick={() => decide(h, { kind: 'reject', reason: 'Not yet' }, `Not yet. ${name} keeps drafting and will ask again.`)}>Not yet</Btn>
      </> : <>
        <Btn size="sm" className="suggested" title={`Suggested by ${name}`} onClick={() => decide(h, { kind: 'approve' }, `${name} goes back to ${h.promote!.to === 'draft' ? 'Draft' : 'Suggest'}.`)}><Mark agent={h.agent} />Move to {h.promote!.to === 'draft' ? 'Draft' : 'Suggest'}</Btn>
        <Btn size="sm" variant="ghost" onClick={() => decide(h, { kind: 'reject', reason: 'Keep on Act' }, `${name} stays on Act.`)}>Keep on Act</Btn>
      </>} />
  )
}
