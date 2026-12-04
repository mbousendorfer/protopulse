# B-inbox (src/features/inbox)

files_read: [src/features/inbox/Page.tsx, src/features/inbox/parts.tsx, src/features/inbox/inbox.css, src/features/inbox/RulesSheet.tsx, src/features/inbox/SavedSheet.tsx, src/features/inbox/LabelsSheet.tsx, src/features/inbox/agent.tsx, src/features/inbox/filters.ts, src/features/inbox/saved.ts, src/features/inbox/rules.ts (l.1-60), src/ui/index.tsx, src/ui/AgentPage.tsx (l.14-149), src/ui/More.tsx (l.8-34), src/ui/Selection.tsx (l.94-128), exports of src/ui/{Decisions,ObjectPanel,Feedback,charts,Avatar,SocialAvatar,Illustrations}.tsx, PROMPT.md §3/§5/§6.0/§6.2/§10]
# not read (logic only, no UI): slice.ts, script.ts, history.ts, person.ts, products.ts, translate.ts, *.test.ts

surfaces:
- { id: S1-list, route: /inbox (?view= ?label= ?sort= + filter params), files: Page.tsx:257-405, parts.tsx, goal: "see what came in, narrow it, and act on one or many conversations" }
- { id: S2-needs, route: /inbox (band above list, hidden while a conversation is open), files: Page.tsx:268-281, Page.tsx:412-459 (NeedConvCard), ui/AgentPage NeedsStack, goal: "clear what Nova waits on Sam for, one card at a time" }
- { id: S3-panel, route: /inbox/:id, files: Page.tsx:544-961 (ConversationPanel, AssignNote, HistoryTab, ContactTab, ProductFound), goal: "read one conversation and send / decide / moderate it" }
- { id: S4-rules, route: /inbox?rules=1, files: RulesSheet.tsx, rules.ts, goal: "set what Nova does alone on arrival, and response targets" }
- { id: S5-saved, route: /inbox?saved=1, files: SavedSheet.tsx, saved.ts, goal: "manage the team's saved replies" }
- { id: S6-labels, route: /inbox?labels=1, files: LabelsSheet.tsx, goal: "rename / delete / add labels everywhere" }
- { id: S7-cmdk, route: ⌘K bar + Chat (no own screen), files: agent.tsx:50-171, filters.ts:58-85, goal: "reach a conversation, a rule or a filtered list by asking" }

capabilities:
# S1-list
- { surface: S1, capability: open Settings menu (Saved replies + count, Rules + "N on", Labels + count), how: PageHead "Settings ▾" Page.tsx:261-265 }
- { surface: S1, capability: Nova brief sentence + link to the lead conversation, how: AgentBrief link Page.tsx:270 }
- { surface: S1, capability: brief figures Waiting on you (past target), Response time today (median), New today (spark per hour, top 3 networks), how: at rest Page.tsx:271-275 }
- { surface: S1, capability: state filters with counts: All, With the team, Waiting on Claire, To review, Handled by Nova, Hidden (only states with >0), how: ib-bar Filters Page.tsx:286 }
- { surface: S1, capability: Views menu: Team (You, Claire, Léo, Yanis + waiting · N over), Saved views (Sam's + Negative today), By post (top 4, waiting count), Labels (each + count), how: "Views ▾" Page.tsx:241-254,287 }
- { surface: S1, capability: Select all (mixed state), how: list head Page.tsx:307 }
- { surface: S1, capability: search people and messages, how: list head input Page.tsx:308 }
- { surface: S1, capability: Filters popover: network, type, sentiment, profile/account, date (Today/7d/30d), assignee (Anyone/Not assigned/each), review status, hidden by (Nova/rule/you + counts), switches Waiting on Claire (if Claire on), Marked as spam, Deleted from the network, Buying intent; badge = count on, how: "Filters" Page.tsx:173-193,309-314 }
- { surface: S1, capability: sort Waiting longest / Newest / Oldest / Most urgent / Buying intent (checked), how: sort menu Page.tsx:315-316, ?sort= }
- { surface: S1, capability: Review all N (To review view only, nothing selected), how: Page.tsx:317 }
- { surface: S1, capability: active-filter chips, each removes its filter (label chip too), how: Page.tsx:321-323 }
- { surface: S1, capability: Clear filters, how: link Page.tsx:325 }
- { surface: S1, capability: Save as view (name prefilled from describe(), Cancel, Save view), how: link → inline form Page.tsx:331-337 }
- { surface: S1, capability: Delete this view (journal + Undo), how: link when a saved view is on Page.tsx:326-330 }
- { surface: S1, capability: post header (comments · waiting) + All posts, how: after By post or panel post link Page.tsx:341,497-509 }
- { surface: S1, capability: row info at rest: author (bold when unread), type, mood, profile/account, "Wants to buy", labels, last message, last reply preview (Nova or teammate), status, reviewed check, wait, time, assignee face, how: Page.tsx:372-392 }
- { surface: S1, capability: day group headers (Today / Yesterday / date) when sorted by date, how: Page.tsx:360,371 }
- { surface: S1, capability: open a conversation, how: row click or author link Page.tsx:373,378 }
- { surface: S1, capability: select row / range, how: checkbox on hover, shift-click, cmd-click Page.tsx:373-374 ; Esc clears (useSelection) }
- { surface: S1, capability: row quick actions on hover/focus: Send (draft), Unhide (hidden), Mark reviewed, how: Page.tsx:364-368,391 }
- { surface: S1, capability: reviewed check with "Reviewed by X" tooltip, wait tag, status pill (Léo replied, Liked no reply, Replies at hh:mm, nudged, Hidden/Deleted/Spam by…), how: Page.tsx:76-86,388 }
- { surface: S1, capability: With the team view rows (Waiting on Claire / With Léo, Claire's answer or "Asked Xm ago · nudged", teammate line) + Open, how: view=team Page.tsx:351-354,462-494 }
- { surface: S1, capability: bulk Send N (of M), Mark reviewed / not, Assign ▾ (Me, Claire if on, Léo, Yanis, Nobody), Label ▾ (+ new label field), Sentiment ▾, Hide/Unhide, Like, Report as spam, Ban the authors, Delete… (InlineConfirm), how: select rows → dock BulkBar Page.tsx:292-305,342-346 }
- { surface: S1, capability: empty states "Everything is reviewed" / "No conversations here" + Clear filters, how: Page.tsx:348-350 }
- { surface: S1, capability: deep link to a hidden conversation resets filters so it shows, how: /inbox/:id Page.tsx:141 }
# S2-needs
- { surface: S2, capability: pile with "N of M" + progress, Previous (K), Skip (J), A = first decision, how: NeedsStack (ui/AgentPage) }
- { surface: S2, capability: Send all N ready, how: stack header Page.tsx:280 }
- { surface: S2, capability: card primary: Send / Send holding reply / Send as is / Reply (you're replying) / Take over (no draft), how: Page.tsx:435-437 }
- { surface: S2, capability: alt: Edit (opens panel in edit mode), Take over, Ask Claire, how: Page.tsx:438-442 }
- { surface: S2, capability: Open (panel), author link, how: Page.tsx:427,443 }
- { surface: S2, capability: Why Nova escalated popover (rule, trigger words, fan, never), how: "Why?" Page.tsx:431, parts.tsx:68-79 }
- { surface: S2, capability: trigger words highlighted, translation line, post "On …", public + DM halves, flagged passage tooltip, how: Page.tsx:444-455 }
# S3-panel
- { surface: S3, capability: opening marks the conversation read (inbox/read), how: Page.tsx:571 }
- { surface: S3, capability: close (Esc / ✕), next/prev conversation (↑↓ / J K), how: Page.tsx:144-157,619 }
- { surface: S3, capability: author name → Contact tab, how: Page.tsx:606 }
- { surface: S3, capability: contact line (customer since, orders · €, followers, tags), how: header Page.tsx:609-616 }
- { surface: S3, capability: Assign ▾, how: tools Page.tsx:623-624 }
- { surface: S3, capability: Mark reviewed / not, how: Page.tsx:625 }
- { surface: S3, capability: More ▾: Sentiment (3, checked), Like/Unlike, Reply in private (comments/mentions/ads → opens -dm), Report as spam, Ban/Unban, Delete… (InlineConfirm), disabled note for reviews, how: Page.tsx:627-638,653-655 }
- { surface: S3, capability: remove a label (chip ×), add label (+ Label popover with new), how: Page.tsx:639-642 }
- { surface: S3, capability: assign note for teammate: Add / Edit / Save (⌘Enter) / Cancel (Esc), how: Page.tsx:806-832 }
- { surface: S3, capability: Nova rule suggestion: Apply / Dismiss, how: Page.tsx:646-652 }
- { surface: S3, capability: tabs Conversation / Contact / History with counts, how: Page.tsx:656-660 }
- { surface: S3, capability: post link → list filtered on that post, how: Page.tsx:665 }
- { surface: S3, capability: review stars, translations under foreign messages, internal notes in thread, how: Page.tsx:666-684 }
- { surface: S3, capability: Save as reply under any sent message (opens Saved replies seeded), how: Page.tsx:686 }
- { surface: S3, capability: Undo an auto-reply "Undo · Nm left", how: Page.tsx:687-689 }
- { surface: S3, capability: "Answer this one" when Nova liked instead, how: Page.tsx:693 }
- { surface: S3, capability: Nova note + Open the DM link, how: Page.tsx:695 }
- { surface: S3, capability: Claire's verdict block, how: Page.tsx:696-698 }
- { surface: S3, capability: draft: Why? (escalation, or source = saved reply + rules), how: Page.tsx:703-711 }
- { surface: S3, capability: English version under Nova's draft (foreign language), how: Page.tsx:716 }
- { surface: S3, capability: product found + More info sheet (runner-up, tracked link, offer), how: Page.tsx:712,948-961 }
- { surface: S3, capability: Send / Send holding reply (Nova suggests), Edit → textareas public + DM → Send edited reply / Cancel, how: Page.tsx:733-744 }
- { surface: S3, capability: draft More ▾: Take over, Ask Claire (if on), Hide, how: Page.tsx:745-749 }
- { surface: S3, capability: attachments remove / Add back, how: Page.tsx:722-732 }
- { surface: S3, capability: Unhide (hidden conv), how: Page.tsx:754-756 }
- { surface: S3, capability: Waiting on Claire block: Why?, Review on Desk link, how: Page.tsx:757-768 }
- { surface: S3, capability: composer: folded "Note for the team" while a draft waits; Reply / Note toggle; Saved replies ▾ (fills {name}); Send / Add note; ⌘Enter, how: Page.tsx:770-798 }
- { surface: S3, capability: History tab: each action by Nova/rule/Echo/you/teammate, reason, Undo per line, Undone pill, how: Page.tsx:837-863 }
- { surface: S3, capability: Contact tab: Nova's line on the person, facts (followers, spent, orders, since), About, other conversations (links), Shopify orders with status, no-record note, how: Page.tsx:866-942 }
# S4-rules
- { surface: S4, capability: autonomy sentence + link "Rules are on X" → /agents/nova?tab=autonomy, how: RulesSheet.tsx:29-34 }
- { surface: S4, capability: Apply all N waiting changes (Draft/Suggest), how: RulesSheet.tsx:35-40 }
- { surface: S4, capability: rule on/off, Edit, Delete (journal + Undo), how: RulesSheet.tsx:50-52 }
- { surface: S4, capability: Add a rule → templates (with "catches N today") → form: words, conditions (link/email/emojis/mentions), network, type, action (Label/Assign/Hide/Mark reviewed/Set sentiment), label pick or New label…, assignee, sentiment Seg, "Also apply to N now", Add / Save / Cancel, how: RulesSheet.tsx:56-60,80-164 }
- { surface: S4, capability: response targets per type (30m…24h), how: RulesSheet.tsx:61-73 }
# S5-saved
- { surface: S5, capability: list with uses / "saved by you", Edit, Delete (Undo), Add (name + reply), seeded form from Save as reply, how: SavedSheet.tsx:13-57 }
# S6-labels
- { surface: S6, capability: list with conversation + rule counts, Rename (everywhere), Delete, Add, how: LabelsSheet.tsx:16-48 }
# S7-cmdk
- { surface: S7, capability: "reply to X [with saved reply]" → opens conversation (puts saved reply in draft), Chat returns a reply card, how: agent.tsx:50-79 }
- { surface: S7, capability: "label/assign/hide/review … " → new rule applied now + See the rules, how: agent.tsx:95-127 }
- { surface: S7, capability: "who is waiting longest?" → Open them, longest first (?sort=waiting), how: agent.tsx:138-143 }
- { surface: S7, capability: "show me negative Instagram DMs this week" → Open them in the Inbox / Save as a view, how: agent.tsx:152-171 }
- { surface: S7, capability: Desk batch "N replies Nova drafted" (want to buy · ready) → Send N selected (cross-lot, rendered on Desk), how: agent.tsx:181-186 }
- { surface: S7, capability: moderator ⇧D triggers (11 events) land on /inbox views, how: agent.tsx:193-205 }

patterns:
- { family: page header, variant: PageHead agent + ghost "Settings ▾" menu, file: Page.tsx:259-265, primitive: PageHead + Menu }
- { family: page header, variant: object header hand-rolled (avatar 40, h2 button, meta line, contact line, status Pill, ✕), file: Page.tsx:603-620, primitive: local (duplicates Sheet obj head meta/status/tools/nav) }
- { family: page header, variant: contact header (avatar 48, h3 + tags, handles), file: Page.tsx:884-897, primitive: local }
- { family: page header, variant: post head (Net + bold title · counts + ghost "All posts"), file: Page.tsx:497-509, primitive: local }
- { family: tabs/segmented, variant: Tabs with counts in panel, file: Page.tsx:656-660, primitive: Tabs }
- { family: tabs/segmented, variant: composer Reply / Note raw <button class=ib-mode> pill toggle (26px, 999px), file: Page.tsx:777-778 inbox.css:76-78, primitive: local (duplicates Seg) }
- { family: tabs/segmented, variant: sentiment Seg sm in rule form, file: RulesSheet.tsx:155, primitive: Seg }
- { family: filters+counts, variant: state Filters with counts, file: Page.tsx:286, primitive: Filters }
- { family: filters+counts, variant: Views menu (Team / Saved / By post / Labels with counts), file: Page.tsx:241-254,287, primitive: Menu }
- { family: filters+counts, variant: Filters popover of 8 select-btn Menus + 4 Switches (menu inside popover), file: Page.tsx:173-193,309-314 inbox.css:86, primitive: Pop + Menu + Switch + base .select-btn }
- { family: filters+counts, variant: active chips = raw <button class="filter" aria-pressed=true> + ✕ (same look as a selected state filter), file: Page.tsx:322-323, primitive: local reuse of .filter }
- { family: filters+counts, variant: rule conditions raw <button class=filter aria-pressed> toggles, file: RulesSheet.tsx:136, primitive: local reuse of .filter }
- { family: filters+counts, variant: sort menu with checked, file: Page.tsx:315, primitive: Menu }
- { family: list/processing queue, variant: Needs you pile, file: Page.tsx:279-281, primitive: NeedsStack }
- { family: list/processing queue, variant: ib-rows list in .card with day headers, file: Page.tsx:356-397, primitive: local }
- { family: list/processing queue, variant: ib-needs list (With the team only), file: Page.tsx:352-354, primitive: local }
- { family: list/processing queue, variant: bordered ib-rules list reused for rules, saved replies, labels, file: inbox.css:111-117 RulesSheet.tsx:41 SavedSheet.tsx:17 LabelsSheet.tsx:19, primitive: local }
- { family: list/processing queue, variant: Contact "Other conversations" .rows py-6, file: Page.tsx:873-877, primitive: base .rows }
- { family: object row, variant: ib-row grid 28/40/1fr/168px/96px, meta line + quote + ReplyLine + status cell + time/assignee swapped for hover acts, file: Page.tsx:372-393 inbox.css:205-252, primitive: local }
- { family: object row, variant: ib-need grid 28/40/1fr/auto with Pill + ReplyLine + WaitTag + ghost Open, file: Page.tsx:465-483 inbox.css:180-197, primitive: local }
- { family: object row, variant: rule / saved / label row (text + Switch + xs Edit + icon Delete), file: RulesSheet.tsx:45-53 SavedSheet.tsx:21-28 LabelsSheet.tsx:24-37, primitive: local }
- { family: object row, variant: history line (mono time, mark/face/rule dot, text, Undo), file: Page.tsx:848-858 inbox.css:274-281, primitive: local (duplicates ObjectPanel Timeline) }
- { family: object row, variant: order row (.ib-orders, sunk + border), file: Page.tsx:931-936 inbox.css:71, primitive: local }
- { family: object row, variant: attachment row (.ib-attach panel + border), file: Page.tsx:723-731 inbox.css:51, primitive: local }
- { family: object card, variant: NeedCard (conv), file: Page.tsx:425-457, primitive: NeedCard }
- { family: object card, variant: ib-draft card (panel + border, r-card) also reused for Hidden and Waiting on Claire blocks, file: Page.tsx:702,755,758 inbox.css:46, primitive: local }
- { family: object card, variant: ib-claire caution-wash box, file: Page.tsx:697 inbox.css:43, primitive: local }
- { family: object card, variant: ib-assign-note bordered box, file: Page.tsx:817 inbox.css:284, primitive: local }
- { family: object card, variant: chat bubbles ib-msg (them sunk / nova wash / you lift-2 / note dashed caution) and ib-bubble (them/nova), two bubble systems, file: inbox.css:32-41,81-83,162-168, primitive: local (also .bubble in chats/desk Thread) }
- { family: object sheet/panel, variant: docked aside.ib-panel card, sticky, 480-620px, own slide-in, file: Page.tsx:602 inbox.css:17-23,93-101, primitive: local (not Sheet/ObjectPanel) }
- { family: object sheet/panel, variant: Sheet wide (Rules, Saved), Sheet (Labels), file: RulesSheet.tsx:27 SavedSheet.tsx:13 LabelsSheet.tsx:16, primitive: Sheet }
- { family: object sheet/panel, variant: MoreInfo sheet for product, file: Page.tsx:951, primitive: MoreInfo }
- { family: modal, variant: none }
- { family: popover/menu/dropdown, variant: Menu with icon/hint/desc/danger/heading/checked, file: Page.tsx:261,287,315,623,627,745,787, primitive: Menu }
- { family: popover/menu/dropdown, variant: LabelMenu = Pop with raw <button class=menu-item> + inline form, file: Page.tsx:526-540, primitive: local (hand-rolled menu in Pop) }
- { family: popover/menu/dropdown, variant: base .select-btn triggers (filter pop) vs ghost Btn + ChevronDown triggers (rule form, targets, Assign), file: Page.tsx:174-188 vs RulesSheet.tsx:140-153,68, primitive: mixed }
- { family: buttons (primary, secondary, tertiary, icon), variant: primary orange (NeedCard main, Send, Send edited, composer Send, Add the rule/Save, Rename), file: Page.tsx:435-437,736,741,793 RulesSheet.tsx:159 SavedSheet.tsx:52 LabelsSheet.tsx:28, primitive: Btn primary }
- { family: buttons (primary, secondary, tertiary, icon), variant: secondary (Edit, Take over, Ask Claire, Unhide, Answer this one, Review all, Send all ready, Add a rule, Apply rule), file: Page.tsx:280,317,439-441,649,693,742,755, primitive: Btn }
- { family: buttons (primary, secondary, tertiary, icon), variant: tertiary ghost Btn used as menu trigger and action alike (Settings, Views, Filters, Sort, Assign, Mark reviewed, More, Open, All posts, Label xs), file: Page.tsx:261,287,309,315,481,506,623-627,642, primitive: Btn ghost }
- { family: buttons (primary, secondary, tertiary, icon), variant: link-btn (Clear filters, Save as view, Delete this view, Save as reply, post link, Open the DM, Review on Desk, Add a note, autonomy link, attachment ✕), file: Page.tsx:325-331,665,686,695,728,766,815 RulesSheet.tsx:33, primitive: base .link-btn }
- { family: buttons (primary, secondary, tertiary, icon), variant: icon ghost (✕ close, row Unhide/Mark reviewed, delete rule/saved/label), file: Page.tsx:366-367,619 RulesSheet.tsx:52, primitive: Btn icon }
- { family: buttons (primary, secondary, tertiary, icon), variant: raw buttons (ib-author-btn all:unset, ib-label ✕, ib-template, ib-mode, filter chips), file: Page.tsx:606,640,777 RulesSheet.tsx:92 inbox.css:13,290,295, primitive: local }
- { family: decision choice, variant: NeedCard tray (Suggests main / Or alt / Open), file: Page.tsx:434-443, primitive: NeedCard+Suggests }
- { family: decision choice, variant: panel draft row: Suggests(Send) + Edit + More▾(Take over, Ask Claire, Hide), file: Page.tsx:740-749, primitive: Suggests + local row }
- { family: decision choice, variant: rule suggestion ib-suggest hand-rolled "Nova suggests: …" + Apply/Dismiss, file: Page.tsx:647-651 inbox.css:119, primitive: local (duplicates Suggests) }
- { family: decision choice, variant: rule templates ib-template (bordered buttons, aria-pressed), file: RulesSheet.tsx:92 inbox.css:289-292, primitive: local (closest: choice row) }
- { family: pills/status, variant: Pill status w/ tone (row, panel header, NeedRow, History Undone, order status, contact tags), file: Page.tsx:388,472-473,614,618,856,889,934, primitive: Pill }
- { family: pills/status, variant: Pill used as reason label inside why line (Your call / Check a passage / You're replying), file: Page.tsx:430-433, primitive: Pill }
- { family: pills/status, variant: ib-label filled (panel) vs outlined (row), file: inbox.css:12,226 Page.tsx:382,640, primitive: local }
- { family: pills/status, variant: ib-wait text (red when over) / ib-over, file: parts.tsx:52 inbox.css:122-128 (restyled by desk.css:65), primitive: local, shared with desk/Evidence.tsx:10 }
- { family: pills/status, variant: Kind + Mood icon-text (mood coloured), file: parts.tsx:21-23 inbox.css:153-155,220, primitive: local, shared with desk/Evidence.tsx }
- { family: pills/status, variant: ib-said rounded lift pill (NeedRow) vs plain quote (row override), file: inbox.css:156,228 parts.tsx:56, primitive: local }
- { family: KPI/named metric, variant: AgentBrief 3 stats, file: Page.tsx:269-276, primitive: AgentBrief }
- { family: KPI/named metric, variant: ib-facts dl strip (value over name), file: Page.tsx:917-924 inbox.css:65-69, primitive: local (duplicates ObjectPanel Metrics/Props) }
- { family: KPI/named metric, variant: counts in meta text ("3 orders · €240", "· 4 comments · 2 waiting"), file: Page.tsx:504,612, primitive: local }
- { family: charts, variant: Spark in brief, file: Page.tsx:274, primitive: Spark }
- { family: empty state, variant: Empty (quiet / search), file: Page.tsx:349-350, primitive: Empty }
- { family: empty state, variant: NeedsStack empty line, file: Page.tsx:279, primitive: NeedsStack }
- { family: empty state, variant: faint text (history empty, "First time they write", no customer record), file: Page.tsx:860,878,908, primitive: local }
- { family: loading, variant: none }
- { family: error, variant: none (disabled items with reason: "Reviews can't be hidden…" as title or disabled menu item), file: Page.tsx:300-304,637 }
- { family: undo/inline confirm, variant: InlineConfirm danger (bulk delete, panel delete), file: Page.tsx:343,654, primitive: InlineConfirm }
- { family: undo/inline confirm, variant: inline "Undo · Nm left" xs ghost on auto-reply, file: Page.tsx:688, primitive: Btn }
- { family: undo/inline confirm, variant: History per-line Undo, file: Page.tsx:856, primitive: Btn }
- { family: undo/inline confirm, variant: attachment Add back link, file: Page.tsx:728, primitive: link-btn }
- { family: toasts, variant: via dock notice (core/do, bulk) — no local toast, file: Page.tsx:328 RulesSheet.tsx:52 SavedSheet.tsx:27, primitive: ActionDock }
- { family: bulk action bar, variant: BulkBar 10 actions + LabelMenu control; partial reasons as title, not note, file: Page.tsx:292-305, primitive: BulkBar }
- { family: form/field, variant: borderless search input in list head, file: Page.tsx:308 inbox.css:9-11, primitive: local }
- { family: form/field, variant: textarea composer (note mode caution tint), draft edit textareas, assign note textarea, file: Page.tsx:714,719,781,823 inbox.css:80, primitive: base .textarea }
- { family: form/field, variant: inline name forms (Save as view w-240, label rename, new label, rule form stack), file: Page.tsx:333-337,534-537 LabelsSheet.tsx:26,43 RulesSheet.tsx:128-162, primitive: base .input }
- { family: form/field, variant: Switch (filters, rule on/off, apply now), file: Page.tsx:190-192,312 RulesSheet.tsx:50,157, primitive: Switch }
- { family: avatar/agent mark, variant: SocialAvatar 16/24/40/48, file: Page.tsx:375,426,604,669,887, primitive: SocialAvatar }
- { family: avatar/agent mark, variant: Mark (sm) vs AgentAvatar mono 16 for the same Nova/Claire, file: Page.tsx:73,451,648 parts.tsx:57, primitive: Mark / AgentAvatar }
- { family: avatar/agent mark, variant: AssigneeFace local wrapper, file: Page.tsx:71-74, primitive: local (duplicates ObjectPanel Who) }
- { family: avatar/agent mark, variant: rule dot ib-history-rule, file: inbox.css:280, primitive: local (duplicates .obj-dot) }
- { family: "Why?"/More info, variant: Why popover (escalation, draft source), file: Page.tsx:431,704,707,760, primitive: Why }
- { family: "Why?"/More info, variant: MoreInfo (product), file: Page.tsx:951, primitive: MoreInfo }
- { family: "Why?"/More info, variant: ib-why label/value grid inside Why/MoreInfo, file: parts.tsx:72 Page.tsx:952 inbox.css:145-147, primitive: local (Why has `facts` prop for this) }
- { family: "Why?"/More info, variant: tooltips: FlagText, title attrs (reviewed by, wait target), file: Page.tsx:388,453 parts.tsx:52, primitive: Tip / title }
- { family: section/section title, variant: .section-title (Contact: Other conversations, About, Orders), file: Page.tsx:871,925,929, primitive: base .section-title }
- { family: section/section title, variant: h3 "Response targets" + muted p, file: RulesSheet.tsx:62-63, primitive: local }
- { family: section/section title, variant: "Start from" t-sm label, file: RulesSheet.tsx:86, primitive: local }
- { family: section/section title, variant: ib-day h3 day headers, file: Page.tsx:371 inbox.css:201-203, primitive: local }
- { family: section/section title, variant: ib-draft-by / ib-reply-by "Nova's draft" headings (Nova ink), file: Page.tsx:451,703 inbox.css:47,166, primitive: local (two classes, same thing) }
- { family: "·" separators and metadata, variant: ib-meta-line with CSS ::before "·" + per-child opt-outs, file: inbox.css:150-152,223,244, primitive: local }
- { family: "·" separators and metadata, variant: literal " · " in text (faint spans), file: Page.tsx:475,504,648,727,820 RulesSheet.tsx:48 SavedSheet.tsx:23 LabelsSheet.tsx:34, primitive: local }
- { family: "·" separators and metadata, variant: network as text NETWORK_LABEL in meta (card, panel header, brief sub), file: Page.tsx:275,428,607, primitive: local (should be Net icon, PROMPT §6.0) }

hierarchy:
- { surface: S1, problem: five stacked bands before the first row (PageHead, AgentBrief, NeedsStack band, state filters + Views, list head + chips), evidence: Page.tsx:259-318, lead: in lot: merge ib-bar into the list head, chips under it; brief + pile order is cross-lot, fixed by §3.9 / ui/AgentPage }
- { surface: S1, problem: row meta line puts author, type, mood, account, "Wants to buy", labels at one weight, then quote, then reply, then status pill + check + wait, then time + face: 10+ signals per row, evidence: Page.tsx:377-392, lead: one meta line (author · kind), status cell = status OR wait; labels/account/intent columns are spec'd §6.2, move only by orchestrator decision }
- { surface: S1, problem: Pill tone stripped of 'ok' on rows (Page.tsx:388) but kept in panel header (618): same status, two weights, evidence: Page.tsx:388 vs 618, lead: one rule for status colour }
- { surface: S2, problem: card why-line packs a Pill + reason + Why? and the aside WaitTag; status Pill ("Your call") competes with the orange primary, evidence: Page.tsx:429-433, lead: reason as text, status only if it differs from the pile }
- { surface: S2, problem: card meta spells the network as text next to a SocialAvatar that already shows it, evidence: Page.tsx:428, lead: drop text, Net icon only }
- { surface: S3, problem: the decision (draft + Send) sits under header, contact line, tools row, assign note, rule suggestions, inline confirm, tabs and the thread; at rest five rows of chrome before content, evidence: Page.tsx:603-660 vs 701, lead: tools into header More; contact line into Contact tab; suggestions next to draft }
- { surface: S3, problem: status Pill in header + "Nova's draft" heading + Suggests head say the same state three times, evidence: Page.tsx:618,703-705,741, lead: one }
- { surface: S3, problem: "Mark reviewed" is a full ghost button at the same weight as Assign and More, evidence: Page.tsx:625, lead: icon toggle or into More }
- { surface: S3, problem: Contact tab KPIs (ib-facts) restate header contact line, evidence: Page.tsx:609-616 vs 917-924, lead: keep one (tab) }
- { surface: S4, problem: Response targets is a second setting family appended under rules at h3, no separation from rule list actions, evidence: RulesSheet.tsx:61-73, lead: tab or own section title }

grouping:
- { surface: S1, issue: narrowing controls split in three places: states + Views above the card, Filters + Sort + search in list head, chips + Save as view under it, evidence: Page.tsx:285-340, lead: one filter bar: states · Views · Filters · Sort, chips under }
- { surface: S1, issue: same concept twice: state "Waiting on Claire" vs switch "Waiting on Claire"; state "To review" vs review filter; state "Hidden" vs "Hidden by" filter; "Negative today" saved view vs sentiment filter, evidence: Page.tsx:39,186-192, lead: merge (states own them, filters only refine) }
- { surface: S1, issue: same object, two row shapes (ib-row vs ib-need for With the team), evidence: Page.tsx:351-397,462-485, lead: one row, status cell says "With Léo" }
- { surface: S1, issue: post context appears as PostHead inside list + Views button name, not as a chip like other filters, evidence: Page.tsx:255,341, lead: chip }
- { surface: S3, issue: labels (object data) sit in the tools row among actions; sentiment shown in header meta but changed in More, evidence: Page.tsx:607,627-642, lead: properties block (labels, sentiment, assignee) vs actions }
- { surface: S3, issue: rule suggestion block far from the draft it changes, between tools and tabs, evidence: Page.tsx:646-652, lead: under the draft or in Why }
- { surface: S3, issue: draft alternatives in More (Take over, Ask Claire, Hide) while the same decision on the NeedCard shows Edit / Take over / Ask Claire visible, evidence: Page.tsx:438-442 vs 745-749, lead: same tray component both places }
- { surface: S3, issue: moderation (spam/ban/delete) in tools More, Hide in draft More, Unhide in a separate block: hide/unhide split from other moderation, evidence: Page.tsx:627-638,748,754-756, lead: one Moderate menu }
- { surface: S4-S6, issue: three sheets share the ib-rules list + ib-rule-form but each has its own add pattern (button → form / form at top / inline input row), evidence: RulesSheet.tsx:60 SavedSheet.tsx:16,31 LabelsSheet.tsx:43-46, lead: one add pattern }

simplify:
- { surface: S1, what: AgentBrief + NeedsStack band always shown even when the list is the task, lead: cross-lot, fixed by §3.9 (observation only) }
- { surface: S1, what: Filters popover lists 8 dropdowns + 4 switches; rarely used Hidden by / spam / deleted / profile always present, lead: fold rare ones under "More filters" or into Hidden state }
- { surface: S1, what: row labels + account + "Wants to buy" inline on every row, lead: hover / panel; keep intent as status (spec'd §6.2: orchestrator decides) }
- { surface: S1, what: Review all button sits in list head while rows already have hover Mark reviewed and bulk, lead: bulk Select all → Mark reviewed (Review all spec'd §6.2) }
- { surface: S3, what: contact line in header (since, orders €, followers, tags), lead: Contact tab only (or popover on name) }
- { surface: S3, what: tools row (Assign, Mark reviewed, More, labels, + Label) always visible, lead: merge into header tools / More }
- { surface: S3, what: AssignNote empty state "Add a note for X" link at rest, lead: into Assign menu }
- { surface: S3, what: "Save as reply" link under every sent message, lead: message hover / More (spec'd §6.2) }
- { surface: S4, what: Response targets in the Rules sheet, lead: tab "Targets" }

local_duplicates:
- { local: aside.ib-panel + ib-panel-head (avatar, title, meta, status, ✕, J/K nav handled in page), file: Page.tsx:602-620 inbox.css:17-23, primitive: Sheet (obj head: meta/status/tools/nav) / ObjectPanel }
- { local: HistoryTab ib-history, file: Page.tsx:837-863 inbox.css:274-281, primitive: ObjectPanel Timeline + Who }
- { local: ib-facts dl, file: Page.tsx:917-924 inbox.css:65-69, primitive: ObjectPanel Metrics / Props }
- { local: AssigneeFace, file: Page.tsx:71-74, primitive: ObjectPanel Who }
- { local: ib-history-rule dot, file: inbox.css:280, primitive: ObjectPanel .obj-dot (Who fallback) }
- { local: ib-suggest "Nova suggests:" row, file: Page.tsx:647-651 inbox.css:119, primitive: Suggests }
- { local: ib-mode Reply/Note toggle, file: Page.tsx:777-778 inbox.css:76-78, primitive: Seg }
- { local: LabelMenu raw .menu-item buttons in Pop, file: Page.tsx:526-540, primitive: Menu (+ Pop for the field) }
- { local: active chips raw button.filter, file: Page.tsx:322-323, primitive: Filters (look) — no removable-chip primitive }
- { local: ib-label (two variants), file: inbox.css:12-14,226, primitive: Pill }
- { local: ib-why label/value grid, file: parts.tsx:72 Page.tsx:952 inbox.css:145-147, primitive: Why `facts` prop / Props }
- { local: ib-draft / ib-claire / ib-assign-note boxes, file: inbox.css:43,46,284, primitive: ObjectPanel Ask / card }
- { local: PostHead, file: Page.tsx:497-509, primitive: none (header pattern) }
- { local: NeedRow vs ib-row, file: Page.tsx:462-485, primitive: DecisionRow (Decisions.tsx:11) for a waiting row }
- { local: ib-search borderless input, file: inbox.css:9-11, primitive: none }
- { local: ib-draft-by vs ib-reply-by (same heading), file: inbox.css:47,166, primitive: Suggests head }
- { local: ib-msg .bubble vs ib-bubble (two bubble systems in one module), file: inbox.css:32-41,162-168, primitive: none (chats/desk Thread also use .bubble) }
- { local: dead CSS ib-dec-title/-line/-why, ib-flag; ib-half defined twice; .ib-product used without a rule, file: inbox.css:159,169,172-178,144 Page.tsx:950, primitive: n/a }
- { shared-out: Kind, lastText, WaitTag, .ib-stars, .ib-wait used by desk/Evidence.tsx:10,30 and desk.css:65, file: parts.tsx, primitive: n/a (any rename breaks Desk) }

base_css_owned: [.py-6 (base.css:583, only Page.tsx:874), .m-2 (base.css:575, only Page.tsx:343)]
