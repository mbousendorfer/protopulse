// The full-page clip editor: the clip's head, then the transcript on the left, the frame in the middle, the inspector on the
// right, the timeline below. It owns its edit history: ⌘Z here is the editor's (matrix §7, `data-own-undo`).
import { useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Check, Download, Lock, Pause, Play, Redo2, Scissors, Send, TriangleAlert, Undo2 } from 'lucide-react'
import type { Network } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { hhmm } from '../../app/time'
import { actionOf, uid } from '../../app/core'
import { NETWORK_LABEL } from '../../data/agents'
import { BROLL, PEOPLE, TRANSCRIPT, speakerName, type Source } from '../../data/video'
import { campaignFor, canTrial, flopOf, holdReason, noRelease, recutFromDrop, recutOf, unreleased } from './slice'
import { LineChart } from '../../ui/charts'
import { BANNED } from '../../data/playbook'
import { Btn, BtnLink, Empty, Field, Mark, Meter, Metrics, Net, PageHead, Pill, RadioCards, SectionHead, Seg, Suggests, Switch, Tabs, Thinking, Tip } from '../../ui'
import { InfoPop, Why } from '../../ui/More'
import { InlineConfirm } from '../../ui/Feedback'
import { Props } from '../../ui/ObjectPanel'
import { checkPost } from '../publishing/checks'
import { diffWords, type DiffPart } from '../publishing/ideasModel'
import {
  holdOf, LANG_LABEL, LANGS, NETWORK_FIT, NET_SPEC, SCORE_LABEL, buildVersions, versionFor, versionIssues, versionOf, applyAsk, captionLines, captionSlips, coverFrames, coverText, shortsTitle, clipPosts, clipText, extend, fillers, fitsLength, lengthSpec, removeFillers, rescore, silenceSaved, slipLabel,
  silences, toSRT, wordText, hasNumber, numberWins, trialPair, winnerOf, type Captions, type Clip, type Frame as FrameMode, type Lang, type ScoreKey,
} from './model'
import { Frame, usePlayback, type Playback } from './Player'
import Timeline from './Timeline'
import { Group, LABEL, MUSIC_OPTIONS, PER_LINE, TemplatePicker, SwatchPicker } from './BrandKit'
import { CoverFrame, brollIdeas, fmt, focusAt, useClip } from './parts'
import { ClipSkip } from './Page'

const STATUS: Record<Clip['status'], string> = { ready: 'Ready to review', sent: 'Sent to Atlas', published: 'Published', snoozed: 'Back tomorrow 08:00', dismissed: 'Dismissed', trial: 'On trial on Reels' }
const CLIP_NETWORKS: Network[] = ['tiktok', 'instagram', 'youtube', 'linkedin', 'facebook']
const typing = (e: KeyboardEvent) => !!(e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], [role="menu"]'))
const k1 = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${n}`)

type Edit = (p: Partial<Clip>) => void

export default function Editor({ id }: { id: string }) {
  const found = useClip(id)
  const nav = useNavigate()
  if (!found) return <div className="page"><Empty title="This clip is gone" body="It may have been cleared by a reset." action={<Btn variant="primary" className="blue" onClick={() => nav('/video')}>Back to clips</Btn>} /></div>
  return <EditorBody clip={found.clip} source={found.source} />
}

function EditorBody({ clip, source }: { clip: Clip; source: Source }) {
  const { s, d } = useStore()
  const pb = usePlayback(clip, source)
  const [sel, setSel] = useState<[number, number] | null>(null)
  const [pane, setPane] = useState<'transcript' | 'edit'>('edit')
  const [safe, setSafe] = useState(false)
  const edit: Edit = patch => d({ type: 'video/edit', id: clip.id, patch })
  const score = rescore(clip, pb.tr)
  const canUndo = s.video.editor.clip === clip.id && s.video.editor.past.length > 0
  const canRedo = s.video.editor.clip === clip.id && s.video.editor.future.length > 0
  // Which version the frame shows: the clip as framed, or one network's version.
  const [pick, setView] = useState<'all' | Network>('all')
  const view = pick !== 'all' && clip.post.networks.includes(pick) ? pick : 'all'
  const version = view === 'all' ? undefined : versionOf(clip, view)
  const shown = version ? { ...clip, aspect: version.aspect, captions: { ...clip.captions, y: version.y } } : clip

  useEffect(() => { d({ type: 'video/open', id: clip.id }) }, [clip.id, d])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typing(e)) return
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); d({ type: e.shiftKey ? 'video/redo' : 'video/undo' }); return }
      if (mod || e.altKey) return
      if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); pb.toggle() }
      if ((e.key === 'Backspace' || e.key === 'Delete') && sel) { e.preventDefault(); cutSelection() }
      if (e.key === 'Escape') setSel(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const selected = sel ? pb.tr.words.filter(w => w.i >= Math.min(...sel) && w.i <= Math.max(...sel)).map(w => w.i) : []
  const cutSelection = () => {
    if (!selected.length) return
    const all = selected.every(i => clip.cut.includes(i))
    edit({ cut: all ? clip.cut.filter(i => !selected.includes(i)) : [...new Set([...clip.cut, ...selected])].sort((a, b) => a - b) })
  }

  return (
    // The dock leaves ⌘Z to this screen's own history (matrix §7); its notice keeps its Undo button for sends.
    <div className={`editor pane-${pane}`} data-own-undo>
      <ClipHead clip={clip} source={source} score={score} />
      <div className="ed-panes">
        <Tabs value={pane} onChange={setPane} items={[{ value: 'transcript', label: 'Transcript' }, { value: 'edit', label: 'Edit' }]} />
      </div>

      <TranscriptPanel clip={clip} pb={pb} sel={sel} setSel={setSel} selected={selected} onCut={cutSelection} edit={edit} />

      <section className="ed-stage" aria-label="Preview">
        {clip.post.networks.length > 1 && (
          <Seg name="version" size="sm" label="Version" value={view} onChange={setView} options={[{ value: 'all', label: 'All' }, ...clip.post.networks.map(n => ({ value: n, label: NETWORK_FIT[n] ?? NETWORK_LABEL[n] }))]} />
        )}
        <div className="ed-frame-wrap"><Frame clip={shown} source={source} pb={pb} safe={safe && view !== 'all' ? NET_SPEC[view] ?? true : safe} outro={s.video.kit.outro} /></div>
        <div className="ed-transport">
          <Btn icon variant="ghost" onClick={pb.toggle} aria-label={pb.playing ? 'Pause' : 'Play'} kbd="Space">{pb.playing ? <Pause size={18} /> : <Play size={18} />}</Btn>
          <span className="mono t-sm">{fmt(pb.t)} / {fmt(pb.total)}</span>
          <span className="spacer" />
          {/* Undo and redo belong to the edits, so they sit with the frame, not with the send decision. */}
          <Tip label="Undo the last edit"><Btn variant="ghost" icon size="sm" disabled={!canUndo} onClick={() => d({ type: 'video/undo' })} aria-label="Undo" kbd="⌘Z"><Undo2 size={16} /></Btn></Tip>
          <Tip label="Redo"><Btn variant="ghost" icon size="sm" disabled={!canRedo} onClick={() => d({ type: 'video/redo' })} aria-label="Redo" kbd="⇧⌘Z"><Redo2 size={16} /></Btn></Tip>
        </div>
        {pb.elements}
      </section>

      <Inspector clip={clip} pb={pb} edit={edit} score={score} view={view} safe={safe} setSafe={setSafe} />

      <div className="ed-timeline"><Timeline clip={clip} source={source} pb={pb} onEdit={edit} /></div>
    </div>
  )
}

/* ---------- The clip's head ---------- */

/**
 * The object page head (matrix §2): back to the clips, the title (rename in place), one status, a « · » line with Virality
 * (its parts behind the number), then the decision on the right. A held clip says why under the head with its fix as the
 * one primary; Send waits, disabled.
 */
function ClipHead({ clip, source, score }: { clip: Clip; source: Source; score: ReturnType<typeof rescore> }) {
  const { s, d } = useStore()
  const open = clip.status === 'ready' || clip.status === 'snoozed'
  const held = open ? holdReason(s, clip) : undefined
  const who = held ? unreleased(s, clip) : []
  const flop = flopOf(s, clip) && !recutOf(s, clip) ? flopOf(s, clip) : undefined
  const status = held ? <Pill tone="caution">Held</Pill>
    : flop ? <Pill tone="caution">Below usual</Pill>
    : <Pill tone={clip.status === 'sent' || clip.status === 'published' ? 'ok' : undefined}>{STATUS[clip.status]}</Pill>
  return (
    <div className="ed-head">
      <PageHead back={{ to: `/video${clip.source ? `?source=${clip.source}` : ''}`, label: 'Clips' }} status={status}
        title={<input className="ed-title-input" defaultValue={clip.title} key={clip.title} aria-label="Clip title" onBlur={e => { const v = e.target.value.trim(); if (v && v !== clip.title) d({ type: 'video/edit', id: clip.id, patch: { title: v } }) }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} />}
        meta={[
          <>From <Link to={`/video/sources/${source.id}`}>{source.title}</Link></>,
          <Why agent="juno" label={`Virality ${score.total}`} title={`Why Virality ${score.total}`}><ScoreWhy score={score} /></Why>,
          clip.stats && <><b className="num">{k1(clip.stats.views)}</b> views</>,
          clip.stats && `${clip.stats.er}% engagement`,
          clip.stats?.retention !== undefined && `${clip.stats.retention}% retention`,
        ]}>
        {open && <ClipSkip c={clip} size="md" />}
        {flop && <Btn variant="primary" onClick={() => d({ type: 'video/recut', id: clip.id })}>Recut</Btn>}
        {open && <Btn variant={held ? undefined : 'primary'} disabled={!!held} title={held ? 'Juno sends it once the hold is fixed' : undefined} onClick={() => d({ type: 'video/send', ids: [clip.id] })}>Send to Atlas</Btn>}
        {clip.status === 'sent' && <BtnLink to="/publishing/calendar">Open the calendar<ArrowUpRight size={14} /></BtnLink>}
      </PageHead>
      {held && (
        <div className="vd-held" role="status">
          <p><b>Not going out:</b> {held}.{!who.length && ' Trim it in the transcript or on the timeline to fit.'}</p>
          {who.map((p, i) => <Btn key={p} variant={i === 0 ? 'primary' : undefined} size="sm" onClick={() => d({ type: 'video/release', person: p, signed: true })}>{PEOPLE[p].name}’s release is signed</Btn>)}
        </div>
      )}
      {flop && <p className="vd-held"><span>{Math.round(flop.share * 100)}% of your {NETWORK_FIT[flop.net] ?? flop.net} average views. Juno recuts it with the product first.</span></p>}
    </div>
  )
}

/* ---------- Transcript ---------- */

function TranscriptPanel({ clip, pb, sel, setSel, selected, onCut, edit }: {
  clip: Clip; pb: Playback; sel: [number, number] | null; setSel: (s: [number, number] | null) => void; selected: number[]; onCut: () => void; edit: Edit
}) {
  const { tr } = pb
  const [mode, setMode] = useState<'none' | 'fix' | 'voice' | 'confirm'>('none')
  const [text, setText] = useState('')
  const words = tr.words.filter(w => w.s >= clip.start - 0.01 && w.e <= clip.end + 0.01)
  const cut = new Set(clip.cut)
  const fill = fillers(clip, tr)
  const sil = silences(clip, tr)
  const slips = captionSlips(clip, tr)
  const silAfter = new Map(sil.map(g => [g.at, g.dur]))
  const before = tr.sentences.filter(x => x.e <= clip.start + 0.01).at(-1)
  const after = tr.sentences.find(x => x.s >= clip.end - 0.01)
  const activeWord = words.find(w => pb.src >= w.s && pb.src < w.e + 0.1)?.i
  const allCut = selected.length > 0 && selected.every(i => cut.has(i))
  const speaker = (i: number) => tr.sentences[tr.words[i].sent]?.speaker
  const who = speakerName
  const pick = (i: number, shift: boolean) => {
    setMode('none')
    setSel(shift && sel ? [sel[0], i] : [i, i])
    pb.seekSource(tr.words[i].s)
  }
  const start = (m: 'fix' | 'voice') => { setMode(m); setText(selected.map(i => wordText(clip, tr.words[i])).join(' ')) }
  const apply = () => {
    const v = text.trim()
    if (!v || !selected.length) return
    if (mode === 'fix') edit({ fixes: { ...clip.fixes, [selected[0]]: v } })
    if (mode === 'confirm') edit({ overdub: { ...clip.overdub, ...Object.fromEntries(selected.map((i, k) => [i, k === 0 ? v : ''])) } })
    setMode('none'); setSel(null)
  }
  // Re-voicing changes what someone says: the words first, then Sam confirms it (matrix §7, InlineConfirm).
  const submit = (e: FormEvent) => { e.preventDefault(); if (mode === 'voice') { if (text.trim()) setMode('confirm') } else apply() }
  let lastSent = -1
  return (
    <section className="ed-transcript" aria-label="Transcript">
      <div className="ed-tools">
        <Btn size="sm" disabled={!fill.length} onClick={() => edit(removeFillers(clip, tr))}><Scissors size={14} />{fill.length ? `Remove ${fill.length} filler${fill.length > 1 ? 's' : ''}` : 'No fillers'}</Btn>
        <Btn size="sm" disabled={!sil.length} onClick={() => edit({ trimGaps: true })}>{sil.length ? `Remove ${sil.length} pause${sil.length > 1 ? 's' : ''} · ${silenceSaved(clip, tr).toFixed(1)} s` : clip.trimGaps ? 'Pauses removed' : 'No long pauses'}</Btn>
        {clip.trimGaps && <Btn size="sm" variant="ghost" onClick={() => edit({ trimGaps: false })}>Keep the pauses</Btn>}
      </div>
      {selected.length > 0 && (
        <div className="ed-sel" role="toolbar" aria-label="Selected words">
          <b className="num">{selected.length} word{selected.length > 1 ? 's' : ''}</b>
          <Btn size="xs" onClick={onCut}>{allCut ? 'Restore' : 'Delete'}</Btn>
          {selected.length === 1 && <Btn size="xs" variant="ghost" onClick={() => start('fix')}>Fix spelling</Btn>}
          <Btn size="xs" variant="ghost" onClick={() => start('voice')}><Lock size={12} />Change the words</Btn>
          <Btn size="xs" variant="ghost" onClick={() => setSel(null)}>Clear</Btn>
        </div>
      )}
      {(mode === 'fix' || mode === 'voice') && (
        <form className="ed-fix" onSubmit={submit}>
          <Field id="ed-fix-text" label={mode === 'fix' ? 'Corrected spelling' : 'New words'} hint={mode === 'fix' ? 'Changes the caption only. The voice stays as it is.' : `Juno re-voices them in ${who(speaker(selected[0]))}’s voice, never on her own.`}>
            <span className="row tight nowrap">
              <input id="ed-fix-text" className="input grow" autoFocus value={text} onChange={e => setText(e.target.value)} />
              <Btn type="submit" size="sm" disabled={!text.trim()}>{mode === 'fix' ? 'Fix' : 'Re-voice…'}</Btn>
              <Btn size="sm" variant="ghost" onClick={() => setMode('none')}>Cancel</Btn>
            </span>
          </Field>
        </form>
      )}
      {mode === 'confirm' && (
        <div className="ed-fix">
          <InlineConfirm confirm="Re-voice" onConfirm={apply} onCancel={() => setMode('voice')}>
            Juno says “{text.trim()}” in {who(speaker(selected[0]))}’s voice instead. Only you can confirm it.
          </InlineConfirm>
        </div>
      )}
      <div className="ed-words">
        {before && <button className="link-btn ed-extend" onClick={() => edit(extend(clip, tr, 'start', -1))}>Start earlier: “{before.text.slice(0, 48)}{before.text.length > 48 ? '…' : ''}”</button>}
        <p>
          {words.map(w => {
            const sp = tr.sentences[w.sent]?.speaker
            const head = w.sent !== lastSent && sp
            lastSent = w.sent
            const inSel = selected.includes(w.i)
            return (
              <span key={w.i}>
                {head && <b className="ed-speaker">{who(sp)}</b>}
                <button className={`ed-w ${cut.has(w.i) ? 'cut' : ''} ${w.filler ? 'filler' : ''} ${inSel ? 'sel' : ''} ${activeWord === w.i ? 'now' : ''} ${clip.fixes[w.i] ? 'fixed' : ''} ${w.i in slips ? 'flag' : ''} ${w.i in clip.overdub ? 'voiced' : ''}`}
                  onClick={e => pick(w.i, e.shiftKey)} aria-pressed={inSel} title={w.filler ? 'Filler word' : clip.fixes[w.i] ? `Caption fixed: heard “${clip.heard?.[w.i] ?? w.w}”` : w.i in slips ? `Juno: the Playbook says “${slips[w.i]}”` : w.i in clip.overdub ? `Re-voiced: was “${w.w}”` : undefined}>
                  {w.i in clip.overdub ? clip.overdub[w.i] || '·' : wordText(clip, w)}
                </button>
                {silAfter.has(w.e) && <> <Pill tone="caution">{silAfter.get(w.e)!.toFixed(1)} s pause</Pill></>}{' '}
              </span>
            )
          })}
        </p>
        {after && <button className="link-btn ed-extend" onClick={() => edit(extend(clip, tr, 'end', 1))}>End later: “{after.text.slice(0, 48)}{after.text.length > 48 ? '…' : ''}”</button>}
        <div className="row tight">
          <Btn size="xs" variant="ghost" onClick={() => edit(extend(clip, tr, 'start', 1))}>Start one sentence later</Btn>
          <Btn size="xs" variant="ghost" onClick={() => edit(extend(clip, tr, 'end', -1))}>End one sentence sooner</Btn>
        </div>
      </div>
    </section>
  )
}

/* ---------- Inspector ---------- */

/** A published clip: where viewers left, Iris's numbers named, the sentence at the drop, and a cut that starts there. */
function ResultsTab({ clip, pb }: { clip: Clip; pb: Playback }) {
  const { s, d } = useStore()
  const h = holdOf(clip, pb.tr, clip.stats!)
  const mm = (x: number) => `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, '0')}`
  const recut = s.video.clips.find(x => x.recutOf === clip.id && x.status !== 'dismissed')
  const can = !recut && !!recutFromDrop(s, clip)
  const lost = h.drop && Math.round((1 - h.drop.after / h.drop.before) * 100)
  return (
    <div className="stack">
      <LineChart h={140} label={`Viewers still watching “${clip.title}”, second by second`} labels={h.curve.map((_, i) => mm(i))} format={v => `${v}%`}
        series={[{ name: 'Still watching', data: h.curve, color: 'var(--chart)' }]} />
      <Metrics items={[
        { label: 'Views', value: k1(clip.stats!.views) },
        { label: 'Average time watched', value: mm(h.avgWatched) },
        { label: 'Completion rate', value: `${h.completion}%` },
      ]} />
      <p className="t-sm">
        <InfoPop label="All the numbers">
          <Metrics items={[
            { label: 'Still watching at 3 s', value: `${h.at3}%` },
            { label: 'Watched fully', value: k1(h.fully) },
            { label: 'Replays', value: k1(h.replays) },
          ]} />
          <p className="muted">Views and retention are Iris’s; the curve is how Juno reads them.</p>
        </InfoPop>
      </p>
      {h.drop && (
        <section className="stack" aria-labelledby="ed-drop-h">
          <SectionHead as="h3" id="ed-drop-h" title="Where viewers left" />
          <p><b>{lost}% of the viewers still there left at {mm(h.drop.at)}</b>, when this starts:</p>
          <blockquote className="ed-quote">“{h.drop.sentence}”</blockquote>
          <Btn size="sm" variant="ghost" className="self-start" onClick={() => pb.seek(Math.max(0, h.drop!.at - 1))}><Play size={14} />Play from {mm(Math.max(0, h.drop.at - 1))}</Btn>
          {recut ? <Link className="link-btn t-sm" to={`/video/clips/${recut.id}`}>{recut.status === 'ready' ? 'New cut to review' : 'New cut sent'}</Link>
            : can ? <Suggests agent="juno"><Btn size="sm" onClick={() => d({ type: 'video/recutFrom', id: clip.id })}>Recut from {mm(h.drop.at)}</Btn></Suggests>
            : <Empty inline title="Not enough video after it for a 15 s clip." />}
        </section>
      )}
    </div>
  )
}

type InspTab = 'results' | 'captions' | 'layout' | 'hook' | 'audio' | 'post'

/** A slider in a `Field`: previews while you drag, saves once when you let go. The value is said next to the label. */
function CommitRange({ value, min, max, step = 1, label, onCommit, format }: { value: number; min: number; max: number; step?: number; label: string; onCommit: (v: number) => void; format?: (v: number) => string }) {
  const id = useId()
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  const commit = () => { if (v !== value) onCommit(v) }
  return (
    <Field id={id} label={<span className="ed-range-label">{label}<span className="num">{format ? format(v) : v}</span></span>}>
      <input id={id} className="ed-range" type="range" min={min} max={max} step={step} value={v} onChange={e => setV(+e.target.value)} onPointerUp={commit} onKeyUp={commit} onBlur={commit} aria-valuetext={format?.(v)} />
    </Field>
  )
}

function Inspector({ clip, pb, edit, score, view, safe, setSafe }: {
  clip: Clip; pb: Playback; edit: Edit; score: ReturnType<typeof rescore>; view: 'all' | Network; safe: boolean; setSafe: (v: boolean) => void
}) {
  const out = clip.status === 'published' && !!clip.stats
  const [tab, setTab] = useState<InspTab>(out ? 'results' : 'captions')
  return (
    <section className="ed-inspector" aria-label="Edit">
      <Tabs value={tab} onChange={setTab} items={[
        ...(out ? [{ value: 'results' as const, label: 'Results' }] : []),
        { value: 'captions', label: 'Captions' }, { value: 'layout', label: 'Layout' }, { value: 'hook', label: 'Hook' },
        { value: 'audio', label: 'Audio' }, { value: 'post', label: 'Post' },
      ]} />
      <div className="ed-insp-body">
        {tab === 'results' && out && <ResultsTab clip={clip} pb={pb} />}
        {tab === 'captions' && <CaptionsTab clip={clip} pb={pb} edit={edit} />}
        {tab === 'layout' && <LayoutTab clip={clip} pb={pb} edit={edit} view={view} safe={safe} setSafe={setSafe} />}
        {tab === 'hook' && <HookTab clip={clip} edit={edit} />}
        {tab === 'audio' && <AudioTab clip={clip} pb={pb} edit={edit} />}
        {tab === 'post' && <PostTab clip={clip} edit={edit} score={score} dur={pb.total} />}
      </div>
      <AskJuno clip={clip} pb={pb} edit={edit} />
    </section>
  )
}

/** Everything about the words on screen: Juno's spelling fixes first, then the style, then the language and the file. */
function CaptionsTab({ clip, pb, edit }: { clip: Clip; pb: Playback; edit: Edit }) {
  const c = clip.captions
  const cap = (p: Partial<Captions>) => edit({ captions: { ...c, ...p } })
  const langs: Lang[] = ['en', ...clip.audio.dubs]
  const slips = captionSlips(clip, pb.tr)
  const slipIdx = Object.keys(slips).map(Number)
  const download = () => {
    const blob = new Blob([toSRT(captionLines(clip, pb.tr))], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${clip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${clip.audio.lang}.srt`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <div className="stack">
      {slipIdx.length > 0 && (
        <Suggests agent="juno" label={<>Juno flags {slipIdx.length === 1 ? 'a caption' : `${slipIdx.length} captions`}: {[...new Set(slipIdx.map(i => slipLabel(clip.heard![i], slips[i])))].join(', ')}, as the Playbook spells it.</>}>
          <Btn size="sm" onClick={() => edit({ fixes: { ...clip.fixes, ...slips } })}>Fix {slipIdx.length === 1 ? 'it' : 'them'}</Btn>
        </Suggests>
      )}
      <TemplatePicker name={`tpl-${clip.id}`} value={c.template} captions={c} onChange={template => cap({ template })} />
      <Group id="ed-font-l" label="Font"><Seg name="font" size="sm" label="Font" value={c.font} onChange={font => cap({ font })} options={[{ value: 'sans', label: 'Sans' }, { value: 'condensed', label: 'Condensed' }, { value: 'serif', label: 'Serif' }]} /></Group>
      <CommitRange label="Size" min={4} max={11} value={c.size} onCommit={size => cap({ size })} />
      <Group id="ed-pos-l" label="Position"><Seg name="pos" size="sm" label="Caption position" value={c.y <= 30 ? 'top' : c.y <= 60 ? 'middle' : 'bottom'} onChange={v => cap({ y: v === 'top' ? 18 : v === 'middle' ? 48 : 72 })} options={[{ value: 'top', label: 'Top' }, { value: 'middle', label: 'Middle' }, { value: 'bottom', label: 'Bottom' }]} /></Group>
      <CommitRange label="Fine position" min={8} max={86} value={c.y} onCommit={y => cap({ y })} format={v => `${v}% from the top`} />
      <Group id="ed-per-l" label="Words per line"><Seg name="per" size="sm" label="Words per line" value={String(c.perLine)} onChange={v => cap({ perLine: +v })} options={PER_LINE} /></Group>
      <Group id="ed-hl-l" label="Highlight colour"><SwatchPicker name={`sw-${clip.id}`} value={c.color} onChange={color => cap({ color })} /></Group>
      <Switch checked={c.emoji} onChange={emoji => cap({ emoji })} label={LABEL.emoji} />
      <Switch checked={c.upper} onChange={upper => cap({ upper })} label="Capitals" />
      <Group id="ed-lang-l" label="Caption language">
        <Seg name="caplang" size="sm" label="Caption language" value={clip.audio.lang} onChange={lang => edit({ audio: { ...clip.audio, lang } })} options={langs.map(l => ({ value: l, label: LANG_LABEL[l] }))} />
        {clip.audio.dubs.length === 0 && <p className="hint">Other languages come with a dubbed version: make one in Audio.</p>}
      </Group>
      <Btn size="sm" variant="ghost" className="self-start" onClick={download}><Download size={14} />Download captions (.srt)</Btn>
    </div>
  )
}

const FRAMES: { value: FrameMode; label: string; desc: string }[] = [
  { value: 'track', label: 'Auto-track', desc: 'Follows the subject shot by shot' },
  { value: 'fill', label: 'Fill', desc: 'Crops to fill the frame' },
  { value: 'fit', label: 'Fit', desc: 'The whole picture on a blurred background' },
  { value: 'split', label: 'Split', desc: 'The video on top, B-roll below' },
]
const ASPECTS = [{ value: '9:16', label: '9:16' }, { value: '4:5', label: '4:5' }, { value: '1:1', label: '1:1' }, { value: '16:9', label: '16:9' }] as const

/** How the picture sits in the frame, in one place: Juno's framing note, the format and safe zones, the framing itself. */
function LayoutTab({ clip, pb, edit, view, safe, setSafe }: { clip: Clip; pb: Playback; edit: Edit; view: 'all' | Network; safe: boolean; setSafe: (v: boolean) => void }) {
  const { s } = useStore()
  const shots = pb.tr.shots.filter(x => x.e > clip.start && x.s < clip.end)
  const aspect = view === 'all' ? clip.aspect : versionOf(clip, view).aspect
  const setAspect = (a: Clip['aspect']) => (view === 'all' ? edit({ aspect: a }) : edit({ versions: { ...clip.versions, [view]: { ...versionOf(clip, view), aspect: a } } }))
  const name = view === 'all' ? undefined : NETWORK_FIT[view] ?? NETWORK_LABEL[view]
  return (
    <div className="stack">
      <FramingNote clip={clip} edit={edit} kit={s.video.kit.brand} />
      <Group id="ed-aspect-l" label={name ? `Format of the ${name} version` : 'Format'}>
        <Seg name="aspect" size="sm" label="Format" value={aspect} onChange={setAspect} options={[...ASPECTS]} />
      </Group>
      <Switch checked={safe} onChange={setSafe} label={name ? `${name} safe zones` : 'Safe zones'} />
      {view !== 'all' && <VersionBar clip={clip} n={view} edit={edit} />}
      <SectionHead as="h3" title="Framing" />
      <RadioCards layout="list" name={`frame-${clip.id}`} label="Framing" value={clip.frame} onChange={frame => edit({ frame })} options={FRAMES} />
      {clip.frame !== 'fit' && (
        <>
          {clip.frame === 'track' && <Switch checked={clip.focus !== undefined} onChange={on => edit({ focus: on ? 0.5 : undefined })} label="Set the subject position myself" />}
          {(clip.frame !== 'track' || clip.focus !== undefined) && <CommitRange label="Subject position" min={0} max={100} value={Math.round((clip.focus ?? 0.5) * 100)} onCommit={v => edit({ focus: v / 100 })} format={v => (v < 40 ? 'Left' : v > 60 ? 'Right' : 'Centre')} />}
        </>
      )}
      {clip.frame === 'track' && clip.focus === undefined && (
        <section className="stack" aria-labelledby="ed-shots-h">
          <SectionHead as="h3" id="ed-shots-h" title="Shots Juno tracked" count={shots.length} />
          <ul className="ed-list">{shots.map(x => <li key={x.s}><button className="link-btn" onClick={() => pb.seekSource(Math.max(x.s, clip.start))}>{x.label}</button><span className="muted t-sm">subject {x.focus < 0.45 ? 'left' : x.focus > 0.55 ? 'right' : 'centre'}</span></li>)}</ul>
        </section>
      )}
      <BrandSection clip={clip} pb={pb} edit={edit} />
    </div>
  )
}

/** One network's version: what's off, its caption height, and back to Juno's version. */
function VersionBar({ clip, n, edit }: { clip: Clip; n: Network; edit: Edit }) {
  const v = versionOf(clip, n)
  const issues = versionIssues(clip, n)
  const name = NETWORK_FIT[n] ?? NETWORK_LABEL[n]
  const set = (p: Partial<typeof v>) => edit({ versions: { ...clip.versions, [n]: { ...v, ...p } } })
  const juno = versionFor(clip, n)
  return (
    <div className="stack" role="group" aria-label={`${name} version`}>
      <p className="row tight t-sm"><Net n={n} size={16} />{issues.length ? <>{name}: {issues.join(', ')}.</> : <>{name}: {v.aspect}, captions clear of the app’s buttons.</>}</p>
      <CommitRange label="Caption height" min={8} max={86} value={v.y} onCommit={y => set({ y })} format={x => `${x}% from the top`} />
      {(v.aspect !== juno.aspect || v.y !== juno.y) && <Btn size="sm" variant="ghost" className="self-start" onClick={() => set(juno)}>Back to Juno’s version</Btn>}
    </div>
  )
}

/** Reframe and brand kit on Draft (applied, to check) or Suggest (Juno's proposal, not applied). */
export function FramingNote({ clip, edit, kit }: { clip: Clip; edit: Edit; kit: Clip['brand'] }) {
  if (!clip.framing) return null
  return clip.framing === 'check'
    ? <Suggests agent="juno" label="Juno framed it on the speaker, made a version per network and applied the brand kit. Reframing is set to Draft: check it.">
      <Btn size="sm" onClick={() => edit({ framing: undefined })}>Keep it</Btn>
      <Btn size="sm" variant="ghost" onClick={() => edit({ framing: undefined, frame: 'fit', focus: undefined, versions: undefined, brand: { ...clip.brand, logo: false, progress: false, intro: false, outro: false, music: undefined } })}>Undo framing</Btn>
    </Suggests>
    : <Suggests agent="juno" label="Juno suggests auto-tracking the speaker, a version per network, and the brand kit: logo, progress bar, end card, music.">
      <Btn size="sm" onClick={() => edit({ framing: undefined, frame: 'track', brand: { ...kit }, versions: buildVersions(clip) })}>Apply</Btn>
    </Suggests>
}

/** The clip's opening, in one place: which hook, the hook card, a trial between two hooks, the cover and its title. */
function HookTab({ clip, edit }: { clip: Clip; edit: Edit }) {
  const [own, setOwn] = useState('')
  const hooks = [...new Set([...clip.hooks, clip.hook])]
  return (
    <div className="stack">
      <RadioCards layout="list" name={`hook-${clip.id}`} label="Hook" value={clip.hook} onChange={hook => edit({ hook })} options={hooks.map(h => ({ value: h, label: h, disabled: clip.status === 'trial' }))} />
      <form onSubmit={e => { e.preventDefault(); if (own.trim()) { edit({ hook: own.trim(), hooks: [...clip.hooks, own.trim()] }); setOwn('') } }}>
        <Field id="ed-own-hook" label="Your own hook">
          <span className="row tight nowrap">
            <input id="ed-own-hook" className="input grow" placeholder="Write your own hook" value={own} onChange={e => setOwn(e.target.value)} />
            <Btn size="sm" type="submit" disabled={!own.trim()}>Use it</Btn>
          </span>
        </Field>
      </form>
      <Switch checked={clip.brand.intro} onChange={intro => edit({ brand: { ...clip.brand, intro } })} label={LABEL.intro} />
      <TrialField clip={clip} edit={edit} />
      <CoverField clip={clip} edit={edit} />
    </div>
  )
}

/** What the brand kit lays over the picture: logo, progress bar, end card, and B-roll shots on what's said. */
function BrandSection({ clip, pb, edit }: { clip: Clip; pb: Playback; edit: Edit }) {
  const b = clip.brand
  const brand = (p: Partial<Clip['brand']>) => edit({ brand: { ...b, ...p } })
  const ideas = brollIdeas(clip, pb.tr)
  return (
    <>
      <section className="stack" aria-labelledby="ed-brand-h">
        <SectionHead as="h3" id="ed-brand-h" title="Brand" />
        <Switch checked={b.logo} onChange={logo => brand({ logo })} label={LABEL.logo} />
        <Switch checked={b.progress} onChange={progress => brand({ progress })} label={LABEL.progress} />
        <Switch checked={b.outro} onChange={outro => brand({ outro })} label={LABEL.outro} />
      </section>
      <section className="stack" aria-labelledby="ed-broll-h">
        <SectionHead as="h3" id="ed-broll-h" title="B-roll" count={clip.broll.length || undefined} />
        {clip.broll.length > 0 && <ul className="ed-list">{clip.broll.map(x => <li key={x.id}><span>{BROLL.find(a => a.id === x.asset)?.label} · {x.dur} s</span><Btn size="xs" variant="ghost" onClick={() => edit({ broll: clip.broll.filter(y => y.id !== x.id) })}>Remove</Btn></li>)}</ul>}
        {ideas.length > 0 ? (
          <Suggests agent="juno" label="Juno suggests B-roll on what’s said">
            {ideas.map(({ a, w }) => <Btn key={a.id} size="sm" onClick={() => edit({ broll: [...clip.broll, { id: uid('br'), asset: a.id, at: w.s, dur: 3 }] })}>Add {a.label.toLowerCase()} on “{w.w.replace(/[.,!?]$/, '')}”</Btn>)}
          </Suggests>
        ) : <Empty inline title="No other B-roll fits what’s said in this clip." />}
      </section>
    </>
  )
}

const DUB_LEVEL = {
  act: 'Translate and dub is set to Act: Juno makes your brand kit languages for every new clip and sends them with it, as their own posts. Undo from the journal.',
  draft: 'Translate and dub is set to Draft: Juno makes your brand kit languages for every new clip. Each waits for your review; approved ones go out with the clip, as their own posts.',
  suggest: 'Translate and dub is set to Suggest: Juno points out the languages worth making. The ones you make go out with the clip, as their own posts.',
}
const levelName = (l: string) => (l === 'act' ? 'Act' : l === 'draft' ? 'Draft' : 'Suggest')

function AudioTab({ clip, pb, edit }: { clip: Clip; pb: Playback; edit: Edit }) {
  const { s, d } = useStore()
  const [making, setMaking] = useState<Lang | null>(null)
  const level = (s.agents.find(a => a.id === 'juno')?.actions.find(x => x.id === 'juno-dub')?.autonomy ?? 'draft') as keyof typeof DUB_LEVEL
  const order = [...new Set<Lang>([...s.video.kit.langs, ...LANGS.filter(l => l !== 'en')])]
  const review = clip.audio.review ?? []
  const voiced = Object.entries(clip.overdub).filter(([, v]) => v)
  const make = (lang: Lang) => {
    setMaking(lang)
    setTimeout(() => { d({ type: 'video/dub', id: clip.id, lang }); setMaking(null) }, 1500)
  }
  const play = (lang: Lang) => edit({ audio: { ...clip.audio, lang } })
  const b = clip.brand
  const brand = (p: Partial<Clip['brand']>) => edit({ brand: { ...b, ...p } })
  return (
    <div className="stack">
      <section className="stack" aria-labelledby="ed-studio-h">
        <SectionHead as="h3" id="ed-studio-h" title="Studio sound" />
        <Switch checked={clip.audio.studio} onChange={studio => edit({ audio: { ...clip.audio, studio } })} label="Remove room noise and hum" />
        {clip.audio.studio && clip.audio.lang === 'en' && <Btn size="sm" variant="ghost" className="self-start" aria-pressed={pb.original} onClick={() => pb.setOriginal(!pb.original)}>{pb.original ? 'Back to studio sound' : 'Hear the original'}</Btn>}
      </section>
      <section className="stack" aria-labelledby="ed-music-h">
        <SectionHead as="h3" id="ed-music-h" title="Music" />
        <Seg name="music" size="sm" label="Music" value={b.music ?? 'none'} onChange={v => brand({ music: v === 'none' ? undefined : v })} options={MUSIC_OPTIONS} />
        {b.music && <><CommitRange label="Music volume" min={0} max={60} value={b.musicVol} onCommit={musicVol => brand({ musicVol })} format={v => `${v}%`} /><Switch checked={b.duck} onChange={duck => brand({ duck })} label="Lower the music under the voice" /></>}
      </section>
      <section className="stack" aria-labelledby="ed-voice-h">
        <SectionHead as="h3" id="ed-voice-h" title="Voice" action={<InfoPop align="end" label={`Translate and dub: ${levelName(level)}`}>{DUB_LEVEL[level]}</InfoPop>} />
        <ul className="ed-list">
          <li><span><b>English</b> · original voice</span>{clip.audio.lang === 'en' ? <Pill tone="ok">Playing</Pill> : <Btn size="xs" onClick={() => play('en')}>Play</Btn>}</li>
          {order.map(l => {
            const made = clip.audio.dubs.includes(l)
            const toReview = made && review.includes(l)
            const worth = !made && level === 'suggest' && s.video.kit.langs.includes(l as never)
            return (
              <li key={l}>
                <span><b>{LANG_LABEL[l]}</b> · {toReview ? 'made by Juno, to review' : made ? 'same voice, captions translated' : worth ? 'Juno suggests it: a brand kit language' : 'not made yet'}</span>
                {making === l ? <Thinking label="Dubbing…" />
                  : made ? <span className="row tight nowrap">
                    {clip.audio.lang === l ? <Pill tone="ok">Playing</Pill> : <Btn size="xs" variant={toReview ? 'ghost' : undefined} onClick={() => play(l)}>{toReview ? 'Listen' : 'Play'}</Btn>}
                    {toReview && <Btn size="xs" onClick={() => d({ type: 'video/approveDub', id: clip.id, lang: l })}>Approve</Btn>}
                  </span>
                  : <Btn size="xs" disabled={!!making} onClick={() => make(l)}>Make it</Btn>}
              </li>
            )
          })}
        </ul>
      </section>
      <section className="stack" aria-labelledby="ed-voiced-h">
        <SectionHead as="h3" id="ed-voiced-h" title="Re-voiced words" count={voiced.length || undefined} />
        {voiced.length ? <ul className="ed-list">{voiced.map(([i, v]) => <li key={i}><span>“{pb.tr.words[+i].w}” → “{v}”</span><Btn size="xs" variant="ghost" onClick={() => { const o = { ...clip.overdub }; for (const k of Object.keys(o)) if (+k >= +i && (+k === +i || o[+k] === '')) delete o[+k]; edit({ overdub: o }) }}>Revert</Btn></li>)}</ul>
          : <Empty inline title="Select words in the transcript and use “Change the words”." body="Juno never changes what someone says on her own." />}
      </section>
    </div>
  )
}

/** Behind « Virality »: each part with its number and bar, Juno's reason for it, then the track record. */
function ScoreWhy({ score }: { score: ReturnType<typeof rescore> }) {
  return (
    <dl className="ed-score-why">
      {(Object.keys(SCORE_LABEL) as ScoreKey[]).map(k => (
        <div key={k}>
          <dt><span>{SCORE_LABEL[k]}</span><b className="num">{score.score[k]}</b></dt>
          <dd><Meter value={score.score[k]} label={`${SCORE_LABEL[k]}: ${score.score[k]} of 100`} />{score.reasons[k]}</dd>
        </div>
      ))}
      {score.track && <div><dt><span>Track record</span><b className="num">{score.track.delta > 0 ? `+${score.track.delta}` : score.track.delta}</b></dt><dd>{score.track.why}</dd></div>}
    </dl>
  )
}

/** What goes out: where, with which caption (checked), when; then the details Juno and Sage add, behind their Why. */
function PostTab({ clip, edit, score, dur }: { clip: Clip; edit: Edit; score: ReturnType<typeof rescore>; dur: number }) {
  const { s } = useStore()
  const open = clip.status === 'ready' || clip.status === 'snoozed'
  const campaign = campaignFor(s, clip)
  const now = useNow(30000)
  const slots = useMemo(() => clipPosts(clip, s.publishing.posts, now, () => 'preview', dur), [clip, s.publishing.posts, now, dur])
  const setNets = (n: Network, on: boolean) => {
    const networks = on ? [...clip.post.networks, n] : clip.post.networks.filter(x => x !== n)
    if (!networks.length) return
    edit({ post: { networks, text: on ? { ...clip.post.text, [n]: clip.post.text[clip.post.networks[0]] ?? clip.hook } : clip.post.text }, ...(on && clip.versions ? { versions: { ...clip.versions, [n]: versionFor(clip, n) } } : {}) })
  }
  const off = [
    ...clip.post.networks.filter(n => !fitsLength(n, dur)).map(n => `${NETWORK_FIT[n]}: ${Math.round(dur)} s is outside ${lengthSpec(n).min}–${lengthSpec(n).max} s, so Atlas won’t post it there.`),
    ...clip.post.networks.flatMap(n => versionIssues(clip, n).map(x => `${NETWORK_FIT[n]}: ${x}.`)),
  ]
  return (
    <div className="stack">
      <Group id="ed-nets-l" label="Where it goes">
        <div className="row">{CLIP_NETWORKS.map(n => <label key={n} className="vd-check"><input type="checkbox" className="check" checked={clip.post.networks.includes(n)} onChange={e => setNets(n, e.target.checked)} /><Net n={n} size={16} />{NETWORK_FIT[n]}</label>)}</div>
        {off.map(x => <p key={x} className="hint">{x}</p>)}
      </Group>
      {clip.post.networks.map(n => {
        const text = clip.post.text[n] ?? ''
        const checks = checkPost({ text, network: n, media: `clip:${clip.id}`, words: BANNED, rules: s.playbook.rules })
        return (
          <Field key={n} id={`ed-cap-${n}`} label={<span className="row tight"><Net n={n} size={16} />{NETWORK_LABEL[n]} caption</span>}>
            <textarea id={`ed-cap-${n}`} className="textarea" rows={3} defaultValue={text} key={`${n}-${text}`} onBlur={e => { if (e.target.value !== text) edit({ post: { ...clip.post, text: { ...clip.post.text, [n]: e.target.value } } }) }} />
            <ul className="ed-checks" aria-label="Playbook checks">{checks.map(c => <li key={c.label} className={c.ok ? 'ok' : 'bad'}>{c.ok ? <Check size={12} aria-label="Passes" /> : <TriangleAlert size={12} aria-label="Fails" />}{c.label}</li>)}</ul>
          </Field>
        )
      })}
      {open && (
        <section className="stack" aria-labelledby="ed-slots-h">
          <SectionHead as="h3" id="ed-slots-h" title="When Atlas will post it" />
          <ul className="ed-list">{slots.map(p => <li key={p.network}><span className="row tight nowrap"><Net n={p.network} size={16} />{new Date(p.at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, {hhmm(p.at)}</span><span className="muted t-sm">best free slot</span></li>)}</ul>
        </section>
      )}
      <Props rows={[
        { label: 'Virality', value: <span className="row tight"><b className="num">{score.total}</b><Why agent="juno" title={`Why Virality ${score.total}`} align="end"><ScoreWhy score={score} /></Why></span> },
        { label: 'Moment', value: <Why agent="juno" label="Why this moment?" title="Why this moment" align="end"
          facts={[
            ...clip.evidence.map(e => ({ label: e.to ? <Link to={e.to}>{e.label} ({e.from})</Link> : <>{e.label} ({e.from})</>, value: e.value })),
            ...(clip.track?.like ? [{ label: <Link to={`/video/clips/${clip.track.like.id}`}>Views on “{clip.track.like.title}”, the closest clip you published</Link>, value: k1(clip.track.like.views) }] : []),
          ]}>{clip.why}</Why> },
        { label: 'Label', value: clip.pillar },
        { label: 'Campaign', value: campaign ? <>{campaign.name} (Sage) · joins {s.publishing.posts.filter(p => p.campaign === campaign.name).length} posts already planned for it</> : <span className="muted">None running for {clip.pillar}</span> },
      ]} />
    </div>
  )
}

/* ---------- Hook trial ---------- */

const TRIAL_LEVEL = {
  act: 'Hook trials are set to Act: Juno trials her best new clips (80+) on her own and puts the winning hook on. Undo from the journal.',
  draft: 'Hook trials are set to Draft: when a trial ends, Juno asks you on the Desk to use the winner and send the clip to Atlas.',
  suggest: 'Hook trials are set to Suggest: Juno says which hooks to test. You start the trial and pick the hook.',
}

/** Two hooks against each other on Reels, non-followers first: what Juno would test, the trial running, or who won. */
function TrialField({ clip, edit }: { clip: Clip; edit: Edit }) {
  const { s, d } = useStore()
  const t = clip.trial
  const pair = t?.hooks ?? trialPair(clip)
  if (!pair) return null
  const level = actionOf(s, 'juno', 'juno-trial')?.autonomy ?? 'draft'
  const ok = canTrial(s, clip)
  const wins = numberWins(s.video.trials).length
  const day = (x: number) => new Date(x).toLocaleDateString('en-GB', { weekday: 'short' })
  const w = t?.held ? winnerOf({ hooks: pair, held: t.held }) : 0
  return (
    <section className="stack" aria-labelledby="ed-trial-h">
      {/* The setting is named; what it means is a popover (matrix §13). */}
      <SectionHead as="h3" id="ed-trial-h" title="Hook trial" action={<InfoPop align="end" label={`Hook trials: ${levelName(level)}`}>{TRIAL_LEVEL[level]}</InfoPop>} />
      {clip.status === 'trial' && t ? (
        <>
          <p className="t-sm">On Reels since {hhmm(t.from)} · results {day(t.until)} {hhmm(t.until)} <InfoPop label="How it works">Each hook is shown to non-followers first on Instagram Reels. Nothing reaches your followers before the results.</InfoPop></p>
          <ul className="ed-list">{pair.map((h, i) => <li key={h}><span>“{h}”</span><span className="muted t-sm">{i === 0 ? 'Current hook' : 'Challenger'}</span></li>)}</ul>
          <Btn size="sm" variant="ghost" className="self-start" onClick={() => d({ type: 'video/trialStop', id: clip.id })}>Stop the trial</Btn>
        </>
      ) : t?.held ? (
        <>
          <ul className="ed-list">{pair.map((h, i) => <li key={h}><span>“{h}”{i === w && <b> · won</b>}</span><span className="num t-sm">{t.held![i]}% still watching at 3 s</span></li>)}</ul>
          {clip.hook !== pair[w] && (clip.status === 'ready' || clip.status === 'snoozed') && <Suggests agent="juno"><Btn size="sm" onClick={() => edit({ hook: pair[w] })}>Use the winning hook</Btn></Suggests>}
        </>
      ) : ok === true ? (
        <Suggests agent="juno" label={<>Juno would test “{pair[0]}” against “{pair[1]}”{hasNumber(pair[0]) !== hasNumber(pair[1]) && s.video.trials.length ? <> <Why agent="juno" label="Why these two?" title="Why these two hooks">One opens on a number, the other doesn’t: a hook with a number won {wins} of your {s.video.trials.length} trials so far.</Why></> : '.'}</>}>
          <Btn size="sm" onClick={() => d({ type: 'video/trial', id: clip.id })}>Trial 2 hooks first</Btn>
        </Suggests>
      ) : (
        <>
          <p className="t-sm">Juno would test “{pair[0]}” against “{pair[1]}”.</p>
          <p className="t-sm"><Pill tone="caution">Can’t trial it now</Pill> {ok}</p>
        </>
      )}
    </section>
  )
}

/* ---------- Cover ---------- */

function CoverField({ clip, edit }: { clip: Clip; edit: Edit }) {
  const { s } = useStore()
  const source = s.video.sources.find(x => x.id === clip.source)
  if (!source || source.kind === 'upload') return null
  const frames = coverFrames(clip, TRANSCRIPT[source.transcript], noRelease(s, source.transcript))
  const at = (x: number) => fmt(Math.max(0, x - clip.start))
  const pick = (x: number) => edit({ cover: { at: x, text: clip.cover?.text ?? coverText(clip.hook), by: 'you' } })
  return (
    <section className="stack" aria-labelledby="ed-cover-h">
      <SectionHead as="h3" id="ed-cover-h" title="Cover" />
      {!clip.cover && frames[0] && <p className="t-sm row tight"><Mark agent="juno" />Juno suggests the frame at {at(frames[0].at)}: {frames[0].why.toLowerCase()}. Pick one to use it.</p>}
      {/* The frames are the object itself (matrix §1 exception): raw radios sized like a cover, not cards. */}
      <div className="row" role="radiogroup" aria-label="Cover frame">
        {frames.map(f => (
          <button key={f.at} type="button" role="radio" aria-checked={clip.cover?.at === f.at} className="cover-pick" onClick={() => pick(f.at)} aria-label={`Frame at ${at(f.at)}: ${f.why}`} title={f.why}>
            <CoverFrame source={source} at={f.at} focus={focusAt(clip, source, f.at)} text={clip.cover?.at === f.at ? clip.cover.text : undefined} /><span className="mono">{at(f.at)}</span>
          </button>
        ))}
      </div>
      {clip.cover && frames[0] && <p className="muted t-sm">{clip.cover.by === 'juno' ? `Juno’s pick: ${frames[0].why.toLowerCase()}, the hook reads over it.` : `Your pick. Juno’s was ${at(frames[0].at)}, ${frames[0].why.toLowerCase()}.`}</p>}
      {clip.cover && <Field id="ed-cover-text" label="Cover text"><input id="ed-cover-text" className="input" defaultValue={clip.cover.text} key={clip.cover.text} maxLength={60} onBlur={e => { const v = e.target.value.trim(); if (v !== clip.cover!.text) edit({ cover: { ...clip.cover!, text: v, by: 'you' } }) }} /></Field>}
      {clip.post.networks.includes('youtube') && (
        <Field id="ed-yt-title" label="YouTube title">
          <input id="ed-yt-title" className="input" defaultValue={clip.ytTitle ?? shortsTitle(clip)} key={clip.ytTitle} maxLength={100} onBlur={e => { const v = e.target.value.trim(); if (v && v !== clip.ytTitle) edit({ ytTitle: v }) }} />
        </Field>
      )}
    </section>
  )
}

/* ---------- Ask Juno ---------- */

const ASKS = ['Shorter, 30 s', 'Start with the strap', 'Remove the ums', 'Punchier captions', 'Pick a better cover', 'French version']

/** One input to ask Juno for a change, her ready-made asks always in view, and her last reply with what changed. */
function AskJuno({ clip, pb, edit }: { clip: Clip; pb: Playback; edit: Edit }) {
  const { s, d } = useStore()
  const avoid = noRelease(s, s.video.sources.find(x => x.id === clip.source)?.transcript ?? '')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [last, setLast] = useState<{ ask: string; reply: string; diff?: DiffPart[] } | null>(null)
  const ask = (text: string) => {
    if (!text.trim() || busy) return
    setBusy(true); setQ('')
    setTimeout(() => {
      const r = applyAsk(clip, pb.tr, text, avoid)
      if (r.changed) {
        const { id: _, status: __, ...patch } = r.clip
        edit(patch)
      }
      const a = clipText(clip, pb.tr), b = clipText(r.clip, pb.tr)
      setLast({ ask: text, reply: r.reply, diff: r.changed && a !== b ? diffWords(a, b) : undefined })
      d({ type: 'core/track', kind: 'video/ask', detail: { clip: clip.id, text, changed: r.changed } })
      setBusy(false)
    }, 650)
  }
  return (
    <div className="ed-dock">
      {busy ? <Thinking label="Juno is editing…" /> : last && (
        <div className="ed-bubble">
          <p className="muted t-sm">You: {last.ask}</p>
          <p>{last.reply}</p>
          {last.diff && <p className="diff t-sm">{last.diff.map((p, k) => p.op === 'same' ? <span key={k}>{p.text.split(' ').length > 8 ? '… ' : `${p.text} `}</span> : p.op === 'add' ? <ins key={k}>{p.text} </ins> : <del key={k}>{p.text} </del>)}</p>}
        </div>
      )}
      <form className="row tight nowrap" onSubmit={e => { e.preventDefault(); ask(q) }}>
        <Mark agent="juno" />
        <input className="input grow" placeholder="Ask Juno for a change" value={q} onChange={e => setQ(e.target.value)} aria-label="Ask Juno for changes" />
        <Btn type="submit" size="sm" disabled={!q.trim() || busy}><Send size={14} aria-hidden />Send</Btn>
      </form>
      <div className="vd-asks" aria-label="Ready-made asks">{ASKS.map(a => <Btn key={a} size="xs" onClick={() => ask(a)} disabled={busy}>{a}</Btn>)}</div>
    </div>
  )
}
