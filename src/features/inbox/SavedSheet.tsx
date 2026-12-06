import { useId, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../../app/store'
import { Btn, Field, Meta, SectionHead, Sheet } from '../../ui'
import type { SavedReply } from './saved'

/** The team's saved replies. `seed` opens the form prefilled (Save as reply from a sent message). */
export function SavedSheet({ open, onOpenChange, seed }: { open: boolean; onOpenChange: (o: boolean) => void; seed?: string }) {
  const { s, d } = useStore()
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const form = seed !== undefined && editing === null ? 'new' : editing
  return (
    <Sheet open={open} onOpenChange={o => { onOpenChange(o); if (!o) setEditing(null) }} title="Saved replies" wide>
      <div className="stack">
        <p className="muted"><code>{'{name}'}</code> becomes the customer’s first name.</p>
        <section aria-label="Saved replies">
          <SectionHead as="h3" title="Replies" count={s.inbox.saved.length} action={form !== 'new' && <Btn size="sm" onClick={() => setEditing('new')}><Plus size={14} />Add a saved reply</Btn>} />
          <div className="stack">
            {form === 'new' && <div className="ib-rule-form"><SavedForm text={seed} onDone={() => { setEditing(null); if (seed !== undefined) onOpenChange(false) }} /></div>}
            <ul className="ib-rules" aria-label="Saved replies">
              {s.inbox.saved.map((r, i) => form === r.id
                ? <li key={r.id} className="ib-rule-form"><SavedForm reply={r} onDone={() => setEditing(null)} /></li>
                : (
                  <li key={r.id} className="ib-rule">
                    <div className="grow">
                      <p><b>{r.name}</b></p>
                      <p>{r.text}</p>
                      <Meta items={[`Used ${r.uses} ${r.uses === 1 ? 'time' : 'times'}`, r.by === 'you' && 'Saved by you']} />
                    </div>
                    <Btn size="xs" variant="ghost" onClick={() => setEditing(r.id)} aria-label={`Edit ${r.name}`}><Pencil size={12} />Edit</Btn>
                    <Btn size="xs" variant="ghost" icon title="Delete" onClick={() => d({ type: 'core/do', agent: 'nova', do: { type: 'inbox/savedDelete', id: r.id }, undo: [{ type: 'inbox/savedRestore', reply: r, index: i }], text: `Deleted the saved reply “${r.name}”`, link: '/inbox?saved=1' })} aria-label={`Delete ${r.name}`}><Trash2 size={12} /></Btn>
                  </li>
                ))}
            </ul>
          </div>
        </section>
      </div>
    </Sheet>
  )
}

function SavedForm({ reply, text: start, onDone }: { reply?: SavedReply; text?: string; onDone: () => void }) {
  const { d } = useStore()
  const [name, setName] = useState(reply?.name ?? '')
  const [text, setText] = useState(reply?.text ?? start ?? '')
  const id = useId()
  const ok = name.trim() && text.trim()
  const save = () => {
    if (!ok) return
    d(reply ? { type: 'inbox/savedEdit', id: reply.id, name, text } : { type: 'inbox/savedAdd', name, text })
    onDone()
  }
  return (
    <form className="stack" onSubmit={e => { e.preventDefault(); save() }} aria-label={reply ? `Edit ${reply.name}` : 'New saved reply'}>
      <Field id={`${id}-name`} label="Name"><input id={`${id}-name`} className="input" autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Exchange" /></Field>
      <Field id={`${id}-text`} label="Reply"><textarea id={`${id}-text`} className="textarea" rows={3} value={text} onChange={e => setText(e.target.value)} placeholder="{name}, sorry about that…" /></Field>
      <div className="row ib-form-foot">
        <Btn size="sm" variant="ghost" onClick={onDone}>Cancel</Btn>
        <Btn size="sm" variant="primary" type="submit" disabled={!ok}>{reply ? 'Save' : 'Add the saved reply'}</Btn>
      </div>
    </form>
  )
}
