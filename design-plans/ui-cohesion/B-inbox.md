# Lot B — Inbox

Module: `src/features/inbox`. Preview: `protopulse-nova` (5181). Audit: `audit/B-inbox.md` (7 surfaces, 74
capabilities). Rules: `../consistency-matrix.md`.

## Refontes

**1. One filter bar** (matrix §3, §14). Today: state filters + Views above the card, Filters / Sort / search in the
list head, chips + « Save as view » under it; four states duplicated as filters.
```
before                                            after
[Needs you 14][To review][Hidden]…  [Views ▾]      [🔍 Search]  Needs you 14 · All · Waiting on Claire 3 · Done   [Views ▾][Filters ▾][Sort ▾]
┌ card ───────────────────────────────────┐        [× Negative] [× Instagram]  Clear · Save as view
│ ☐ [Filters][Sort] 🔍____  Review all     │        ┌ card ───────────────────────────────────┐
│ [× chip][× chip] Save as view            │        │ ☐ Select all                   Review all │
│ rows                                     │        │ rows                                       │
```
- States own « Waiting on Claire », « To review », « Hidden »; the Filters popover only refines (drop the duplicated
  switch and filters, fold rare ones — Hidden by, spam, deleted, profile — under « More filters »).
- Active chips = `Toggles` pressed with ✕ under the bar. Search = `SearchField`, first on the left.
- Post context (`PostHead`) becomes a chip like the other filters.

**2. Rows** (matrix §4, §6). One row shape for all states (`ib-need` in « With the team » becomes the same row, its
status cell says « With Léo »). Meta line = author · kind; status cell = status **or** wait; labels, account and
« Wants to buy » move to hover / the panel (intent stays as a status when it's the reason the row is there). Status
tone: one rule for row and panel (`ok` kept in both).

**3. Conversation panel on the object-panel pieces** (matrix §16).
```
before (aside.ib-panel)                       after (same pieces as every object sheet)
Avatar Name ✕                                  ◉ Name · Instagram DM        Pill   ‹ › ✓ Assign ⋯ ✕   (head tools)
contact line (since, orders, followers)        ┌ Nova's draft ─────────────────────────┐
[Assign][Mark reviewed][More][labels][+Label]  │ draft text                            │
assign note · rule suggestion · confirm        │ Nova suggests [Send] [Edit] [Not now ▾]│  same tray as the NeedCard
[Thread][History][Contact]                     └───────────────────────────────────────┘
thread…                                        thread…   ·   tabs: Thread · History (Timeline) · Contact (Props)
draft + Send (below the fold)
```
- Header tools: ‹ › (J/K), Assign, Mark reviewed (icon `Btn` + `Tip`), ⋯ = one Moderate menu (hide/unhide, spam, ban,
  delete) + Save as reply…; labels and sentiment become `Props` in the Contact tab (with their editors).
- The draft and its tray sit right under the header; the rule suggestion goes under the draft with `Suggests`.
- History tab → `Timeline`; facts strip → `Metrics` / `Props`; `AssigneeFace` → `Who`.
- Status said once (header `Pill`); « Nova's draft » heading + `Suggests` head merge into one.

**4. Settings sheets** (Rules, Saved replies, Labels): one add pattern (« Add » → inline form on top of the list),
delete → dock Undo. Response targets get their own `SectionHead` (or a « Targets » tab) in the Rules sheet.

## Migrations
- `LabelMenu` (Pop + raw menu items) → `Menu` for picks + inline form in a `Pop` for « New label ».
- Raw buttons (`ib-author-btn`, `ib-template`, `ib-mode`, label ✕) → `Btn` / `RadioCards` (rule templates) / `Toggles`.
- `ib-label` filled vs outlined → one look. `ib-day` → `SectionHead`. `ib-draft-by` / `ib-reply-by` → one class.
- Rule suggestion `ib-suggest` → `Suggests`. Empty faint texts → `Empty inline`.
- Base selectors only you use: `.py-6`, `.m-2` (keep or drop as you migrate).

## Kept on purpose (écarté)
- Inbox › Needs you stays a pile (Matt, 30/11). The brief + pile order is shared (AgentPage), not changed here.
- « Review all » and « Save as reply » stay (PROMPT §6.2); « Save as reply » moves into the message's hover/⋯.

## Contracts
- Keep `Kind`, `lastText`, `WaitTag` exports and `.ib-wait`, `.ib-stars` class names (Desk uses them). If you need
  `desk.css:65`'s variant of `.ib-wait`, express it inside `inbox.css` with a modifier and say so in your report.
- Verify Nova's profile tabs from `inbox/agent.tsx` render in Agents › Nova.
