# Consistency matrix

Rewritten from zero by the UI cohesion pass (2026-12-04): 8 lot audits (`design-plans/ui-cohesion/audit/*.md`, 666
pattern variants, 300 local, 166 local look-alikes), consolidated here into **one canonical variant per family**.
Sources, in order: `PROMPT.md` §3 (principles) and §10 (visual direction, Matt's dated decisions), `src/styles/tokens.css`,
the UI rules of `~/.claude/CLAUDE.md`, `design-guidelines` (house rules, page patterns, interaction patterns),
`agorapulse-product`. When a house rule and §10 disagree, §10 wins and the exception is written in §20.

Section numbers §7, §13, §14, §15, §16 keep the meaning code comments point at (feedback, text levels, queues, object
shapes, object panel). Measures before → after: `design-plans/ui-cohesion/measures.md`. Per-lot plans:
`design-plans/ui-cohesion/<lot>.md`. Surface ledger: `design-plans/ui-refactor/ledger.md`.

**How to read a section.** *Canonical* = the one way, with the primitive that renders it. *Migrates* = the local
variants the audits found, by lot. *Exceptions* = kept on purpose, with the reason.

---

## 1. Buttons

**Canonical** — `Btn` (`src/ui`) for every button; `BtnLink` for a navigation styled as a button (never
`<Link className="btn …">`). Three looks only (§10): primary (orange, **one per zone**), secondary (white, `--line`),
tertiary = `variant="ghost"` (blue text, no surface). Icon-only = `Btn variant="ghost" icon` (grey) with a `Tip` naming it.
Sizes: `md` in page heads and sheet footers, `sm` in rows, cards and trays, `xs` only inside dense rows (timeline,
chips). Text links inside a sentence = `.link-btn`.
- Orange = the zone's one decision an agent prepared or the page's one action (§10). A routine list CTA (« New chat »,
  « Add a video », « Invite advocates », « New campaign brief ») is `primary blue` (`.btn.primary.blue`), or secondary
  when the zone already has an orange.
- A suggested action on a row shows the agent's mark inside the button (`.btn.suggested`, `CardActs`).
- A row of actions: the decision first, then secondaries, then `MoreMenu` last, holding only what « Actions stay
  visible » lets it hold (below).
- Keyboard hints: `kbd` prop (shown on hover/focus only), except where the screen is driven by the keyboard (the Desk
  tray, Focus): there every decision button shows its key. A `kbd` shown must be bound (no dead hint, §3.8).

**Actions stay visible** (Matt — reverses « fold into ⋯ / Not now / More »; it overrides any plan line)
1. An action is visible by default. Moving it into ⋯, a popover or a menu needs a written reason: it is rare in the
   usage data (BigQuery `mart_product.catalog_track_events`, `avg_daily_rows` for the module's feature), or it is
   destructive or irreversible. Worked example, Inbox events per day: done 173k, reply 35k, label 17k, remove 15k,
   hide 12k, like 9k, sentiment 4.6k, assign 2k stay visible; ban, note, unlike (< 400 a day) may go in More.
2. The actions of a screen's main job never move: every decision on a Desk card (approve, the options, Edit, Reject,
   Snooze, Ask Claire, Skip) stays a button in the tray, with its key; Open and Discuss stay labelled.
3. A PR that changes where actions sit carries a table: action | placement before | placement after | evidence. A
   visible → hidden move without evidence fails verification, like a type error.
4. Simplifying = align, group, remove duplicates, tighten copy, lower the weight (secondary → tertiary). Never hide.
5. Hover counts as visible (Matt): a row action shown on hover or focus needs no evidence, provided it stays reachable
   without hover on touch and at 375 px. Moving it into ⋯ still does.

**Migrates** — raw `<button>` restyled locally (144 at baseline; 33 feature CSS rules restyle `.btn`/`button`):
A `chat-mention`, brief cells; B `ib-author-btn`, `ib-template`, `ib-mode`, label ✕; E `link-title`, Link.btn ×4;
F `.disclose`, `.net-toggle`; G `ed-w`, `tr-line`, `cover-pick`, `tl-*` (timeline handles stay raw: see Exceptions);
H `.route-btn`, chip ✕, rail collapse. Raw `<button class="filter">` used as an action → `Btn size="xs"`.

**Exceptions** — controls that are the object itself (a transcript word, a timeline handle, a calendar cell, a
network preview's own buttons) stay raw `<button>` with a module class, focus visible, an `aria-label`.

## 2. Page header

**Canonical** — `PageHead` once per page, **one `h1` per page** (`t-2xl` 600), title left, actions right
(secondary → primary → ⚙/`MoreMenu` last, P2), optional one-sentence lede, `agent` mark on an agent's module.
**Object page** (a campaign, an event, a competitor, a clip in the editor, a source video, a report, an agent profile):
the same `PageHead` with `back` (« ← Campaigns », the parent list), `lead` (thumbnail, avatar or mark), `meta`
(`Meta` line: period · owner · counts) and `status` (one `Pill`). The module's `Tabs` are **not** shown on an object page.
- The Desk's greeting band, Focus's top bar and Chats' head become `PageHead`s; « Your day » becomes the list's
  `SectionHead`.
- Onboarding keeps its own frame (no rail, no top bar) but its `Head` is `PageHead` styles at `t-3xl`, see Exceptions.

**Migrates** — A `.brief` h1 + `.review-head` h1, `.desk-band`, `.focus-top`, `.chats-head`; B panel head
(→ §16), contact head, post head; E `h1.event-title`, `.comp-hero`, Manage back link; F `.campaign-head` (+2nd h1,
ghost Back); G editor toolbar head, source head; H `.profile-top` (96px mark → `PageHead agent` lg).

## 3. Tabs, filters, segmented, select

**Canonical** — four controls, four jobs:
- `Tabs` — the page's views, right under the header (P4), counts as `count`. Never on an object page.
- `Filters` — a queue's states with counts (§14), single choice, under the tabs, left.
- `Toggles` — several independent on/off criteria (rule conditions, « Applies to », network toggles): `.filter`
  chips with `aria-pressed`, multi-select.
- `Seg` — a mode of the same content (Week/Month, 9:16/1:1, preset), ≤ 4 options, no counts.
- `Select` — one value out of many, a second criterion (« All agents ▾ », « All videos ▾ ») on the right of the
  filter bar, or a form value. Trigger `.select-btn`, menu with the current value ticked. Never a native `<select>`.
- `SearchField` — search, first on the left of the filter bar (P3).
- Active filter chips (removable) = `Toggles` item in pressed state with ✕; « Clear » = ghost `xs`.

**Filter bar** (`.sl-bar`): `Filters` left · `Select`s and search right · one row; it wraps on 375.

**Migrates** — A brief stats as toggles (→ `Filters` on the list), « For you » agent toggles (→ one `Select`);
B three narrowing zones (→ one bar), duplicated states (« Waiting on Claire » switch, « To review », « Hidden »);
C calendar checkbox popover, network `select-btn`, Media's 4 pressed-button menus (→ one `Select` group), Topics
`Seg` with counts (→ `Filters`); E « Talked about » second Filters row (→ `Select`); F net toggles; G `vq-bar`;
H Toggles, Applies-to, `Pick`, ghost-Btn Menu as select, `.route-btn`, `.pb-search`.

## 4. Rows (object row)

**Canonical** — one row anatomy everywhere (`DecisionRow` / `.dec-row` in `.sl-list`): lead (select box ·
`TopicIcon`, avatar or 40px thumb) · title (600, one line, ellipsis) · one `Meta` line (named key number, networks,
short proof) · status `Pill` only if it differs from the filter (§14) + `Why` · actions right: one visible decision
(`CardActs` for a Desk card), the others visible at a lower weight; `MoreMenu` only for what §1 allows (rare or
irreversible). Row actions visible on desktop at rest when they are the row's decision; frequent standing actions
appear on hover/focus, rare or irreversible ones (Delete) may sit in More. Selected row = `--signal-wash`.
Min height 52 (one line) / 68 (two lines), rows divided by `--line` (`.rows`).
- Records with comparable fields (advocates, rules, accounts, pillars) = `.table` (E1), header `t-sm` ink-2.

**Migrates** — B `ib-row` vs `ib-need` (one row); C week chip / month line / list row / drafts row / queue row /
plan item (one post row + one post chip for the calendar grid; one status → tone map, §6); D anomaly rows; E mention
rows (secondary → More); G clip rows; H rule rows vs proposal rows (proposals are decisions → `DecisionRow`).

## 5. Cards and sections

**Canonical** — `.card` (white, `--card-border`, `--r-card`, no shadow) with `.card-head` (title `t-md` 600 left,
one action right) and `.card-body` / `.pad` 20. Clickable card = `a.card` / `.card.hoverable`: hover = blue border.
**No card inside a card** (P11): inside a card, groups are separated by space or a hairline.
A section inside a page = `SectionHead` (title `t-md` 600 + count ink-2 + one action right) then its content.
Wells (`.well`, `--sunk`) only for an answer field or a decision tray (§18), never for information.

**Object cards keep their shape** (§15): idea/draft (visual first), campaign (period, goal `Meter`), competitor
(logo, latest move, trend), report (small chart, period), agent (mark, state, what now), clip (frame).

**Migrates** — section titles: 17 local variants (A `day-group`, `act-day-head`; B `ib-day`, `ib-draft-by`/
`ib-reply-by`; E « Talked about » label; F `phase-head`, `dcol h3`, `side-label`; G `ed-label`, Mark + b; H `.h2`,
`HowHead`, `.alist-group`, `.onb-group`, `.mod h3`) → `SectionHead`. Object cards: 27 local, they keep their
shape but take `.card` + `Meta` + `SectionHead`; nested cards (D report side, F LabelCard, H how-grid) are flattened.

## 6. Status and metadata

**Canonical** — `Pill` for a state: neutral (grey), `ok`, `caution`, `alert`; `dot` for a live state. Smaller than a
button, no border. A status colour means a status (urgent, attention, ok), never a kind or a diff.
One map per object type from status to tone, exported next to the type (e.g. `postTone(status)`), never redefined per view.
Metadata = `Meta` (`.meta`): items joined by « · », `t-sm` ink-2, wraps whole items. Times: relative in feeds, exact
in `title`; dates DD/MM/YYYY (E4) except period labels.
Sentiment = `Pill` with its icon (positive ok · negative alert · neutral grey). Counts = `CountBadge` (tinted only
when it means « needs you »).

**Migrates** — A `.day-urg`, raw `span.pill ok` ×7; B `ib-label` filled vs outlined (→ one), `ib-wait`/`ib-over`
(kept: a named wait, ink; red only when over), Kind + Mood; E `.ls-mood`, `.move-done`; F `.tstatus`, diff-kind
colours (→ neutral text + icon), `.off-target`/`.warn` (→ `Pill caution`); G `ScoreBadge` text, `ed-pause`, ✓/!
glyphs; H `pb-kind`, rail `.count` (stays: rail counts are mono, see Exceptions), bell dot, text status.

## 7. Feedback after an action

**Canonical** (Matt, 30/11, kept): **one dock, one place, two states** — `ActionDock` (`ui/Feedback.tsx`) at the
bottom centre of the main column: the `BulkBar` while rows are selected, then the notice after an action of yours
(`notify` / `logAndNotify`: the sentence, Undo, « 8 s left »). Every Undo is the journal's (10 min, from the bell and
Activity too). ⌘Z undoes the last notice outside text fields **and outside an editor that owns its own history**
(a screen with its own history marks itself `data-own-undo`: the Video editor).
- `InlineConfirm` — the only confirm: paid spend, permanent deletion, an action that can't be undone. Sentence, Cancel
  (ghost), the verb (primary, or `danger`). No confirm `Modal` for a deletion that has Undo.
- `Reopen` — a one-click dismissal that stays visible: « Dismissed · Undo ».
- A decision taken on a card is stamped on the card (Desk `detail-stamp`).
- An inline reverse action on an object (« Keep the pauses », « Revert », « Stop the trial ») is a ghost `sm` `Btn`.
- Toasts: none (the dock is the toast). Static states (« ✓ Saved », « Copied ») stay inline.

**Migrates** — A `done-head` strip (→ `Reopen` look), Activity/LiveFeed/DoneView undo buttons (→ ghost `sm` « Undo
· 9 min »); E tag delete with no confirm, competitor confirm `Modal` (→ dock Undo); G lock-confirm form (→
`InlineConfirm`), double ⌘Z (→ editor guard); H inline `link-btn` Undo, Modal + Undo in Settings (→ dock), deletes
with no Undo (Words, audiences, links, Cancel invitation → `logAndNotify`).

## 8. Empty, loading, error, forms

**Canonical**
- Empty, page or list: `Empty` (scene, one title, one line, one blue CTA when there is something to do).
- Empty, inside a section or a panel: `Empty inline` — one muted line, what the agent watches if relevant. No scene.
  The Desk's All clear keeps its scene (§10).
- Loading: `Thinking` (spinner + what is happening). Skeletons only inside a media frame.
- Error: on a field → `Field error` (red `t-sm` line under the control, `role="alert"`, control border `--alert`);
  a blocked action → `Pill alert` + the reason in one line next to the action it blocks. No error banners.
- Field: `Field` (label above, `t-sm` ink-2 600, control, hint or error). Controls: `.input` 32, `.textarea`,
  `Select`, `Switch`, `.check`, `RadioCards`. Inline add (« input + Add ») = `.input` + `Btn sm` on one row.
  Sheet/modal footer: Cancel (ghost) then the action, on the right.

**Migrates** — empty: 12 local (`day-empty`, `chat-empty`, faint `<li>`s, muted `<p>`s) → `Empty inline`;
error: 8 local (`onb-error`, `.field-error`, danger-ink p, `.onb-url` invalid) → `Field error`; fields: G `Field`
(`ed-field`), `kit-row`, H onboarding `Field`/`Pick` (promoted to `src/ui`), E `span.label`, bare inputs.

## 9. Menus, popovers, sheets, modals

**Canonical**
- `Menu` — every action dropdown (ADS action dropdown: white, full-bleed rows, blue wash). `MoreMenu` = the « More ▾ »
  trigger (ghost `sm`, label + chevron, never an icon-only chevron) + `Menu`. A menu named by what it holds
  (« Download ▾ ») uses the same trigger with its label. What a menu may hold: see « Actions stay visible » (§1). ⋯ (icon) only in a sheet or page header's tools.
- `Pop` — a popover holding content or a small form. `InfoPop` for a definition, `Why` for a reason (§13).
- `Sheet` — a side panel: an object (§16) or a settings list. `wide` for an object with an aside.
- `Modal` — rare: a short form that blocks (rename, invite). Never to inform, never to confirm (§7).
- A settings list (searches, tags, labels, saved replies, rules, competitors) = a `Sheet` with one add pattern:
  « Add » button → inline form on top of the list; delete → dock Undo.

**Migrates** — B `LabelMenu` (Pop + raw menu items → `Menu` + inline form in `Pop`); E local More (→ `MoreMenu`),
tags `Modal` and competitors sub-page (→ settings `Sheet`s); H `Pick`, `.route-btn`, native `<details>` (→ `Pop` or
`MoreInfo`); D report side column (→ one Share primary + « Download ▾ » + ⋯).

## 10. Type, spacing, radius, colour, identity

**Canonical** — tokens only. Type scale `--t-*` 12·13·14·16·19·24·32; body 14; mono only for times and kbd.
Spacing `--s*`; radius `--r-sm` 4 (chips), `--r-ctl` 6 (controls), `--r-card` 8, `--r-sheet` 12, 999px pills,
50% avatars; colours only through tokens. Agent colour only where the agent is (mark, tile, its ink label, its
chart line). Agent identity = `Mark` (22/28/44/96) or `TopicIcon` (a tinted tile for a kind of item). Avatars:
`Avatar` (initials), `SocialAvatar` (a person or account with network badge).
- Lead icon of a « needs you » card or a row = `TopicIcon` (agent wash), never a grey local tile.

**Migrates** — literal px/radius/hex in feature CSS (measures.md); A `brief-agent` marks; F `st-need-lead`;
E `.sl-lead-icon` (→ `TopicIcon`); H 96px `profile-mark`.

## 11. Vocabulary

| Verb | Used for | Not |
|---|---|---|
| Send | replies, notes to an agent | — |
| Approve | posts, plans, campaigns | — |
| Schedule | a post into a slot | — |
| Apply / Decline | an agent's adjustment or proposal | — |
| Add to Playbook | a rule or fact | « Add N rules » |
| Snooze | put off a card | — |
| Discuss | open the card's thread | — |
| Ask Claire | escalate to Claire | « Send to Claire » |
| Hand to <agent> | delegate | — |
| Dismiss | close a signal without acting | « Not for us », « No » |
| Undo | reverse your own action | — |
| Review on Desk | link to a card | « Also on your Desk » |
| Open | go to the object | « View », « See it » |
| Suggest / Draft / Act | autonomy levels, this order | « Acts alone » |

## 12. Hierarchy and grouping (every surface)

1. **Per zone**: one title, at most one line of reason, the key number named, **one primary action**.
2. **Same object or same decision = same container**; independent things are separated by space before a border.
   No nested cards.
3. **Same role, same place**: page actions right of the header; filters under the header (or tabs); row actions
   right, standing ones on hover; sheet footer Cancel then the action, right; an object's navigation in its header
   tools (‹ › · ✕), its standing actions visible next to it or in a strip under it, ⋯ only for what §1 allows.
4. **Text levels** (§13): visible / popover / Why panel. Nothing is deleted, it changes level.
5. **Simplify = align, group, remove duplicates, tighten copy, lower the weight (§1). Never delete or hide** a
   capability: an action moves into ⋯, a popover or a menu only with §1's written reason, and every row of a lot's
   `capabilities` stays reachable (shortcuts and ⌘K included). A keyboard-only action gets a visible
   control or a menu item.
6. **One h1 per page**, the content starts within the first screen at 1280×800: at most 3 bands (header, brief, needs)
   above a module's main list.

## 13. Text levels (PROMPT §10 « Le texte se mérite »)

**Canonical** — visible = title, one line of reason (`gist()`, ≤ 14 words), the key number named, the action.
Popover (`InfoPop`) = definition, source, breakdown of a number. Panel (`Why` popover, `MoreInfo` sheet) = the full
reasoning, proofs, the cited rule, history, alternatives. « Why? » for an agent's reason, « More info » for the rest.
Inside an open sheet, « Why? » opens a popover, never a second sheet. Never moves down: an alert, a block, what is
irreversible, what a decision needs, a named metric.
- One agent attribution per block: the card or bubble names the agent once (mark + name); its suggestions under it
  use `Suggests` only when the block doesn't already name the agent (in a chat bubble from Atlas: `btn.suggested`).

**Migrates** — F `why` slot paragraphs (→ gist + `Why`); D report hint paragraph, `does()` lines; G « Why this
moment », Virality parts, autonomy sentences (→ `Why`/`InfoPop`); E scope sentence, positioning paragraph.

## 14. Queues (Matt, 27/11, re-decided 04/12)

**Rule** — a queue (things to act on one after the other: Inbox, approvals, clips to send, a module's « Needs you »)
uses one pattern: the filter bar (§3: `Filters` by state with counts, non-empty states only, a second criterion in a
`Select` on the right), one `.card.sl-list` of rows (§4), `SelectAll` in its head, `BulkBar` in the dock while rows are
selected (count, **one** primary, ≤ 3 others, More, ×). « Needs you » count = the rail badge. A group header by gesture
(« Ready to send 6 » + its one primary) only when a queue mixes gestures. A rule that exists for one demo case is a
status on the row, never a banner or a group. One cause blocking several rows: its action on each row and in the
`BulkBar`, no banner.
- **Pile exception** (Matt, 30/11, kept): the « Needs you » of each agent page is `NeedsStack` (one card at a time,
  the next peeking, Skip J / Previous K, decide with A). Inbox › Needs you is the reference.
- A decision outside « Needs you » on a landing (Listening Lessons « Test it », LearnAsk, suggested competitors) is a
  `NeedCard` in the pile (§3.9), or a row status with its action when it is about one row.

## 15. Objects at their shape (Matt, 27/11, re-decided 04/12)

**Rule** — browsed or followed objects keep the shape they have in Sam's head (ideas in cards with a visual,
campaigns with a goal `Meter`, competitors with their signal, reports with a chart, agents with mark and state, clips as
frames, the calendar as a grid, mentions as a feed). Each module opens on a short overview: `AgentBrief` (the agent's
sentence + at most 3 named `Metric`s), then `NeedsStack`, then the module's tabs. The most important object is set apart
(first, larger, or a status); the rest are calmer. A second band of overview facts under the brief goes into the brief
or the tab's `SectionHead` (D Advocates `.ov`); a band of actions is never removed to save room (§1).
- An object card shows its decisions as buttons (§1): the agent's suggestion primary (or `btn.suggested`), the other
  decisions secondary or tertiary, never folded into « Not now ▾ »; only rare or irreversible ones go in a menu, with
  §1's reason. Many equal buttons are fixed by weight and grouping, not by hiding (C Ideas).

## 16. Object panel (sheet of one object)

**Rule** — kept (Matt, 27/11). `Sheet` with `meta` / `status` / `tools` / `nav` + `ObjectPanel` pieces: header =
identity + standing actions (‹ › J/K, main icon action with `Tip`, ⋯, ✕); `Ask` only when something waits on Sam (one
reason, the control, one orange primary naming its result; the decision tray is `useHandoffTray` when the item is a
Desk card); `ObjectBody` = the object (preview) | aside (`Props` Details with a core set + « None », `Metrics` Results
named, `Timeline` Activity with comment box). No footer. Object pages that are routes (campaign, event, competitor,
report, clip editor) use the same order: `PageHead` (object) → Ask → body | aside.
- Inbox's conversation panel (`aside.ib-panel`) is rebuilt on these pieces: header tools hold ‹ › and ✕; a strip under
  the header keeps the standing actions visible (Mark reviewed, Assign, sentiment, labels, Like, Hide; on spam or a
  negative message Report as spam / Ban instead of Like), ⋯ holds ban, note, unlike, private reply, delete (§1); the
  draft and its tray (Send, Edit, Take over, Ask Claire as buttons) right under it, contact facts as `Props` in the Contact
  tab, History as `Timeline`.

## 17. Metrics and charts

**Canonical** — `Metric` (name above the value, value `t-xl` 600 tabular, optional `Delta` and one `note` line);
`size="lg"` (value `t-2xl`) only in a module's brief or an overview band. `Metrics` = a row of `Metric`s.
`AgentBrief` stats use the same anatomy. A KPI never has a decorative icon tile (name in text, §10).
Bars and progress: `Meter` (8px track, `--chart` or a status tone, optional target tick, value named in text);
`HBars`, `Bars`, `StackBar`, `LineChart`, `Spark`, `Heatmap` for charts (`--chart`, agent colour when the agent signs
it). Axis labels `t-xs`.

**Migrates** — 27 local KPI variants: A `brief-stat`, `band-stat`, `clear-stats`; B `ib-facts`; D `.kpi` ×3,
`.ov-kpi`, `in-need-fig`, `adv-score`, `kit-nums`, `adv-board-n`, `kpi-icon`; E `ls-ov-*`, `ls-comp-nums`,
`comp-vs`, `sl-figure`; F `campaign-goal`, `goal-big`, `st-facts`; G `ed-results`, big proof number, Virality total;
H `agent-facts`, `how-play`, `record-key`, `onb-counts`, `mod-counters`. Bars: F `GoalBar`/`PillarBar`, D `DataBar`,
`pillar-er`, `kit-bar`, G `.progress`, A progress line → `Meter`; E `MoodBar` → `StackBar`.

## 18. Decisions

**Canonical**
- An agent's suggestion: `Suggests` (mark + « Nova suggests », then the suggested actions, the recommended one primary).
  On a row, in a composer or a bar: `btn.suggested` **with** `<Mark>` first and `title="Suggested by {Agent}"`, unless it sits
  in a line already signed by the agent (below). A bare `.suggests-acts` only inside a container already signed with the
  agent's mark and name (`.ed-flag`, `.ed-drop`, « Echo's read », « Sage's adjustments »).
- **Action groups** (Matt, 06/12; `design-plans/actions-grouping-prompt.md`). Wherever a decision waits, four groups in
  this order: (1) **{Agent} suggests**; (2) **Your answer** after « Or »: other answers, the refusal last; (3) **Later**:
  Snooze, Ask Claire; (4) **Go to**, right: Skip, Open, Review on Desk, Discuss. A `--line` hairline splits 2 and 3 (none
  on a phone). Rendered by `NeedCard` (`alt` / `later` / `open`), `ActGroups`, `useHandoffTray`, the Desk tray.
- One word per move: **Reject** a proposal, **Dismiss** a signal with nothing proposed (written exceptions: Not yet /
  Keep on Act, Noted, Not this year); **Snooze** to put off (« Snooze a week », or « Snooze ▾ » with the Desk's
  choices); **Open** the object, **Review on Desk** for the card; an editor opens from **Edit**, never « Review ».
- A Desk card on a department page has the Desk's exits: Reject, Snooze and Ask Claire, not only the suggestion.
- By place: tray and object panel (`Ask` with `alt` / `later` / `open`) = the four groups left to right; a list row =
  the suggestion first as a marked button, then your answers, refusal last (`CardActs`' More menu keeps the groups: the
  agent's other options under « {Agent} suggests », a separator, your answers, a separator, Review on Desk); a page
  header reads mirrored (right-aligned, §2): the suggestion in the primary's place on the right, your answers to its
  left, the refusal outermost. Inside a line already signed by the agent, a `.suggested` button doesn't repeat the mark.
- Orange = what an agent prepared. A move that is Sam's alone (Reply, Take over with no draft) is the blue primary.
- A Desk card anywhere: `CardActs` on a row, `useHandoffTray` in a card or sheet tray (`main` / `alt` / `open`).
  The Desk's own tray (Detail) is the same tray plus the Desk's tools: the suggestion on top, then Edit, Reject,
  Snooze, Ask Claire and Skip as visible buttons with their keys, Open and Discuss labelled on the right (§1
  « Actions stay visible »).
- Options of a decision: `Choice` rows (number key, label, « ★ Recommended » blue text, arrow) in `.options`. Keys
  bound wherever they're shown.
- Picking one of several visual options (a framing, a template, a preset, a source): `RadioCards`.
- The same decision has the same weight and order wherever it shows (H autonomy request: Allow primary first, in the
  featured card and in rows).

## 19. Bulk actions

**Canonical** — `useSelection` + `SelectBox` + `SelectAll` + `BulkBar` in the dock (§7, §14). Nothing else.

## 20. Exceptions (written)

- **Network previews** (`.pv`, `.ig-`, `.tt-`, `.yt-`, `.li-`, `.fb-`, `.x-`, `.g-`, `publishing/previews`): each
  network's own type, colours and radii (`--pv-*` tokens).
- **Text on a video frame** (`.frame-`, `.cover-text`, `.cap-`): sized to the frame (`cqh`, `em`), `--media-*` colours.
- **Generated photos and network glyphs** (`ui/Photo.tsx`, `ui/SocialAvatar.tsx`): image content, own colours.
- **Wordmark**: a logo (live text, 20px, 800).
- **Onboarding frame**: no rail and no top bar; `h1` at `t-3xl`; its footer puts Back on the left (house §6
  left-hand action, stated).
- **Rail counts**: mono numbers, not `CountBadge` (they line up as a column).
- **Video editor**: owns its edit history (undo/redo, ⌘Z while focused), on top of the dock's Undo for sends.
- **Undo is a product principle** (PROMPT §3.3) where ADS has none (interaction-patterns §1–2): the dock replaces the
  confirm modal for anything reversible.
- **Body 14 / h1 24**: §10's scale, not ADS's h2 18 page title (P1/P8).
- **White on the orange primary** (`.btn.primary`, about 2.9:1): the ADS spotlight orange, kept on purpose (PROMPT §10); not an AA finding.

## 21. Cross-lot contracts

- `inbox/parts` `Kind`, `lastText`, `WaitTag` and classes `.ib-wait`, `.ib-stars` are used by `desk/Evidence.tsx`:
  lot B keeps their names and exports; lot A doesn't restyle them (`desk.css:65` restyle moves to lot B).
- `desk/parts` `PreviewBlock` is used by Strategy: lot A keeps its API.
- Shell class names (`.rail`, `.top`, `.content`, `.action-dock`…) are frozen: Insights' print CSS hides by them.
- `/strategy/advocates` and advocacy kits are owned by lot D (`src/features/advocacy`); lot F owns the Strategy page
  shell around them (tabs, brief, pile) and doesn't edit advocacy files.
- Each module's `agent.tsx` (profile tab, intents) renders in lot H's agent profile: the owning lot verifies it there.
- CSS is global: every new class carries its module prefix (`ib-`, `pub-`, `ls-`, `st-`, `vd-`, `ag-`…). `.kit-row`
  (video vs advocacy) is renamed by lot G (`vd-kit-row`).
- `src/ui`, `src/styles/base.css`, `src/styles/tokens.css`, `src/app/shell.css` (lot H owns this one) — only the
  orchestrator edits the first three.

## 22. Compatibility kept by PR 0

Removed in the final pass; see `design-plans/ui-cohesion/shims.md`.
