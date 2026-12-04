files_read:
- src/features/desk/Desk.tsx, widgets.tsx, Detail.tsx, parts.tsx, Batch.tsx, Focus.tsx, Day1.tsx, keys.ts, Thread.tsx, Evidence.tsx, today.css, desk.css, focus.css
- src/features/chats/Page.tsx, Thread.tsx, slice.ts, respond.ts, chats.css
- src/features/activity/Activity.tsx, activity.css, activity.test.ts
- context: PROMPT.md §3 §5 §6.0 §6.1 §6.8 §6.13 §10; src/ui/index.tsx, Decisions.tsx, Feedback.tsx, More.tsx, ObjectPanel.tsx, Selection.tsx, AgentPage.tsx (full); charts/Avatar/SocialAvatar/Illustrations (exports only); base.css (grep); main.tsx routes; Shell.tsx (grep); agents/Agents.tsx AgentsLayout (grep)

surfaces:
- { id: desk, route: "/ (?card=<id> deep link)", files: Desk.tsx widgets.tsx Detail.tsx parts.tsx Batch.tsx Evidence.tsx Thread.tsx Day1.tsx keys.ts today.css desk.css, goal: "clear what needs Sam this morning, one item at a time, from a list + detail pane" }
- { id: desk-day1, route: "/ while s.phase==='day1'", files: Day1.tsx widgets.tsx(Band) Desk.tsx, goal: "see what the team started and finish the 4-5 activation steps" }
- { id: focus, route: /focus, files: Focus.tsx focus.css + Detail/Row/Progress/AllClear from Desk, goal: "process Needs you full screen with the keyboard only" }
- { id: desk-thread, route: "sheet over / (Discuss)", files: desk/Thread.tsx (imports chats.css), goal: "ask the agent why / tell it what to change on one card, turn a don't into a Playbook rule" }
- { id: chats, route: "/chats, /chats/:id", files: chats/Page.tsx Thread.tsx slice.ts respond.ts chats.css, goal: "ask or brief the team in plain words and act on its card answers" }
- { id: activity, route: "/agents/activity?agent=&status= (/activity redirects, main.tsx:35); header+tabs owned by AgentsLayout (agents/Agents.tsx:32-37)", files: activity/Activity.tsx activity.css, goal: "check what agents did and undo/redo what is still reversible" }

capabilities:
# entry points owned by shell / others
- { surface: desk, capability: open Desk, how: "rail Desk; G then D (Shell.tsx:44)" }
- { surface: focus, capability: open Focus, how: "F on / when Needs you > 0 (Shell.tsx:80, owned by shell); Desk header Focus btn (Desk.tsx:149); ⌘K « Process the Desk in Focus » (CommandBar.tsx:102,193)" }
- { surface: activity, capability: open Activity, how: "G then Y; Agents tab Activity; Brief « Handled alone »; LiveFeed « See all activity »; Shift board tick click; agent profile « Full journal » ?agent=" }
- { surface: chats, capability: open Chats + unread count, how: "rail Chats (Shell.tsx:110) with unread badge; ⌘K nav" }
# desk: brief (Day 30)
- { surface: desk, capability: greeting + time-of-day scene + « Since hh:mm yesterday », how: "at rest (widgets.tsx:105-107)" }
- { surface: desk, capability: show all Needs you (reset agent + urgent), how: "click « Need you » stat (widgets.tsx:109)" }
- { surface: desk, capability: toggle urgent-only on Needs you, how: "click « Urgent » stat (widgets.tsx:113); clear via « Urgent only ✕ » chip (Desk.tsx:146)" }
- { surface: desk, capability: jump to Activity / Insights / Listening, how: "click « Handled alone » / « Reach · 7 days » (+delta) / « Share of voice » (+delta) stats (widgets.tsx:117-119)" }
- { surface: desk, capability: filter list by agent (toggle) + per-agent need count + paused state + agent line tooltip, how: "« For you » agent buttons (widgets.tsx:121-134)" }
- { surface: desk, capability: what agents did (team list → /agents/:id, Shift board 24 h with tick tooltips + click → Activity, legend, Latest actions ×9 with per-line Undo + time left, See all activity), how: "« What they did » link → side sheet (widgets.tsx:136, 142-236)" }
# desk: day 1
- { surface: desk-day1, capability: Welcome band (Need you, Team started, First morning brief; agents with per-agent line → module route; What they did sheet), how: "replaces brief until first brief time (Desk.tsx:135, Day1.tsx:14-37, widgets.tsx:35-66)" }
- { surface: desk-day1, capability: Getting started checklist fold/unfold (persisted), progress « N of M done », how: "click checklist head (Day1.tsx:56)" }
- { surface: desk-day1, capability: run a step (navigate or Connect modal), see Done / « About hh:mm », next step highlighted primary, how: "step card button (Day1.tsx:85-90)" }
# desk: list
- { surface: desk, capability: session progress « N of M handled · oldest Xh », how: "at rest in Your day header (Desk.tsx:144)" }
- { surface: desk, capability: agent filter menu (All agents + 6 with dept), how: "« All agents ▾ » (Desk.tsx:147)" }
- { surface: desk, capability: states Needs you / Worth a look / Good news with counts (empty ones hidden), how: "Filters row (Desk.tsx:156)" }
- { surface: desk, capability: states Waiting on Claire / Later / Done with counts, how: "« More ▾ » menu in tabs row (Desk.tsx:158-160)" }
- { surface: desk, capability: gesture groups « Your call » / « To approve » with counts, how: "auto when Needs you mixes both (Desk.tsx:186-189)" }
- { surface: desk, capability: row = topic tile, title, Urgent label, agent·topic / « Back at » / « Claire answered|is looking », age; batch row with count badge, how: "list (Desk.tsx:232-262)" }
- { surface: desk, capability: open item in pane, move up/down, how: "click row; ↑/↓ or J/K (Desk.tsx:97-107)" }
- { surface: desk, capability: multi-select (hover box, shift range, Esc clears), how: "row checkbox (Desk.tsx:183, Selection.tsx)" }
- { surface: desk, capability: bulk Approve N (or « N of M » + note), Snooze to tomorrow, Ask Claire (if approver active), Reject; clear, how: "dock BulkBar after selecting (Desk.tsx:163-170)" }
- { surface: desk, capability: empty list (« Nothing from X here. All agents » link / « Nothing needs you. »), how: "Desk.tsx:195" }
- { surface: desk, capability: phone back to list, how: "pane back btn ≤820px (Desk.tsx:199)" }
- { surface: desk, capability: deep link opens card (or its batch) in its state, how: "/?card=<id> from « Review on Desk » everywhere (Desk.tsx:70-77)" }
# desk: detail pane (also Focus, batch rows, done view)
- { surface: desk, capability: routing line (chain marks A → B, urgency pill With Claire/Snoozed/Urgent/Today/This week, verb · topic · hh:mm · « 3 of 12 »), how: "pane head (Detail.tsx:70-76)" }
- { surface: desk, capability: title, context, one-line Why + confidence meter, how: "at rest (Detail.tsx:77-79, parts.tsx:138-148)" }
- { surface: desk, capability: full reasoning + rules + sources + confidence, how: "« Why? » popover when gist is cut (parts.tsx:144)" }
- { surface: desk, capability: Claire's verdict + quote, how: "ClaireNote when she replied (parts.tsx:151)" }
- { surface: desk, capability: object preview: reply (customer quote, agent draft, flagged spans with tooltip, attachments) / post (network, media, slot) / metric + spark / plan (Open link, plan items, lines) / evidence (conv → /inbox/:id, stats, split bar, person, fact) / text / proposed rule text, how: "object container (Detail.tsx:83-91, parts.tsx:59-114, Evidence.tsx); PreviewBlock also used by insights+strategy Page, EvidenceList by agents/AgentDecisions" }
- { surface: desk, capability: registry previews pair (publishing lot, agent.tsx:258) and clip (video lot, agent.tsx:88), how: "PreviewBlock registry loop (parts.tsx:108-111)" }
- { surface: desk, capability: public sources chips under draft, how: "reply/post cards (Detail.tsx:93, parts.tsx:117)" }
- { surface: desk, capability: « won't guess » note + answer field « Send to <agent> » (answer → Playbook fact), how: "info cards; ↵ (Detail.tsx:94,125-130)" }
- { surface: desk, capability: approve variants Approve / Approve and send / Approve and schedule / Add to Playbook, how: "primary; A (Detail.tsx:142)" }
- { surface: desk, capability: pick recommended option / other options / « self » options, how: "primary + secondary; A, 1-9 (Detail.tsx:139-149, keys.ts:42)" }
- { surface: desk, capability: autonomy request Allow|Move to Draft/Suggest, Try for a week, Not yet|Keep on Act, how: "A / T / N (Detail.tsx:134-148)" }
- { surface: desk, capability: good news CTA (navigates to cta.to) / Noted, how: "click (Detail.tsx:123-124). A approves WITHOUT navigating (keys.ts:48); « Noted » labelled R but R opens reject reasons (keys.ts:53)" }
- { surface: desk, capability: Edit draft → Approve edit / Cancel, how: "E, ⌘↵, Esc (Detail.tsx:103-107,152); button disabled at rest when nothing to edit" }
- { surface: desk, capability: Reject with reason (Wrong info, Tone, Not allowed, Other), how: "R then 1-4 or buttons (Detail.tsx:108-113). Button shown on cards without options/field that are not news/promotion; on option/field/promotion/news cards KEY ONLY (keys.ts:53)" }
- { surface: desk, capability: Snooze (1 h / afternoon|evening / tomorrow 08:00 / next Monday), how: "S then 1-4 or buttons (Detail.tsx:114-119,156). Hidden on news cards but S still works there: KEY ONLY" }
- { surface: desk, capability: Ask Claire (if approver active), how: "C or button (Detail.tsx:157)" }
- { surface: desk, capability: waiting on Claire state + Take it back, how: "Detail.tsx:97-102" }
- { surface: desk, capability: Skip without deciding, how: "J or « Skip » (Detail.tsx:159)" }
- { surface: desk, capability: Open object in its module, how: "« Open » tool (Detail.tsx:61)" }
- { surface: desk, capability: Discuss (thread sheet, message count), how: "« Discuss » tool (Detail.tsx:62)" }
- { surface: desk, capability: decision stamp then auto-advance; decision time tracked, how: "after any decision (Detail.tsx:42-47,68)" }
# desk: batch
- { surface: desk, capability: batch head (chain marks, « prepared a batch » / « suggest rules », urgency pill, title), how: "batch row → pane (Batch.tsx:71-75)" }
- { surface: desk, capability: select all (mixed) / per row (shift), « N of M selected », ready items preselected, how: "Batch.tsx:52-55,78-79,91" }
- { surface: desk, capability: batch primary « Send N selected » (inbox agent.tsx:185) / « Schedule N selected » (publishing agent.tsx:264) / « Add N to Playbook » (one log line, one Undo), how: "batch head primary (Batch.tsx:82)" }
- { surface: desk, capability: go to Inbox (nova batch), how: "« Inbox » ghost (Batch.tsx:81)" }
- { surface: desk, capability: row status Wants to buy / Passage to check / To decide; expand → network preview + full card with every decision + Discuss, how: "click / Enter / Space on row (Batch.tsx:90-104)" }
- { surface: desk, capability: batches from registry: nova (inbox lot), atlas posts (publishing lot), rules (core), how: "Batch.tsx:22-31" }
# desk: done / all clear
- { surface: desk, capability: done item: what it became, settled time, Undo (restore), Next item, dimmed card, how: "More ▾ → Done, click row (Desk.tsx:269-283)" }
- { surface: desk, capability: All clear: scene, Handled by you / Your time / Handled by your agents, how: "Needs you empty & all agents (Desk.tsx:286-307)" }
# desk thread
- { surface: desk-thread, capability: routing slip + preview, agent intro (why + rules), message history (agent/Claire/you), how: "Discuss (Thread.tsx:27-58)" }
- { surface: desk-thread, capability: proposed rule → Add to Playbook / « In the Playbook », how: "rule in a reply (Thread.tsx:49-54)" }
- { surface: desk-thread, capability: 5 suggestion chips send at once; free text (Enter sends, Shift+Enter newline), how: "composer (Thread.tsx:61-70)" }
# focus
- { surface: focus, capability: back to Desk, how: "« Desk » btn or Esc when card idle (Focus.tsx:45,61)" }
- { surface: focus, capability: progress + oldest wait, how: "header (Focus.tsx:63)" }
- { surface: focus, capability: undo last decision, how: "Undo btn, Z, ⌘Z (Focus.tsx:42-48,65)" }
- { surface: focus, capability: queue list click, J/K, every Detail decision key, Skip, how: "Focus.tsx:71-80" }
- { surface: focus, capability: end = All clear + Back to the Desk, how: "Focus.tsx:69" }
# chats
- { surface: chats, capability: New chat, how: "PageHead primary (Page.tsx:27); empty page « Start one » (Page.tsx:55)" }
- { surface: chats, capability: conversation list sorted by update: agent marks, title, unread badge, last message, ago; first auto-opened, how: "left list (Page.tsx:30-45)" }
- { surface: chats, capability: Delete chat (undoable from dock notice), how: "« Delete » ghost in head (Page.tsx:51)" }
- { surface: chats, capability: context chip, how: "chat-context (Thread.tsx:58). UNREACHABLE today: nothing dispatches chats/new with context; the topbar chat drawer of PROMPT §6.13 does not exist" }
- { surface: chats, capability: empty thread: team marks + 7 example prompts (click sends), how: "Thread.tsx:60-67" }
- { surface: chats, capability: send (Enter), @mention an agent (6 pills), live route hint « X will answer », thinking indicator, auto mark read, how: "composer (Thread.tsx:72-83)" }
- { surface: chats, capability: chart card (value, delta, bars/spark, sources), how: "Thread.tsx:115-124" }
- { surface: chats, capability: post card: Schedule (with edit), Edit / Cancel edit, Shorter, Discard; Scheduled / Discarded; Iris follow-up later as unread, how: "Thread.tsx:125-139, slice.ts" }
- { surface: chats, capability: reply card: Send (with edit), Edit / Cancel edit, Open in Inbox; Sent, how: "Thread.tsx:140-153" }
- { surface: chats, capability: rule card: Add to Playbook / Just this time; In the Playbook / Only for this time, how: "Thread.tsx:154-164" }
- { surface: chats, capability: brief card: Build the campaign plan → /strategy/new; Sage is on it, how: "Thread.tsx:165-172" }
- { surface: chats, capability: list card items with Open, how: "Thread.tsx:173-183" }
- { surface: chats, capability: boost card: Boost €N → inline confirm (paid spend) / Not this one; Boost set up / No boost (refusal logged), how: "Thread.tsx:184-194" }
- { surface: chats, capability: pause/resume agent, what needs me, overnight, rules, registry intents, how: "typed message (respond.ts:22-55)" }
# activity
- { surface: activity, capability: state filters Everything / Can undo / Done alone / Your decisions / Undone with counts (zero hidden), URL-kept, how: "Filters (Activity.tsx:67)" }
- { surface: activity, capability: agent filter, URL-kept, how: "« All agents ▾ » (Activity.tsx:69)" }
- { surface: activity, capability: empty → Clear filters, how: "Activity.tsx:73" }
- { surface: activity, capability: day groups with count + who worked (marks + counts), how: "Activity.tsx:78-81" }
- { surface: activity, capability: row: time, mark, agent + action (1 line), status pill when not Done, how: "Activity.tsx:88-96" }
- { surface: activity, capability: expand row → why, Playbook rule, before/after, reversibility sentence, Open link, how: "click row text (Activity.tsx:91,102-109)" }
- { surface: activity, capability: Undo · time left / Redo, how: "row buttons (Activity.tsx:98-99)" }
- { surface: activity, capability: « Show N more » per day (cap 8), how: "Activity.tsx:114-116" }

patterns:
- { family: page header, variant: brief-band h1 « Good morning, Sam. », file: widgets.tsx:107, primitive: local (.brief) }
- { family: page header, variant: review-head h1 « Your day » (2nd h1 on page), file: Desk.tsx:142-150, primitive: local }
- { family: page header, variant: Day1 Band h1, file: widgets.tsx:44, primitive: local (.desk-band) }
- { family: page header, variant: focus-top h1, file: Focus.tsx:60-66, primitive: local }
- { family: page header, variant: PageHead + primary, file: chats/Page.tsx:26, primitive: PageHead }
- { family: page header, variant: chats-head h2 + Delete, file: chats/Page.tsx:49-52, primitive: local }
- { family: page header, variant: none (AgentsLayout PageHead+Tabs), file: Activity.tsx:65, primitive: PageHead (external) }
- { family: tabs/segmented, variant: review-tabs = Filters restyled as tabs + raw <button className="filter"> Menu trigger, file: Desk.tsx:156-160, today.css:146-149, primitive: Filters + local override }
- { family: filters+counts, variant: Activity state filters, file: Activity.tsx:67, primitive: Filters }
- { family: filters+counts, variant: brief stats as filter toggles (aria-pressed), file: widgets.tsx:109-116, primitive: local, raw <button> }
- { family: filters+counts, variant: brief « For you » agent toggles, file: widgets.tsx:128, primitive: local (.brief-agent), raw <button> }
- { family: filters+counts, variant: agent Menu « All agents ▾ » (Desk without marks, Activity with marks), file: Desk.tsx:147 / Activity.tsx:69, primitive: Menu+Btn }
- { family: list/processing queue, variant: day-rows list+pane, file: Desk.tsx:171-194, primitive: local (.review/.day-rows) }
- { family: list/processing queue, variant: Focus queue (same rows, no select), file: Focus.tsx:72-76, primitive: local }
- { family: list/processing queue, variant: batch-rows expandable small cards, file: Batch.tsx:84-108, primitive: local }
- { family: list/processing queue, variant: Activity ledger by day, file: Activity.tsx:82-117, primitive: local (.ledger) }
- { family: object row, variant: day-row (tile 32, title, type line, age), file: Desk.tsx:232-262, primitive: TopicIcon+local, raw <button> }
- { family: object row, variant: day-row.done with check tile, file: Desk.tsx:175-179, primitive: local }
- { family: object row, variant: batch-row (div role=button, select, avatar/thumb/net/tile, quote, pill, chevron), file: Batch.tsx:90-96, primitive: local }
- { family: object row, variant: chat-item, file: chats/Page.tsx:35-42, primitive: local }
- { family: object row, variant: ledger lrow (raw <button class=ltext> expander), file: Activity.tsx:88-100, primitive: local }
- { family: object row, variant: feed li (LiveFeed), file: widgets.tsx:223-230, primitive: local (≈ ObjectPanel Timeline) }
- { family: object row, variant: ev-conv / ev-idea / ccard.list li, file: Evidence.tsx:24-35,62-67 / chats Thread.tsx:175-181, primitive: local }
- { family: object card, variant: detail (pane article), file: Detail.tsx:67-165, primitive: local (≈ NeedCard) }
- { family: object card, variant: detail-object bordered container w/ head, file: Detail.tsx:84-90, today.css:209-214, primitive: local }
- { family: object card, variant: ccard (chat answer card) + foot strip, file: chats Thread.tsx:116-194, base.css:593, primitive: local }
- { family: object card, variant: check-item (Day1 step card), file: Day1.tsx:76-91, primitive: local (.card) }
- { family: object card, variant: well.preview / draft agent-tint, file: parts.tsx:64-113, desk.css:13-25, primitive: local }
- { family: object sheet/panel, variant: Thread sheet, file: desk/Thread.tsx:31, primitive: Sheet }
- { family: object sheet/panel, variant: « What they did » sheet, file: widgets.tsx:62,136, primitive: MoreInfo→Sheet }
- { family: modal, variant: ConnectModal from checklist, file: Day1.tsx:90, primitive: external (onboarding) }
- { family: popover/menu/dropdown, variant: Menu agent filter / More states, file: Desk.tsx:147,159, Activity.tsx:69, primitive: Menu }
- { family: popover/menu/dropdown, variant: Why? popover, file: parts.tsx:144, primitive: Why }
- { family: popover/menu/dropdown, variant: native title tooltips (agent line, shift ticks, Recommended), file: widgets.tsx:128,193 Detail.tsx:139, primitive: none (title attr, not Tip) }
- { family: buttons (primary, secondary, tertiary, icon), variant: primary orange per decision (Detail, batch head, Focus all-clear, Day1 next step, chat card actions, New chat, Thread send icon), file: Detail.tsx:105-142, Batch.tsx:82, Day1.tsx:87, chats Thread.tsx:132-191, Page.tsx:27, desk/Thread.tsx:69, primitive: Btn primary }
- { family: buttons (primary, secondary, tertiary, icon), variant: secondary with kbd chip on every tray button, file: Detail.tsx:111-159, today.css:191, primitive: Btn kbd }
- { family: buttons (primary, secondary, tertiary, icon), variant: ghost (Focus, agent menu, Open, Discuss, Skip, Delete, Shorter, Discard, Redo), file: many, primitive: Btn ghost }
- { family: buttons (primary, secondary, tertiary, icon), variant: xs secondary « Undo · 9 min » (Activity) vs xs ghost icon Undo (LiveFeed) vs xs ghost « Undo » text (DoneView), file: Activity.tsx:98 / widgets.tsx:229 / Desk.tsx:277, primitive: Btn (3 sizes/variants) }
- { family: buttons (primary, secondary, tertiary, icon), variant: Link styled as button `<Link className="btn sm">Open</Link>`, file: Activity.tsx:108, primitive: hand-rolled }
- { family: buttons (primary, secondary, tertiary, icon), variant: raw <button className="filter"> as chips (prompts, thread suggestions, More trigger), file: chats Thread.tsx:65, desk/Thread.tsx:63, Desk.tsx:159, primitive: hand-rolled (.filter misused) }
- { family: buttons (primary, secondary, tertiary, icon), variant: raw <button className="chat-mention"> pill, file: chats Thread.tsx:74, chats.css:58-60, primitive: local }
- { family: buttons (primary, secondary, tertiary, icon), variant: link-btn « All agents », « Open → » in plan, file: Desk.tsx:195, parts.tsx:100, primitive: local .link-btn }
- { family: decision choice, variant: Suggests head + primary + secondaries (desk tray), file: Detail.tsx:133-144, primitive: Suggests }
- { family: decision choice, variant: Suggests wrapping a single primary inside ccard-acts, file: chats Thread.tsx:132,147,159,169,191, primitive: Suggests }
- { family: decision choice, variant: reject/snooze reason rows « Why? » / « Until » + numbered Btns, file: Detail.tsx:108-119, primitive: Btn (no .choice row) }
- { family: pills/status, variant: UrgencyPill (Pill tones), file: parts.tsx:48-54, primitive: Pill }
- { family: pills/status, variant: Urgency bold text (.day-urg), file: Desk.tsx:265, today.css:120-122, primitive: local }
- { family: pills/status, variant: batch urgency inline Pills « Includes urgent », file: Batch.tsx:73, primitive: Pill (dup of UrgencyPill) }
- { family: pills/status, variant: raw `<span className="pill ok">` with icon, file: chats Thread.tsx:129,145,157,168,187,195; desk/Thread.tsx:52, primitive: hand-rolled (Pill exists) }
- { family: pills/status, variant: Activity status Pill, file: Activity.tsx:96, primitive: Pill }
- { family: pills/status, variant: CountBadge (batch size, unread needs, Discuss count as raw span.count-badge), file: Desk.tsx:243, Page.tsx:38, Detail.tsx:62, primitive: CountBadge / hand-rolled }
- { family: KPI/named metric, variant: brief-stat cells (raw <button> or Link), file: widgets.tsx:109-119, primitive: local }
- { family: KPI/named metric, variant: band-stat (Stat), file: widgets.tsx:69-77, primitive: local (≈ AgentBrief stat) }
- { family: KPI/named metric, variant: clear-stats dl, file: Desk.tsx:299-303, today.css:34-37, primitive: local (≈ Metrics) }
- { family: KPI/named metric, variant: metric preview / chat chart card big num + delta class, file: parts.tsx:87-95, chats Thread.tsx:118, primitive: local (raw .delta span, Delta exists) }
- { family: KPI/named metric, variant: Evidence stats, file: Evidence.tsx:38, primitive: Metrics }
- { family: KPI/named metric, variant: progress line « N of M handled · oldest » + bar, file: Desk.tsx:220-228, primitive: local }
- { family: charts, variant: ShiftBoard hand-drawn SVG (literal W=460, fontSize 12/10), file: widgets.tsx:163-209, primitive: local }
- { family: charts, variant: Spark / Bars / StackBar, file: parts.tsx:93, chats Thread.tsx:119-120, Evidence.tsx:42, primitive: charts }
- { family: charts, variant: progress bars x2 (.review-progress .bar, .checklist-bar), file: today.css:141, 66, primitive: local }
- { family: empty state, variant: AllClear scene + stats, file: Desk.tsx:286, primitive: local (AllClearScene) }
- { family: empty state, variant: p.day-empty text, file: Desk.tsx:195,204, primitive: local }
- { family: empty state, variant: chat-empty team marks + prompts, file: chats Thread.tsx:60-67, primitive: local }
- { family: empty state, variant: Empty « No conversation yet » / « Nothing matches », file: Page.tsx:55, Activity.tsx:73, primitive: Empty }
- { family: loading, variant: Thinking « X is thinking… » / « Waiting on Claire… », file: chats Thread.tsx:69, Detail.tsx:99, primitive: Thinking }
- { family: error, variant: none (boost refusal only as log line + pill « No boost »), file: slice.ts boost, primitive: none }
- { family: undo/inline confirm, variant: InlineConfirm boost, file: chats Thread.tsx:190, primitive: InlineConfirm }
- { family: undo/inline confirm, variant: done-head strip (copy of inline-confirm look), file: Desk.tsx:274-279, today.css:27, primitive: local (≈ InlineConfirm/Reopen) }
- { family: undo/inline confirm, variant: detail-stamp rotated mono stamp, file: Detail.tsx:68, today.css:20, primitive: local }
- { family: undo/inline confirm, variant: Focus header Undo (Z/⌘Z) — the only undo there: Focus layout mounts no ActionDock (Shell.tsx:92-97), file: Focus.tsx:65, primitive: Btn }
- { family: toasts, variant: none local (dock notice via core/do & core/bulk), file: Page.tsx:51, Desk.tsx:116, primitive: ActionDock }
- { family: bulk action bar, variant: BulkBar in dock, file: Desk.tsx:163, primitive: BulkBar }
- { family: bulk action bar, variant: batch-head (SelectAll + count + primary in pane), file: Batch.tsx:77-83, primitive: local (≈ BulkBar) }
- { family: form/field, variant: decide-field input + primary, file: Detail.tsx:126-130, primitive: local (.input) }
- { family: form/field, variant: chat-composer textarea + icon primary (chats and desk thread), file: chats Thread.tsx:72-83, desk/Thread.tsx:61-71, primitive: local (dup) }
- { family: form/field, variant: inline textarea edit (draft/post/chat card), file: parts.tsx:71,82, chats Thread.tsx:128,144, primitive: local }
- { family: avatar/agent mark, variant: Mark sm/md, chain of marks, file: Detail.tsx:71, parts.tsx:41, Batch.tsx:72, primitive: Mark }
- { family: avatar/agent mark, variant: AgentAvatar mono 16 in mention pills, file: chats Thread.tsx:74,82, primitive: AgentAvatar }
- { family: avatar/agent mark, variant: TopicIcon 24/28/30/32/36 sizes, file: Desk.tsx:238, Batch.tsx:92, Day1.tsx:78, chats Thread.tsx:156,177, primitive: TopicIcon }
- { family: avatar/agent mark, variant: Mark iris as fallback face for an empty chat, file: chats/Page.tsx:36, primitive: Mark (misleading) }
- { family: "Why?"/More info, variant: WhyLine « Why <gist> » + Why? popover, file: parts.tsx:138-148, primitive: Why }
- { family: "Why?"/More info, variant: MoreInfo « What they did », file: widgets.tsx:62,136, primitive: MoreInfo }
- { family: "Why?"/More info, variant: Activity expand row with « Why: » / « Playbook rule: » text, file: Activity.tsx:104-105, primitive: local (not Why) }
- { family: "Why?"/More info, variant: chart sources line « Sources: a · b », file: chats Thread.tsx:122, primitive: local }
- { family: section/section title, variant: day-group gesture header, file: Desk.tsx:189, primitive: local }
- { family: section/section title, variant: h3.section-title (Shift board, Latest actions), file: widgets.tsx:177,218, primitive: base .section-title }
- { family: section/section title, variant: object-head label, file: Detail.tsx:85, primitive: local }
- { family: section/section title, variant: act-day-head h2, file: Activity.tsx:78-81, primitive: local }
- { family: section/section title, variant: checklist-head h2 inside raw <button>, file: Day1.tsx:56-61, primitive: local }
- { family: "·" separators and metadata, variant: inline « · » strings (detail-sub, slip, since, feed), file: Detail.tsx:74, parts.tsx:43, widgets.tsx:227, primitive: local strings }
- { family: "·" separators and metadata, variant: CSS ::after « · » (.lagent), file: activity.css:27, primitive: local }
- { family: "·" separators and metadata, variant: sources as grey chips (detail) vs list (base div.sources) vs « · » joined (chat), file: today.css:216-219, parts.tsx:117, chats Thread.tsx:122, primitive: local x3 }

hierarchy:
- { surface: desk, problem: two h1 and two headers stacked (brief greeting + « Your day »), the list is third in reading order, evidence: widgets.tsx:107, Desk.tsx:143, lead: brief becomes the page header (PageHead-like), « Your day » a section title or the list's own head }
- { surface: desk, problem: 5 brief cells at the same weight mix list filters (Need you, Urgent) with module facts (Handled alone, Reach, SoV) — same .brief-stat look for buttons and links, evidence: widgets.tsx:109-119, today.css:243-247, lead: keep Need you/Urgent as the named lead; push Reach/SoV/Handled alone into one quieter facts line or the What they did sheet }
- { surface: desk, problem: decision tray carries up to 7 equal-weight secondaries each with a kbd chip (Edit, Reject, Snooze, Ask Claire, Skip, Open, Discuss) — primary drowned, evidence: Detail.tsx:147-162, today.css:191, lead: keep primary + Edit/Reject; Snooze/Ask Claire/Skip into « Not now ▾ »; keys taught via ? / tooltips (deliberate: reverses today.css:179-191 tray rules + PROMPT §6.1 footer list) }
- { surface: desk, problem: disabled Edit shown at rest on cards with nothing to edit (dead-looking button, §3.8), evidence: Detail.tsx:152, lead: hide when not editable (deliberate: reverses Detail.tsx:151 « Edit stays in its place, muted ») }
- { surface: desk, problem: batch pane shows the batch primary AND the expanded row's own primary AND the dock BulkBar primary (up to 3 oranges at once), evidence: Batch.tsx:82,102, Desk.tsx:164, lead: one primary per zone: expanded row tray as secondary/compact }
- { surface: desk, problem: detail head says urgency twice (pill in head + list label) and position « 3 of 12 » buried in a grey sub-line, evidence: Detail.tsx:73-74, lead: fine to keep; move position next to Skip / Next }
- { surface: desk, problem: All clear h2 t-3xl bigger than any decision title; stats compete with message, evidence: today.css:32,37, lead: step down one size }
- { surface: chats, problem: every chat card wraps a single button in a full Suggests head (« Atlas suggests » + mark) inside a bubble that already names Atlas — triple attribution, evidence: chats Thread.tsx:97-99,132, lead: drop Suggests head inside agent bubbles (use btn.suggested inline mark) }
- { surface: chats, problem: « New chat » orange primary on a routine list page (rule: blue for routine list CTA), evidence: chats/Page.tsx:27, lead: verify against .btn.primary.blue (base.css:517) }
- { surface: activity, problem: Undo buttons bordered with countdown on many rows compete with the text; Pill + Undo + time = 3 marks per row, evidence: Activity.tsx:96-99, lead: Undo as tertiary text « Undo · 9 min » }
- { surface: desk-thread, problem: Slip + full PreviewBlock repeat the card above the conversation; chat starts below the fold, evidence: desk/Thread.tsx:34-35, lead: fold preview to one line (object-head) }

grouping:
- { surface: desk, problem: agent filter lives in two places (brief « For you » row and « All agents ▾ » menu), urgent filter in brief while its clear chip is in the list header, evidence: widgets.tsx:121-134, Desk.tsx:146-148, lead: list filters live above the list; brief agent row becomes status only or vice versa }
- { surface: desk, problem: list states split between tabs row and Progress line on another row; Focus (acts on the list) sits in page header outside the list card, evidence: Desk.tsx:142-162, lead: one list head: states, agent, Focus }
- { surface: desk, problem: sources shown 3 ways for one card (chips under draft, inside Why? popover, rule list), evidence: Detail.tsx:93, parts.tsx:144, lead: chips for public facts only (already), drop duplicate in popover when shown }
- { surface: desk, problem: Open/Discuss tools on the « not now » line with Snooze/Claire, evidence: Detail.tsx:155-161, lead: tools into the pane head (like Sheet tools) }
- { surface: desk, problem: Live feed, Shift board and Team (PROMPT: bottom of Desk) folded behind a « What they did » link in the brief — the only path to inline Undo of agent actions from the Desk, evidence: widgets.tsx:136,156-157, lead: keep folded but name it « Latest actions · Undo » or surface count of undoable }
- { surface: desk, problem: done item Undo strip local while dock offers Undo for the same action, evidence: Desk.tsx:274-279, lead: reuse Reopen/InlineConfirm look (deliberate: Desk.tsx:273 says it stays here, not in the dock) }
- { surface: chats, problem: composer stacks mentions row (6 pills) above field and route hint below — the routing info split around the field, evidence: chats Thread.tsx:73-82, lead: mentions in an « @ » popover; route hint inline right of field }
- { surface: chats, problem: Delete chat in header next to title, far from list item it removes, evidence: Page.tsx:51, lead: More ▾ on header or list row }
- { surface: activity, problem: reversibility shown twice (button countdown + sentence in detail); Open link only after expanding, evidence: Activity.tsx:98,107-108, lead: Open on the row, sentence only when not reversible }

simplify:
- { surface: desk, what: brief: greeting + scene + since + 5 stats + 6 agent toggles + What they did = 2 full rows at rest above the work, lead: fold to one line after first look (PROMPT §6.1 « repliable en une ligne après Got it » — currently not foldable; conflicts with widgets.tsx:80 + today.css:235 « always there » — decide) }
- { surface: desk, what: Progress bar + oldest in header, lead: merge into Needs you tab count / tooltip }
- { surface: desk, what: tray secondaries + kbd chips everywhere, lead: More/« Not now ▾ » + ? overlay }
- { surface: desk, what: Confidence meter on every WhyLine, lead: move into Why? popover (already passed there) unless low }
- { surface: desk, what: WontGuess dashed box, lead: merge into the answer field's helper text }
- { surface: desk-day1, what: checklist cards 5 × (tile, mark, text, unlocks, action), lead: compact rows; only next step expanded }
- { surface: chats, what: 6 @mention pills always visible, lead: popover on @ }
- { surface: chats, what: 7 prompt chips in empty thread, lead: 3-4 + More }
- { surface: desk-thread, what: 5 suggestion chips always visible, lead: show before first message only }
- { surface: activity, what: per-day « who worked » marks + counts, lead: tooltip on day count or drop to agent filter hint }

local_duplicates:
- { local: Detail tray (decide/decide-main/decide-alt + Suggests + self options), file: Detail.tsx:96-164, dup: useHandoffTray + NeedCard tray (Decisions.tsx:64-88, AgentPage.tsx:64-67) — same option/self/primary logic rebuilt; Desk adds modes and keys }
- { local: keys.ts decision shortcuts, file: keys.ts:15-61, dup: NeedsStack A/J/K handling (AgentPage.tsx:111-122) }
- { local: detail-head / Slip / batch handoff-top slip (3 routing lines), file: Detail.tsx:70-76, parts.tsx:36-46, Batch.tsx:71-74, dup: NeedCard head (AgentPage.tsx:52-60) / ObjectPanel Ask who }
- { local: Urgency (.day-urg) + UrgencyPill + batch inline pills, file: Desk.tsx:265, parts.tsx:48, Batch.tsx:73, dup: Pill (one urgency component) }
- { local: brief-stat / band-stat Stat / clear-stats, file: widgets.tsx:69-77,109-119, Desk.tsx:299, dup: AgentBrief stats (AgentPage.tsx:27) / Metrics (ObjectPanel.tsx:58) }
- { local: LiveFeed .feed, file: widgets.tsx:212-236, desk.css:33-39, dup: Timeline (ObjectPanel.tsx:78) + Activity ledger row }
- { local: AgentsPanel .team list, file: widgets.tsx:142-160, desk.css:40-44, dup: Band agent links (widgets.tsx:49-61) — same list twice in the file }
- { local: desk Thread messages (msg-row/bubble/who), file: desk/Thread.tsx:38-58, dup: chats Thread Message (Thread.tsx:88-105) — copy-pasted markup }
- { local: desk Thread rule card + composer, file: desk/Thread.tsx:49-70, dup: chats rule CardView + chat-composer (Thread.tsx:154-164,72-83) }
- { local: raw span.pill ok (7×), file: chats Thread.tsx:129..195, desk/Thread.tsx:52, dup: Pill tone=ok }
- { local: raw span.count-badge in Discuss, file: Detail.tsx:62, dup: CountBadge }
- { local: raw span.delta, file: parts.tsx:91, chats Thread.tsx:118, dup: Delta }
- { local: raw button.filter chips (prompts, suggestions, More trigger), file: chats Thread.tsx:65, desk/Thread.tsx:63, Desk.tsx:159, dup: Filters / Btn (aria-pressed semantics wrong) }
- { local: review-tabs restyle, file: today.css:146-149, dup: Tabs (index.tsx:140) — Filters dressed as tabs }
- { local: Link.btn.sm « Open », file: Activity.tsx:108, dup: Btn }
- { local: done-head, file: Desk.tsx:274, today.css:27-29, dup: InlineConfirm/Reopen (Feedback.tsx:97-111), same lift strip CSS }
- { local: batch-head select-all + primary, file: Batch.tsx:77-83, dup: BulkBar (Selection.tsx:94) }
- { local: day-empty / chat-empty, file: Desk.tsx:195,204, chats Thread.tsx:60, dup: Empty (index.tsx:294) }
- { local: review-head / focus-top / chats-head hand-rolled headers, file: Desk.tsx:142, Focus.tsx:60, Page.tsx:49, dup: PageHead (index.tsx:279) }
- { local: two progress bars, file: today.css:141-142 (.review-progress .bar), 66-67 (.checklist-bar), dup: NeedsStack bar (AgentPage.tsx:131) — no shared primitive }
- { local: Activity expand « Why: / Playbook rule: », file: Activity.tsx:104-105, dup: Why (More.tsx:38) }
- { local: native title tooltips, file: widgets.tsx:54,128, Detail.tsx:139,157, dup: Tip (index.tsx:165) }
- { local: literal px/radius, file: today.css:20,23,27,49,157 (60px,10px 12px,6px), chats.css:25,27,29,58 (10px 14px, radius 6px, 26px, 999px), activity.css:8 (44px 22px), widgets.tsx:168 (W 460, rowH 22, fontSize 12/10), dup: --s*/--r-* tokens }

base_css_owned:
- .ccard > .ccard-acts (base.css:593) — only chats/Thread + desk/Thread
- .legend-dot (base.css:588) — only widgets.tsx:180
- .items-end (base.css:585) — only chats Thread.tsx:117
- .m-0 (base.css:584) — only widgets.tsx:178
- .day-tabs ~ .day-list (base.css:102) — dead, no TSX uses it
- not owned but overridden locally: .decide*/.decide-alt/.decide-main (base.css:541-558, shared with src/ui AgentPage, publishing, video, agents; today.css:186-195 overrides)
