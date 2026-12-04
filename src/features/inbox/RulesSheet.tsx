import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import type { Network } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { actionOf } from '../../app/core'
import { AUTONOMY_LABEL, NETWORK_LABEL } from '../../data/agents'
import { ROSTER, withTeam, type Assignee, type ConvType, type Sentiment } from '../../data/inbox'
import { Btn, Field, Meta, Net, RadioCards, SectionHead, Seg, Select, Sheet, Switch, Toggles } from '../../ui'
import { claireOn, dur, suggestedCount } from './slice'
import { MIN } from '../../app/time'
import { caughtToday, COND, matches, TEMPLATES, thenText, whenText, type Cond, type InboxRule, type RuleDraft, type RuleOp } from './rules'

const TYPES: Record<ConvType, string> = { comment: 'Comments', dm: 'Messages', mention: 'Mentions', review: 'Reviews', ad: 'Ad comments' }
const TARGET_STEPS = [30, 60, 120, 240, 480, 1440]
/** The « New label… » entry of the label picker. */
const NEW = '\u0000new'
const OPS: { op: RuleOp['op']; label: string }[] = [{ op: 'label', label: 'Label' }, { op: 'assign', label: 'Assign' }, { op: 'hide', label: 'Hide' }, { op: 'review', label: 'Mark reviewed' }, { op: 'sentiment', label: 'Set sentiment' }]

/** Nova's Inbox rules: what she does on her own as messages arrive, how often, and the switch to stop it. */
export function RulesSheet({ open, onOpenChange, labels }: { open: boolean; onOpenChange: (o: boolean) => void; labels: string[] }) {
  const { s, d } = useStore()
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [seed, setSeed] = useState<(typeof TEMPLATES)[number]>()
  const level = actionOf(s, 'nova', 'nova-rules')?.autonomy ?? 'act'
  const waiting = suggestedCount(s)
  const rules = s.inbox.rules
  return (
    <Sheet open={open} onOpenChange={o => { onOpenChange(o); if (!o) setEditing(null) }} title="Nova’s Inbox rules" wide>
      <div className="stack">
        <p className="muted">
          {level === 'act' ? 'Nova applies these as messages arrive. Each one is in the journal with Undo.'
            : level === 'draft' ? 'Nova lines up what these rules would do. You apply them in one go.'
              : 'Nova shows which rule fits on each conversation. You apply them.'}
          {' '}<Link to="/agents/nova?tab=autonomy" className="link-btn">Rules are on {AUTONOMY_LABEL[level]}</Link>
        </p>
        {level !== 'act' && waiting > 0 && (
          <div className="ib-rule-wait row">
            <span className="grow"><b className="num">{waiting}</b> {waiting > 1 ? 'changes wait' : 'change waits'} for you on conversations that came in.</span>
            <Btn size="sm" onClick={() => d({ type: 'inbox/ruleApplyAll' })}>Apply {waiting > 1 ? `all ${waiting}` : 'it'}</Btn>
          </div>
        )}
        {/* One add pattern for the settings sheets (matrix §9): « Add » in the section head, the form on top of the list. */}
        <section aria-label="Rules">
          <SectionHead as="h3" title="Rules" count={rules.length} action={editing !== 'new' && <Btn size="sm" onClick={() => setEditing('new')}><Plus size={14} />Add a rule</Btn>} />
          <div className="stack">
            {editing === 'new' && <div className="ib-rule-form stack">
              <div className="field"><span className="label">Start from a template</span><Templates onPick={setSeed} picked={seed?.id} /></div>
              <RuleForm key={seed?.id ?? 'blank'} seed={seed?.rule} labels={labels} onDone={() => { setEditing(null); setSeed(undefined) }} />
            </div>}
            <ul className="ib-rules" aria-label="Rules">
              {rules.map((r, i) => editing === r.id
                ? <li key={r.id} className="ib-rule-form"><RuleForm rule={r} labels={labels} onDone={() => setEditing(null)} /></li>
                : (
                  <li key={r.id} className={`ib-rule ${r.on ? '' : 'off'}`}>
                    <div className="grow">
                      <p><span className="muted">When a message </span>{whenText(r)}</p>
                      <p><b>{thenText(r.then)}</b></p>
                      <Meta items={[`Used ${r.uses} ${r.uses === 1 ? 'time' : 'times'}`, r.origin]} />
                    </div>
                    <Switch checked={r.on} onChange={() => d({ type: 'inbox/ruleToggle', id: r.id })} label={r.on ? 'On' : 'Off'} hideLabel />
                    <Btn size="xs" variant="ghost" onClick={() => setEditing(r.id)} aria-label={`Edit the rule ${thenText(r.then)}`}><Pencil size={12} />Edit</Btn>
                    <Btn size="xs" variant="ghost" icon title="Delete" onClick={() => d({ type: 'core/do', agent: 'nova', do: { type: 'inbox/ruleDelete', id: r.id }, undo: [{ type: 'inbox/ruleRestore', rule: r, index: i }], text: `Deleted the rule “${thenText(r.then)}”`, link: '/inbox?rules=1' })} aria-label={`Delete the rule ${thenText(r.then)}`}><Trash2 size={12} /></Btn>
                  </li>
                ))}
            </ul>
          </div>
        </section>
        <section aria-label="Response targets">
          <SectionHead as="h3" title="Response targets" />
          <p className="muted ib-sec-lede">Nova warns you 15 minutes before a target is missed.</p>
          <div className="ib-targets">
            {(Object.keys(TYPES) as ConvType[]).map(t => (
              <div key={t} className="ib-target-row">
                <span>{TYPES[t]}</span>
                <Select label={`Response target for ${TYPES[t].toLowerCase()}`} value={String(s.inbox.targets[t])} onChange={m => d({ type: 'inbox/target', kind: t, minutes: +m })}
                  options={TARGET_STEPS.map(m => ({ value: String(m), label: dur(m * MIN) }))} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </Sheet>
  )
}

/** Agorapulse's templates, with what each would have caught today (Nova counts on today's conversations). */
function Templates({ onPick, picked }: { onPick: (t: (typeof TEMPLATES)[number]) => void; picked?: string }) {
  const { s } = useStore()
  const now = useNow()
  const convs = s.inbox.convs.map(withTeam)
  return (
    <RadioCards name="ib-template" label="Start from a template" value={picked ?? null} layout="grid"
      onChange={id => onPick(TEMPLATES.find(t => t.id === id)!)}
      options={TEMPLATES.map(t => { const n = caughtToday(convs, t.rule, now); return { value: t.id, label: t.name, desc: n ? `Catches ${n} today` : 'Nothing today' } })} />
  )
}

function RuleForm({ rule, seed, labels, onDone }: { rule?: InboxRule; seed?: RuleDraft; labels: string[]; onDone: () => void }) {
  const from = rule ?? seed
  const { s, d } = useStore()
  const [words, setWords] = useState(from?.words.join(', ') ?? '')
  const [network, setNetwork] = useState<Network | undefined>(from?.network)
  const [type, setType] = useState<ConvType | undefined>(from?.type)
  const [op, setOp] = useState<RuleOp['op']>(from?.then.op ?? 'label')
  const [label, setLabel] = useState(from?.then.op === 'label' ? from.then.value : labels[0] ?? '')
  const [who, setWho] = useState<Assignee>(from?.then.op === 'assign' ? from.then.value : claireOn(s) ? 'claire' : 'sam')
  const [mood, setMood] = useState<Sentiment>(from?.then.op === 'sentiment' ? from.then.value : 'negative')
  const [when, setWhen] = useState<Cond[]>(from?.when ?? [])
  const [now, setNow] = useState(true)
  const [fresh, setFresh] = useState(false)
  const formId = useId()
  const list = words.split(',').map(w => w.trim()).filter(Boolean)
  const then: RuleOp = op === 'label' ? { op, value: label.trim() } : op === 'assign' ? { op, value: who } : op === 'sentiment' ? { op, value: mood } : { op }
  const draft = { words: list, network, type, then, when: when.length ? when : undefined }
  const fits = list.length || when.length ? s.inbox.convs.filter(c => matches({ ...draft, id: '', on: true, uses: 0, origin: '' }, withTeam(c))).length : 0
  const ok = (list.length > 0 || when.length > 0) && (op !== 'label' || !!label.trim())
  const save = () => {
    if (!ok) return
    d(rule ? { type: 'inbox/ruleEdit', id: rule.id, rule: draft } : { type: 'inbox/ruleAdd', rule: draft, applyNow: now && fits > 0 })
    onDone()
  }
  return (
    <form className="stack" onSubmit={e => { e.preventDefault(); save() }} aria-label={rule ? 'Edit the rule' : 'New rule'}>
      <Field id={`${formId}-words`} label="When a message says any of">
        <input id={`${formId}-words`} className="input" autoFocus value={words} onChange={e => setWords(e.target.value)} placeholder={when.length ? 'Optional: verify, suspended' : 'refund, money back'} />
      </Field>
      <div className="field">
        <span className="label">{list.length ? 'And it' : 'Or when it'}</span>
        <Toggles label="And the message" values={when} onChange={setWhen} items={(Object.keys(COND) as Cond[]).map(k => ({ value: k, label: COND[k] }))} />
      </div>
      <div className="row">
        <Select label="Network" value={network ?? 'any'} onChange={n => setNetwork(n === 'any' ? undefined : n)}
          options={[{ value: 'any', label: 'On any network' }, ...(Object.keys(NETWORK_LABEL) as Network[]).map(n => ({ value: n, label: <span className="row tight nowrap"><Net n={n} size={16} />{NETWORK_LABEL[n]}</span> }))]} />
        <Select label="Type" value={type ?? 'any'} onChange={t => setType(t === 'any' ? undefined : t)}
          options={[{ value: 'any', label: 'Any type' }, ...(Object.keys(TYPES) as ConvType[]).map(t => ({ value: t, label: TYPES[t] }))]} />
      </div>
      <div className="field">
        <span className="label">Nova should</span>
        <div className="row">
          <Select label="Action" value={op} onChange={setOp} options={OPS.map(o => ({ value: o.op, label: o.label }))} />
          {op === 'label' && (fresh
            ? <input className="input w-180" autoFocus value={label} onChange={e => setLabel(e.target.value)} placeholder="New label" aria-label="New label" />
            : <Select label="Label" placeholder="Pick a label" value={label || null} onChange={l => { if (l === NEW) { setFresh(true); setLabel('') } else setLabel(l) }}
                options={[...labels.map(l => ({ value: l, label: l })), { value: NEW, label: <span className="row tight nowrap"><Plus size={14} />New label…</span> }]} />)}
          {op === 'assign' && <Select label="Assign to" value={who} onChange={setWho}
            options={(Object.keys(ROSTER) as Assignee[]).filter(k => k !== 'claire' || claireOn(s)).map(k => ({ value: k, label: ROSTER[k].name, hint: ROSTER[k].role }))} />}
          {op === 'sentiment' && <Seg name="ib-rule-mood" size="sm" label="Sentiment" value={mood} onChange={setMood} options={[{ value: 'positive', label: 'Positive' }, { value: 'neutral', label: 'Neutral' }, { value: 'negative', label: 'Negative' }]} />}
        </div>
      </div>
      {!rule && fits > 0 && <Switch checked={now} onChange={setNow} label={`Also apply it to the ${fits} conversation${fits > 1 ? 's' : ''} that match now`} />}
      <div className="row ib-form-foot">
        <Btn size="sm" variant="ghost" onClick={onDone}>Cancel</Btn>
        <Btn size="sm" variant="primary" type="submit" disabled={!ok}>{rule ? 'Save' : 'Add the rule'}</Btn>
      </div>
    </form>
  )
}
