# Agent page layout (01/12/2026)

One layout for the six agent pages: Inbox (Nova), Publishing (Atlas), Insights (Iris), Listening (Echo),
Strategy (Sage), Video (Juno). Goal: see at once what needs me, act on it on the spot, keep the agent's
global picture on the page. Simple, consistent, as few visual components as possible.

## The order, top to bottom, every page

1. **`PageHead`** (`src/ui/index.tsx`): agent mark + module title. Right side: at most one primary action
   (e.g. « New post ») and one ghost « Settings » menu. Nothing else.
2. **`AgentBrief`** (`src/ui/AgentPage.tsx`): the agent's day. One sentence in the agent's voice (first
   person, names the first thing to look at), then **at most 3 figures**, each with a text label
   (never an icon alone), an optional unit, an optional sub-line (`late` = red, only for overdue), an
   optional spark. No other overview, KPI strip or hero card on the page.
3. **`NeedsStack`** (`src/ui/AgentPage.tsx`, revised 01/12 after review): everything waiting on the user as a
   **pile of cards, reviewed one at a time**, centred (880px) in a full-width darker band (`--lift-2`).
   « Needs you · 1 of N » + progress, one optional bulk action in the head, Previous (K) / Skip (J) under
   the card, A clicks the card's first decision. Each item is one **`NeedCard`**:
   - `lead` (48px avatar / thumbnail / network / agent mark), `title` (a link that opens the item),
     `meta` (type · network · time), `aside` (wait or due time, red when late).
   - `children`: the thing itself, enough to decide without opening it (the message and the agent's
     draft, the post preview, the clip frame + hook, the metric + spark…).
   - `why`: one line, optional `Pill` (alert/caution) + the agent's reason + « Why? ».
   - The decision tray (`.decide`, shared since #287): `main` = one `variant="primary"` decision
     (+ at most one secondary like Edit / Review), `alt` = other ways out (Take over, Ask Claire,
     Snooze, Reject…) as small buttons after « Or », `open` = a ghost « Open » on the right.
   - Desk handoffs: the recommended option is the primary, the other options in `alt`, « Review on
     Desk » as `open`. Deciding removes the item, the next card comes up by itself.
   - Reference implementation: `NeedConvCard` in `src/features/inbox/Page.tsx`.
4. **The workspace**: the module's own content (Tabs + lists, calendar, reports, clips…), unchanged in
   substance. If the module had a « Needs you » tab/filter, it goes: `NeedsStack` replaces it.

## What goes away

- Page-specific spotlight cards and lists for what needs you: every page uses the same pile and card.
- Page-specific overview strips (`ib-overview`, `vc-ov-*`, `ov-kpi`, `sl-*`…): replaced by `AgentBrief`.
- Duplicate counts of the same thing (a « Needs you » tab count + a « Waiting on you » figure + a row
  count). The brief may say how many wait; the list shows them.

## Rules (from the user's UI rules)

- Text ink at least `--ink-2`; hierarchy by weight and size, never lighter greys. No uppercase labels.
- Borders and separators `--line`. Blue is for interactive only. No coloured left accent bars.
- No nested shadows. Buttons never full width. A figure is always named in text.
- Everything runs the full `.page` width: no inner centred narrow column.
- Reuse what exists (`Btn`, `Menu`, `Pill`, `InfoPop`, `MoreInfo`, `Tabs`, `Filters`, `NeedCard`).
  Don't create a new row, card or stat component in the feature folder.
