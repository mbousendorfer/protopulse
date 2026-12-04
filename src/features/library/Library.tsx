// The media library screen (Juno's). Rendered today in Publishing › Media.
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CalendarX, ChevronDown, FolderInput, Tag as TagIcon, ChevronLeft, Folder as FolderIcon, FolderPlus, PenLine, SquarePen, Upload, X } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import { uid } from '../../app/core'
import type { Media } from '../../data/library'
import { Btn, BtnLink, Empty, Field, Mark, MoreMenu, Net, Pill, Pop, SearchField, SectionHead, Seg, Select, Sheet, Tip } from '../../ui'
import { CountBadge } from '../../ui/Feedback'
import { InfoPop } from '../../ui/More'
import { useOpenPost } from '../publishing/Bulk'
import { STATUS_LABEL } from '../publishing/labels'
import { actionOf } from '../../app/core'
import { BulkBar, SelectAll, SelectBox, useSelection } from '../../ui/Selection'
import { Ask, ObjectBody, Props, Section, Timeline, type By, type Line } from '../../ui/ObjectPanel'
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

  // Narrowing: one « Filters ▾ » (type, creator, usage, tag), counted on its button.
  const filterCount = [type !== 'all', creator !== 'all', usage !== 'all', tag !== 'All'].filter(Boolean).length
  const clearAll = () => { setType('all'); setCreator('all'); setUsage('all'); setTag('All'); setQ(''); setChecking(false) }
  // Juno's line: one sentence at a time, its action; the other things she noticed in « N more ▾ ».
  const juno: { text: ReactNode; act: ReactNode; more: string; run: () => void }[] = [
    ...(checking && !check.length ? [{ text: 'Nothing left to check.', act: <Btn size="sm" variant="ghost" onClick={() => setChecking(false)}>Show all photos</Btn>, more: 'Show all photos', run: () => setChecking(false) }] : []),
    ...(check.length ? [{
      text: <>Juno {checkWhat} of {check.length} new photo{check.length === 1 ? '' : 's'}. They wait for your check.</>,
      act: checking
        ? <><Btn size="sm" className="suggested" title="Suggested by Juno" onClick={() => { d({ type: 'library/keep', ids: check.map(m => m.id) }); setChecking(false) }}><Mark agent="juno" />Keep all {check.length}</Btn><Btn size="sm" variant="ghost" onClick={() => setChecking(false)}>Show all photos</Btn></>
        : <Btn size="sm" variant="ghost" onClick={() => setChecking(true)}>Show them</Btn>,
      more: `Show the ${check.length} photo${check.length === 1 ? '' : 's'} to check`, run: () => setChecking(true),
    }] : []),
    ...(unusedLevel === 'draft' && worth.length ? [{
      text: <>Juno picked {worth.length === 1 ? 'an unused photo' : `${worth.length} unused photos`} worth a post: {worth.map(x => `“${x.media.title}” (${x.pillar})`).join(', ')}.</>,
      act: <Btn size="sm" className="suggested" title="Suggested by Juno" onClick={() => d({ type: 'library/toAtlas', ids: worth.map(x => x.media.id), by: 'you' })}><Mark agent="juno" />Send to Atlas</Btn>,
      more: `Send ${worth.length === 1 ? 'the photo' : `${worth.length} photos`} worth a post to Atlas`, run: () => d({ type: 'library/toAtlas', ids: worth.map(x => x.media.id), by: 'you' }),
    }] : []),
    ...(unusedLevel === 'suggest' && unusedCount > 0 && usage !== 'unused' ? [{
      text: <>{unusedCount} file{unusedCount === 1 ? ' was' : 's were'} never used in a post.</>,
      act: <Btn size="sm" variant="ghost" onClick={() => setUsage('unused')}>Show them</Btn>,
      more: `Show the ${unusedCount} never used`, run: () => setUsage('unused'),
    }] : []),
  ]

  return (
    <div className="stack">
      <input ref={file} type="file" accept="image/*,video/*,.mov,.mkv" hidden onChange={e => { picked(e.target.files?.[0]); e.target.value = '' }} />
      {/* One bar (matrix §3): search, Filters, then the order and the view; the page's own actions on the right. */}
      <div className="sl-bar media-bar">
        <div className="row tight media-find">
          <SearchField value={q} onChange={setQ} placeholder="Search media" />
          <Pop align="start" trigger={<button type="button" className="select-btn" aria-label={filterCount ? `Filters, ${filterCount} on` : 'Filters'}>Filters{filterCount > 0 && <CountBadge n={filterCount} />}<ChevronDown size={14} aria-hidden /></button>}>
            <div className="media-filters">
              <Field id="mf-type" label="Type"><Select id="mf-type" label="Type" block value={type} onChange={setType} options={[{ value: 'all', label: 'All types' }, { value: 'photo', label: 'Photos' }, { value: 'video', label: 'Videos' }]} /></Field>
              <Field id="mf-creator" label="Creator"><Select id="mf-creator" label="Creator" block value={creator} onChange={setCreator} options={[{ value: 'all', label: 'Anyone' }, ...creators.map(c => ({ value: c, label: c }))]} /></Field>
              <Field id="mf-usage" label="Usage"><Select id="mf-usage" label="Usage" block value={usage} onChange={setUsage} options={[{ value: 'all', label: 'Used or not' }, { value: 'unused', label: 'Never used' }, { value: 'used', label: 'Used in a post' }]} /></Field>
              <Field id="mf-tag" label="Tag"><Select id="mf-tag" label="Tag" block value={tag} onChange={setTag} options={tags.map(x => ({ value: x, label: x === 'All' ? 'Any tag' : x }))} /></Field>
            </div>
          </Pop>
          {flat && !checking && <Btn size="xs" variant="ghost" onClick={clearAll}>Clear</Btn>}
        </div>
        <div className="row tight media-acts">
          <Select label="Sort" align="end" value={sort} onChange={setSort} options={(Object.keys(SORT_LABEL) as Sort[]).map(k => ({ value: k, label: SORT_LABEL[k] }))} />
          <Seg name="media-view" label="View" size="sm" value={view} onChange={setView} options={[{ value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }]} />
          {!here && !flat && <Btn variant="ghost" onClick={newFolder}><FolderPlus size={14} />New folder</Btn>}
          <Btn variant={forPost ? 'primary' : undefined} onClick={upload}><Upload size={14} />{forPost ? 'Upload the post’s visual' : 'Upload'}</Btn>
        </div>
      </div>
      {error && <p className="row tight t-sm" role="alert"><Pill tone="alert">Not uploaded</Pill>{error}</p>}
      {juno.length > 0 && (
        <p className="media-check t-sm"><Mark agent="juno" /><span>{juno[0].text}</span>{juno[0].act}
          {juno.length > 1 && <MoreMenu label={`${juno.length - 1} more`} align="start" items={juno.slice(1).map(j => ({ label: j.more, onSelect: j.run }))} />}
        </p>
      )}
      {here && (
        <>
          <BtnLink to="/publishing/media" variant="ghost" size="sm" className="self-start" onClick={e => { e.preventDefault(); setFolder(null); setNaming(null) }}><ChevronLeft size={14} />All media</BtnLink>
          {naming === here.id
            ? <form className="media-here" onSubmit={e => { e.preventDefault(); rename(here.id, new FormData(e.currentTarget).get('name') as string) }}>
                <input className="input" name="name" aria-label="Folder name" defaultValue={here.name} autoFocus onFocus={e => e.target.select()} onBlur={e => rename(here.id, e.target.value)} onKeyDown={e => e.key === 'Escape' && setNaming(null)} />
              </form>
            : <SectionHead title={here.name} count={`${countIn(here.id)} file${countIn(here.id) === 1 ? '' : 's'}`} action={<Btn size="sm" variant="ghost" onClick={() => setNaming(here.id)}><PenLine size={14} />Rename</Btn>} />}
        </>
      )}
      {!here && !flat && (
        <ul className="media-folders" aria-label="Folders">
          {folders.map(f => (
            <li key={f.id}>
              <button type="button" className="media-folder" onClick={() => setFolder(f.id)}>
                <FolderIcon size={18} aria-hidden /><span className="media-meta"><b className="ellipsis">{f.name}</b><span>{countIn(f.id)} file{countIn(f.id) === 1 ? '' : 's'}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {list.length > 0 && <div className="row tight t-sm muted media-count"><SelectAll sel={sel} label="Select all files shown" /><span>{list.length} file{list.length === 1 ? '' : 's'}{here ? '' : flat ? ' match' : ' in no folder'}</span></div>}
      {here && !list.length && <Empty inline title="No photos in this folder yet." body="Upload one here, or move one in from its panel." />}
      {flat && !list.length && <Empty inline title="Nothing matches." action={<Btn size="xs" variant="ghost" onClick={clearAll}>Clear the filters</Btn>} />}
      {view === 'list' && list.length > 0 && (
        <div className="table-wrap">
          <table className="table media-table">
            <thead><tr><th scope="col"><span className="sr-only">Select</span></th><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Folder</th><th scope="col" className="num">Size</th><th scope="col">Added</th><th scope="col" className="num">Used</th></tr></thead>
            <tbody>
              {list.map(m => (
                <tr key={m.id}>
                  <td><SelectBox checked={sel.has(m.id)} visible onToggle={sh => sel.toggle(m.id, sh)} label={`Select ${m.title}`} /></td>
                  <td><button type="button" className="media-row" onClick={() => setOpen(m)}><span className="media-row-thumb"><Thumb m={m} alt="" /></span><span className="ellipsis">{m.title}</span></button></td>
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
            <button type="button" className="media-tile" onClick={() => setOpen(m)}>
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
        const addTagForm = (
          <form className="media-tag-add" onSubmit={e => { e.preventDefault(); if (newTag.trim()) d({ type: 'publishing/mediaTags', id: open.id, tags: [...shownOpen.tags, newTag] }); setNewTag('') }}>
            <input className="input" aria-label="Add a tag" placeholder="Add a tag" value={newTag} onChange={e => setNewTag(e.target.value)} />
          </form>
        )
        // What waits on Sam about this file, in one Ask: the first thing as its title, each with its one action.
        const asks: { agent: 'atlas' | 'juno'; title: string; body?: ReactNode; act: (primary: boolean) => ReactNode }[] = [
          ...(ends ? [{ agent: 'atlas' as const, title: `Its licence ends ${endsOf(open)}`, body: <>{ends.posts.length} scheduled post{ends.posts.length === 1 ? '' : 's'} still use{ends.posts.length === 1 ? 's' : ''} it after that date.</>,
            act: (p: boolean) => ends.swap && <Btn key="swap" variant={p ? 'primary' : undefined} onClick={() => d({ type: 'publishing/swapMedia', from: open.name, to: ends.swap!.name })}>Use “{ends.swap.title}” instead</Btn> }] : []),
          ...(info?.status === 'check' || checkFolder ? [{ agent: 'juno' as const, title: info?.status === 'check' && checkFolder ? `Juno described this photo and filed it in ${checkFolder}` : checkFolder ? `Juno filed this photo in ${checkFolder}` : 'Juno wrote this note and alt text',
            body: <>Set to Draft: change a word or the folder below, or keep what she did.</>,
            act: (p: boolean) => <Btn key="keep" variant={p ? 'primary' : undefined} onClick={() => d({ type: 'library/keep', ids: [open.id] })}>Keep {info?.status === 'check' && checkFolder ? 'all' : checkFolder ? 'it there' : 'them'}</Btn> }] : []),
          ...(info?.status === 'suggested' || suggestsFolder ? [{ agent: 'juno' as const, title: `Juno suggests ${[info?.status === 'suggested' && 'a note and alt text', suggestsFolder && `the folder ${suggestsFolder}`].filter(Boolean).join(' and ')}`,
            body: info?.status === 'suggested' ? <>{info.note} Alt text: {info.alt}</> : undefined,
            act: (p: boolean) => <Btn key="use" variant={p ? 'primary' : undefined} onClick={() => d({ type: 'library/keep', ids: [open.id] })}>{suggestsFolder && info?.status !== 'suggested' ? `Move it to ${suggestsFolder}` : 'Use them'}</Btn> }] : []),
          ...(unusedLevel === 'suggest' && worth.some(x => x.media.id === open.id) ? [{ agent: 'juno' as const, title: `Never used in a post: it fits ${worth.find(x => x.media.id === open.id)!.pillar}`,
            body: <>Atlas gets it as an idea, with Juno’s note as the angle.</>,
            act: (p: boolean) => <Btn key="atlas" variant={p ? 'primary' : undefined} onClick={() => d({ type: 'library/toAtlas', ids: [open.id], by: 'you' })}>Send to Atlas</Btn> }] : []),
        ]
        const history: Line[] = [
          { text: `Added by ${creatorOf(open)} · ${open.added}` },
          ...(!historyOf(s, open.id).some(l => l.agent === 'juno' && /^Described|^Filed/.test(l.text)) && infoOf(s, open.id)?.by === 'juno'
            ? [{ by: 'juno' as const, text: `Described${placementOf(s, open)?.by === 'juno' && folderOf(s, open) ? ` and filed in ${nameOf(folderOf(s, open))}` : ''} by Juno when it came in` }] : []),
          ...[...historyOf(s, open.id)].reverse().map(l => ({ at: l.at, by: l.agent as By, text: `${l.text}${l.status === 'undone' ? ' (undone)' : ''}` })),
        ]
        return (
          <Sheet open onOpenChange={o => !o && setOpen(null)}
            head={<span className="obj-thumb"><Thumb m={open} alt="" /></span>}
            title={open.title} meta={[`Added ${open.added}`, `Used ${useCount(open)} time${useCount(open) === 1 ? '' : 's'}`]}
            status={ends ? <Pill tone="caution">Licence ends {endsOf(open)}</Pill> : undefined}
            nav={at >= 0 ? { noun: open.kind === 'video' ? 'video' : 'photo', prev: at > 0 ? () => setOpen(list[at - 1]) : undefined, next: at < list.length - 1 ? () => setOpen(list[at + 1]) : undefined } : undefined}
            tools={open.kind !== 'video' && <Tip label="Use in a new post"><Btn variant="ghost" icon size="sm" aria-label="Use in a new post" onClick={() => { nav(`/publishing/new?media=${open.name}`); setOpen(null) }}><SquarePen size={16} /></Btn></Tip>}>
            <div className="obj-panel">
              {asks.length > 0 && (
                <Ask agents={[...new Set(asks.map(a => a.agent))]} title={asks[0].title} actions={<>{asks.map((a, i) => a.act(i === 0))}</>}>
                  {asks[0].body && <p>{asks[0].body}</p>}
                  {asks.slice(1).map(a => <p key={a.title}><b>{a.title}.</b>{a.body && <> {a.body}</>}</p>)}
                </Ask>
              )}
              <ObjectBody
                main={<span className="media-big"><Thumb m={open} alt={open.title} /></span>}
                aside={<><Props rows={[
                  { label: 'Note', value: <SavedField key={`${open.id}-note-${applied?.note}`} label="Note" hint="Who, where, which product" value={applied?.note ?? ''} onSave={v => d({ type: 'library/describe', id: open.id, note: v })} /> },
                  { label: 'Alt text', value: <SavedField key={`${open.id}-alt-${applied?.alt}`} label="Alt text" hint="What a screen reader says about the photo" value={applied?.alt ?? ''} onSave={v => d({ type: 'library/describe', id: open.id, alt: v })} /> },
                  { label: 'Folder', value: (
                    <Select label="Folder" value={folderOf(s, open) ?? ''} onChange={v => move([open.id], v || undefined)}
                      options={[...folders.map(f => ({ value: f.id, label: f.name })), { value: '', label: 'No folder' }]} />
                  ) },
                  { label: 'Tags', value: shownOpen.tags.length ? <span className="pub-labels">{shownOpen.tags.map(t => <Btn key={t} size="xs" aria-label={`Remove the tag ${t}`} onClick={() => d({ type: 'publishing/mediaTags', id: open.id, tags: shownOpen.tags.filter(x => x !== t) })}>{t}<X size={12} aria-hidden /></Btn>)}{addTagForm}</span> : undefined, empty: addTagForm },
                ]} />
                {/* The file's facts: one click away (a popover inside the sheet, matrix §13). */}
                <InfoPop label="File details">
                  <dl className="obj-props">
                    <div><dt>Type</dt><dd>{open.kind === 'video' ? `Video · MP4${open.from ? `, converted from ${open.from}` : ''}` : 'Photo'}</dd></div>
                    {open.kind === 'video' && <div><dt>Length</dt><dd className="num">{lengthOf(open)}</dd></div>}
                    {open.kind === 'video' && <div><dt>Clips</dt><dd>{open.source ? <Link to="/video/sources">{clipsOf(open.source) ? `${clipsOf(open.source)} clips in Video` : 'Juno is cutting it in Video'}</Link> : (open.duration ?? 0) <= 90 ? 'Short enough to post as it is' : 'None'}</dd></div>}
                    <div><dt>Size</dt><dd className="num">{fileSize(sizeOf(open))}</dd></div>
                    <div><dt>Creator</dt><dd>{creatorOf(open)}</dd></div>
                    <div><dt>Rights</dt><dd>{open.rights}</dd></div>
                    <div><dt>Added</dt><dd>{open.added}</dd></div>
                  </dl>
                </InfoPop>
                <Section title="Used in posts">
                  {postsUsing(s, open).length ? (
                    <ul className="media-uses">
                      {postsUsing(s, open).map(p => (
                        <li key={p.id}><button type="button" className="media-row" onClick={() => { setOpen(null); openPost(p.id) }}>
                          <Net n={p.network} /><span className="ellipsis">{p.text}</span>
                        </button><span className="t-sm nowrap">{STATUS_LABEL[p.status]} · {new Date(p.at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span></li>
                      ))}
                    </ul>
                  ) : <Empty inline title={open.used ? `Used ${open.used} time${open.used === 1 ? '' : 's'} before the calendar you see here.` : 'No post uses it yet.'} />}
                </Section>
                <Timeline lines={history} /></>}
              />
            </div>
          </Sheet>
        )
      })()}
    </div>
  )
}

/** A note or alt text: saved when you leave the field, and it says so. */
function SavedField({ label, hint, value, onSave }: { label: string; hint: string; value: string; onSave: (v: string) => void }) {
  const [state, setState] = useState<'idle' | 'typing' | 'saved'>('idle')
  return (
    <span className="media-field-wrap">
      <textarea className="textarea media-field" rows={2} aria-label={label} placeholder={hint} defaultValue={value}
        onChange={() => setState('typing')}
        onBlur={e => { if (e.target.value.trim() !== value) { onSave(e.target.value); setState('saved') } else if (state === 'typing') setState('idle') }} />
      <span className="t-xs muted" aria-live="polite">{state === 'typing' ? 'Saves when you leave the field' : state === 'saved' ? 'Saved' : ''}</span>
    </span>
  )
}

/** A photo, or a video's poster with a play mark. */
function Thumb({ m, alt = m.title }: { m: Media; alt?: string }) {
  if (m.kind !== 'video') return <Photo name={m.name} alt={alt} />
  const src = m.poster?.startsWith('data:') ? m.poster : `${import.meta.env.BASE_URL}${m.poster ?? ''}`
  return (
    <span className="media-video" role={alt ? 'img' : undefined} aria-label={alt || undefined}>
      {m.poster && <img src={src} alt="" />}
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M8 5v14l11-7z" fill="var(--on-media)" /></svg>
    </span>
  )
}
