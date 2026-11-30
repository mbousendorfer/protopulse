// The media library screen (Juno's). Rendered today in Publishing › Media.
import { useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CalendarX, SquarePen, Upload, X } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import { uid } from '../../app/core'
import type { Media } from '../../data/library'
import { Btn, Filters, Pill, Sheet, Tip } from '../../ui'
import { Ask, ObjectBody, Props } from '../../ui/ObjectPanel'
import Photo from '../../ui/Photo'
import { expiring, libraryOf, readImage, search } from './model'
import './library.css'

export default function MediaLibrary() {
  const { s, d } = useStore()
  const nav = useNavigate()
  const now = useNow(60000)
  // « Upload it in Media » from a post waiting for a visual: the upload goes to that post.
  const forPost = new URLSearchParams(useLocation().search).get('for') ?? undefined
  const [tag, setTag] = useState('All')
  const [open, setOpen] = useState<Media | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [newTag, setNewTag] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const library = libraryOf(s)
  const tags = useMemo(() => ['All', ...Array.from(new Set(library.flatMap(m => m.tags)))], [library])
  const list = search(library.filter(m => tag === 'All' || m.tags.includes(tag)), q)
  const ending = expiring(s, now)
  const shownOpen = open && (library.find(m => m.id === open.id) ?? open)
  const endsOf = (m: Media) => { const e = ending.find(x => x.media.id === m.id); return e && new Date(e.ends).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) }
  const useCount = (m: Media) => m.used + s.publishing.posts.filter(p => p.media === m.name && p.status !== 'published').length
  const upload = () => { setError(null); file.current?.click() }
  const picked = async (f?: File) => {
    if (!f) return
    try {
      const name = await readImage(f)
      const title = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Your upload'
      d({ type: 'publishing/upload', post: forPost, media: { id: uid('md'), name, title, tags: ['Upload'], rights: 'Fernway · uploaded by you', used: 0, added: new Date(now).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) } })
    } catch { setError(`“${f.name}” isn’t an image Atlas can read. Try a JPG or a PNG.`) }
  }

  return (
    <div className="stack">
      <input ref={file} type="file" accept="image/*" hidden onChange={e => { picked(e.target.files?.[0]); e.target.value = '' }} />
      <div className="media-bar">
        <input className="input media-search" type="search" aria-label="Search media" placeholder="Search media" value={q} onChange={e => setQ(e.target.value)} />
        <div className="grow"><Filters label="Filter media" value={tag} onChange={setTag} items={tags.map(t => ({ value: t, label: t }))} /></div>
        {error && <span className="cmp-error" role="alert">{error}</span>}
        <Btn variant={forPost ? 'primary' : undefined} onClick={upload}><Upload size={14} />{forPost ? 'Upload the post’s visual' : 'Upload'}</Btn>
      </div>
      <ul className="media-grid">
        {list.map(m => (
          <li key={m.id}>
            <button className="media-tile" onClick={() => setOpen(m)}>
              <span className="media-photo"><Photo name={m.name} alt={m.title} /></span>
              <span className="media-meta"><b className="ellipsis">{m.title}</b><span className="nowrap">Used {useCount(m)} time{useCount(m) === 1 ? '' : 's'}</span>{endsOf(m) && <span className="media-ends"><CalendarX size={12} aria-hidden />Licence ends {endsOf(m)}</span>}</span>
            </button>
          </li>
        ))}
      </ul>
      {open && shownOpen && (() => {
        const ends = ending.find(x => x.media.id === open.id)
        const at = list.findIndex(m => m.id === open.id)
        const addTag = (
          <form onSubmit={e => { e.preventDefault(); if (newTag.trim()) d({ type: 'publishing/mediaTags', id: open.id, tags: [...shownOpen.tags, newTag] }); setNewTag('') }}>
            <input className="input" aria-label="Add a tag" placeholder="Add a tag" value={newTag} onChange={e => setNewTag(e.target.value)} />
          </form>
        )
        return (
          <Sheet open onOpenChange={o => !o && setOpen(null)}
            head={<span className="obj-thumb"><Photo name={open.name} alt="" /></span>}
            title={open.title} meta={[`Added ${open.added}`, `Used ${useCount(open)} time${useCount(open) === 1 ? '' : 's'}`]}
            status={ends ? <Pill tone="caution">Licence ends {endsOf(open)}</Pill> : undefined}
            nav={at >= 0 ? { noun: 'photo', prev: at > 0 ? () => setOpen(list[at - 1]) : undefined, next: at < list.length - 1 ? () => setOpen(list[at + 1]) : undefined } : undefined}
            tools={<Tip label="Use in a new post"><Btn variant="ghost" icon size="sm" aria-label="Use in a new post" onClick={() => { nav(`/publishing/new?media=${open.name}`); setOpen(null) }}><SquarePen size={16} /></Btn></Tip>}>
            <div className="obj-panel">
              {ends && (
                <Ask agents={['atlas']} title={`Its licence ends ${endsOf(open)}`} actions={ends.swap && (
                  <Btn variant="primary" onClick={() => d({ type: 'publishing/swapMedia', from: open.name, to: ends.swap!.name })}>Use “{ends.swap.title}” instead</Btn>
                )}>
                  <p>{ends.posts.length} scheduled post{ends.posts.length === 1 ? '' : 's'} still use{ends.posts.length === 1 ? 's' : ''} it after that date.</p>
                </Ask>
              )}
              <ObjectBody
                main={<span className="media-big"><Photo name={open.name} alt={open.title} /></span>}
                aside={<Props rows={[
                  { label: 'Rights', value: open.rights },
                  { label: 'Used in posts', value: <span className="num">{useCount(open)}</span> },
                  { label: 'Added', value: open.added },
                  { label: 'Tags', value: shownOpen.tags.length ? <>{shownOpen.tags.map(t => <span key={t} className="chip">{t}<Btn size="xs" variant="ghost" icon aria-label={`Remove the tag ${t}`} onClick={() => d({ type: 'publishing/mediaTags', id: open.id, tags: shownOpen.tags.filter(x => x !== t) })}><X size={12} /></Btn></span>)}{addTag}</> : undefined, empty: addTag },
                ]} />}
              />
            </div>
          </Sheet>
        )
      })()}
    </div>
  )
}
