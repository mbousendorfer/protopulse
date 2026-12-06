import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MessageSquare, MessageSquarePlus, Trash2 } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import { uid } from '../../app/core'
import { ago } from '../../app/time'
import type { AgentId } from '../../app/types'
import { Btn, Empty, Mark, MoreMenu, PageHead, SectionHead } from '../../ui'
import { CountBadge } from '../../ui/Feedback'
import ChatThread from './Thread'
import './chats.css'

export default function ChatsPage() {
  const { s, d } = useStore()
  const { id } = useParams()
  const nav = useNavigate()
  const now = useNow()
  const chat = s.chats.list.find(c => c.id === id) ?? (id ? undefined : s.chats.list[0])
  useEffect(() => { if (!id && s.chats.list[0]) nav(`/chats/${s.chats.list[0].id}`, { replace: true }) }, [id, s.chats.list, nav])

  const start = () => { const nid = uid('chat'); d({ type: 'chats/new', id: nid }); nav(`/chats/${nid}`) }
  const sorted = [...s.chats.list].sort((a, b) => b.updated - a.updated)

  return (
    <div className="page chats-page">
      <PageHead title="Chats">
        {/* A routine list action: primary blue (matrix §1), the orange stays for what an agent prepared. */}
        <Btn variant="primary" className="blue" onClick={start}><MessageSquarePlus size={14} aria-hidden />New chat</Btn>
      </PageHead>
      <div className="chats-grid">
        <nav className="card chats-list" aria-label="Conversations">
          {sorted.map(c => {
            const who = [...new Set(c.messages.filter(m => m.from !== 'you').map(m => m.from as AgentId))]
            const last = c.messages.filter(m => m.at <= now).slice(-1)[0]
            return (
              <Link key={c.id} to={`/chats/${c.id}`} className={`chat-item ${c.id === chat?.id ? 'active' : ''}`}>
                <span className="faces">{who.length ? who.slice(0, 3).map(a => <Mark key={a} agent={a} />) : <span className="chat-noface" aria-hidden><MessageSquare size={14} /></span>}</span>
                <span className="txt">
                  <span className="row tight nowrap"><b className="ellipsis">{c.title}</b>{c.unread > 0 && <CountBadge n={c.unread} needs label={`${c.unread} unread`} />}</span>
                  <span className="faint ellipsis">{last ? last.text : 'No messages yet'}</span>
                </span>
                <span className="faint when">{ago(c.updated, now)}</span>
              </Link>
            )
          })}
        </nav>
        <section className="card chats-main">
          {chat ? (
            <>
              <div className="chats-head">
                <SectionHead title={<span className="ellipsis">{chat.title}</span>} action={
                  <MoreMenu aria-label={`More for ${chat.title}`} items={[{ label: 'Delete chat', icon: <Trash2 size={14} aria-hidden />, danger: true, onSelect: () => { d({ type: 'core/do', agent: 'nova', do: { type: 'chats/delete', id: chat.id }, undo: [{ type: 'chats/restore', chat, index: s.chats.list.indexOf(chat) }], text: `Deleted the chat “${chat.title}”`, link: `/chats/${chat.id}` }); nav('/chats') } }]} />
                } />
              </div>
              <ChatThread key={chat.id} chat={chat} />
            </>
          ) : <Empty scene="quiet" title="No conversation yet" body="Ask any agent a question, or brief one on a piece of work." action={<Btn variant="primary" className="blue" onClick={start}>Start one</Btn>} />}
        </section>
      </div>
    </div>
  )
}
