import { useState } from 'react'
import { ChevronDown, ChevronRight, FolderPlus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useStore } from '../../app/store'
import { actionOf } from '../../app/core'
import { hhmm } from '../../app/time'
import { NETWORK_LABEL } from '../../data/agents'
import type { Post } from '../../data/publishing'
import { Btn, Empty, Mark, Menu, Pill } from '../../ui'
import { SelectAll, SelectBox, type Selection } from '../../ui/Selection'
import { PostsBulk, useOpenPost } from './Bulk'
import { PostRow } from './PostRow'
import { UNCATEGORIZED, categoriesOf, categoryFor, draftState } from './drafts'

// A draft's readiness (not a post status): ready, still missing something, or its slot passed.
const TONE = { ready: 'ok', incomplete: 'caution', past: undefined } as const
const slot = (t: number) => `${new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, ${hhmm(t)}`

/**
 * Drafts (Agorapulse: Drafts): one list grouped by category, Uncategorized last (matrix §4: `PostRow`). Each draft says
 * whether it's ready, what it still needs, or that its slot passed, with the one action that moves it. On Suggest, a
 * draft Atlas hasn't filed shows where it would go.
 */
export default function DraftsList({ drafts, sel, now }: { drafts: Post[]; sel: Selection; now: number }) {
  const { s, d } = useStore()
  const open = useOpenPost()
  const [closed, setClosed] = useState<string[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [name, setName] = useState('')
  const suggest = actionOf(s, 'atlas', 'atlas-sort')?.autonomy === 'suggest'
  const groups = [...categoriesOf(s).map(c => ({ name: c, posts: drafts.filter(p => p.category === c) })),
    { name: UNCATEGORIZED, posts: drafts.filter(p => !p.category || !categoriesOf(s).includes(p.category)) }].filter(g => g.name !== UNCATEGORIZED || g.posts.length)
  const save = (from: string) => { if (editing === '+') d({ type: 'publishing/category', op: 'add', name }); else d({ type: 'publishing/category', op: 'rename', name: from, to: name }); setEditing(null); setName('') }
  const form = (from: string) => (
    <form className="row tight" onSubmit={e => { e.preventDefault(); save(from) }}>
      <input autoFocus className="input" aria-label={from === '+' ? 'New category' : `Rename ${from}`} value={name} onChange={e => setName(e.target.value)} placeholder="Black Friday" onKeyDown={e => e.key === 'Escape' && setEditing(null)} />
      <Btn size="sm" type="submit" disabled={!name.trim()}>{from === '+' ? 'Add' : 'Rename'}</Btn>
      <Btn size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
    </form>
  )

  return (
    <>
      <PostsBulk sel={sel} posts={drafts} drafts />
      <div className="card sl-list">
        <div className="sl-head"><SelectAll sel={sel} label="Select every draft" /><span className="t-sm muted">{drafts.length} draft{drafts.length === 1 ? '' : 's'}</span></div>
        {groups.map(g => {
          const shut = closed.includes(g.name)
          return (
            <section key={g.name} aria-label={g.name}>
              <div className="sl-head pub-draft-group">
                {editing === g.name ? form(g.name) : <>
                  <button type="button" className="link-btn row tight" aria-expanded={!shut} onClick={() => setClosed(c => (shut ? c.filter(x => x !== g.name) : [...c, g.name]))}>
                    {shut ? <ChevronRight size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}{g.name}<span className="muted num">{g.posts.length}</span>
                  </button>
                  {g.name !== UNCATEGORIZED && <Menu align="start" trigger={<Btn size="xs" variant="ghost" icon aria-label={`${g.name}: more actions`}><MoreHorizontal size={14} /></Btn>} items={[
                    { label: 'Rename', icon: <Pencil size={14} />, onSelect: () => { setName(g.name); setEditing(g.name) } },
                    { label: 'Delete category', danger: true, icon: <Trash2 size={14} />, onSelect: () => d({ type: 'publishing/category', op: 'delete', name: g.name }) },
                  ]} />}
                </>}
              </div>
              {!shut && !g.posts.length && <div className="pub-draft-empty"><Empty inline title="No draft here." body="Move drafts in, or delete the category." /></div>}
              {!shut && g.posts.length > 0 && (
                <ul className="rows">
                  {g.posts.map(p => {
                    const st = draftState(s, p, now)
                    const would = suggest && p.category === undefined ? categoryFor(s, p) : undefined
                    return (
                      <PostRow key={p.id} lead={<SelectBox checked={sel.has(p.id)} visible onToggle={sh => sel.toggle(p.id, sh)} label={`Select: ${p.text}`} />}
                        text={p.text} onOpen={() => open(p.id)} selected={sel.has(p.id)}
                        meta={[NETWORK_LABEL[p.network], slot(p.at), would && <span key="w" className="row tight"><Mark agent="atlas" />Atlas would file it in {would}</span>]}
                        status={<Pill tone={TONE[st.kind]}>{st.label}</Pill>}
                        acts={would ? <Btn size="sm" onClick={() => d({ type: 'publishing/moveDrafts', ids: [p.id], category: would })}>Move to {would}</Btn>
                          : st.kind === 'ready' ? <Btn size="sm" onClick={() => d({ type: 'publishing/bulk', ids: [p.id], op: 'approve' })}>Schedule</Btn>
                          : <Btn size="sm" onClick={() => open(p.id)}>{st.kind === 'past' ? 'Pick a new time' : 'Complete it'}</Btn>} />
                    )
                  })}
                </ul>
              )}
            </section>
          )
        })}
      </div>
      {editing === '+' ? form('+') : <Btn size="sm" variant="ghost" className="self-start" onClick={() => { setName(''); setEditing('+') }}><FolderPlus size={14} />New category</Btn>}
    </>
  )
}
