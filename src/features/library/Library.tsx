// The media library screen (Juno's). Rendered today in Publishing › Media.
import { useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CalendarX, ChevronDown, FolderInput, Tag as TagIcon, ChevronLeft, Folder as FolderIcon, FolderPlus, PenLine, SquarePen, Upload, X } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import { uid } from '../../app/core'
import type { Media } from '../../data/library'
import { Btn, Mark, Menu, Net, Pill, Seg, Sheet, Tip } from '../../ui'
import { useOpenPost } from '../publishing/Bulk'
import { STATUS_LABEL } from '../publishing/labels'
import { actionOf } from '../../app/core'
import { BulkBar, SelectAll, SelectBox, useSelection } from '../../ui/Selection'
import { Ask, ObjectBody, Props } from '../../ui/ObjectPanel'
import Photo from '../../ui/Photo'
import { historyOf, postsUsing, folderPick, SORT_LABEL, sortAssets, useCountOf, worthAPost, type Sort, assetsOf, creatorOf, expiring, fileSize, folderOf, foldersOf, infoOf, kindOfFile, lengthOf, placementOf, readImage, readVideo, search, sizeOf, toCheck } from './model'
import './library.css'

export default function MediaLibrary() {
  const { s, d } = useStore()
  const nav = useNavigate()
  const openPost = useOpenPost()
  const now = useNow(60000)
  // « Upload it in Media » from a post waiting for a visual: the upload goes to that post.
  const params = new URLSearchParams(useLocation().search)
  const forPost = params.get('for') ?? undefined
  // Juno's notes to check (Draft): the line above the grid filters on them.
  const [checking, setChecking] = useState(params.get('check') === '1')
  const [tag, setTag] = useState('All')
  // The open folder (null: the top of the library) and the folder being renamed.
  const [folder, setFolder] = useState<string | null>(null)
  const [naming, setNaming] = useState<string | null>(null)
  const [open, setOpen] = useState<Media | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<Sort>('newest')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [type, setType] = useState<'all' | 'photo' | 'video'>('all')
  const [creator, setCreator] = useState('all')
  const [usage, setUsage] = useState<'all' | 'unused' | 'used'>('all')
  const [newTag, setNewTag] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const library = assetsOf(s)
  const tags = useMemo(() => ['All', ...Array.from(new Set(library.flatMap(m => m.tags)))], [library])
  const check = toCheck(s)
  const folders = foldersOf(s)
  const here = folders.find(f => f.id === folder)
  // Searching, filtering or checking looks through every photo of where you are; the top lists folders, then what's in none.
  const flat = !!q.trim() || tag !== 'All' || checking || type !== 'all' || creator !== 'all' || usage !== 'all'
  const passes = (m: Media) => (type === 'all' || (type === 'video') === (m.kind === 'video')) && (creator === 'all' || creatorOf(m) === creator)
    && (usage === 'all' || (usage === 'unused') === (useCountOf(s, m) === 0))
  const list = sortAssets(search(library.filter(m => passes(m) && (tag === 'All' || m.tags.includes(tag)) && (!checking || check.some(x => x.id === m.id)) && (here ? folderOf(s, m) === here.id : flat || !folderOf(s, m))), q), sort, now)
  const ids = useMemo(() => list.map(m => m.id), [list])
  const sel = useSelection(ids, `${folder}-${q}-${tag}-${type}-${creator}-${usage}-${checking}`)
  const picked0 = list.filter(m => sel.has(m.id))
  const pick = [folderPick(s, picked0)].find(f => f !== here?.id)
  const addTag = (x: string) => {
    const set = Object.fromEntries(picked0.filter(m => !m.tags.includes(x)).map(m => [m.id, [...m.tags, x]]))
    const prev = Object.fromEntries(picked0.filter(m => !m.tags.includes(x)).map(m => [m.id, m.tags]))
    if (Object.keys(set).length) d({ type: 'core/do', agent: 'juno', do: { type: 'library/tags', set }, undo: [{ type: 'library/tags', set: prev }], text: `Tagged ${Object.keys(set).length} file${Object.keys(set).length === 1 ? '' : 's'} “${x}”`, link: '/publishing/media' })
    sel.clear()
  }
  const creators = useMemo(() => [...new Set(library.map(creatorOf))].sort(), [library])
  const unusedLevel = actionOf(s, 'juno', 'juno-unused')?.autonomy ?? 'suggest'
  const worth = worthAPost(s, now)
  const unusedCount = library.filter(m => useCountOf(s, m) === 0).length
  const countIn = (id: string) => library.filter(m => folderOf(s, m) === id).length
  const nameOf = (id?: string) => folders.find(f => f.id === id)?.name
  const rename = (id: string, name: string) => {
    const was = nameOf(id)
    setNaming(null)
    if (name.trim() && name.trim() !== was) d({ type: 'core/do', agent: 'juno', do: { type: 'library/folder', id, name }, undo: [{ type: 'library/folder', id, name: was! }], text: `Renamed the folder “${was}” to “${name.trim()}”`, link: '/publishing/media' })
  }
  const newFolder = () => {
    const id = uid('f')
    d({ type: 'core/do', agent: 'juno', do: { type: 'library/folder', id, name: 'New folder' }, undo: [{ type: 'library/folderRemove', id }], text: 'Added the folder “New folder”', link: '/publishing/media' })
    setFolder(id); setNaming(id)
  }
  const move = (ids: string[], to?: string) => {
    const prev = Object.fromEntries(ids.flatMap(id => { const m = library.find(x => x.id === id); const p = m && placementOf(s, m); return p ? [[id, p]] : [] }))
    d({ type: 'core/do', agent: 'juno', do: { type: 'library/move', ids, folder: to }, undo: [{ type: 'library/place', placed: prev }], text: `Moved ${ids.length === 1 ? `“${library.find(m => m.id === ids[0])?.title}”` : `${ids.length} photos`} ${to ? `to ${nameOf(to)}` : 'out of its folder'}`, link: '/publishing/media' })
  }
  const clipsOf = (source: string) => s.video.clips.filter(c => c.source === source && c.status !== 'dismissed').length
  const checkWhat = [check.some(m => infoOf(s, m.id)?.status === 'check') && 'wrote the note and alt text', check.some(m => placementOf(s, m)?.status === 'check') && 'picked the folder'].filter(Boolean).join(' and ')
  const ending = expiring(s, now)
  const shownOpen = open && (library.find(m => m.id === open.id) ?? open)
  const endsOf = (m: Media) => { const e = ending.find(x => x.media.id === m.id); return e && new Date(e.ends).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) }
  const useCount = (m: Media) => useCountOf(s, m)
  const upload = () => { setError(null); file.current?.click() }
  const picked = async (f?: File) => {
    if (!f) return
    const kind = kindOfFile(f)
    if ('error' in kind) { setError(kind.error); return }
    const title = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Your upload'
    const added = new Date(now).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    if (kind.kind === 'video') {
      try {
        const v = await readVideo(f)
        const id = uid('md')
        d({ type: 'library/addVideo', blob: v.blob, media: { id, name: `video:${id}`, title, tags: ['Upload'], rights: 'Fernway · uploaded by you', used: 0, added, kind: 'video', duration: Math.round(v.duration), poster: v.poster, size: Math.round(f.size / 1024), from: f.name.match(/\.(\w+)$/)?.[1]?.toUpperCase() } })
        if (here) d({ type: 'library/move', ids: [id], folder: here.id })
      } catch { setError(`Juno couldn’t read “${f.name}”. It may be damaged: export it again as MP4 and drop it here.`) }
      return
    }
    try {
      const name = await readImage(f)
      const id = uid('md')
      d({ type: 'publishing/upload', post: forPost, media: { id, name, title, tags: ['Upload'], rights: 'Fernway · uploaded by you', used: 0, added } })
      // Uploaded inside a folder: it's yours to place, Juno doesn't refile it.
      if (here) d({ type: 'library/move', ids: [id], folder: here.id })
    } catch { setError(`“${f.name}” isn’t an image Atlas can read. Try a JPG or a PNG.`) }
  }

  return (
    <div className="stack">
      <input ref={file} type="file" accept="image/*,video/*,.mov,.mkv" hidden onChange={e => { picked(e.target.files?.[0]); e.target.value = '' }} />
      <div className="media-bar">
        <input className="input media-search" type="search" aria-label="Search media" placeholder="Search media" value={q} onChange={e => setQ(e.target.value)} />
        <span className="grow" />
        {error && <span className="cmp-error" role="alert">{error}</span>}
        {!here && !flat && <Btn variant="ghost" onClick={newFolder}><FolderPlus size={14} />New folder</Btn>}
        <Btn variant={forPost ? 'primary' : undefined} onClick={upload}><Upload size={14} />{forPost ? 'Upload the post’s visual' : 'Upload'}</Btn>
      </div>
      <div className="media-tools">
        <div className="media-filters" role="group" aria-label="Filter media">
          <Menu align="start" trigger={<Btn size="sm" aria-pressed={type !== 'all'}>{type === 'all' ? 'Type' : type === 'photo' ? 'Photos' : 'Videos'}<ChevronDown size={14} /></Btn>}
            items={[{ label: 'All types', onSelect: () => setType('all') }, { label: 'Photos', onSelect: () => setType('photo') }, { label: 'Videos', onSelect: () => setType('video') }]} />
          <Menu align="start" trigger={<Btn size="sm" aria-pressed={creator !== 'all'}>{creator === 'all' ? 'Creator' : creator}<ChevronDown size={14} /></Btn>}
            items={[{ label: 'Anyone', onSelect: () => setCreator('all') }, 'sep' as const, ...creators.map(c => ({ label: c, onSelect: () => setCreator(c) }))]} />
          <Menu align="start" trigger={<Btn size="sm" aria-pressed={usage !== 'all'}>{usage === 'all' ? 'Usage' : usage === 'unused' ? 'Never used' : 'Used'}<ChevronDown size={14} /></Btn>}
            items={[{ label: 'Used or not', onSelect: () => setUsage('all') }, { label: 'Never used', onSelect: () => setUsage('unused') }, { label: 'Used in a post', onSelect: () => setUsage('used') }]} />
          <Menu align="start" trigger={<Btn size="sm" aria-pressed={tag !== 'All'}>{tag === 'All' ? 'Tag' : tag}<ChevronDown size={14} /></Btn>}
            items={tags.map(x => ({ label: x === 'All' ? 'Any tag' : x, onSelect: () => setTag(x) }))} />
          {flat && !checking && <Btn size="sm" variant="ghost" onClick={() => { setType('all'); setCreator('all'); setUsage('all'); setTag('All'); setQ('') }}>Clear</Btn>}
        </div>
        {list.length > 0 && <SelectAll sel={sel} label="Select all files shown" />}
        <Menu trigger={<Btn size="sm" variant="ghost">{SORT_LABEL[sort]}<ChevronDown size={14} /></Btn>} items={(Object.keys(SORT_LABEL) as Sort[]).map(k => ({ label: SORT_LABEL[k], onSelect: () => setSort(k) }))} />
        <Seg name="media-view" label="View" size="sm" value={view} onChange={setView} options={[{ value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }]} />
      </div>
      {check.length > 0 && (
        <p className="media-check t-sm"><Mark agent="juno" />Juno {checkWhat} of {check.length} new photo{check.length === 1 ? '' : 's'}. They wait for your check.
          {checking ? <span className="suggests-acts"><Btn size="sm" onClick={() => { d({ type: 'library/keep', ids: check.map(m => m.id) }); setChecking(false) }}>Keep all {check.length}</Btn></span> : <Btn size="sm" variant="ghost" onClick={() => setChecking(true)}>Show them</Btn>}
        </p>
      )}
      {unusedLevel === 'draft' && worth.length > 0 && (
        <p className="media-check t-sm"><Mark agent="juno" />Juno picked {worth.length === 1 ? 'an unused photo' : `${worth.length} unused photos`} worth a post: {worth.map(x => `“${x.media.title}” (${x.pillar})`).join(', ')}.
          <span className="suggests-acts"><Btn size="sm" onClick={() => d({ type: 'library/toAtlas', ids: worth.map(x => x.media.id), by: 'you' })}>Send to Atlas</Btn></span>
        </p>
      )}
      {unusedLevel === 'suggest' && unusedCount > 0 && usage !== 'unused' && (
        <p className="media-check t-sm"><Mark agent="juno" />{unusedCount} file{unusedCount === 1 ? ' was' : 's were'} never used in a post.
          <Btn size="sm" variant="ghost" onClick={() => setUsage('unused')}>Show them</Btn>
        </p>
      )}
      {checking && !check.length && <p className="media-check t-sm"><Mark agent="juno" />Nothing left to check. <Btn size="sm" variant="ghost" onClick={() => setChecking(false)}>Show all photos</Btn></p>}
      {here && (
        <div className="media-here">
          <Btn size="sm" variant="ghost" onClick={() => { setFolder(null); setNaming(null) }}><ChevronLeft size={14} />All media</Btn>
          {naming === here.id
            ? <form onSubmit={e => { e.preventDefault(); rename(here.id, new FormData(e.currentTarget).get('name') as string) }}>
                <input className="input" name="name" aria-label="Folder name" defaultValue={here.name} autoFocus onFocus={e => e.target.select()} onBlur={e => rename(here.id, e.target.value)} onKeyDown={e => e.key === 'Escape' && setNaming(null)} />
              </form>
            : <h2 className="media-here-name">{here.name}</h2>}
          <span className="t-sm nowrap">{countIn(here.id)} file{countIn(here.id) === 1 ? '' : 's'}</span>
          {naming !== here.id && <Btn size="sm" variant="ghost" onClick={() => setNaming(here.id)}><PenLine size={14} />Rename</Btn>}
        </div>
      )}
      {!here && !flat && (
        <ul className="media-folders" aria-label="Folders">
          {folders.map(f => (
            <li key={f.id}>
              <button className="media-folder" onClick={() => setFolder(f.id)}>
                <FolderIcon size={18} aria-hidden /><span className="media-meta"><b className="ellipsis">{f.name}</b><span>{countIn(f.id)} file{countIn(f.id) === 1 ? '' : 's'}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {here && !list.length && <p className="t-sm">No photos in this folder yet. Upload one here, or move one in from its panel.</p>}
      {flat && !list.length && <p className="t-sm">Nothing matches. <Btn size="sm" variant="ghost" onClick={() => { setType('all'); setCreator('all'); setUsage('all'); setTag('All'); setQ(''); setChecking(false) }}>Clear the filters</Btn></p>}
      {view === 'list' && list.length > 0 && (
        <div className="table-wrap">
          <table className="table media-table">
            <thead><tr><th scope="col"><span className="sr-only">Select</span></th><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Folder</th><th scope="col" className="num">Size</th><th scope="col">Added</th><th scope="col" className="num">Used</th></tr></thead>
            <tbody>
              {list.map(m => (
                <tr key={m.id}>
                  <td><SelectBox checked={sel.has(m.id)} visible onToggle={sh => sel.toggle(m.id, sh)} label={`Select ${m.title}`} /></td>
                  <td><button className="media-row" onClick={() => setOpen(m)}><span className="media-row-thumb"><Thumb m={m} alt="" /></span><span className="ellipsis">{m.title}</span></button></td>
                  <td>{m.kind === 'video' ? `Video · ${lengthOf(m)}` : 'Photo'}</td>
                  <td>{nameOf(folderOf(s, m)) ?? '—'}</td>
                  <td className="num">{fileSize(sizeOf(m))}</td>
                  <td className="nowrap">{m.added}</td>
                  <td className="num">{useCount(m)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {view === 'grid' && <ul className="media-grid">
        {list.map(m => (
          <li key={m.id} className="media-cell">
            <SelectBox checked={sel.has(m.id)} visible={sel.count > 0} onToggle={sh => sel.toggle(m.id, sh)} label={`Select ${m.title}`} />
            <button className="media-tile" onClick={() => setOpen(m)}>
              <span className="media-photo"><Thumb m={m} /></span>
              <span className="media-meta"><b className="ellipsis">{m.title}</b>{m.kind === 'video' && <span className="nowrap">Video · {lengthOf(m)}</span>}<span className="nowrap">Used {useCount(m)} time{useCount(m) === 1 ? '' : 's'}</span>{endsOf(m) && <span className="media-ends"><CalendarX size={12} aria-hidden />Licence ends {endsOf(m)}</span>}</span>
            </button>
          </li>
        ))}
      </ul>}
      <BulkBar count={sel.count} noun={sel.count > 1 ? 'files selected' : 'file selected'} onClear={sel.clear} actions={[
        { label: 'Move', icon: <FolderInput size={14} />, primary: true, blue: true, items: [
          ...(pick ? [{ heading: 'Juno’s pick' }, { label: nameOf(pick)!, onSelect: () => { move([...sel.selected], pick); sel.clear() } }, 'sep' as const] : []),
          ...folders.filter(f => f.id !== pick).map(f => ({ label: f.name, onSelect: () => { move([...sel.selected], f.id); sel.clear() } })),
          'sep' as const, { label: 'No folder', onSelect: () => { move([...sel.selected]); sel.clear() } },
        ] },
        { label: 'Add a tag', icon: <TagIcon size={14} />, items: tags.filter(x => x !== 'All').map(x => ({ label: x, onSelect: () => addTag(x) })) },
      ]} />
      {open && shownOpen && (() => {
        const ends = ending.find(x => x.media.id === open.id)
        const at = list.findIndex(m => m.id === open.id)
        const info = infoOf(s, open.id)
        const place = placementOf(s, open)
        const applied = info && info.status !== 'suggested' ? info : undefined
        const suggestsFolder = place?.status === 'suggested' && place.folder ? nameOf(place.folder) : undefined
        const checkFolder = place?.status === 'check' ? nameOf(place.folder) : undefined
        const field = (key: 'note' | 'alt', label: string, hint: string) => (
          <textarea className="textarea media-field" rows={2} aria-label={label} placeholder={hint} defaultValue={applied?.[key] ?? ''} key={`${open.id}-${key}-${applied?.[key]}`}
            onBlur={e => { if (e.target.value.trim() !== (applied?.[key] ?? '')) d({ type: 'library/describe', id: open.id, [key]: e.target.value }) }} />
        )
        const addTag = (
          <form onSubmit={e => { e.preventDefault(); if (newTag.trim()) d({ type: 'publishing/mediaTags', id: open.id, tags: [...shownOpen.tags, newTag] }); setNewTag('') }}>
            <input className="input" aria-label="Add a tag" placeholder="Add a tag" value={newTag} onChange={e => setNewTag(e.target.value)} />
          </form>
        )
        return (
          <Sheet open onOpenChange={o => !o && setOpen(null)}
            head={<span className="obj-thumb"><Thumb m={open} alt="" /></span>}
            title={open.title} meta={[`Added ${open.added}`, `Used ${useCount(open)} time${useCount(open) === 1 ? '' : 's'}`]}
            status={ends ? <Pill tone="caution">Licence ends {endsOf(open)}</Pill> : undefined}
            nav={at >= 0 ? { noun: open.kind === 'video' ? 'video' : 'photo', prev: at > 0 ? () => setOpen(list[at - 1]) : undefined, next: at < list.length - 1 ? () => setOpen(list[at + 1]) : undefined } : undefined}
            tools={open.kind !== 'video' && <Tip label="Use in a new post"><Btn variant="ghost" icon size="sm" aria-label="Use in a new post" onClick={() => { nav(`/publishing/new?media=${open.name}`); setOpen(null) }}><SquarePen size={16} /></Btn></Tip>}>
            <div className="obj-panel">
              {ends && (
                <Ask agents={['atlas']} title={`Its licence ends ${endsOf(open)}`} actions={ends.swap && (
                  <Btn variant="primary" onClick={() => d({ type: 'publishing/swapMedia', from: open.name, to: ends.swap!.name })}>Use “{ends.swap.title}” instead</Btn>
                )}>
                  <p>{ends.posts.length} scheduled post{ends.posts.length === 1 ? '' : 's'} still use{ends.posts.length === 1 ? 's' : ''} it after that date.</p>
                </Ask>
              )}
              {(info?.status === 'check' || checkFolder) && (
                <Ask agents={['juno']} title={info?.status === 'check' && checkFolder ? `Juno described this photo and filed it in ${checkFolder}` : checkFolder ? `Juno filed this photo in ${checkFolder}` : 'Juno wrote this note and alt text'}
                  actions={<Btn variant="primary" onClick={() => d({ type: 'library/keep', ids: [open.id] })}>Keep {info?.status === 'check' && checkFolder ? 'all' : checkFolder ? 'it there' : 'them'}</Btn>}>
                  <p>Set to Draft: change a word or the folder below, or keep what she did.</p>
                </Ask>
              )}
              {(info?.status === 'suggested' || suggestsFolder) && (
                <Ask agents={['juno']} title={`Juno suggests ${[info?.status === 'suggested' && 'a note and alt text', suggestsFolder && `the folder ${suggestsFolder}`].filter(Boolean).join(' and ')}`}
                  actions={<Btn variant="primary" onClick={() => d({ type: 'library/keep', ids: [open.id] })}>{suggestsFolder && info?.status !== 'suggested' ? `Move it to ${suggestsFolder}` : 'Use them'}</Btn>}>
                  {info?.status === 'suggested' && <><p>{info.note}</p><p>Alt text: {info.alt}</p></>}
                </Ask>
              )}
              {unusedLevel === 'suggest' && worth.some(x => x.media.id === open.id) && (
                <Ask agents={['juno']} title={`Never used in a post: it fits ${worth.find(x => x.media.id === open.id)!.pillar}`}
                  actions={<Btn onClick={() => d({ type: 'library/toAtlas', ids: [open.id], by: 'you' })}>Send to Atlas</Btn>}>
                  <p>Atlas gets it as an idea, with Juno’s note as the angle.</p>
                </Ask>
              )}
              <ObjectBody
                main={<span className="media-big"><Thumb m={open} alt={open.title} /></span>}
                aside={<><Props rows={[
                  { label: 'Note', value: field('note', 'Note', 'Who, where, which product') },
                  { label: 'Alt text', value: field('alt', 'Alt text', 'What a screen reader says about the photo') },
                  { label: 'Folder', value: (
                    <Menu align="start" trigger={<Btn size="sm" variant="ghost">{nameOf(folderOf(s, open)) ?? 'No folder'}<ChevronDown size={14} /></Btn>}
                      items={[...folders.map(f => ({ label: f.name, onSelect: () => move([open.id], f.id) })), 'sep' as const, { label: 'No folder', onSelect: () => move([open.id]) }]} />
                  ) },
                  { label: 'Type', value: open.kind === 'video' ? `Video · MP4${open.from ? `, converted from ${open.from}` : ''}` : 'Photo' },
                  open.kind === 'video' && { label: 'Length', value: <span className="num">{lengthOf(open)}</span> },
                  open.kind === 'video' && { label: 'Clips', value: open.source ? <Link className="link-btn" to="/video/sources">{clipsOf(open.source) ? `${clipsOf(open.source)} clips in Video` : 'Juno is cutting it in Video'}</Link> : (open.duration ?? 0) <= 90 ? 'Short enough to post as it is' : undefined },
                  { label: 'Size', value: <span className="num">{fileSize(sizeOf(open))}</span> },
                  { label: 'Creator', value: creatorOf(open) },
                  { label: 'Rights', value: open.rights },
                  { label: 'Used in posts', value: <span className="num">{useCount(open)}</span> },
                  { label: 'Added', value: open.added },
                  { label: 'Tags', value: shownOpen.tags.length ? <>{shownOpen.tags.map(t => <span key={t} className="chip">{t}<Btn size="xs" variant="ghost" icon aria-label={`Remove the tag ${t}`} onClick={() => d({ type: 'publishing/mediaTags', id: open.id, tags: shownOpen.tags.filter(x => x !== t) })}><X size={12} /></Btn></span>)}{addTag}</> : undefined, empty: addTag },
                ]} />
                <section className="obj-sec" aria-label="Used in posts">
                  <h3 className="obj-sec-h">Used in posts</h3>
                  {postsUsing(s, open).length ? (
                    <ul className="media-uses">
                      {postsUsing(s, open).map(p => (
                        <li key={p.id}><button className="media-row" onClick={() => { setOpen(null); openPost(p.id) }}>
                          <Net n={p.network} /><span className="ellipsis">{p.text}</span>
                        </button><span className="t-sm nowrap">{STATUS_LABEL[p.status]} · {new Date(p.at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span></li>
                      ))}
                    </ul>
                  ) : <p className="t-sm">{open.used ? `Used ${open.used} time${open.used === 1 ? '' : 's'} before the calendar you see here.` : 'No post uses it yet.'}</p>}
                </section>
                <section className="obj-sec" aria-label="History">
                  <h3 className="obj-sec-h">History</h3>
                  <ul className="media-history t-sm">
                    {historyOf(s, open.id).map(l => (
                      <li key={l.id}><Mark agent={l.agent} /><span>{l.text}{l.status === 'undone' ? ' (undone)' : ''}</span><span className="nowrap">{new Date(l.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span></li>
                    ))}
                    {!historyOf(s, open.id).some(l => l.agent === 'juno' && /^Described|^Filed/.test(l.text)) && infoOf(s, open.id)?.by === 'juno' && (
                      <li><Mark agent="juno" /><span>Described{placementOf(s, open)?.by === 'juno' && folderOf(s, open) ? ` and filed in ${nameOf(folderOf(s, open))}` : ''} by Juno when it came in</span><span className="nowrap">{open.added}</span></li>
                    )}
                    <li><span className="media-history-dot" aria-hidden /><span>Added by {creatorOf(open)}</span><span className="nowrap">{open.added}</span></li>
                  </ul>
                </section></>}
              />
            </div>
          </Sheet>
        )
      })()}
    </div>
  )
}

/** A photo, or a video's poster with a play mark. */
function Thumb({ m, alt = m.title }: { m: Media; alt?: string }) {
  if (m.kind !== 'video') return <Photo name={m.name} alt={alt} />
  const src = m.poster?.startsWith('data:') ? m.poster : `${import.meta.env.BASE_URL}${m.poster ?? ''}`
  return (
    <span className="media-video" role={alt ? 'img' : undefined} aria-label={alt || undefined}>
      {m.poster && <img src={src} alt="" />}
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M8 5v14l11-7z" fill="#fff" /></svg>
    </span>
  )
}
