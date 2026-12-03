// Report Studio, the agentic way: ask Iris for a report, then change it section by section.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp, CalendarClock, Check, ChevronDown, Copy, Download, Link2, MoreHorizontal, Pencil, Plus, Printer, Trash2 } from 'lucide-react'
import { useStore } from '../../app/store'
import { uid } from '../../app/core'
import type { Schedule, ScheduleEdit } from './slice'
import type { Recipe, Report, ReportSection, SectionKind } from '../../data/insights'
import { Btn, Menu, Net } from '../../ui'
import { downloadFile, toCSV } from './alerts'
import { DEFAULT_SECTIONS, EDIT_HELP, reportCsv, SECTION_LABEL, enrich, parseEdits, parseManage, parseRecipe, type Manage } from './studio'
import { NETWORK_LABEL } from '../../data/agents'
import { NETWORKS_SOCIAL } from '../../data/insights'

/** Reports tab: one sentence, and Iris writes it. Saved templates sit underneath. */
export function StudioAsk() {
  const { s, d } = useStore()
  const nav = useNavigate()
  const [text, setText] = useState('')
  // Anything typed here is a request for a report, even without the word.
  const write = (t: string, saved?: Recipe) => {
    const id = uid('r')
    const asked = parseRecipe(t.toLowerCase()) ?? parseRecipe(`a report ${t.toLowerCase()}`) ?? { days: 7, networks: [], audience: 'sam' as const }
    d({ type: 'insights/studio', id, recipe: saved ?? enrich(s, t, { ...asked, sections: DEFAULT_SECTIONS }), via: 'You asked from Insights' })
    setText('')
    nav(`/insights/reports/${id}`)
  }
  const tpl = s.insights.templates
  return (
    <form className="row nowrap ask-tray in-studio-ask" onSubmit={e => { e.preventDefault(); if (text.trim()) write(text) }}>
      <label htmlFor="studio-ask" className="sr-only">Ask Iris for a report</label>
      <input id="studio-ask" className="input grow" placeholder="Ask Iris for a report: a monthly one for Claire on Instagram and TikTok" value={text} onChange={e => setText(e.target.value)} />
      {tpl.length > 0 && <Menu align="end" trigger={<Btn type="button" variant="ghost">Templates<ChevronDown size={12} /></Btn>} items={[
        ...tpl.map(x => ({ label: x.name, onSelect: () => write(x.name, x.recipe) })),
        'sep', { heading: 'Remove a template' },
        ...tpl.map(x => ({ label: `Remove “${x.name}”`, icon: <Trash2 size={14} />, onSelect: () => d({ type: 'insights/templateDelete', id: x.id }) })),
      ]} />}
      <Btn type="submit" variant="primary" disabled={!text.trim()}><ArrowUp size={14} />Ask Iris</Btn>
    </form>
  )
}

/** Move, shorten or drop one section of a report Sam asked for. */
export function SectionTools({ r, i, sec }: { r: Report; i: number; sec: ReportSection }) {
  const { d } = useStore()
  const run = (op: 'up' | 'down' | 'remove' | 'shorter' | 'longer', said: string) => d({ type: 'insights/studioEdit', id: r.id, ops: [{ op, i }], said })
  const name = `“${sec.heading}”`
  return (
    <span className="row tight in-sec-tools">
      <Btn size="xs" variant="ghost" icon aria-label={`Move ${sec.heading} up`} disabled={i === 0} onClick={() => run('up', `moved ${name} up`)}><ArrowUp size={12} /></Btn>
      <Btn size="xs" variant="ghost" icon aria-label={`Move ${sec.heading} down`} disabled={i === r.sections.length - 1} onClick={() => run('down', `moved ${name} down`)}><ArrowDown size={12} /></Btn>
      {sec.kind && <Btn size="xs" variant="ghost" onClick={() => run(sec.short ? 'longer' : 'shorter', `${sec.short ? 'expanded' : 'shortened'} ${name}`)}>{sec.short ? 'Longer' : 'Shorter'}</Btn>}
      <Btn size="xs" variant="ghost" icon aria-label={`Remove ${sec.heading}`} onClick={() => run('remove', `removed ${name}`)}><Trash2 size={12} /></Btn>
    </span>
  )
}

/** Rename, duplicate or delete a report Sam asked for. Rename and delete are undone from the dock; a copy, from the journal. */
export function useManage(r: Report) {
  const { d } = useStore()
  const nav = useNavigate()
  return (m: Manage) => {
    if (m.op === 'rename') d({ type: 'insights/reportRename', id: r.id, title: m.title })
    if (m.op === 'delete') { d({ type: 'insights/reportDelete', id: r.id }); nav('/insights') }
    if (m.op === 'copy') { const newId = uid('r'); d({ type: 'insights/reportCopy', id: r.id, newId, networks: m.networks, via: 'You asked from the report' }); nav(`/insights/reports/${newId}`) }
  }
}

/** The report's title, with its menu: rename in place, duplicate for a network, delete. */
export function ReportTitle({ r }: { r: Report }) {
  const manage = useManage(r)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(r.title)
  if (editing) return (
    <form className="row nowrap" onSubmit={e => { e.preventDefault(); manage({ op: 'rename', title: name }); setEditing(false) }}>
      <label htmlFor="report-name" className="sr-only">Report name</label>
      <input id="report-name" className="input grow" autoFocus value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setEditing(false) }} />
      <Btn type="submit" disabled={!name.trim()}>Rename</Btn>
      <Btn type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Btn>
    </form>
  )
  const others = NETWORKS_SOCIAL.filter(n => !(r.recipe?.networks.length === 1 && r.recipe.networks[0] === n))
  return (
    <div className="row nowrap">
      <h1 className="grow">{r.title}</h1>
      <Menu align="end" trigger={<Btn variant="ghost" icon aria-label="Report actions"><MoreHorizontal size={16} /></Btn>} items={[
        { label: 'Rename', icon: <Pencil size={14} />, onSelect: () => { setName(r.title); setEditing(true) } },
        { label: 'Duplicate', icon: <Copy size={14} />, onSelect: () => manage({ op: 'copy', networks: [] }) },
        'sep', { heading: 'Duplicate for one network' },
        ...others.map(n => ({ label: NETWORK_LABEL[n], icon: <Net n={n} />, onSelect: () => manage({ op: 'copy', networks: [n] }) })),
        'sep',
        { label: 'Delete', danger: true, icon: <Trash2 size={14} />, onSelect: () => manage({ op: 'delete' }) },
      ]} />
    </div>
  )
}

/** Under a report Sam asked for: tell Iris what to change, add a section. Each change's Undo is in the dock. */
export function StudioEdit({ r }: { r: Report }) {
  const { d } = useStore()
  const manage = useManage(r)
  const [text, setText] = useState('')
  const [miss, setMiss] = useState(false)
  const change = (t: string) => {
    const m = parseManage(t)
    if (m) { manage(m); setText(''); return }
    const { ops, said } = parseEdits(t, r)
    setMiss(!ops.length)
    if (ops.length) { d({ type: 'insights/studioEdit', id: r.id, ops, said: said.join(', ') }); setText('') }
  }
  const missing = (Object.keys(SECTION_LABEL) as SectionKind[]).filter(k => !r.sections.some(x => x.kind === k) && (k !== 'campaign' || r.recipe?.campaign) && (k !== 'label' || r.recipe?.label))
  return (
    <div className="stack in-studio-edit">
      <form className="row nowrap" onSubmit={e => { e.preventDefault(); if (text.trim()) change(text) }}>
        <label htmlFor="studio-edit" className="sr-only">Tell Iris what to change</label>
        <input id="studio-edit" className="input grow" placeholder="Make it shorter, add the top 3 posts, or Instagram only for 30 days" value={text} onChange={e => { setText(e.target.value); setMiss(false) }} />
        <Btn type="submit" disabled={!text.trim()}>Change it</Btn>
        {missing.length > 0 && <Menu trigger={<Btn><Plus size={14} />Add a section</Btn>} items={missing.map(k => ({ label: SECTION_LABEL[k], onSelect: () => d({ type: 'insights/studioEdit', id: r.id, ops: [{ op: 'add', kind: k }], said: `added “${SECTION_LABEL[k]}”` }) }))} />}
      </form>
      {miss && <p className="muted">{EDIT_HELP} Or rename, duplicate (“same report for LinkedIn”) or delete it.</p>}
    </div>
  )
}

/** Keep this report's recipe to ask for it again by name. */
export function SaveTemplate({ r }: { r: Report }) {
  const { s, d } = useStore()
  const [name, setName] = useState(r.recipe?.audience === 'claire' ? `${r.title.split(' · ')[0].replace(' report', '')} for Claire` : r.title.split(' · ')[0])
  const saved = s.insights.templates.find(t => JSON.stringify(t.recipe) === JSON.stringify(r.recipe))
  if (saved) return <p className="muted">Saved as the template “{saved.name}”. Ask for it again in ⌘K or Chat: “Iris, the {saved.name} report”.</p>
  return (
    <form className="stack gap-2" onSubmit={e => { e.preventDefault(); d({ type: 'insights/template', id: r.id, name }) }}>
      <label htmlFor="tpl-name" className="faint">Template name</label>
      <input id="tpl-name" className="input" value={name} onChange={e => setName(e.target.value)} />
      <Btn type="submit" className="self-start" disabled={!name.trim()}>Save as template</Btn>
    </form>
  )
}

const EVERY: Record<Schedule['every'], string> = { week: 'every Monday', month: 'on the 1st of each month' }

/** A schedule's menu: how often, to whom, as what. The current choice carries a check; each change is undone from the dock. */
export function ScheduleMenu({ sc }: { sc: Schedule }) {
  const { d } = useStore()
  const set = (edit: ScheduleEdit) => d({ type: 'insights/scheduleEdit', id: sc.id, edit, via: 'You changed it from Insights' })
  const item = (label: string, on: boolean, edit: ScheduleEdit) => ({ label, icon: on ? <Check size={14} /> : undefined, onSelect: () => set(edit) })
  const f = sc.format ?? 'pdf'
  return <Menu align="end" trigger={<Btn size="sm" variant="ghost" icon aria-label={`Change schedule ${sc.name}`}><MoreHorizontal size={14} /></Btn>} items={[
    { heading: 'How often' }, item('Every Monday', sc.every === 'week', { every: 'week' }), item('Every month', sc.every === 'month', { every: 'month' }),
    'sep', { heading: 'Send to' }, item('Claire', sc.to === 'claire', { to: 'claire' }), item('Me', sc.to === 'sam', { to: 'sam' }),
    'sep', { heading: 'As' }, item('PDF', f === 'pdf', { format: 'pdf' }), item('CSV', f === 'csv', { format: 'csv' }),
  ]} />
}

/** Report side panel: schedule it, print it to PDF, copy a read-only link. */
export function ReportOut({ r }: { r: Report }) {
  const { s, d } = useStore()
  const [copied, setCopied] = useState(false)
  const scheduled = s.insights.schedules.filter(x => x.name === r.title)
  const plan = (every: Schedule['every'], to: Schedule['to']) => d({ type: 'insights/schedule', name: r.title, recipe: r.recipe!, every, to, via: 'You scheduled it from the report' })
  const link = `${location.origin}${location.pathname}#/insights/reports/${r.id}?view=read`
  return (
    <div className="stack gap-2">
      {r.recipe && (scheduled.length
        ? <p className="muted">Scheduled {scheduled.map(x => `${EVERY[x.every]} for ${x.to === 'claire' ? 'Claire' : 'you'}`).join(' and ')}. Manage it in Insights › Reports › Scheduled.</p>
        : <Menu align="start" trigger={<Btn className="self-start"><CalendarClock size={14} />Schedule</Btn>} items={[
          { label: 'Every Monday, to Claire', onSelect: () => plan('week', 'claire') },
          { label: 'Every month, to Claire', onSelect: () => plan('month', 'claire') },
          { label: 'Every Monday, to me', onSelect: () => plan('week', 'sam') },
        ]} />)}
      <div className="row tight">
        <Btn variant="ghost" onClick={() => { d({ type: 'insights/export', title: r.title }); window.print() }}><Printer size={14} />Download PDF</Btn>
        <Btn variant="ghost" onClick={() => { d({ type: 'insights/export', title: `${r.title} (data)` }); downloadFile(`${r.title.replace(/[^\w-]+/g, '-').toLowerCase()}.csv`, toCSV(reportCsv(r))) }}><Download size={14} />Download data (.csv)</Btn>
        <Btn variant="ghost" onClick={() => { navigator.clipboard?.writeText(link).catch(() => undefined); setCopied(true) }}>{copied ? <><Check size={14} />Link copied</> : <><Link2 size={14} />Copy read-only link</>}</Btn>
      </div>
    </div>
  )
}
