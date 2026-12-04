# Lot A — Desk, Chats, Activity

Modules: `src/features/desk`, `src/features/chats`, `src/features/activity`. Preview: `protopulse-phase0` (5180).
Audit: `audit/A-desk.md` (6 surfaces, 84 capabilities: the inventory to replay). Rules: `../consistency-matrix.md`.

## Refontes

**1. Desk head: one header, one list head** (matrix §2, §3, §12.6). Today: greeting h1 + brief (5 equal cells mixing
filters and links, 6 agent toggles, « What they did ») + a second h1 « Your day » + tabs + progress line, then the list.
```
before                                         after
┌ Good morning, Sam. (h1)  scene ─────────┐   Good morning, Sam. (PageHead h1)        [Focus F]
│ since 08:00 · [Need you 19][Urgent 3]    │   since 08:00 · Handled alone 41 · Reach 12k · SoV 18%  (Meta, links)
│ [Handled 41][Reach][SoV]   What they did │   ┌ card: list ──────────────────────────────────┐
│ For you: ◉◉◉◉◉◉                          │   │ Needs you 19 · Take a look 2 · Good news 4    │ Filters
└──────────────────────────────────────────┘   │ [All agents ▾] [Urgent only]   12 of 19 · 4h  │ Select + Toggles + progress
Your day (h1)                       Focus      │ ───────────────────────────────────────────── │
[Needs you 19][Take a look 2]…                 │ rows…                                          │
12 of 19 handled ▬▬▬ oldest 4h                 └───────────────────────────────────────────────┘
```
- The brief's « Need you » and « Urgent » cells become the list's `Filters` / `Toggles`; « For you » agent toggles
  become one `Select` (« All agents ▾ ») in the list head; Reach / SoV / Handled alone become a `Meta` line of links
  under the greeting. The brief keeps its scene and « What they did » (Live feed, Shift board, Team) — renamed
  « Latest actions · Undo » so its Undo path is named.
- « Your day » h1 → the list card's head. Progress (« 12 of 19 handled · oldest 4h ») moves into that head, right.
- Focus (`F`) moves to the `PageHead` actions.

**2. Decision tray** (matrix §18, §12.1). Today up to 7 equal secondaries with key chips under the primary.
```
before: [Approve ▣A] [Edit E] [Reject R] [Snooze S] [Ask Claire C] [Skip J] [Open O] [Discuss D]
after : Nova suggests  [Approve A]  [Edit]  [Reject]       [Not now ▾]   ·   (head tools) ↗ Open  💬 Discuss
                                                     └ Snooze… · Ask Claire · Skip
```
- Build the tray from `useHandoffTray` (main / alt / open) + the Desk's tools; Snooze / Ask Claire / Skip go in
  `MoreMenu label="Not now"`. Every key stays bound and listed in `?`. Open / Discuss move to the detail head tools
  (icon `Btn` + `Tip`).
- Keyboard-only actions get a visible control: Reject on option / answer-field / autonomy cards, Snooze on good-news
  cards → in « Not now ▾ ». Good-news card: the button showing `R` must do what `R` does (fix the mismatch); `A`
  does what the main button does.
- Batch pane: one primary per zone — the expanded row's own tray becomes `size="sm"` secondary.

**3. Chats** — `chats/Thread.tsx` and `desk/Thread.tsx` share one set of bubbles, rule card and composer (keep them in
`chats/`, the Desk imports them). Agent bubbles use `btn.suggested`, not a full `Suggests` head (one attribution per
block, §13). @mention pills → an « @ » `Menu` beside the field; route hint inline right of the field. « New chat »
→ `primary blue`. Delete chat → `MoreMenu` in the chat head. Chats/Desk/Focus heads → `PageHead`.

**4. Activity** — Undo per row = ghost `sm` « Undo · 9 min » (no bordered button + countdown), Open on the row,
reversibility sentence only when not reversible. Day heads → `SectionHead` (count).

## Migrations
- Pills: raw `span.pill ok` ×7 → `Pill`; `.day-urg` → `Pill alert`. Status chips as raw `button.filter` → `Toggles`.
- KPI: `brief-stat`, `band-stat`, `clear-stats` → `Metric` / `Meta`; metric preview big number → `Metric` + `Delta`.
- Empty: `day-empty`, `chat-empty` → `Empty inline` (All clear keeps its scene, title one step down: `t-2xl`).
- Undo look: `done-head` → `Reopen` look (stays on the Desk, matrix §7).
- Section titles: `day-group`, `object-head` label, `act-day-head`, `checklist-head` → `SectionHead`.
- Day 1 checklist: compact rows, only the next step expanded.
- `link-btn` « All agents » / « Open → » → `Btn ghost sm` or `BtnLink`.
- Base selectors only you use (`.ccard`, `.legend-dot`, `.items-end`, `.m-0`): keep using them; report if you need a change.

## Kept on purpose (écarté)
- The brief stays visible at rest (PROMPT §6.1 « always there » comment, today.css:235); not made foldable.
- Disabled « Edit » stays in place, muted (Detail.tsx:151, deliberate).
- Confidence meter on WhyLine stays (low confidence must stay visible, §13 never moves down).

## Contracts
- Don't restyle `inbox/parts` (`Kind`, `WaitTag`, `.ib-wait`, `.ib-stars`): `desk.css:65` restyle of `.ib-wait` is
  handed to lot B — remove it and tell lot B in your report if the Desk needs a variant.
- `desk/parts` `PreviewBlock` keeps its API (Strategy uses it).
