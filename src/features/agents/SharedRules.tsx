import { useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Ban, Check, MoreHorizontal, Plus, X } from 'lucide-react'
import type { AgentId, Handoff, PlaybookRule } from '../../app/types'
import { useStore } from '../../app/store'
import { ago } from '../../app/time'
import { now } from '../../app/core'
import { AGENTS, agentName } from '../../data/agents'
import { ACTIONS, LANGUAGES, OBJECTIVES, checkMessage, validUrl, voiceSample, type Brand } from '../../data/playbook'
import { brandOf } from '../playbook/slice'
import { Props } from '../../ui/ObjectPanel'
import { Btn, Empty, Field, Filters, Mark, Menu, Meta, MoreMenu, Pill, SearchField, SectionHead, Seg, Select, Sheet, Switch, Toggles } from '../../ui'
import { AgentAvatar } from '../../ui/Avatar'
import { DecisionRow } from '../../ui/Decisions'
import { InfoPop, Why } from '../../ui/More'
import { appliesTo } from './rules'
import './rules.css'

const TEAM = AGENTS.map(a => a.id)

type Section = 'rules' | 'facts' | 'words' | 'voice' | 'brand'
const SECTIONS: Section[] = ['rules', 'facts', 'words', 'voice', 'brand']
const AGENT_OPTIONS = [{ value: 'all' as const, label: 'All agents' }, ...AGENTS.map(a => ({ value: a.id, label: <span className="row tight nowrap"><Mark agent={a.id} />{a.name}</span>, hint: a.dept }))]

/**
 * Agents › Shared rules: the Playbook, the one source of truth for what every agent knows and how it speaks.
 * One bar: the section on the left; search, the agent it's filtered on and Add on the right (Rules and Facts only, the
 * sections they filter); « Check a message » and « What's the Playbook? » in More.
 */
export default function SharedRules() {
  const { s } = useStore()
  const [params, setParams] = useSearchParams()
  const [trying, setTrying] = useState(false)
  const [about, setAbout] = useState(false)
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const qs = params.get('section') as Section
  const section: Section = SECTIONS.includes(qs) ? qs : 'rules'
  const qa = params.get('agent') as AgentId
  const agent: 'all' | AgentId = TEAM.includes(qa) ? qa : 'all'
  const listed = section === 'rules' || section === 'facts'
  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) if (v) next.set(k, v); else next.delete(k)
    setParams(next, { replace: true })
  }
  const noun = section === 'facts' ? 'fact' : 'rule'
  return (
    <>
      <div className="sl-bar pb-bar">
        <Seg name="pb-section" label="Section" value={section} onChange={v => { setAdding(false); setQ(''); set({ section: v === 'rules' ? null : v }) }}
          options={[{ value: 'rules', label: 'Rules' }, { value: 'facts', label: 'Facts' }, { value: 'words', label: 'Words' }, { value: 'voice', label: 'Voice' }, { value: 'brand', label: 'Brand' }]} />
        <div className="row tight pb-tools">
          {listed && <>
            <SearchField value={q} onChange={setQ} placeholder={`Search ${noun}s`} />
            <Select label="Agent" value={agent} options={AGENT_OPTIONS} onChange={v => set({ agent: v === 'all' ? null : v })} align="end" />
            {!adding && <Btn size="sm" onClick={() => setAdding(true)}><Plus size={14} />{section === 'facts' ? 'Add a fact' : 'Add a rule'}</Btn>}
          </>}
          <MoreMenu items={[
            { label: 'Check a message', desc: 'See which rules a reply or a caption breaks', onSelect: () => setTrying(true) },
            { label: 'What’s the Playbook?', onSelect: () => setAbout(true) },
          ]} />
        </div>
      </div>
      {section === 'rules' && <RuleList key="rules" items={s.playbook.rules.filter(r => r.kind === 'do' || r.kind === 'dont')} kinds agent={agent} q={q} adding={adding} setAdding={setAdding} />}
      {section === 'facts' && <RuleList key="facts" items={s.playbook.rules.filter(r => r.kind === 'fact')} agent={agent} q={q} adding={adding} setAdding={setAdding} />}
      {section === 'words' && <Words />}
      {section === 'voice' && <VoicePanel />}
      {section === 'brand' && <BrandPanel />}
      <TryMessage open={trying} onOpenChange={setTrying} />
      <Sheet open={about} onOpenChange={setAbout} title="What’s the Playbook?">
        <div className="stack">
          <p>Everything your agents know about Fernway and how it speaks. Edit anything here and every agent picks it up at once.</p>
          <Meta items={[`${s.playbook.rules.filter(r => r.kind !== 'fact').length} rules`, `${s.playbook.rules.filter(r => r.kind === 'fact').length} facts`, `${s.playbook.banned.length + s.playbook.preferred.length} words`, 'one voice']} />
          <p className="muted">Agents propose rules they spot in your edits: they wait at the top of Rules until you add or dismiss them.</p>
        </div>
      </Sheet>
    </>
  )
}

/* ---------- Check a message ---------- */
function highlight(text: string, terms: string[]): ReactNode {
  const clean = [...new Set(terms.filter(Boolean))]
  if (!clean.length) return text
  const re = new RegExp(`(${clean.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'giu')
  return text.split(re).map((part, i) => (i % 2 ? <mark key={i} className="pb-hit">{part}</mark> : part))
}

const SAMPLE = 'Hey guys! Our cheap new Ridge ships tomorrow 🎒🔥 Way better than Peakline. Use code SNOW25 #hike #gear #outdoors #trail'

function TryMessage({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { s } = useStore()
  const [text, setText] = useState('')
  const [network, setNetwork] = useState('instagram')
  const issues = useMemo(() => checkMessage(text, s.playbook.banned, s.playbook.preferred, network), [text, s.playbook, network])
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Check a message against the Playbook">
      <div className="stack pb-try">
        <div className="row">
          <Seg name="try-net" label="Network" size="sm" value={network} onChange={setNetwork} options={[{ value: 'instagram', label: 'Instagram' }, { value: 'linkedin', label: 'LinkedIn' }, { value: 'tiktok', label: 'TikTok' }]} />
          <Btn size="sm" variant="ghost" onClick={() => setText(SAMPLE)}>Paste an example</Btn>
        </div>
        <label htmlFor="pb-try-text" className="sr-only">Message to check</label>
        <textarea id="pb-try-text" className="textarea" rows={4} value={text} placeholder="Paste a reply or a caption to see which rules it breaks" onChange={e => setText(e.target.value)} />
        {text.trim() && (
          <div className="pb-try-out" aria-live="polite">
            <p className="well">{highlight(text, issues.flatMap(i => i.terms))}</p>
            {issues.length ? (
              <ul className="pb-issues">{issues.map(i => <li key={i.rule}><X size={14} className="bad" aria-hidden /><span>{i.rule}</span>{i.terms.length > 0 && <span className="faint">{i.terms.join(', ')}</span>}</li>)}</ul>
            ) : <p className="row tight ok"><Check size={14} />Follows every rule your agents apply.</p>}
          </div>
        )}
      </div>
    </Sheet>
  )
}

/* ---------- Rules and facts ---------- */
type State = 'all' | 'paused'

/** Do / Don't said in words with an icon, never in red: a kind, not a status (matrix §6). */
const Kind = ({ kind }: { kind: PlaybookRule['kind'] }) => kind === 'fact' ? null
  : <span className="pb-kind">{kind === 'do' ? <Check size={12} aria-hidden /> : <Ban size={12} aria-hidden />}{kind === 'do' ? 'Do' : 'Don’t'}</span>

/**
 * Proposals first, in their own « Needs you » block (they are decisions, matrix §4): then the rules, filtered by state,
 * by agent (`?agent=`, from a profile) and by the search of the bar above.
 */
function RuleList({ items, kinds, agent, q, adding, setAdding }: { items: PlaybookRule[]; kinds?: boolean; agent: 'all' | AgentId; q: string; adding: boolean; setAdding: (o: boolean) => void }) {
  const { s, d } = useStore()
  const [state, setState] = useState<State>('all')
  const t = now(s)
  const noun = kinds ? 'rule' : 'fact'

  const forAgent = (agents: AgentId[]) => agent === 'all' || agents.includes(agent)
  const matches = (text: string) => text.toLowerCase().includes(q.toLowerCase())
  // Proposals are rules an agent spotted in your edits: they wait for you above the list.
  const proposals = kinds ? s.handoffs.filter(h => h.proposal && !h.lane && (forAgent(h.proposal.agents) || h.agent === agent) && matches(h.proposal.text)) : []
  const rules = items.filter(r => forAgent(r.agents) && matches(r.text))
  const paused = rules.filter(r => r.paused)
  const shown = state === 'paused' ? paused : rules

  const decide = (h: Handoff, add: boolean) => d({ type: 'core/resolve', id: h.id, decision: add ? { kind: 'approve' } : { kind: 'reject', reason: 'Not a rule' }, notice: add ? `Added to the Playbook: “${h.proposal!.text}”` : `Dismissed “${h.proposal!.text}”` })
  const del = (r: PlaybookRule) => d({ type: 'core/do', agent: r.agents[0] ?? 'nova', do: { type: 'playbook/deleteRule', id: r.id }, undo: [{ type: 'playbook/restoreRule', rule: r, index: s.playbook.rules.indexOf(r) }], text: `Deleted the rule “${r.text}”`, link: '/agents/rules' })
  const agentLabel = agent === 'all' ? 'any agent' : agentName(agent)

  return (
    <div className="stack lg">
      {proposals.length > 0 && (
        <section aria-labelledby="pb-proposed">
          <SectionHead id="pb-proposed" title="Proposed rules need you" count={proposals.length}
            action={proposals.length > 1 && <Btn size="sm" variant="primary" onClick={() => d({ type: 'core/bulk', ids: proposals.map(h => h.id), decision: { kind: 'approve' }, agent: proposals[0].agent, summary: `${proposals.length} rules added to the Playbook` })}>Add all {proposals.length} to Playbook</Btn>} />
          <ul className="card rows">
            {proposals.map(h => (
              <DecisionRow key={h.id} lead={<Mark agent={h.agent} size="md" />} title={h.proposal!.text}
                detail={<Meta items={[appliesTo(h.proposal!.agents, TEAM, agentName), `Proposed by ${agentName(h.agent)}`, <Why key="why" agent={h.agent} title={`Why ${agentName(h.agent)} proposes it`}>{h.context}</Why>]} />}
                acts={<>
                  <Btn size="sm" className="suggested" title={`Suggested by ${agentName(h.agent)}`} onClick={() => decide(h, true)}><Mark agent={h.agent} />Add to Playbook</Btn>
                  <Btn size="sm" variant="ghost" onClick={() => decide(h, false)}>Dismiss</Btn>
                </>} />
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="pb-list">
        <SectionHead id="pb-list" title={kinds ? 'Rules' : 'Facts'} count={rules.length}
          action={(paused.length > 0 || state === 'paused') && <Filters label="Show" value={state} onChange={setState} items={[{ value: 'all', label: 'All', count: rules.length }, { value: 'paused', label: 'Paused', count: paused.length }]} />} />
        <div className="card">
          {adding && <div className="pb-list-head"><AddRule kinds={!!kinds} agent={agent === 'all' ? undefined : agent} onClose={() => setAdding(false)} /></div>}
          <ul className="rows pb-rules">
            {!shown.length && <li className="pb-empty"><Empty inline title={q ? 'Nothing matches this search.' : `No ${state === 'paused' ? 'paused ' : ''}${noun} for ${agentLabel} yet.`} /></li>}
            {shown.map(r => <RuleRow key={r.id} r={r} t={t} showPaused={state !== 'paused'} onDelete={() => del(r)} />)}
          </ul>
        </div>
      </section>
    </div>
  )
}

function RuleRow({ r, t, showPaused, onDelete }: { r: PlaybookRule; t: number; showPaused: boolean; onDelete: () => void }) {
  const { d } = useStore()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(r.text)
  const who = appliesTo(r.agents, TEAM, agentName)
  return (
    <li className={`pb-rule ${r.paused ? 'paused' : ''}`}>
      <div className="pb-rule-body">
        {editing ? (
          <>
            <form className="row nowrap" onSubmit={e => { e.preventDefault(); if (draft.trim()) d({ type: 'playbook/editRule', id: r.id, text: draft.trim() }); setEditing(false) }}>
              <input id={`pb-edit-${r.id}`} className="input grow" autoFocus value={draft} onChange={e => setDraft(e.target.value)} aria-label={r.kind === 'fact' ? 'Fact text' : 'Rule text'} aria-describedby={r.agents.length > 1 ? `pb-scope-${r.id}` : undefined} />
              <Btn size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Btn>
              <Btn size="sm" variant="primary" type="submit">Save</Btn>
            </form>
            {r.agents.length > 1 && <p className="caption" id={`pb-scope-${r.id}`}>Saving changes it for {who === 'All agents' ? 'every agent' : who}.</p>}
          </>
        ) : <p className="pb-text">{r.text}</p>}
        {/* The count stays named; how it was counted and where the rule comes from are one click away. A new rule says it. */}
        <Meta items={[
          <Kind key="k" kind={r.kind} />,
          who,
          <InfoPop key="uses" label={`${r.uses} use${r.uses === 1 ? '' : 's'}`}>Used {r.uses} time{r.uses === 1 ? '' : 's'} in the last 30 days. {r.origin === 'Onboarding' ? 'Set up during onboarding' : r.origin}.</InfoPop>,
          r.addedAt > t - 86_400_000 * 2 && `${r.origin} · ${ago(r.addedAt, t)}`,
          r.paused && showPaused && <Pill key="p" tone="caution">Paused</Pill>,
        ]} />
      </div>
      <div className="pb-actions">
        <Switch checked={!r.paused} onChange={() => d({ type: 'playbook/toggleRule', id: r.id })} label={r.paused ? `Resume “${r.text}”` : `Pause “${r.text}”`} hideLabel />
        <Menu align="end" trigger={<Btn size="sm" variant="ghost" icon aria-label={`More for “${r.text}”`}><MoreHorizontal size={16} /></Btn>} items={[
          // The menu hands the focus back to its trigger as it closes: the field takes it right after.
          { label: 'Edit', onSelect: () => { setDraft(r.text); setEditing(true); setTimeout(() => document.getElementById(`pb-edit-${r.id}`)?.focus(), 50) } },
          { label: 'Delete', danger: true, onSelect: onDelete },
        ]} />
      </div>
    </li>
  )
}

/** New rules apply to the agents picked; from a list filtered on one agent, that agent is picked first. */
function AddRule({ kinds, agent, onClose }: { kinds: boolean; agent?: AgentId; onClose: () => void }) {
  const { s, d } = useStore()
  const [kind, setKind] = useState<'do' | 'dont'>('do')
  const [text, setText] = useState('')
  const [picked, setPicked] = useState<AgentId[]>(agent ? [agent] : ['nova', 'atlas'])
  const dup = s.playbook.rules.some(r => r.text.toLowerCase() === text.trim().toLowerCase())
  const submit = () => {
    if (!text.trim() || !picked.length || dup) return
    d({ type: 'playbook/addRule', kind: kinds ? kind : 'fact', text: text.trim(), agents: picked, origin: 'Added by you' })
    setText(''); onClose()
  }
  return (
    <form className="pb-add grow" onSubmit={e => { e.preventDefault(); submit() }}>
      <div className="row">
        {kinds && <Seg name="new-kind" label="Kind" size="sm" value={kind} onChange={setKind} options={[{ value: 'do', label: 'Do' }, { value: 'dont', label: 'Don’t' }]} />}
        <input className="input grow" autoFocus value={text} onChange={e => setText(e.target.value)} aria-describedby={dup ? 'pb-dup' : undefined} aria-invalid={dup || undefined}
          placeholder={kinds ? 'Never reply to a complaint with a joke' : 'Gift cards never expire'} aria-label={kinds ? 'Rule' : 'Fact'} />
      </div>
      {dup && <p className="field-error" id="pb-dup" role="alert">Already in the Playbook.</p>}
      <div className="row">
        <span className="muted t-sm">Applies to</span>
        <Toggles label="Applies to" values={picked} onChange={setPicked} items={AGENTS.map(a => ({ value: a.id, label: a.name }))} />
        <span className="spacer" />
        <Btn size="sm" variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn size="sm" variant="primary" type="submit" disabled={!text.trim() || !picked.length || dup}>Add</Btn>
      </div>
    </form>
  )
}

/* ---------- Words ---------- */
function Words() {
  const { s, d } = useStore()
  const [ban, setBan] = useState('')
  const [use, setUse] = useState('')
  const [instead, setInstead] = useState('')
  // Every removal goes through the dock, with Undo (matrix §7).
  const unban = (w: string) => d({ type: 'core/do', agent: 'nova', do: { type: 'playbook/banned', word: w, add: false }, undo: [{ type: 'playbook/banned', word: w, add: true }], text: `“${w}” can be used again`, link: '/agents/rules?section=words' })
  const unprefer = (p: { use: string; instead: string }) => d({ type: 'core/do', agent: 'nova', do: { type: 'playbook/preferred', use: p.use, add: false }, undo: [{ type: 'playbook/preferred', use: p.use, instead: p.instead, add: true }], text: `Removed “${p.use} instead of ${p.instead}”`, link: '/agents/rules?section=words' })
  return (
    <div className="grid-2">
      <section className="card pad" aria-labelledby="pb-never">
        <SectionHead id="pb-never" title="Never use" count={s.playbook.banned.length} />
        <div className="pb-chips">
          {s.playbook.banned.map(w => (
            <span key={w} className="chip pb-word">{w}<Btn size="xs" variant="ghost" icon aria-label={`Remove ${w}`} onClick={() => unban(w)}><X size={12} /></Btn></span>
          ))}
          {!s.playbook.banned.length && <Empty inline title="No banned word yet." />}
        </div>
        <form className="row nowrap" onSubmit={e => { e.preventDefault(); d({ type: 'playbook/banned', word: ban, add: true }); setBan('') }}>
          <input className="input" value={ban} onChange={e => setBan(e.target.value)} placeholder="awesome" aria-label="Word to ban" />
          <Btn size="sm" type="submit" disabled={!ban.trim()}><Plus size={14} />Add</Btn>
        </form>
      </section>
      <section className="card pad" aria-labelledby="pb-prefer">
        <SectionHead id="pb-prefer" title="Prefer" count={s.playbook.preferred.length} />
        <ul className="rows pb-pref">
          {s.playbook.preferred.map(p => (
            <li key={p.use}><b>{p.use}</b><span className="muted">instead of</span><span>{p.instead}</span>
              <Btn size="xs" variant="ghost" icon aria-label={`Remove ${p.use}`} onClick={() => unprefer(p)}><X size={12} /></Btn></li>
          ))}
          {!s.playbook.preferred.length && <li><Empty inline title="No preferred word yet." /></li>}
        </ul>
        <form className="row nowrap" onSubmit={e => { e.preventDefault(); if (use.trim() && instead.trim()) { d({ type: 'playbook/preferred', use: use.trim(), instead: instead.trim(), add: true }); setUse(''); setInstead('') } }}>
          <input className="input" value={use} onChange={e => setUse(e.target.value)} placeholder="backpack" aria-label="Word to use" />
          <span className="muted">instead of</span>
          <input className="input" value={instead} onChange={e => setInstead(e.target.value)} placeholder="rucksack" aria-label="Word to replace" />
          <Btn size="sm" type="submit" disabled={!use.trim() || !instead.trim()}><Plus size={14} />Add</Btn>
        </form>
      </section>
    </div>
  )
}

/* ---------- Voice ---------- */
const SLIDERS = [
  { key: 'warmth', left: 'Neutral', right: 'Warm' },
  { key: 'play', left: 'Serious', right: 'Playful' },
  { key: 'length', left: 'Short', right: 'Detailed' },
] as const

function VoicePanel() {
  const { s, d } = useStore()
  const v = s.playbook.voice
  const b = brandOf(s)
  const read = s.playbook.read
  const open = read?.found.filter(f => f.status === 'proposed') ?? []
  return (
    <div className="stack lg">
      <section className="card pad stack" aria-labelledby="pb-voice-h">
        <SectionHead id="pb-voice-h" title="Voice profile" action={<Btn size="sm" variant="ghost" onClick={() => d({ type: 'playbook/reread' })}>Re-read the website</Btn>} />
        <p className="pb-voice">“{b.voice || 'No voice profile yet.'}”</p>
        <Meta items={[b.voiceFrom, read && `Sage re-read fernway.co ${ago(read.at, now(s))}`]} />
        {read && (open.length ? (
          <ul className="rows" aria-label="What the website says that the Playbook doesn't">
            {open.map(f => (
              <DecisionRow key={f.text} lead={<Mark agent="sage" size="md" />} title={f.text}
                detail={<Meta items={[f.kind === 'fact' ? 'Fact' : f.kind === 'do' ? 'Do' : 'Don’t', `Found on ${f.page}`]} />}
                acts={<>
                  <Btn size="sm" className="suggested" title="Suggested by Sage" onClick={() => d({ type: 'playbook/found', text: f.text, add: true })}><Mark agent="sage" />Add to Playbook</Btn>
                  <Btn size="sm" variant="ghost" onClick={() => d({ type: 'playbook/found', text: f.text, add: false })}>Dismiss</Btn>
                </>} />
            ))}
          </ul>
        ) : <p className="t-sm row tight"><AgentAvatar agent="sage" size={16} mono title="Sage" />Nothing on the website that your Playbook doesn’t already say.</p>)}
      </section>
      {/* The sliders and what they do, side by side in one card: move one, the reply changes. */}
      <section className="card pad" aria-labelledby="pb-sound">
        <SectionHead id="pb-sound" title="How Fernway sounds" />
        <div className="pb-sound">
          <div className="stack">
            {SLIDERS.map(x => (
              <label key={x.key} className="pb-slider">
                <span className="row between"><span className="muted">{x.left}</span><span className="muted">{x.right}</span></span>
                <input type="range" min={0} max={100} step={5} value={v[x.key]} onChange={e => d({ type: 'playbook/voice', key: x.key, value: +e.target.value })}
                  aria-label={`${x.left} to ${x.right}`} aria-valuetext={`${v[x.key]} out of 100`} />
              </label>
            ))}
            <p className="muted t-sm">All agents use this voice. Nova applies it to replies, Atlas to captions.</p>
          </div>
          <div className="well pb-live">
            <p className="muted t-sm">Live example · Nova replying to a complaint</p>
            <p className="faint t-xs">@lea.hikes</p>
            <p>Strap snapped on day 2 of the GR20. For a €140 bag that’s not ok.</p>
            <div className="pb-sample"><Mark agent="nova" /><p aria-live="polite">{voiceSample(v)}</p></div>
          </div>
        </div>
      </section>
    </div>
  )
}

/* ---------- Brand: Archie's « Audience and goals » and « Brand », kept by Sage ---------- */
function BrandPanel() {
  const { s, d } = useStore()
  const b = brandOf(s)
  const put = (patch: Partial<Brand>) => d({ type: 'playbook/brand', patch })
  // A removal undoes from the dock, like every other one (matrix §7).
  const drop = (patch: Partial<Brand>, undo: Partial<Brand>, text: string) => d({ type: 'core/do', agent: 'sage', do: { type: 'playbook/brand', patch }, undo: [{ type: 'playbook/brand', patch: undo }], text, link: '/agents/rules?section=brand' })
  const [summary, setSummary] = useState(b.summary)
  const [aud, setAud] = useState('')
  const [url, setUrl] = useState('')
  const bad = url.trim() !== '' && !validUrl(url)
  const pick = (label: string, value: string, all: string[], key: 'objective' | 'action' | 'language') => (
    <Select label={label} value={value || null} placeholder="Choose" options={all.map(x => ({ value: x, label: x }))} onChange={x => put({ [key]: x })} />
  )
  const competitors = s.listening.watch.filter(w => w.tracking)
  return (
    <div className="stack">
      <p className="pb-brand-who t-sm"><AgentAvatar agent="sage" size={16} mono /><span>Sage keeps this from your Day 1 answers. Every agent reads it; Atlas puts your links in posts that ask readers to act.</span></p>
      <div className="grid-2">
        <section className="card pad" aria-label="Audience and goals">
          <Props label="Audience and goals" rows={[
            { label: 'Business summary', value: <textarea className="textarea" rows={3} aria-label="Business summary" value={summary} onChange={e => setSummary(e.target.value)} onBlur={() => summary.trim() !== b.summary && put({ summary: summary.trim() })} /> },
            { label: 'Audiences', value: <span className="stack tight">
              <span className="pb-chips">{b.audiences.map(x => (
                <span key={x} className={`pb-chip ${x === b.primary ? 'on' : ''}`}>
                  <button type="button" className="link-btn" aria-pressed={x === b.primary} title="Make it the primary audience" onClick={() => put({ primary: x })}>{x}{x === b.primary ? ' · primary' : ''}</button>
                  <Btn size="xs" variant="ghost" icon aria-label={`Remove ${x}`} onClick={() => drop({ audiences: b.audiences.filter(y => y !== x), primary: b.primary === x ? b.audiences.find(y => y !== x) ?? '' : b.primary }, { audiences: b.audiences, primary: b.primary }, `Removed the audience “${x}”`)}><X size={12} /></Btn>
                </span>))}</span>
              <form className="row tight" onSubmit={e => { e.preventDefault(); const v = aud.trim(); if (v && !b.audiences.includes(v)) put({ audiences: [...b.audiences, v], primary: b.primary || v }); setAud('') }}>
                <input className="input" aria-label="New audience" placeholder="Add an audience" value={aud} onChange={e => setAud(e.target.value)} />
                <Btn size="sm" type="submit" disabled={!aud.trim()}><Plus size={14} />Add</Btn>
              </form>
            </span> },
            { label: 'Objective', value: pick('Objective', b.objective, OBJECTIVES, 'objective') },
            { label: 'Content action', value: pick('Content action', b.action, ACTIONS, 'action') },
            { label: 'Language', value: <span className="stack tight items-start">{pick('Language', b.language, LANGUAGES, 'language')}<span className="t-sm muted">Nova still answers in the customer’s language.</span></span> },
          ]} />
        </section>
        <section className="card pad stack" aria-labelledby="cta">
          <SectionHead id="cta" title="Links for readers" count={b.ctaUrls.length} />
          {b.ctaUrls.length ? <ul className="rows">{b.ctaUrls.map(u => (
            <li key={u} className="row between pb-cta"><span className="mono t-sm ellipsis">{u}</span>{!validUrl(u) && <Pill tone="caution">Not a full URL</Pill>}
              <Btn size="sm" variant="ghost" icon aria-label={`Remove ${u}`} onClick={() => drop({ ctaUrls: b.ctaUrls.filter(x => x !== u) }, { ctaUrls: b.ctaUrls }, `Removed the link ${u}`)}><X size={14} /></Btn></li>
          ))}</ul> : <Empty inline title="No link yet." body="Atlas writes posts without a call to a page." />}
          <form onSubmit={e => { e.preventDefault(); if (validUrl(url)) { put({ ctaUrls: [...b.ctaUrls, url.trim()] }); setUrl('') } }}>
            <Field id="pb-new-link" label="Add a link" error={bad ? 'A full URL, starting with https://' : undefined}>
              <span className="row tight nowrap"><input id="pb-new-link" className="input grow" aria-invalid={bad} aria-describedby={bad ? 'pb-new-link-err' : undefined} placeholder="https://fernway.co/…" value={url} onChange={e => setUrl(e.target.value)} />
                <Btn size="sm" type="submit" disabled={!validUrl(url)}><Plus size={14} />Add</Btn></span>
            </Field>
          </form>
          {/* Competitors are Listening's: one line here, with the way there. */}
          <p className="t-sm row tight pb-comp"><AgentAvatar agent="echo" size={16} mono /><span>Echo watches {competitors.length ? <b>{competitors.map(c => c.name).join(', ')}</b> : 'no competitor yet'}. <Link to="/listening/competitors">Change them in Listening</Link>.</span></p>
        </section>
      </div>
    </div>
  )
}
