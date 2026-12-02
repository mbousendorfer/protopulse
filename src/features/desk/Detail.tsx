import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, Check, ChevronRight, Clock, MessageSquare, UserRound } from 'lucide-react'
import type { Handoff } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { approverOf } from '../settings/team'
import { ago, hhmm } from '../../app/time'
import { agentName } from '../../data/agents'
import { Btn, Mark, Suggests, Thinking } from '../../ui'
import { ClaireNote, PreviewBlock, REJECT_REASONS, SNOOZE, Sources, UrgencyPill, WhyLine, WontGuess, draftText, editable, objectLabel, slipVerb, useHandoffActions } from './parts'
import { useDecisionKeys, type Mode, type Outcome } from './keys'

/**
 * One Desk card, driven by the keyboard. Used by the Desk detail pane, Focus, batches and the Done view.
 * `docked` turns the decision tray into the pane's action bar, pinned to its bottom (review center layout).
 * `onSettled` fires once the decision is applied, so the caller can move to the next item.
 */
export default function Detail({ h, position, keys = true, onSettled, onDiscuss, onSkip, big, docked }: {
  h: Handoff
  position?: string
  keys?: boolean
  onSettled?: (outcome: Outcome, ms: number) => void
  onDiscuss?: (id: string) => void
  /** Next item without deciding (J / ↓, handled by the caller). */
  onSkip?: () => void
  big?: boolean
  docked?: boolean
}) {
  const act = useHandoffActions()
  const { s, d } = useStore()
  const claire = approverOf(s).status === 'active'
  const nav = useNavigate()
  const now = useNow()
  const [mode, setMode] = useState<Mode>('idle')
  const [draft, setDraft] = useState('')
  const [answer, setAnswer] = useState('')
  const [stamp, setStamp] = useState<string | null>(null)
  const started = useRef(Date.now())

  useEffect(() => { started.current = Date.now(); setMode('idle'); setStamp(null); setAnswer('') }, [h.id])

  const finish = useCallback((outcome: Outcome, label: string, fn: () => void) => {
    const ms = Date.now() - started.current
    d({ type: 'core/track', kind: big ? 'focus/decision' : 'desk/decision', detail: { id: h.id, outcome, ms } })
    setStamp(label)
    setTimeout(() => { fn(); onSettled?.(outcome, ms) }, 280)
  }, [d, h.id, onSettled, big])

  const startEdit = useCallback(() => { setDraft(draftText(h)); setMode('edit') }, [h])
  const waiting = h.lane === 'claire'
  const deferrable = !waiting && h.kind !== 'news' && mode === 'idle'
  useDecisionKeys({ h, enabled: keys && !waiting && !stamp, mode, setMode, draft, startEdit, finish })

  const publicFacts = h.preview?.type === 'reply' || h.preview?.type === 'post'
  const chain = h.chain?.length ? h.chain : [h.agent]
  const rec = h.options ? Math.max(0, h.options.findIndex(o => o.recommended)) : 0
  const hasObject = !!(h.preview || h.proposal)
  // Open and Discuss are tools, not decisions: on the right of the tray, like every card tray.
  const tools = (h.link || onDiscuss) && (
    <span className="decide-tools">
      {h.link && <Btn size="sm" variant="ghost" onClick={() => nav(h.link!)}><ArrowUpRight size={14} aria-hidden />Open</Btn>}
      {onDiscuss && <Btn size="sm" variant="ghost" onClick={() => onDiscuss(h.id)}><MessageSquare size={14} aria-hidden />Discuss{h.thread?.length ? <span className="count-badge num">{h.thread.length}</span> : null}</Btn>}
    </span>
  )

  return (
    <article className={`detail ${big ? 'big' : ''} ${docked ? 'docked' : ''} ${stamp ? 'leaving' : ''}`} aria-label={h.title} data-mode={mode}>
      {stamp && <div className="detail-stamp" role="status"><Check size={16} />{stamp}</div>}
      {/* Who and how urgent on one line, when and where under it; then the title and why, in one sentence. */}
      <header className="detail-head">
        <span className="chain">{chain.map((a, i) => <Mark key={a + i} agent={a} size="md" />)}</span>
        <div className="detail-who">
          <span className="detail-name"><b>{chain.map(agentName).join(' → ')}</b><UrgencyPill h={h} /></span>
          <span className="detail-sub">{slipVerb(h)} · {h.topic} · {hhmm(h.at)}{position && <> · <span className="num">{position}</span></>}</span>
        </div>
      </header>
      <h2 className="detail-title">{h.title}</h2>
      <p className="handoff-ctx">{h.context}</p>
      <WhyLine h={h} sourcesShown={publicFacts} />
      <ClaireNote h={h} />

      {/* The object is the centre: one bordered container, named on its first line. */}
      {hasObject && (
        <section className="detail-object" aria-label={objectLabel(h)}>
          <div className="object-head">{objectLabel(h)}</div>
          <div className="object-body">
            <PreviewBlock h={h} editing={mode === 'edit'} draft={draft} setDraft={setDraft} />
            {h.proposal && <p className="strong">“{h.proposal.text}”</p>}
          </div>
        </section>
      )}
      {/* Facts that go out in public stay under the draft; other sources are behind « Why? ». */}
      {publicFacts && <Sources h={h} />}
      <WontGuess h={h} />
      {/* The tray, as on every card: what the agent suggests (the recommended one first), a line, then what is always there (Edit, Reject, Snooze, Ask Claire, Skip); Open and Discuss on the right. */}
      <section className={`decide ${docked ? 'bar' : ''}`} aria-label="Your decision">
        {waiting ? (
          <div className="decide-main">
            <Thinking label={`Waiting on Claire · asked ${ago(h.claire!.askedAt, now)}. If she approves, it goes out.`} />
            <span className="spacer" />
            <Btn size="sm" variant="ghost" onClick={() => d({ type: 'core/takeBack', id: h.id })}>Take it back</Btn>
          </div>
        ) : mode === 'edit' ? (
          <div className="decide-main">
            <Btn variant="primary" onClick={() => finish('edited', 'Approved with your edits', () => act.approve(h, draft))} kbd="⌘↵">Approve edit</Btn>
            <Btn variant="ghost" onClick={() => setMode('idle')} kbd="Esc">Cancel</Btn>
          </div>
        ) : mode === 'reject' ? (
          <div className="decide-main">
            <span className="decide-or">Why?</span>
            {REJECT_REASONS.map((r, i) => <Btn key={r} onClick={() => finish('rejected', `Rejected · ${r}`, () => act.reject(h, r))} kbd={`${i + 1}`}>{r}</Btn>)}
            <Btn variant="ghost" onClick={() => setMode('idle')} kbd="Esc">Back</Btn>
          </div>
        ) : mode === 'snooze' ? (
          <div className="decide-main">
            <span className="decide-or">Until</span>
            {SNOOZE(act.now()).map((o, i) => <Btn key={o.label} onClick={() => finish('snoozed', `Snoozed until ${o.label}`, () => act.snooze(h, o.until, o.label))} kbd={`${i + 1}`}>{o.label}</Btn>)}
            <Btn variant="ghost" onClick={() => setMode('idle')} kbd="Esc">Back</Btn>
          </div>
        ) : (<>
          <div className="decide-main">
            {h.kind === 'news' ? <>
              <Btn variant="primary" kbd="A" onClick={() => finish('approved', h.cta?.label ?? 'Done', () => { act.approve(h); if (h.cta?.to) nav(h.cta.to) })}>{h.cta?.label ?? 'Got it'}</Btn>
              <Btn kbd="R" onClick={() => finish('rejected', 'Noted', () => act.reject(h, 'Noted'))}>Noted</Btn>
            </> : h.field ? (
              <form className="decide-field" onSubmit={e => { e.preventDefault(); if (answer.trim()) finish('decided', 'Answered', () => act.answer(h, answer.trim())) }}>
                <label className="sr-only" htmlFor={`ans-${h.id}`}>{h.field.label}</label>
                <input id={`ans-${h.id}`} className="input" placeholder={h.field.placeholder} value={answer} onChange={e => setAnswer(e.target.value)} />
                <Btn variant="primary" type="submit" disabled={!answer.trim()} kbd="↵">Send to {agentName(h.agent)}</Btn>
              </form>
            ) : (
              // What the agent suggests, under its name; what is always there (Edit, Reject, Snooze…) goes on the line below.
              <Suggests agent={h.agent} label={h.kind === 'promotion' ? `${agentName(h.agent)} asks` : undefined}>
                {h.kind === 'promotion' ? <>
                  <Btn variant="primary" onClick={() => finish('approved', h.promote?.to === 'act' ? 'Allowed' : `Moved to ${h.promote?.to === 'draft' ? 'Draft' : 'Suggest'}`, () => act.approve(h))} kbd="A">{h.promote?.to === 'act' ? 'Allow' : `Move to ${h.promote?.to === 'draft' ? 'Draft' : 'Suggest'}`}</Btn>
                  {h.promote?.to === 'act' && <Btn onClick={() => finish('approved', 'Trial for a week', () => act.trial(h))} kbd="T">Try for a week</Btn>}
                </> : h.options ? <>
                  {/* The recommended option is the primary and says what it does; the others follow, each on its number. */}
                  <Btn variant="primary" onClick={() => finish('decided', h.options![rec].label, () => act.option(h, rec))} kbd="A" title={h.options[rec].recommended ? `Recommended by ${agentName(h.agent)}` : undefined}>{h.options[rec].label}</Btn>
                  {h.options.map((o, i) => i === rec || o.self ? null : <Btn key={o.label} onClick={() => finish('decided', o.label, () => act.option(h, i))} kbd={`${i + 1}`}>{o.label}</Btn>)}
                </> : (
                  <Btn variant="primary" onClick={() => finish('approved', h.proposal ? 'Rule added' : 'Approved', () => act.approve(h))} kbd="A">{h.proposal ? 'Add to Playbook' : h.preview?.type === 'reply' ? 'Approve and send' : h.preview?.type === 'post' ? 'Approve and schedule' : 'Approve'}</Btn>
                )}
              </Suggests>
            )}
          </div>
          <div className="decide-alt">
            {h.kind === 'promotion' && <Btn onClick={() => finish('rejected', 'Not yet', () => act.reject(h, 'Not yet'))} kbd="N">{h.promote?.to === 'act' ? 'Not yet' : 'Keep on Act'}</Btn>}
            {h.options?.map((o, i) => i === rec || !o.self ? null : <Btn key={o.label} onClick={() => finish('decided', o.label, () => act.option(h, i))} kbd={`${i + 1}`}>{o.label}</Btn>)}
            {h.kind !== 'news' && h.kind !== 'promotion' && !h.options && !h.field && <>
              {/* Edit stays in its place, muted, when there is no draft to edit. */}
              <Btn onClick={startEdit} kbd="E" disabled={!editable(h)} title={editable(h) ? undefined : 'Nothing to edit on this card'}>Edit</Btn>
              <Btn onClick={() => setMode('reject')} kbd="R">Reject</Btn>
            </>}
            {deferrable && <>
              <Btn onClick={() => setMode('snooze')} kbd="S"><Clock size={14} aria-hidden />Snooze</Btn>
              {claire && <Btn onClick={() => finish('claire', 'Asked Claire', () => act.claire(h))} kbd="C" title="If Claire approves, it goes out"><UserRound size={14} aria-hidden />Ask Claire</Btn>}
            </>}
            {onSkip && mode === 'idle' && <Btn variant="ghost" onClick={onSkip} kbd="J" title="Next item, without deciding"><ChevronRight size={14} aria-hidden />Skip</Btn>}
            <span className="spacer" />
            {tools}
          </div>
        </>)}
      </section>
    </article>
  )
}
