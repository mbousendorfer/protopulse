import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, Check, ChevronRight, Clock, MessageSquare, UserRound } from 'lucide-react'
import type { Handoff } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { approverOf } from '../settings/team'
import { ago, hhmm } from '../../app/time'
import { agentName } from '../../data/agents'
import { Btn, Mark, SectionHead, Suggests, Thinking } from '../../ui'
import { CountBadge } from '../../ui/Feedback'
import { ClaireNote, PreviewBlock, REJECT_REASONS, SNOOZE, Sources, UrgencyPill, WhyLine, WontGuess, draftText, editable, objectLabel, slipVerb, useHandoffActions } from './parts'
import { useDecisionKeys, type Mode, type Outcome } from './keys'

/**
 * One Desk card, driven by the keyboard. Used by the Desk detail pane, Focus, batches and the Done view.
 * `docked` turns the decision tray into the pane's action bar, pinned to its bottom (review center layout).
 * `nested`: the card sits inside a zone that already has its primary (a batch row), so its own decision is a secondary.
 * `onSettled` fires once the decision is applied, so the caller can move to the next item.
 */
export default function Detail({ h, position, keys = true, onSettled, onDiscuss, onSkip, big, docked, nested }: {
  h: Handoff
  position?: string
  keys?: boolean
  onSettled?: (outcome: Outcome, ms: number) => void
  onDiscuss?: (id: string) => void
  /** Next item without deciding (J / ↓, handled by the caller). */
  onSkip?: () => void
  big?: boolean
  docked?: boolean
  nested?: boolean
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
  // A and the main button are one handler, so a key never does less than the button it names (good news navigates).
  const approve = useCallback(() => finish('approved',
    h.kind === 'promotion' ? (h.promote?.to === 'act' ? 'Allowed' : `Moved to ${h.promote?.to === 'draft' ? 'Draft' : 'Suggest'}`) : h.proposal ? 'Rule added' : h.kind === 'news' ? (h.cta?.label ?? 'Done') : 'Approved',
    () => { act.approve(h); if (h.kind === 'news' && h.cta?.to) nav(h.cta.to) }), [finish, h, act, nav])
  useDecisionKeys({ h, enabled: keys && !waiting && !stamp, mode, setMode, draft, startEdit, finish, approve })
  // A key hint shows only where the key is bound (keys off in batch rows and the Done view).
  const k = (key: string) => (keys ? key : undefined)
  const pri = nested ? { size: 'sm' as const } : { variant: 'primary' as const }

  const publicFacts = h.preview?.type === 'reply' || h.preview?.type === 'post'
  const chain = h.chain?.length ? h.chain : [h.agent]
  const rec = h.options ? Math.max(0, h.options.findIndex(o => o.recommended)) : 0
  const hasObject = !!(h.preview || h.proposal)
  // Open and Discuss are tools, not decisions: visible, labelled, on the right of the tray.
  const tools = (h.link || onDiscuss) && (
    <span className="desk-tools">
      {h.link && <Btn size="sm" variant="ghost" onClick={() => nav(h.link!)}><ArrowUpRight size={14} aria-hidden />Open</Btn>}
      {onDiscuss && <Btn size="sm" variant="ghost" onClick={() => onDiscuss(h.id)}><MessageSquare size={14} aria-hidden />Discuss{h.thread?.length ? <CountBadge n={h.thread.length} label={`${h.thread.length} messages`} /> : null}</Btn>}
    </span>
  )
  // Every decision of the card stays a visible button with its key (brief rule « actions stay visible »).
  const editShown = h.kind !== 'news' && h.kind !== 'promotion' && !h.options && !h.field
  const deferrable = !waiting && h.kind !== 'news' && mode === 'idle'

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
          <div className="object-head"><SectionHead as="h3" title={objectLabel(h)} /></div>
          <div className="object-body">
            <PreviewBlock h={h} editing={mode === 'edit'} draft={draft} setDraft={setDraft} />
            {h.proposal && <p className="strong">“{h.proposal.text}”</p>}
          </div>
        </section>
      )}
      {/* Facts that go out in public stay under the draft; other sources are behind « Why? ». */}
      {publicFacts && <Sources h={h} />}
      <WontGuess h={h} />
      {/* The tray, as on every card: what the agent suggests (the recommended one first), a line, then the action groups (matrix §18), each button with its key. */}
      <section className={`decide ${docked ? 'bar' : ''}`} aria-label="Your decision">
        {waiting ? (
          <div className="decide-main">
            <Thinking label={`Waiting on Claire · asked ${ago(h.claire!.askedAt, now)}. If she approves, it goes out.`} />
            <span className="spacer" />
            <Btn size="sm" variant="ghost" onClick={() => d({ type: 'core/takeBack', id: h.id })}>Take it back</Btn>
          </div>
        ) : mode === 'edit' ? (
          <div className="decide-main">
            <Btn {...pri} onClick={() => finish('edited', 'Approved with your edits', () => act.approve(h, draft))} kbd={k('⌘↵')}>Approve edit</Btn>
            <Btn variant="ghost" onClick={() => setMode('idle')} kbd={k('Esc')}>Cancel</Btn>
          </div>
        ) : mode === 'reject' ? (
          <div className="decide-main">
            <span className="decide-or">Why?</span>
            {REJECT_REASONS.map((r, i) => <Btn key={r} onClick={() => finish('rejected', `Rejected · ${r}`, () => act.reject(h, r))} kbd={k(`${i + 1}`)}>{r}</Btn>)}
            <Btn variant="ghost" onClick={() => setMode('idle')} kbd={k('Esc')}>Back</Btn>
          </div>
        ) : mode === 'snooze' ? (
          <div className="decide-main">
            <span className="decide-or">Until</span>
            {SNOOZE(act.now()).map((o, i) => <Btn key={o.label} onClick={() => finish('snoozed', `Snoozed until ${o.label}`, () => act.snooze(h, o.until, o.label))} kbd={k(`${i + 1}`)}>{o.label}</Btn>)}
            <Btn variant="ghost" onClick={() => setMode('idle')} kbd={k('Esc')}>Back</Btn>
          </div>
        ) : (<>
          <div className="decide-main">
            {h.kind === 'news' ? <>
              <Btn {...pri} kbd={k('A')} onClick={approve}>{h.cta?.label ?? 'Got it'}</Btn>
              <Btn size={nested ? 'sm' : undefined} onClick={() => finish('rejected', 'Noted', () => act.reject(h, 'Noted'))}>Noted</Btn>
            </> : h.field ? (
              <form className="decide-field" onSubmit={e => { e.preventDefault(); if (answer.trim()) finish('decided', 'Answered', () => act.answer(h, answer.trim())) }}>
                <label className="sr-only" htmlFor={`ans-${h.id}`}>{h.field.label}</label>
                <input id={`ans-${h.id}`} className="input" placeholder={h.field.placeholder} value={answer} onChange={e => setAnswer(e.target.value)} />
                <Btn {...pri} type="submit" disabled={!answer.trim()} kbd={k('↵')}>Send to {agentName(h.agent)}</Btn>
              </form>
            ) : (
              // What the agent suggests, under its name; what is always there (Edit, Reject, Snooze…) goes on the line below.
              <Suggests agent={h.agent} label={h.kind === 'promotion' ? `${agentName(h.agent)} asks` : undefined}>
                {h.kind === 'promotion' ? <>
                  <Btn {...pri} onClick={approve} kbd={k('A')}>{h.promote?.to === 'act' ? 'Allow' : `Move to ${h.promote?.to === 'draft' ? 'Draft' : 'Suggest'}`}</Btn>
                  {h.promote?.to === 'act' && <Btn onClick={() => finish('approved', 'Trial for a week', () => act.trial(h))} kbd={k('T')}>Try for a week</Btn>}
                </> : h.options ? <>
                  {/* The recommended option is the primary and says what it does; the others follow, each on its number. */}
                  <Btn {...pri} onClick={() => finish('decided', h.options![rec].label, () => act.option(h, rec))} kbd={k('A')} title={h.options[rec].recommended ? `Recommended by ${agentName(h.agent)}` : undefined}>{h.options[rec].label}</Btn>
                  {h.options.map((o, i) => i === rec || o.self ? null : <Btn key={o.label} onClick={() => finish('decided', o.label, () => act.option(h, i))} kbd={k(`${i + 1}`)}>{o.label}</Btn>)}
                </> : (
                  <Btn {...pri} onClick={approve} kbd={k('A')}>{h.proposal ? 'Add to Playbook' : h.preview?.type === 'reply' ? 'Approve and send' : h.preview?.type === 'post' ? 'Approve and schedule' : 'Approve'}</Btn>
                )}
              </Suggests>
            )}
          </div>
          {/* Same three groups as every tray (matrix §18): your other answers, Reject last · put it off or hand it on · Skip and where to go. Every key stays. */}
          <div className="decide-alt">
            <span className="decide-group" role="group" aria-label="Your answer">
              {h.kind !== 'news' && <span className="decide-or">Or</span>}
              {h.kind === 'promotion' && <Btn onClick={() => finish('rejected', 'Not yet', () => act.reject(h, 'Not yet'))} kbd={k('N')}>{h.promote?.to === 'act' ? 'Not yet' : 'Keep on Act'}</Btn>}
              {h.options?.map((o, i) => i === rec || !o.self ? null : <Btn key={o.label} onClick={() => finish('decided', o.label, () => act.option(h, i))} kbd={k(`${i + 1}`)}>{o.label}</Btn>)}
              {editShown && <Btn onClick={startEdit} kbd={k('E')} disabled={!editable(h)} title={editable(h) ? undefined : 'Nothing to edit on this card'}>Edit</Btn>}
              {h.kind !== 'news' && h.kind !== 'promotion' && <Btn onClick={() => setMode('reject')} kbd={k('R')}>Reject</Btn>}
            </span>
            {deferrable && <span className="decide-group" role="group" aria-label="Later">
              <Btn onClick={() => setMode('snooze')} kbd={k('S')}><Clock size={14} aria-hidden />Snooze</Btn>
              {claire && <Btn onClick={() => finish('claire', 'Asked Claire', () => act.claire(h))} kbd={k('C')} title="If Claire approves, it goes out"><UserRound size={14} aria-hidden />Ask Claire</Btn>}
            </span>}
            <span className="spacer" />
            <span className="decide-group go" role="group" aria-label="Go to">
              {onSkip && mode === 'idle' && <Btn variant="ghost" onClick={onSkip} kbd={k('J')} title="Next item, without deciding"><ChevronRight size={14} aria-hidden />Skip</Btn>}
              {tools}
            </span>
          </div>
        </>)}
      </section>
    </article>
  )
}
