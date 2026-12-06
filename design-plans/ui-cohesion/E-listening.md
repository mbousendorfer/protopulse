# Lot E — Listening

Module: `src/features/listening`. Preview: `protopulse-echo` (5184). Audit: `audit/E-listening.md` (17 surfaces, 58
capabilities + 8 reach risks). The standard list CSS moved to `src/ui/list.css` in PR 0; `listening/list.tsx` is a
re-export shim — import `Status`, `stop`, `plural` from `src/ui` and delete the shim when nothing else imports it
(lots D and F import from `src/ui` too).

## Revision 2026-12-06: actions stay visible (matrix §1)
The reversed rule overrides every line below that puts an action into ⋯, a popover, « More » or « Not now ▾ ». An action stays visible unless the data says it's rare or it's destructive. The PR carries the table: action | before | after | evidence. Information (hints, explanations, secondary figures) may still fold. Specifically:
- Rows: Reply and « Hand to Atlas » STAY VISIBLE on the row (that's the feed's main job). Line 22 is cancelled. The row's More keeps only the rare actions.
- Competitor card tray: the moves stay visible (primary + secondary), as on the Desk cards. No « More » for the frequent moves.
- Manage rows: the switch and Edit stay visible. Delete goes to ⋯, with dock Undo.
- Export may go to ⋯ only with evidence (BigQuery feature = listening) or a written assumption.

## Refontes

**1. Mentions: the feed comes first, a search is one header** (matrix §3, §12.6).
```
before                                          after
PageHead · Brief · pile · Tabs                  PageHead · Brief · pile · Tabs
[filters][search menu] scope sentence           [🔍][Search: Trail gear ▾ 4 moving][Talked about ▾][Sentiment ▾]  [⋯]
Your searches: ▢▢▢▢ (cards)                     └ menu: each search with volume hint · Manage searches…     └ Export · Alert rules
Talked about: [chip][chip]… (2nd Filters row)   ┌ card: mentions ──────────────────────────┐
LearnAsk card                                   │ rows (Reply / Hand to Atlas in More)      │
┌ mentions ───┐                                 └───────────────────────────────────────────┘
```
- « Your searches » cards fold into the search `Select` (volume as hint, « N moving » as an `InfoPop`); the scope
  sentence → `InfoPop` on the search name; Export → ⋯; « Talked about » → a `Select`; LearnAsk → a `NeedCard`.
- Rows: Reply / Hand to Atlas leave the row's visible buttons (row More + bulk + sheet Ask keep them); sentiment =
  `Pill` with icon; risk = the row status. « Hand to Atlas » stays in row More, bulk, sheet Ask (3 places, not 5).

**2. Decisions go to Needs you** (§3.9, matrix §14): Lessons « Test it » (one orange per row today), the « Read X as Y »
Playbook offer and Echo's suggested competitors become `NeedCard`s in the pile; Lessons history → ⋯.
Competitor card tray: primary + other moves in « More » (like `CardActs`), Dismiss + Open.

**3. Object pages: event and competitor** (matrix §2, §16): `PageHead back lead meta status` (impact as the status
`Pill`), no module Tabs; event: read + proof in one card, moves as `Choice` rows (they are the decision); competitor:
`Metrics` (them / you) replaces `comp-vs`, positioning + hero product → `InfoPop` in the header, top posts folded.
One `EventBody` shared by the event page and the `EventWhy` popover.

**4. Managing searches, tags, competitors: one pattern** (matrix §9): three settings `Sheet`s with « Add » → inline
form, delete → dock Undo (tags: no more silent delete; competitors: no confirm Modal, and the « All events » back link
fixed). Manage row: switch visible, Profile / edit / delete in ⋯.

**5. Benchmark (Competitors tab)** — cards first; side-by-side table in a « Compare in a table » fold; top posts folded.

## Migrations
- `MoodBar` → `StackBar`; `.ls-mood` → `Pill`; `.move-done` → `Pill` + `Reopen`; `.move-label` → `.choice-label`
  (`Choice`); `.echo-read` → `Suggests` head / brief; `.ls-quote` vs `blockquote.proof` → one; `.link-title` → one
  class; `.sl-lead-icon` → `TopicIcon` (icon override); `.sl-figure` → `Metric`; local More → `MoreMenu`;
  `OpenAt` → `useHandoffTray().open`; Link.btn ×4 → `BtnLink`; bare inputs → `Field`; `span.label` → `<label>`.
- Dead code: `Status`/`stop` in list.tsx moved; remove unused copies.

## Kept on purpose (écarté)
- Watching / Done type filters and the `?kind=` deep links are pre-existing gaps: fix `?kind=` only if you rebuild the
  block that reads it; otherwise list it as a follow-up in your report. Same for « creators signed with a rival » (no
  list shows them).

## Contracts
- `src/ui/list.css` is shared (orchestrator's): don't add Listening-only rules there; put them in `listening.css`.
- Verify Echo's profile tabs (`listening/agent.tsx`, Alerts) in Agents › Echo.
