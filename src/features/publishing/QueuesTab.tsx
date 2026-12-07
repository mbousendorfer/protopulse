import { ChevronDown, Plus, X } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import { hhmm } from '../../app/time'
import { NETWORK_LABEL } from '../../data/agents'
import { Btn, Mark, Menu, Net, Pop, SectionHead, Select } from '../../ui'
import { useOpenPost } from './Bulk'
import { reserveReading, upcoming } from './queues'
import { notesOn } from './notes'
import { PostPill, PostRow } from './PostRow'

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

/** Publishing › Queues: recurring slots Atlas keeps filled two weeks ahead. */
export default function Queues() {
  const { s, d } = useStore()
  useNow(60_000)
  const open = useOpenPost()
  const level = s.agents.find(a => a.id === 'atlas')!.actions.find(x => x.id === 'atlas-fill')?.autonomy
  return (
    <div className="stack">
      <p className="muted">Atlas keeps each queue filled two weeks ahead{level === 'act' ? ' and schedules the posts' : ', for you to approve'}.</p>
      {s.publishing.queues.map(q => {
        const slots = upcoming(s, q)
        const empty = slots.filter(x => !x.post).length
        const every = q.slots.map(sl => `${WEEKDAYS[sl.weekday].slice(0, 3)} ${sl.time}`).join(', ')
        return (
          <section key={q.id} className="stack" aria-labelledby={`q-${q.id}`}>
            <SectionHead id={`q-${q.id}`} title={<><Net n={q.network} />{q.name}</>} count={`${NETWORK_LABEL[q.network]} · ${q.pillar}`}
              action={
                // The slots at rest are a sentence; editing them is one click away.
                <Pop align="end" trigger={<button type="button" className="select-btn" aria-label={`Edit the slots of ${q.name}`}><span className="ellipsis">Every {every || 'no slot yet'}</span><ChevronDown size={14} aria-hidden /></button>}>
                  <div className="stack q-slots">
                    {q.slots.map((sl, i) => (
                      <span key={i} className="row tight q-slot">
                        <Select label={`${q.name} day`} value={String(sl.weekday)} onChange={v => d({ type: 'publishing/queueSlot', queue: q.id, index: i, weekday: Number(v) })}
                          options={WEEKDAYS.map((w, k) => ({ value: String(k), label: w }))} />
                        <span className="t-sm muted">at</span>
                        <input type="time" className="input q-time" aria-label={`${q.name} time`} value={sl.time} onChange={e => e.target.value && d({ type: 'publishing/queueSlot', queue: q.id, index: i, time: e.target.value })} />
                        <Btn size="xs" variant="ghost" icon aria-label={`Remove ${WEEKDAYS[sl.weekday]} ${sl.time} from ${q.name}`} onClick={() => d({ type: 'publishing/queueSlotRemove', queue: q.id, index: i })}><X size={12} /></Btn>
                      </span>
                    ))}
                    <Menu align="start" trigger={<Btn size="sm" variant="ghost" className="self-start"><Plus size={14} />Add a slot<ChevronDown size={14} /></Btn>}
                      items={[{ heading: `Same time, ${q.slots[0]?.time ?? '12:00'}` }, ...WEEKDAYS.map((w, k) => ({ label: w, onSelect: () => d({ type: 'publishing/queueSlotAdd', queue: q.id, weekday: k, time: q.slots[0]?.time ?? '12:00' }) }))]} />
                  </div>
                </Pop>
              } />
            <div className="card sl-list">
              <ul className="rows">
                {slots.map(x => {
                  const quiet = notesOn(s.publishing.notes ?? [], x.at).find(n => n.quiet)
                  return x.post
                    ? <PostRow key={x.at} lead={<Net n={q.network} size={20} />} text={x.post.text} onOpen={() => open(x.post!.id)}
                        meta={[`${day(x.at)} · ${hhmm(x.at)}`, x.post.author === 'atlas' && <span key="a" className="row tight"><Mark agent="atlas" />Atlas</span>]} status={<PostPill status={x.post.status} />} />
                    : <PostRow key={x.at} lead={<Net n={q.network} size={20} />} text={<span className="muted">{quiet ? `Quiet day: ${quiet.text}` : 'Empty slot'}</span>}
                        meta={[`${day(x.at)} · ${hhmm(x.at)}`, quiet && 'Atlas leaves it empty']} />
                })}
              </ul>
              <div className="row q-foot">
                <p className="row tight t-sm grow"><Mark agent="atlas" /><span>{reserveReading(s, q)}</span></p>
                {empty > 0
                  ? <Btn size="sm" className="suggested" title="Suggested by Atlas" onClick={() => d({ type: 'publishing/fillQueue', queue: q.id })}><Mark agent="atlas" />Ask Atlas to fill {empty} slot{empty > 1 ? 's' : ''}</Btn>
                  : <span className="t-sm muted">The next two weeks are filled.</span>}
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}
