import { useEffect, useRef } from 'react'
import { useStore } from '../../app/store'
import { agentName } from '../../data/agents'
import { Sheet } from '../../ui'
import { PreviewBlock, Slip } from './parts'
import { Bubble, Composer, RuleCard } from '../chats/Thread'
import '../chats/chats.css'

const SUGGESTIONS = ['Why did you raise this?', 'Make it shorter', 'Make it warmer', 'Don’t offer discount codes on complaints', 'Ask Claire']

/** A card's thread: the same bubbles, rule card and composer as Chats, under the card it discusses. */
export default function Thread({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { s, d } = useStore()
  const h = s.handoffs.find(x => x.id === id)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [h?.thread?.length])

  const send = (t: string) => { if (h) d({ type: 'core/thread', id: h.id, text: t }) }
  const intro = h && `${h.why}${h.rules?.length ? ` I applied ${h.rules.map(r => `“${r}”`).join(' and ')}.` : ''} Ask me anything about it, or tell me what to change.`

  return (
    <Sheet open={!!h} onOpenChange={o => !o && onClose()} title={h?.title ?? ''}>
      {h && (
        <div className="thread chat compact">
          <Slip h={h} />
          <PreviewBlock h={h} />
          <div className="chat-msgs" aria-live="polite">
            {h.thread?.length ? h.thread.map(m => (
              <Bubble key={m.id} from={m.from === 'claire' ? 'claire' : m.from === 'you' ? 'you' : h.agent} at={m.at} text={m.text}>
                {m.rule && <RuleCard text={m.rule} agent={h.agent} status={m.ruleAdded ? 'added' : 'proposed'} onAdd={() => d({ type: 'core/acceptRule', id: h.id, msg: m.id })} />}
              </Bubble>
            )) : <Bubble from={h.agent} at={h.at} text={intro!} />}
            <div ref={end} />
          </div>
          {/* Ready-made asks only before the conversation starts; after that the field is enough. */}
          <Composer id="thread-input" label={`Message ${agentName(h.agent)}`} placeholder={`Tell ${agentName(h.agent)} what to change…`} onSend={send} chips={h.thread?.length ? undefined : SUGGESTIONS} />
        </div>
      )}
    </Sheet>
  )
}
