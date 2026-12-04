import { useState } from 'react'
import { useStore } from '../../app/store'
import { topicsOf, type TopicStatus } from '../listening/model'
import { Btn, Empty, Filters, Mark, Meta, SectionHead, TopicIcon } from '../../ui'
import { DecisionRow } from '../../ui/Decisions'
import { Why } from '../../ui/More'

const LABEL: Record<TopicStatus, string> = { review: 'To review', used: 'Used', ignored: 'Ignored' }

/**
 * Topic Feed (Archie), a source of Atlas's ideas: what Echo sees rising, read from her `topicsOf`
 * (requests/atlas-from-echo-topic-feed). It closes the Ideas view as a list (matrix §4, §14): one row per topic, its
 * state in `Filters`. Use it hands the topic to Atlas (his Trend post card); Ignore and Restore are Echo's own actions.
 */
export default function TopicsList() {
  const { s, d } = useStore()
  const [status, setStatus] = useState<TopicStatus>('review')
  const all = topicsOf(s)
  const shown = all.filter(t => t.status === status)
  const count = (v: TopicStatus) => all.filter(t => t.status === v).length
  return (
    <section id="pub-topics" className="pub-topics" aria-labelledby="pub-topics-h">
      <SectionHead id="pub-topics-h" title={<><Mark agent="echo" />Rising with Echo</>} count={count('review')}
        action={<Filters label="Topic state" value={status} onChange={setStatus} items={(['review', 'used', 'ignored'] as const).filter(v => v === 'review' || count(v)).map(v => ({ value: v, label: LABEL[v], count: count(v) }))} />} />
      {!shown.length ? <Empty inline title={status === 'review' ? 'Nothing to review.' : `Nothing ${LABEL[status].toLowerCase()}.`} body={status === 'review' ? 'Echo adds topics as your searches and the networks move.' : undefined} /> : (
        <div className="card sl-list">
          <ul className="rows">
            {shown.map(t => (
              <DecisionRow key={t.id} lead={<TopicIcon agent="echo" kind="trend" size={32} />}
                title={t.name}
                line={<span className="sl-gist">{t.search ? t.fitWhy : `Seen outside your searches. ${t.fitWhy}`}</span>}
                detail={<Meta items={[`${t.fit} fit`, t.growth, t.networks, t.examples[0] && <Why key="w" agent="echo" label="Example" title="What people post">{t.examples[0]}</Why>]} />}
                acts={t.status === 'review' ? <>
                  <Btn size="sm" className="suggested" title="Hand it to Atlas: he writes the post" onClick={() => d({ type: 'listening/trend', id: t.id, hand: true })}><Mark agent="atlas" />Use it</Btn>
                  <Btn size="sm" variant="ghost" onClick={() => d({ type: 'listening/trend', id: t.id, hand: false })}>Ignore</Btn>
                </> : t.status === 'used' ? <span className="t-sm muted">Handed to Atlas</span>
                  : <Btn size="sm" variant="ghost" onClick={() => d({ type: 'listening/reopen', kind: 'trends', id: t.id })}>Restore</Btn>} />
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
