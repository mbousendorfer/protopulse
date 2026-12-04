// Report Studio, the agentic way: ask Iris for a report, then change it section by section.
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp, ChevronDown, Copy, Link2, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../../app/store'
import { uid } from '../../app/core'
import type { Schedule, ScheduleEdit } from './slice'
import type { Recipe, Report, ReportSection, SectionKind } from '../../data/insights'
import { Btn, Field, Menu, Modal, MoreMenu, Net, type MenuItem } from '../../ui'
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
      {tpl.length > 0 && <MoreMenu label="Templates" size="md" items={[
        ...tpl.map(x => ({ label: x.name, onSelect: () => write(x.name, x.recipe) })),
        'sep', { heading: 'Remove a template' },
        ...tpl.map(x => ({ label: `Remove “${x.name}”`, icon: <Trash2 size={14} />, onSelect: () => d({ type: 'insights/templateDelete', id: x.id }) })),
      ]} />}
      <Btn type="submit" variant="primary" disabled={!text.trim()}><ArrowUp size={14} />Ask Iris</Btn>
    </form>
  )
}

/** One menu per section of a report Sam asked for: move, shorten or drop it. Shown on hover or focus of its heading. */
export function SectionTools({ r, i, sec }: { r: Report; i: number; sec: ReportSection }) {
  const { d } = useStore()
  const run = (op: 'up' | 'down' | 'remove' | 'shorter' | 'longer', said: string) => d({ type: 'insights/studioEdit', id: r.id, ops: [{ op, i }], said })
  const name = `“${sec.heading}”`
  return (
    <span className="in-sec-tools">
      <Menu align="end" trigger={<Btn size="xs" variant="ghost" icon aria-label={`Change ${sec.heading}`}><MoreHorizontal size={14} /></Btn>} items={[
        { label: 'Move up', icon: <ArrowUp size={14} />, disabled: i === 0, onSelect: () => run('up', `moved ${name} up`) },
        { label: 'Move down', icon: <ArrowDown size={14} />, disabled: i === r.sections.length - 1, onSelect: () => run('down', `moved ${name} down`) },
        ...(sec.kind ? [{ label: sec.short ? 'Make it longer' : 'Make it shorter', onSelect: () => run(sec.short ? 'longer' : 'shorter', `${sec.short ? 'expanded' : 'shortened'} ${name}`) }] : []),
        'sep',
        { label: 'Remove', danger: true, icon: <Trash2 size={14} />, onSelect: () => run('remove', `removed ${name}`) },
      ]} />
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
        {missing.length > 0 && <Menu trigger={<Btn><Plus size={14} />Add a section<ChevronDown size={12} aria-hidden /></Btn>} items={missing.map(k => ({ label: SECTION_LABEL[k], onSelect: () => d({ type: 'insights/studioEdit', id: r.id, ops: [{ op: 'add', kind: k }], said: `added “${SECTION_LABEL[k]}”` }) }))} />}
      </form>
      {miss && <p className="field-error" role="alert">{EDIT_HELP} Or rename, duplicate (“same report for LinkedIn”) or delete it.</p>}
    </div>
  )
}

const EVERY: Record<Schedule['every'], string> = { week: 'every Monday', month: 'on the 1st of each month' }

/** A schedule's « More »: how often, to whom, as what (the current choice ticked), then delete. Each change is undone from the dock. */
export function ScheduleMenu({ sc }: { sc: Schedule }) {
  const { d } = useStore()
  const set = (edit: ScheduleEdit) => d({ type: 'insights/scheduleEdit', id: sc.id, edit, via: 'You changed it from Insights' })
  const item = (label: string, on: boolean, edit: ScheduleEdit) => ({ label, checked: on, onSelect: () => set(edit) })
  const f = sc.format ?? 'pdf'
  return <MoreMenu aria-label={`More for the schedule ${sc.name}`} items={[
    { heading: 'How often' }, item('Every Monday', sc.every === 'week', { every: 'week' }), item('Every month', sc.every === 'month', { every: 'month' }),
    'sep', { heading: 'Send to' }, item('Claire', sc.to === 'claire', { to: 'claire' }), item('Me', sc.to === 'sam', { to: 'sam' }),
    'sep', { heading: 'As' }, item('PDF', f === 'pdf', { format: 'pdf' }), item('CSV', f === 'csv', { format: 'csv' }),
    'sep', { label: 'Delete schedule', danger: true, icon: <Trash2 size={14} />, onSelect: () => d({ type: 'insights/scheduleDelete', id: sc.id }) },
  ]} />
}

/**
 * The report's header actions (matrix §2, §9): « Download ▾ » (PDF, .md, .csv), the page's one action, then one ⋯ for everything else on the
 * object: copy the read-only link, schedule it, save it as a template, rename, duplicate, delete.
 */
export function ReportActions({ r, editable, mdName, markdown, primary }: { r: Report; editable: boolean; mdName: string; markdown: () => string; primary?: ReactNode }) {
  const { s, d } = useStore()
  const manage = useManage(r)
  const [copied, setCopied] = useState(false)
  const [dialog, setDialog] = useState<'rename' | 'template' | null>(null)
  const [name, setName] = useState('')
  const scheduled = s.insights.schedules.filter(x => x.name === r.title)
  const saved = r.recipe && s.insights.templates.find(t => JSON.stringify(t.recipe) === JSON.stringify(r.recipe))
  const plan = (every: Schedule['every'], to: Schedule['to']) => d({ type: 'insights/schedule', name: r.title, recipe: r.recipe!, every, to, via: 'You scheduled it from the report' })
  const link = `${location.origin}${location.pathname}#/insights/reports/${r.id}?view=read`
  const others = NETWORKS_SOCIAL.filter(n => !(r.recipe?.networks.length === 1 && r.recipe.networks[0] === n))
  const copy = () => { navigator.clipboard?.writeText(link).catch(() => undefined); setCopied(true); window.setTimeout(() => setCopied(false), 4000) }
  // The menu closes first, so the printed page doesn't carry it.
  const print = () => { d({ type: 'insights/export', title: r.title }); window.setTimeout(() => window.print(), 80) }

  const items: MenuItem[] = [
    { label: 'Copy read-only link', icon: <Link2 size={14} />, onSelect: copy },
    ...(r.recipe ? [
      'sep' as const, { heading: 'Schedule' },
      ...(scheduled.length
        ? [{ label: `Scheduled ${scheduled.map(x => `${EVERY[x.every]} for ${x.to === 'claire' ? 'Claire' : 'you'}`).join(' and ')}`, desc: 'Change it in Insights › Reports › Scheduled', disabled: true, onSelect: () => undefined }]
        : [{ label: 'Every Monday, to Claire', onSelect: () => plan('week', 'claire') }, { label: 'Every month, to Claire', onSelect: () => plan('month', 'claire') }, { label: 'Every Monday, to me', onSelect: () => plan('week', 'sam') }]),
      'sep' as const,
      saved ? { label: `Saved as the template “${saved.name}”`, desc: `Ask for it in ⌘K or Chat: “Iris, the ${saved.name} report”`, disabled: true, onSelect: () => undefined }
        : { label: 'Save as template…', onSelect: () => { setName(r.recipe?.audience === 'claire' ? `${r.title.split(' · ')[0].replace(' report', '')} for Claire` : r.title.split(' · ')[0]); setDialog('template') } },
    ] : []),
    ...(editable ? [
      'sep' as const,
      { label: 'Rename…', icon: <Pencil size={14} />, onSelect: () => { setName(r.title); setDialog('rename') } },
      { label: 'Duplicate', icon: <Copy size={14} />, onSelect: () => manage({ op: 'copy', networks: [] }) },
      { heading: 'Duplicate for one network' },
      ...others.map(n => ({ label: NETWORK_LABEL[n], icon: <Net n={n} />, onSelect: () => manage({ op: 'copy', networks: [n] }) })),
      'sep' as const,
      { label: 'Delete', danger: true, icon: <Trash2 size={14} />, onSelect: () => manage({ op: 'delete' }) },
    ] : []),
  ]
  const submit = () => {
    if (!name.trim()) return
    if (dialog === 'rename') manage({ op: 'rename', title: name })
    else d({ type: 'insights/template', id: r.id, name })
    setDialog(null)
  }

  return <>
    {copied && <span className="t-sm muted" role="status">Link copied</span>}
    <MoreMenu label="Download" size="md" items={[
      { label: 'PDF', desc: 'The report alone, printed', onSelect: print },
      { label: 'Markdown (.md)', onSelect: () => { downloadFile(mdName, markdown(), 'text/markdown'); d({ type: 'insights/export', title: r.title }) } },
      { label: 'Data (.csv)', onSelect: () => { d({ type: 'insights/export', title: `${r.title} (data)` }); downloadFile(`${r.title.replace(/[^\w-]+/g, '-').toLowerCase()}.csv`, toCSV(reportCsv(r))) } },
    ]} />
    {primary}
    <Menu align="end" trigger={<Btn variant="ghost" icon aria-label="Report actions"><MoreHorizontal size={16} /></Btn>} items={items} />
    <Modal open={dialog !== null} onOpenChange={o => !o && setDialog(null)} title={dialog === 'rename' ? 'Rename report' : 'Save as template'}
      footer={<><span className="spacer" /><Btn variant="ghost" onClick={() => setDialog(null)}>Cancel</Btn><Btn variant="primary" className="blue" disabled={!name.trim()} onClick={submit}>{dialog === 'rename' ? 'Rename' : 'Save template'}</Btn></>}>
      <form onSubmit={e => { e.preventDefault(); submit() }}>
        <Field id="in-name" label={dialog === 'rename' ? 'Report name' : 'Template name'} hint={dialog === 'template' ? 'Ask for it again by name in ⌘K or Chat.' : undefined}>
          <input id="in-name" className="input" autoFocus value={name} onChange={e => setName(e.target.value)} />
        </Field>
      </form>
    </Modal>
  </>
}
