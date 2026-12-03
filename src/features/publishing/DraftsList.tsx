import { Fragment, useState } from 'react'
import { ChevronDown, ChevronRight, FolderPlus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useStore } from '../../app/store'
import { actionOf } from '../../app/core'
import { hhmm } from '../../app/time'
import type { Post } from '../../data/publishing'
import { Btn, Menu, Net, Pill } from '../../ui'
import { AgentAvatar } from '../../ui/Avatar'
import { SelectAll, SelectBox, type Selection } from '../../ui/Selection'
import { PostsBulk, useOpenPost } from './Bulk'
import { UNCATEGORIZED, categoriesOf, categoryFor, draftState } from './drafts'

const TONE = { ready: 'ok', incomplete: 'caution', past: undefined } as const
const slot = (t: number) => `${new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, ${hhmm(t)}`

/**
 * Drafts (Agorapulse: Drafts): one table grouped by category, Uncategorized last. Each draft says whether it's ready,
 * what it still needs, or that its slot passed, with the one action that moves it. On Suggest, a draft Atlas
 * hasn't filed shows where it would go.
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
    <form className="row tight" onSubmit={e => { e.preventDefault(); save(from) }} onClick={e => e.stopPropagation()}>
      <input autoFocus className="input" aria-label={from === '+' ? 'New category' : `Rename ${from}`} value={name} onChange={e => setName(e.target.value)} placeholder="Black Friday" onKeyDown={e => e.key === 'Escape' && setEditing(null)} />
      <Btn size="sm" type="submit" disabled={!name.trim()}>{from === '+' ? 'Add' : 'Rename'}</Btn>
      <Btn size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
    </form>
  )

  return (
    <>
      <PostsBulk sel={sel} posts={drafts} drafts />
      <div className="card pub-table-wrap">
        <table className="table pub-table drafts-table">
          <thead><tr><th className="w-40"><SelectAll sel={sel} label="Select every draft" /></th><th className="pub-col-net">Network</th><th>Draft</th><th>State</th><th className="pub-col-when">Slot</th><th className="sr-only">Action</th></tr></thead>
          <tbody>
            {groups.map(g => {
              const shut = closed.includes(g.name)
              return (
                <Fragment key={g.name}>
                  <tr className="pub-day-row drafts-group"><th colSpan={6} scope="colgroup">
                    <span className="row tight">
                      {editing === g.name ? form(g.name) : <>
                        <button className="link-btn row tight drafts-toggle" aria-expanded={!shut} onClick={() => setClosed(c => (shut ? c.filter(x => x !== g.name) : [...c, g.name]))}>
                          {shut ? <ChevronRight size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}{g.name}<span className="faint num">{g.posts.length}</span>
                        </button>
                        {g.name !== UNCATEGORIZED && <Menu align="start" trigger={<Btn size="xs" variant="ghost" icon aria-label={`${g.name}: more actions`}><MoreHorizontal size={14} /></Btn>} items={[
                          { label: 'Rename', icon: <Pencil size={14} />, onSelect: () => { setName(g.name); setEditing(g.name) } },
                          { label: 'Delete category', danger: true, icon: <Trash2 size={14} />, onSelect: () => d({ type: 'publishing/category', op: 'delete', name: g.name }) },
                        ]} />}
                      </>}
                    </span>
                  </th></tr>
                  {!shut && !g.posts.length && <tr><td colSpan={6} className="muted t-sm">No draft here. Move drafts in, or delete the category.</td></tr>}
                  {!shut && g.posts.map(p => {
                    const st = draftState(s, p, now)
                    const would = suggest && p.category === undefined ? categoryFor(s, p) : undefined
                    return (
                      <tr key={p.id} className={sel.has(p.id) ? 'pub-picked' : ''} onClick={e => (e.shiftKey ? sel.toggle(p.id, true) : open(p.id))}>
                        <td onClick={e => e.stopPropagation()}><SelectBox checked={sel.has(p.id)} visible onToggle={sh => sel.toggle(p.id, sh)} label={`Select: ${p.text}`} /></td>
                        <td className="pub-col-net"><Net n={p.network} size={20} /></td>
                        <td className="pub-table-text">
                          <span className="ellipsis">{p.text}</span>
                          {would && <span className="cal-post-line atlas"><AgentAvatar agent="atlas" mono size={16} />Atlas would file it in {would}</span>}
                        </td>
                        <td><Pill tone={TONE[st.kind]}>{st.label}</Pill></td>
                        <td className="mono nowrap pub-col-when">{slot(p.at)}</td>
                        <td onClick={e => e.stopPropagation()} className="nowrap">
                          {would ? <Btn size="sm" onClick={() => d({ type: 'publishing/moveDrafts', ids: [p.id], category: would })}>Move to {would}</Btn>
                            : st.kind === 'ready' ? <Btn size="sm" onClick={() => d({ type: 'publishing/bulk', ids: [p.id], op: 'approve' })}>Schedule</Btn>
                            : <Btn size="sm" onClick={() => open(p.id)}>{st.kind === 'past' ? 'Pick a new time' : 'Complete it'}</Btn>}
                        </td>
                      </tr>
                    )
                  })}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
      {editing === '+' ? form('+') : <Btn size="sm" variant="ghost" className="self-start" onClick={() => { setName(''); setEditing('+') }}><FolderPlus size={14} />New category</Btn>}
    </>
  )
}
