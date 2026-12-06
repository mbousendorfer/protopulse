// Echo · Listening: everything Echo plugs into the core (see src/app/agents-registry.ts).
import { defineIntent, type AgentModule } from '../../app/agent-module'
import { useStore } from '../../app/store'
import { AlertsTable, downloadFile } from '../insights/alerts'
import { now } from '../../app/core'
import type { Network } from '../../app/types'
import type { Sentiment } from '../../data/listening'
import { ago } from '../../app/time'
import { counterDraft, learn, listeningDue, onResolveListening, onUndoListening, tickListening } from './slice'
import { gist } from '../../ui/gist'
import { Mark, Seg } from '../../ui'
import './listening.css'
import { listeningNeedsCount, competitorName, openEvents, strongestEvent, netLabel, networkRead, networkRows, creatorsOf, sensitivityThresholds, sensitivityOf, usualOf, SENSITIVITY, type Sensitivity, alertSentence, suggestedCompetitors, yourSearches, listeningReport, REPORT_SECTIONS, alertSubjects, relearned, ruleTextFor, moodCount, pct, recent, sentimentOf, topComplaints, WEEK } from './model'
import { SCRIPT } from './script'

declare module '../../data/command' {
  interface IntentTypes {
    competitor: { name: string }
    mentions: object
    creators: { rival?: string }
    benchmark: { network: Network; rival?: string }
    sentimentWord: { word: string; sentiment: Sentiment }
    suggestCompetitors: object
    searches: object
    listeningReport: { query: string }
  }
}

const startOfDay = (t: number) => new Date(new Date(t).toDateString()).getTime()
const NEG_LINK = '/listening/mentions?sentiment=negative'

const mentions = defineIntent({
  kind: 'mentions', owner: 'echo', order: 90,
  parse: t => (/negative|complain(t|ts)? about us|mentions/.test(t) && !/post/.test(t) ? { kind: 'mentions' } : undefined),
  bar: (_i, { s, go }) => {
    const week = recent(s, WEEK)
    const c = moodCount(s, week)
    const top = topComplaints(s, week).slice(0, 2)
    const about = top.length ? ` Most are about the ${top.map(([p, n]) => `${p} (${n})`).join(' and the ')}.` : ''
    return {
      text: `Last 7 days: ${c.negative} negative mention${c.negative === 1 ? '' : 's'} out of ${c.total}, ${pct(c.negative, c.total)}.${about} Opening Listening filtered on negative.`,
      sources: [`Echo’s mention feed, last 7 days (${c.total} mentions)`],
      after: () => setTimeout(() => go(NEG_LINK), 700),
    }
  },
  chat: (_i, { s }) => {
    const neg = recent(s, now(s) - startOfDay(now(s))).filter(m => sentimentOf(s, m) === 'negative').sort((a, b) => b.reach - a.reach)
    const top = topComplaints(s, neg)[0]
    return { replies: [{ from: 'echo',
      text: neg.length ? `${neg.length} negative mention${neg.length === 1 ? '' : 's'} today${top ? `, ${top[1]} about the ${top[0]}` : ''}. The ones reaching the most people:` : 'No negative mention today.',
      card: neg.length ? { type: 'list', items: neg.slice(0, 3).map(m => ({ title: `${m.author}: “${m.text}”`, agent: 'echo' as const, meta: `${m.network} · reach ${m.reach.toLocaleString('en-GB')} · ${ago(m.at, now(s))}`, link: NEG_LINK })) } : undefined }], effects: [] }
  },
})

/** Creators, all of them or the ones who also talk about a rival. Same list as Listening › Creators. */
function creatorAnswer(s: Parameters<typeof creatorsOf>[0], rival?: string) {
  const all = creatorsOf(s)
  const list = rival ? all.filter(c => c.also.some(a => a.competitor.toLowerCase().replace('ø', 'o').startsWith(rival.replace('ø', 'o')))) : all
  const fits = list.filter(c => c.fit && !s.listening.creators[c.handle])
  const who = rival ? `about ${list[0]?.also.find(a => a.competitor.toLowerCase().replace('ø', 'o').startsWith(rival.replace('ø', 'o')))?.competitor ?? rival}` : 'about Fernway'
  const text = !list.length ? `No creator I follow talks ${who}.`
    : `${list.length} creator${list.length > 1 ? 's' : ''} talk${list.length === 1 ? 's' : ''} ${who}: ${list.slice(0, 3).map(c => `${c.handle} (${Math.round(c.followers / 1000)}k${c.signed ? `, signed with ${c.signed}` : ''})`).join(', ')}.${fits.length ? ` Worth a collab: ${fits.map(c => c.handle).join(' and ')}.` : ''}`
  return { list, text }
}

const creators = defineIntent({
  kind: 'creators', owner: 'echo', order: 95,
  parse: t => (/creator|influencer/.test(t) ? { kind: 'creators', rival: t.match(/peakline|norr[øo]|trailkind|basecamp/)?.[0] } : undefined),
  bar: (i, { s, go }) => ({ text: creatorAnswer(s, i.rival).text, sources: ['Echo’s mention feed · authors reaching 5,000 people or more'], ctas: [{ label: 'Open creators', primary: true, run: () => go('/listening?kind=creators') }] }),
  chat: (i, { s }) => {
    const { list, text } = creatorAnswer(s, i.rival)
    return { replies: [{ from: 'echo', text, card: list.length ? { type: 'list', items: list.slice(0, 5).map(c => ({ title: `${c.handle} · ${c.name}`, agent: 'echo' as const, meta: `${c.followers.toLocaleString('en-GB')} people · ${c.fitWhy}`, link: `/listening?kind=creators&c=${encodeURIComponent(c.handle)}` })) } : undefined }], effects: [] }
  },
})

const NETS: [RegExp, Network][] = [[/instagram|\big\b/, 'instagram'], [/tiktok/, 'tiktok'], [/linkedin/, 'linkedin'], [/facebook/, 'facebook'], [/youtube/, 'youtube']]
const RIVAL_ID: Record<string, string> = { peakline: 'peakline', norro: 'norro', 'norrø': 'norro', trailkind: 'trailkind', basecamp: 'basecamp' }

/** « How do we compare with Trailkind on TikTok? »: the same rows and reading as Benchmark › TikTok. */
const benchmark = defineIntent({
  kind: 'benchmark', owner: 'echo', order: 98,
  parse: t => {
    const n = NETS.find(([re]) => re.test(t))?.[1]
    if (!n || !/compar|\bvs\.?\b|versus|benchmark|against|beat/.test(t)) return undefined
    return { kind: 'benchmark', network: n, rival: RIVAL_ID[t.match(/peakline|norr[øo]|trailkind|basecamp/)?.[0] ?? ''] }
  },
  bar: (i, { s, go }) => {
    const r = networkRead(s, i.network, i.rival)
    return { text: r.text, sources: [`Benchmark · ${netLabel(i.network)} · last 30 days`, 'Fernway’s numbers: Iris’s analytics'], ctas: [{ label: `Open the ${netLabel(i.network)} benchmark`, primary: true, run: () => go(`/listening/competitors?net=${i.network}`) }] }
  },
  chat: (i, { s }) => {
    const r = networkRead(s, i.network, i.rival)
    const rows = networkRows(s, i.network)
    return { replies: [{ from: 'echo', text: r.text, card: { type: 'list', items: rows.map(x => ({ title: `${x.rank}. ${x.name}`, agent: 'echo' as const, meta: `${x.er}% engagement · ${x.perWeek} posts a week · ${(x.followers / 1000).toFixed(0)}k followers`, link: `/listening/competitors?net=${i.network}` })) } }], effects: [] }
  },
})

/** « Listening report on Storm Jacket »: the same report as Export search, every section. */
const ALL_SECTIONS = REPORT_SECTIONS.map(x => x.id)
/** The search the query names (longest name first, so “Storm Jacket” beats “Brand”), else Brand. */
const searchIn = (s: Parameters<typeof yourSearches>[0], q: string) => [...s.listening.searches].sort((a, b) => b.name.length - a.name.length).find(y => q.includes(y.name.toLowerCase())) ?? s.listening.searches.find(y => y.id === 's1') ?? s.listening.searches[0]
const reportIntent = defineIntent({
  kind: 'listeningReport', owner: 'echo', order: 32,
  parse: t => (/\b(listening report|export (the |my |our )?search|report on (the |my )?search)\b/.test(t) ? { kind: 'listeningReport', query: t } : undefined),
  bar: (i, { s, d }) => {
    const x = searchIn(s, i.query)
    const r = listeningReport(s, x, ALL_SECTIONS)
    return { text: `${r.title}. ${r.text.split('\n\n').slice(3, 5).join(' ')}`, sources: [`Listening › Mentions · “${x.name}”`],
      ctas: [{ label: 'Download', primary: true, run: () => downloadFile(`fernway-listening-${x.name.toLowerCase().replace(/\W+/g, '-')}.md`, r.text, 'text/markdown') },
        { label: 'Send to Claire', run: () => d({ type: 'listening/reportClaire', search: x.id, sections: ALL_SECTIONS }) }] }
  },
  chat: (i, { s }) => {
    const x = searchIn(s, i.query)
    const r = listeningReport(s, x, ALL_SECTIONS)
    return { replies: [{ from: 'echo', text: `${r.title}. ${r.text.split('\n\n').slice(3, 5).join(' ')} Download it or send it to Claire from Export search.`,
      card: { type: 'list', items: REPORT_SECTIONS.map(sec => ({ title: sec.label, agent: 'echo' as const, meta: `“${x.name}” · last 7 days`, link: `/listening/mentions?search=${x.id}` })) } }], effects: [] }
  },
})

/** « How are my searches doing? »: the same cards and order as Mentions › Your searches. */
function searchesAnswer(s: Parameters<typeof yourSearches>[0]) {
  const list = yourSearches(s)
  const moving = list.filter(r => r.st.delta !== undefined)
  return { list, text: moving.length ? `${moving.length} of your ${list.length} searches ${moving.length > 1 ? 'move' : 'moves'}: ${moving.map(r => `${r.x.name}, ${r.st.read![0].toLowerCase()}${r.st.read!.slice(1)}`).join(' ')}` : `All ${list.length} searches are calm this week. Biggest: ${list[0]?.x.name} (${list[0]?.st.volume.toLocaleString('en-GB')} mentions, sentiment ${list[0]?.st.score ?? '–'}).` }
}
const searches = defineIntent({
  kind: 'searches', owner: 'echo', order: 97,
  parse: t => (/\b(my |our )?searches\b/.test(t) && !/manage|new search|create/.test(t) ? { kind: 'searches' } : undefined),
  bar: (_i, { s, go }) => ({ text: searchesAnswer(s).text, sources: ['Listening › Mentions › Your searches · last 7 days'], ctas: [{ label: 'Open your searches', primary: true, run: () => go('/listening/mentions') }] }),
  chat: (_i, { s }) => {
    const { list, text } = searchesAnswer(s)
    return { replies: [{ from: 'echo', text, card: { type: 'list', items: list.slice(0, 5).map(r => ({ title: r.x.name, agent: 'echo' as const, meta: `${r.st.volume.toLocaleString('en-GB')} mentions · sentiment ${r.st.score ?? '–'}${r.st.read ? ` · ${r.st.read}` : ''}`, link: `/listening/mentions?search=${r.x.id}` })) } }], effects: [] }
  },
})

/** « Which competitors should we watch? »: the same suggestions as Manage competitors. */
const suggestCompetitors = defineIntent({
  kind: 'suggestCompetitors', owner: 'echo', order: 99,
  parse: t => (/(suggest\w*|should we (watch|track)|who else|missing)\b.*\b(competitors?|rivals?|brands?)\b|\b(competitors?|rivals?)\b.*\b(to (watch|track)|should we (watch|track)|we('re| are) missing|suggest\w*)\b/.test(t) ? { kind: 'suggestCompetitors' } : undefined),
  bar: (_i, { s, go }) => {
    const list = suggestedCompetitors(s)
    return {
      text: list.length ? `Your audience compares you with ${list.map(c => `${c.name} (${c.mentions.length} mentions)`).join(' and ')}, and I don’t watch ${list.length > 1 ? 'them' : 'it'} yet. ${list[0].why}` : 'Every brand your audience compares you with is already on my list.',
      sources: [`Echo’s mention feed · brands named next to Fernway`],
      ctas: [{ label: 'Open Manage competitors', primary: true, run: () => go('/listening/competitors/manage') }],
    }
  },
  chat: (_i, { s }) => {
    const list = suggestedCompetitors(s)
    return { replies: [{ from: 'echo', text: list.length ? 'Brands your audience compares you with, that I don’t watch yet:' : 'Every brand your audience compares you with is already on my list.',
      card: list.length ? { type: 'list', items: list.map(c => ({ title: c.name, agent: 'echo' as const, meta: c.why, link: '/listening/competitors/manage' })) } : undefined }], effects: [] }
  },
})

/** Open competitor moves, all of them or one rival's: the same list as Listening › Needs you, for ⌘K and Chat alike. */
const openMoves = (s: Parameters<typeof openEvents>[0], name: string) => { const id = RIVAL_ID[name]; return { id, open: openEvents(s).filter(e => !id || e.competitor === id) } }

const competitor = defineIntent({
  kind: 'competitor', owner: 'echo', order: 100,
  parse: t => (/peakline|norr[øo]|trailkind|basecamp|competitor|rival/.test(t) ? { kind: 'competitor', name: t.match(/peakline|norr[øo]|trailkind|basecamp/)?.[0] ?? 'competitors' } : undefined),
  bar: (i, { s, go }) => {
    const { id, open } = openMoves(s, i.name)
    const top = open[0]
    const name = id ? competitorName(s, id) : 'your competitors'
    return {
      text: !top ? `Nothing open from ${name}: every move has an answer.`
        : id ? `${top.title}. ${top.impactWhy} ${top.read}`
        : `${open.length} competitor move${open.length > 1 ? 's' : ''} without an answer: ${open.slice(0, 4).map(e => e.title).join('; ')}.`,
      sources: ['Competitor accounts Echo watches', `Echo’s event feed · ${open.length} open`],
      ctas: [{ label: top && id ? 'Open the event' : 'Open competitor events', primary: true, run: () => go(top && id ? `/listening/competitors/${top.id}` : '/listening?kind=events') }],
    }
  },
  chat: (i, { s }) => {
    const { id, open } = openMoves(s, i.name)
    const name = id ? competitorName(s, id) : 'competitors'
    // Atlas speaks only if Echo's first move on the strongest open event is his counter-post, with the draft the Desk would get.
    const top = id ? open[0] : strongestEvent(s)
    const draft = top && top.moves[0]?.kind === 'counter' ? counterDraft(top) : undefined
    return {
      replies: [
        { from: 'echo', text: open.length ? `${open.length} move${open.length > 1 ? 's' : ''} from ${name} without an answer:` : `Nothing open from ${name}: every move has an answer.`,
          card: open.length ? { type: 'list', items: open.map(e => ({ title: e.title, agent: 'echo' as const, meta: `${competitorName(s, e.competitor)} · ${e.impact} impact · ${gist(e.impactWhy)}`, link: `/listening/competitors/${e.id}` })) } : undefined },
        ...(draft && top ? [{ from: 'atlas' as const, text: `For ${competitorName(s, top.competitor)}’s ${top.type.toLowerCase()}, here’s my counter-post. It names no competitor.`, card: { type: 'post' as const, network: draft.network, slot: 'Today, 18:00', text: draft.text, status: 'draft' as const } }] : []),
      ], effects: [],
    }
  },
})

/** « Read “sick” as positive »: the same Playbook rule and re-reading as accepting Echo's proposal on Mentions. */
const sentimentWord = defineIntent({
  kind: 'sentimentWord', owner: 'echo', order: 25,
  parse: t => { const m = t.match(/\b(?:read|treat|count)\s+["“'‘]?([a-zà-ÿ]{4,})["”'’]?\s+as\s+(positive|negative|neutral|undefined)\b/); return m ? { kind: 'sentimentWord', word: m[1], sentiment: m[2] as Sentiment } : undefined },
  bar: (i, { s, d, go }) => {
    const n = relearned(s, i.word, i.sentiment).length
    const known = s.listening.learned?.some(l => l.word === i.word)
    return {
      text: known ? `I already read “${i.word}” with a Playbook rule.` : `I’ll read “${i.word}” as ${i.sentiment}: ${n ? `${n} mention${n > 1 ? 's' : ''} change${n === 1 ? 's' : ''} at once` : 'it applies to new mentions'}. The rule goes to the Playbook.`,
      sources: [ruleTextFor(i.word, i.sentiment), `Echo’s mention feed · ${n} with “${i.word}” read otherwise`],
      ctas: known ? [{ label: 'Open the Playbook', primary: true, run: () => go('/playbook') }] : [{ label: 'Add the rule', primary: true, run: () => d({ type: 'listening/learn', word: i.word, sentiment: i.sentiment }) }],
    }
  },
  chat: (i, { s }) => {
    const n = relearned(s, i.word, i.sentiment).length
    if (s.listening.learned?.some(l => l.word === i.word)) return { replies: [{ from: 'echo', text: `I already read “${i.word}” with a Playbook rule.` }], effects: [] }
    return { replies: [{ from: 'echo', text: `Done: I read “${i.word}” as ${i.sentiment} from now on${n ? ` and re-read ${n} mention${n > 1 ? 's' : ''}` : ''}. The rule is in the Playbook; undo it from the journal.` }],
      effects: [x => learn(x, i.word, i.sentiment, 'You asked in Chat')] }
  },
})

/** Echo's alert rules: when it raises something on the Desk, and to whom. */
function Alerts() {
  const { s, d } = useStore()
  return (
    <AlertsTable agent="Echo" alerts={s.listening.alerts} intro="Echo checks these every minute against her mention feed and raises a match on your Desk, at most once an hour (once a day for daily rules). She copies Claire when you ask."
      subjects={alertSubjects(s)}
      conditions={['gets more than', 'grows faster than']} units={[' negative mentions in 1 h', ' positive mentions in 1 h', ' mentions in 1 h', ' mention from press', '% in a day']}
      onSave={alert => d({ type: 'listening/alertSave', alert })} onToggle={id => d({ type: 'listening/alertToggle', id })} onDelete={id => d({ type: 'listening/alertDelete', id })} />
  )
}

/** Sensitivity per rule: Echo turns small / medium / large into a threshold from her usual volume; picking one rewrites the rule. */
function Sensitivities() {
  const { s, d } = useStore()
  const rows = s.listening.alerts.flatMap(a => { const t = sensitivityThresholds(s, a); return t ? [{ a, t, u: usualOf(s, a)!, cur: sensitivityOf(s, a) }] : [] })
  if (!rows.length) return null
  return (
    <section className="card">
      <div className="card-head"><h2 className="row tight"><Mark agent="echo" />Sensitivity</h2><span className="faint">Against my usual volume, last 30 days</span></div>
      <ul className="rows">
        {rows.map(({ a, t, u, cur }) => (
          <li key={a.id} className="stack gap-2 ls-sens">
            <b>{alertSentence(s, a)}</b>
            <Seg name={`sens-${a.id}`} size="sm" label={`Sensitivity of “${alertSentence(s, a)}”`} value={cur ?? 'custom'}
              onChange={k => { if (k !== 'custom') d({ type: 'listening/alertSave', alert: { ...a, threshold: t[k as Sensitivity] } }) }}
              options={[...(Object.keys(SENSITIVITY) as Sensitivity[]).map(k => ({ value: k, label: `${SENSITIVITY[k].label} · ${t[k]}` })), ...(cur ? [] : [{ value: 'custom', label: `Your number · ${a.threshold}` }])]} />
            <span className="t-sm">My usual: {u < 10 ? u.toFixed(1).replace(/\.0$/, '') : Math.round(u).toLocaleString('en-GB')} {/negative/.test(a.unit) ? 'negative ' : /positive/.test(a.unit) ? 'positive ' : ''}mentions an hour. Small is 1.5×, medium 2×, large 3×{a.condition === 'grows faster than' ? ', counted as the increase' : ''}.</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

const echo: AgentModule = {
  id: 'echo',
  needs: listeningNeedsCount,
  script: SCRIPT,
  onResolve: onResolveListening,
  onUndo: onUndoListening,
  due: listeningDue,
  tick: tickListening,
  intents: [reportIntent, sentimentWord, mentions, creators, searches, benchmark, suggestCompetitors, competitor],
  profileTabs: [{ id: 'alerts', label: 'Alerts', count: s => s.listening.alerts.filter(x => x.on).length, render: () => <div className="stack lg"><Alerts /><Sensitivities /></div> }],
  presets: { competitor: { keep: ['h-peakline'], fire: ['ev-trailkind', 'ev-norro', 'ev-basecamp'] } },
  // Moderator › Hard to see: what a tester rarely stumbles on (⇧D).
  triggers: [{ event: 'ev-spike', to: '/listening/mentions?sentiment=negative' }, { event: 'ev-creator-fit', to: '/listening?kind=creators' }, { event: 'ev-idea-urgent', to: '/publishing/ideas' },
    { event: 'ev-norro', to: '/listening/competitors/e-norro-repair', label: 'Norrø event: counter-moves, sales email by level' },
    { event: 'ev-trailkind', to: '/listening/competitors?net=tiktok', label: 'Trailkind reel, then the TikTok benchmark' },
    { event: 'ev-trend-repair', to: '/listening?kind=trends', label: '“Repair over replace” trend for Atlas' },
    { event: 'ev-topic-layer', to: '/listening?kind=trends', label: 'A topic born in a search, handed to Atlas by level' }],
}
export default echo
