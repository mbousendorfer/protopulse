import { useState } from 'react'
import { useStore } from '../../app/store'
import { topicsOf, type TopicStatus } from '../listening/model'
import { Btn, Empty, Mark, Pill, Seg } from '../../ui'

const LABEL: Record<TopicStatus, string> = { review: 'To review', used: 'Used', ignored: 'Ignored' }

/**
 * Topic Feed (Archie), shown in Ideas: what Echo sees rising, read from her `topicsOf` (requests/atlas-from-echo-topic-feed).
 * Use it hands the topic to Atlas (his Trend post card); Ignore and Restore are Echo's own actions.
 */
export default function TopicsList() {
  const { s, d } = useStore()
  const [status, setStatus] = useState<TopicStatus>('review')
  const all = topicsOf(s)
  const shown = all.filter(t => t.status === status)
  return (
    <section className="stack" aria-label="Topics from Echo">
      <div className="row between wrap">
        <p className="row tight t-sm"><Mark agent="echo" /><span>Echo finds what’s rising around Fernway; <b>Use it</b> and Atlas turns it into a post.</span></p>
        <Seg name="topics" label="Topic status" size="sm" value={status} onChange={setStatus}
          options={(['review', 'used', 'ignored'] as const).map(v => ({ value: v, label: `${LABEL[v]} ${all.filter(t => t.status === v).length}` }))} />
      </div>
      {!shown.length ? <Empty title={status === 'review' ? 'Nothing to review' : `Nothing ${LABEL[status].toLowerCase()}`} body={status === 'review' ? 'Echo adds topics as your searches and the networks move.' : undefined} /> : (
        <ul className="card topics-list">
          {shown.map(t => (
            <li key={t.id} className="topic-row">
              <div className="grow">
                <p className="topic-name"><b>{t.name}</b> <Pill tone={t.fit === 'High' ? 'ok' : undefined}>{t.fit} fit</Pill></p>
                <p className="t-sm">{t.growth} · {t.networks}</p>
                <p className="t-sm">{t.search ? t.fitWhy : `Seen outside your searches. ${t.fitWhy}`}</p>
                {t.examples[0] && <p className="t-xs ellipsis">{t.examples[0]}</p>}
              </div>
              <div className="row tight nowrap">
                {t.status === 'review' && <>
                  <Btn size="sm" onClick={() => d({ type: 'listening/trend', id: t.id, hand: true })}>Use it</Btn>
                  <Btn size="sm" variant="ghost" onClick={() => d({ type: 'listening/trend', id: t.id, hand: false })}>Ignore</Btn>
                </>}
                {t.status === 'used' && <span className="t-sm">Handed to Atlas</span>}
                {t.status === 'ignored' && <Btn size="sm" variant="ghost" onClick={() => d({ type: 'listening/reopen', kind: 'trends', id: t.id })}>Restore</Btn>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
