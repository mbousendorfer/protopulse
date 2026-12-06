import { useState } from 'react'
import { Pencil, Plus, Tag, Trash2 } from 'lucide-react'
import { useStore } from '../../app/store'
import { Btn, Meta, SectionHead, Sheet } from '../../ui'
import { withTeam } from '../../data/inbox'
import { virtualConvs } from './slice'

/** The Inbox labels: how many conversations and rules use each, rename everywhere, delete with Undo. */
export function LabelsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { s, d } = useStore()
  const [editing, setEditing] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [fresh, setFresh] = useState<string | null>(null)
  const all = [...virtualConvs(s), ...s.inbox.convs.map(withTeam)]
  return (
    <Sheet open={open} onOpenChange={o => { onOpenChange(o); if (!o) { setEditing(null); setFresh(null) } }} title="Labels">
      <div className="stack">
        <p className="muted">Renaming a label renames it everywhere, rules included.</p>
        <section aria-label="Labels">
          <SectionHead as="h3" title="Labels" count={s.inbox.labels.length} action={fresh === null && <Btn size="sm" onClick={() => setFresh('')}><Plus size={14} />Add a label</Btn>} />
          <div className="stack">
            {fresh !== null && (
              <form className="row ib-rule-form" onSubmit={e => { e.preventDefault(); d({ type: 'inbox/labelAdd', name: fresh }); setFresh(null) }}>
                <input className="input grow" autoFocus value={fresh} onChange={e => setFresh(e.target.value)} placeholder="New label" aria-label="New label" />
                <Btn size="sm" variant="ghost" onClick={() => setFresh(null)}>Cancel</Btn>
                <Btn size="sm" variant="primary" type="submit" disabled={!fresh.trim() || s.inbox.labels.includes(fresh.trim())}>Add</Btn>
              </form>
            )}
        <ul className="ib-rules" aria-label="Labels">
          {s.inbox.labels.map(l => {
            const n = all.filter(c => c.labels?.includes(l)).length
            const r = s.inbox.rules.filter(x => x.then.op === 'label' && x.then.value === l).length
            return (
              <li key={l} className="ib-rule">
                {editing === l ? (
                  <form className="row grow" onSubmit={e => { e.preventDefault(); d({ type: 'inbox/labelRename', from: l, to: name }); setEditing(null) }}>
                    <input className="input grow" autoFocus value={name} onChange={e => setName(e.target.value)} aria-label={`New name for ${l}`} />
                    <Btn size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
                    <Btn size="sm" variant="primary" type="submit" disabled={!name.trim() || name.trim() === l || s.inbox.labels.includes(name.trim())}>Rename</Btn>
                  </form>
                ) : (
                  <>
                    <Tag size={14} aria-hidden />
                    <div className="grow"><p><b>{l}</b></p><Meta items={[`${n} conversation${n === 1 ? '' : 's'}`, r > 0 && `${r} rule${r > 1 ? 's' : ''}`]} /></div>
                    <Btn size="xs" variant="ghost" onClick={() => { setEditing(l); setName(l) }} aria-label={`Rename ${l}`}><Pencil size={12} />Rename</Btn>
                    <Btn size="xs" variant="ghost" icon title="Delete" onClick={() => d({ type: 'inbox/labelDelete', name: l })} aria-label={`Delete ${l}`}><Trash2 size={12} /></Btn>
                  </>
                )}
              </li>
            )
          })}
        </ul>
          </div>
        </section>
      </div>
    </Sheet>
  )
}
