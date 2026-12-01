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
3. **`NeedsYou`** (`src/ui/AgentPage.tsx`): everything waiting on the user, one **`DecisionRow`**
   (`src/ui/Decisions.tsx`) per item, decided on the row:
   - `lead`: avatar / network / thumbnail / agent mark (32px).
   - `title`: what it is, a link that opens the item (its existing sheet/panel/route).
   - `line`: why it needs me, one line: an optional `Pill` (alert/caution only), the reason, a wait or
     due time, an optional « Why? » `InfoPop`.
   - `acts`: **one** visible primary button (the recommended decision) + a ghost « More » menu for the
     rest. Desk handoffs use `CardActs`. Never more than two visible controls.
   - Optional head `action`: one bulk action (« Approve 6 ready »). First 5 rows, then « Show all N ».
   - Empty: the one-line empty state of `NeedsYou`.
4. **The workspace**: the module's own content (Tabs + lists, calendar, reports, clips…), unchanged in
   substance. If the module had a « Needs you » tab/filter, it goes: `NeedsYou` replaces it.

## What goes away

- Featured / spotlight cards for one item (FeaturedConv, the « Juno's pick » card, the big Echo alert
  card, the Iris « Needs you » chart card), piles, carousels, « 1 of N ». The top item is simply the
  first row; its detail opens from the row.
- Page-specific overview strips (`ib-overview`, `vc-ov-*`, `ov-kpi`, `sl-*`…): replaced by `AgentBrief`.
- Duplicate counts of the same thing (a « Needs you » tab count + a « Waiting on you » figure + a row
  count). The brief may say how many wait; the list shows them.

## Rules (from the user's UI rules)

- Text ink at least `--ink-2`; hierarchy by weight and size, never lighter greys. No uppercase labels.
- Borders and separators `--line`. Blue is for interactive only. No coloured left accent bars.
- No nested shadows. Buttons never full width. A figure is always named in text.
- Everything runs the full `.page` width: no inner centred narrow column.
- Reuse what exists (`Btn`, `Menu`, `Pill`, `InfoPop`, `Tabs`, `Filters`, `DecisionRow`, `CardActs`).
  Don't create a new row, card or stat component in the feature folder.
