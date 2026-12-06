import { useState } from 'react'
import { BellRing, Pencil, Plus, Trash2 } from 'lucide-react'
import { Btn, Empty, Field, Modal, Seg, Select, Switch } from '../../ui'
import './alerts.css'
import type { Network } from '../../app/types'
import { NETWORK_LABEL } from '../../data/agents'


/** An alert rule an agent watches for. Shared by Iris (metrics) and Echo (searches). */
export type Alert = { id: string; subject: string; condition: string; threshold: number; unit: string; to: 'desk' | 'claire'; on: boolean; /** Only this network (Iris's rules); every network when absent. */ network?: Network }

/** Trigger a real download of a text file. */
export function downloadFile(name: string, content: string, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** The first sentence of an agent's reason: what stays on the row; the rest goes behind « Why? » (PROMPT §10). */

/** Rows → CSV, quoting every cell. */
export const toCSV = (rows: (string | number)[][]) => rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')

/** The rule as a sentence: “Views per video drops by more than 30% over 3 posts”. */
export const ruleSentence = (a: Alert, subjects: { value: string; label: string }[]) =>
  `${subjects.find(x => x.value === a.subject)?.label ?? a.subject}${a.network ? ` on ${NETWORK_LABEL[a.network]}` : ''} ${a.condition} ${a.threshold.toLocaleString('en-GB')}${a.unit}`

/** Editable list of alert rules: on/off, edit, delete, add. */
export function AlertsTable({ agent, alerts, subjects, conditions, units, onSave, onToggle, onDelete, intro, networks }: {
  agent: string
  alerts: Alert[]
  subjects: { value: string; label: string }[]
  conditions: string[]
  units: string[]
  onSave: (a: Alert) => void
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  intro: string
  /** Networks a rule can be narrowed to (Iris); no network field without it. */
  networks?: Network[]
}) {
  const [edit, setEdit] = useState<Alert | null>(null)
  const blank: Alert = { id: '', subject: subjects[0].value, condition: conditions[0], threshold: 20, unit: units[0], to: 'desk', on: true }
  return (
    <section className="card">
      <div className="card-head">
        <h2 className="row tight"><BellRing size={16} aria-hidden />Alerts</h2>
        <Btn size="sm" onClick={() => setEdit(blank)}><Plus size={14} />New alert</Btn>
      </div>
      <p className="muted in-alert-intro">{intro}</p>
      <ul className="in-alerts">
        {alerts.map(a => (
          <li key={a.id} className={a.on ? '' : 'off'}>
            <Switch checked={a.on} onChange={() => onToggle(a.id)} label={`${a.on ? 'Turn off' : 'Turn on'}: ${ruleSentence(a, subjects)}`} hideLabel />
            <span className="in-alert-text"><b>{ruleSentence(a, subjects)}</b><span className="faint"> → {a.to === 'claire' ? 'Desk and Claire' : 'your Desk'}</span></span>
            <Btn size="xs" variant="ghost" icon aria-label={`Edit alert: ${ruleSentence(a, subjects)}`} onClick={() => setEdit(a)}><Pencil size={12} /></Btn>
            <Btn size="xs" variant="ghost" icon aria-label={`Delete alert: ${ruleSentence(a, subjects)}`} onClick={() => onDelete(a.id)}><Trash2 size={12} /></Btn>
          </li>
        ))}
        {!alerts.length && <li><Empty inline title="No alerts." body={`${agent} only reports in the weekly report.`} /></li>}
      </ul>
      {edit && <AlertForm alert={edit} networks={networks} subjects={subjects} conditions={conditions} units={units} onClose={() => setEdit(null)} onSave={a => { onSave(a); setEdit(null) }} />}
    </section>
  )
}

function AlertForm({ alert, networks, subjects, conditions, units, onClose, onSave }: { alert: Alert; networks?: Network[]; subjects: { value: string; label: string }[]; conditions: string[]; units: string[]; onClose: () => void; onSave: (a: Alert) => void }) {
  const [v, setV] = useState(alert)
  const valid = v.threshold > 0
  return (
    <Modal open onOpenChange={o => !o && onClose()} title={alert.id ? 'Edit alert' : 'New alert'}
      footer={<><span className="spacer" /><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" disabled={!valid} onClick={() => onSave(v)}>{alert.id ? 'Save' : 'Create alert'}</Btn></>}>
      <form className="stack" onSubmit={e => { e.preventDefault(); if (valid) onSave(v) }}>
        <Field id="al-s" label="Watch"><Select id="al-s" block label="Watch" value={v.subject} options={subjects} onChange={x => setV({ ...v, subject: x })} /></Field>
        {networks && <Field id="al-n" label="On"><Select id="al-n" block label="On" value={v.network ?? 'all'} options={[{ value: 'all', label: 'All networks' }, ...networks.map(n => ({ value: n, label: NETWORK_LABEL[n] }))]} onChange={x => setV({ ...v, network: x === 'all' ? undefined : x as Network })} /></Field>}
        <div className="row nowrap in-alert-cond">
          <div className="grow"><Field id="al-c" label="When it"><Select id="al-c" block label="When it" value={v.condition} options={conditions.map(x => ({ value: x, label: x }))} onChange={x => setV({ ...v, condition: x })} /></Field></div>
          <Field id="al-t" label="Threshold" error={valid ? undefined : 'Above 0'}><input id="al-t" type="number" min={1} className="input w-100" value={v.threshold} aria-invalid={!valid || undefined} onChange={e => setV({ ...v, threshold: +e.target.value })} /></Field>
          <Field id="al-u" label="Unit"><Select id="al-u" label="Unit" value={v.unit} options={units.map(x => ({ value: x, label: x.trim() || 'count' }))} onChange={x => setV({ ...v, unit: x })} /></Field>
        </div>
        <div className="field"><span className="label">Send it to</span>
          <Seg name="al-to" label="Send it to" value={v.to} onChange={x => setV({ ...v, to: x })} options={[{ value: 'desk', label: 'Your Desk' }, { value: 'claire', label: 'Your Desk and Claire' }]} />
        </div>
      </form>
    </Modal>
  )
}
