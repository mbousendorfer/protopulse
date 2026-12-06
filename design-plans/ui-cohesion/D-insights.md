# Lot D — Insights, Advocacy

Modules: `src/features/insights`, `src/features/advocacy` (owner of `/strategy/advocates` and the advocacy kits).
Preview: `protopulse-iris` (5183). Audit: `audit/D-insights.md` (14 surfaces, 71 capabilities).

## Revision 2026-12-06: actions stay visible (matrix §1)
The reversed rule overrides every line below that puts an action into ⋯, a popover, « More » or « Not now ▾ ». An action stays visible unless the data says it's rare or it's destructive. The PR carries the table: action | before | after | evidence. Information (hints, explanations, secondary figures) may still fold. Specifically:
- Report page: Share and « Download ▾ » stay visible. The ⋯ keeps only rare or destructive object actions (Delete, Duplicate…). Any other action stays visible.
- Section tools: no longer hover-only. Show them as tertiary buttons on the section head, or put them in ⋯ with stated evidence that they're rare.
- Kit page: Refuse stays visible (already planned), and so does « Approve and send ».
- .sl-foot: copy the rule from strategy.css into advocacy.css (as planned), so lot F's final pass can delete its copy.

## Refontes

**1. Report page: one header, one action, one menu** (matrix §2, §9).
```
before                                        after
Insights (h1)                                 ← Reports
Report title (h1, t-3xl) · by Iris (mono)     Weekly report · 25–31 Nov (h1)   Pill Draft     [Share with Claire] [Download ▾] [⋯]
┌ side ───────────────┐                       by Iris · 6 sections · sourced (Meta)                          └ PDF · .md · .csv   └ Copy link · Schedule · Save as template · Rename · Duplicate · Delete
│ [Share with Claire] │                       text…  (section tools ⋯ on hover/focus)
│ [PDF][.md][.csv]    │                       follow-up field (chips only while no Q&A yet)
│ [Copy][Schedule]    │
│ Template card       │
│ Follow-up card      │
```
- `PageHead back lead meta status`; Share = the one primary; downloads in « Download ▾ »; object actions in one ⋯.
- Section tools: one ⋯ per section heading, shown on hover / focus. Hint paragraph → `InfoPop` on the cited numbers.
- Print CSS (insights.css:67-71) hides shell classes: names are frozen (contract), keep it working (Download PDF).

**2. Insights landing** — draft report to approve = a `NeedCard` in the pile; Reports tab = scheduled row group on top
(`SectionHead` « Scheduled », only « Paused » shown as a `Pill`, `does()` line → `InfoPop`), then past reports as cards
with their chart (§15). Closed anomalies: out of the Settings menu and out of the Reports tab, into a filter of the
anomaly list / a « Closed » link at the end of the pile.

**3. KPIs** (matrix §17) — Explore's 7 tiles: drop the `kpi-icon` tiles (metrics stay named), 4 headline `Metric`s +
« More metrics » (`Pop`). `.kpi` ×3, `.ov-kpi`, `in-need-fig`, `adv-score`, `kit-nums`, `adv-board-n` → `Metric` /
`Metrics`. Bars `DataBar`, `pillar-er`, `kit-bar` → `HBars` / `Meter`. Audience / ROI « Iris suggests » blocks →
`Suggests` next to the fact they're about (ROI « Tell Sage » moves up next to the campaign it concerns).

**4. Advocates (`/strategy/advocates`)** — today: Strategy brief + pile + tabs + a second brief (`.ov`) + a second
« Needs you » (`ListNeeds`) + sub-tabs before the table.
```
before                                   after
Strategy brief / pile / tabs             Strategy brief / pile / tabs     (lot F, unchanged)
.ov band (4 KPIs + Sage sentence)        Advocates 42 · 9 active · 31% shared (SectionHead + Meta)   [Invite advocates]
ListNeeds (same cards as the pile)       [Members][Lists][Kits]   [🔍][All lists ▾][Filters]
[Members][Lists] sub-tabs                table
[Invite] ghost   table
```
- Fold `AdvOverview` into one `SectionHead` + `Meta` line; drop `ListNeeds` when the same decision is in the
  Strategy pile (never show one decision twice); kits get a « Kits » sub-tab in the Advocates area (`KitList` from your
  files). Lot F leaves `KitList` on Campaigns untouched; the final pass removes that second entry once yours is merged. Invite = `primary blue`; list filter joins the filter group on the left.
- Kit page: Refuse visible as tertiary next to « Approve and send »; why under the title; email preview folded
  (« What advocates get »); Left out → `InfoPop` on the audience count.
- Advocate sheet: `Props` display + one consistent inline edit pattern. List member rows open the same sheet.

## Migrations
- `KitRow` (exported, never rendered): delete if dead after checking imports.
- `.ov*` (used only by Advocates): removed by refonte 4. `.sl-foot` lives in `strategy.css` but only advocacy uses
  it: move its rule into `advocacy.css` (tell lot F; don't edit strategy.css).
- `.adv-score .obj-metrics` → style `.metrics` (PR 0 shim, see `shims.md`). `.kit-row` keeps its name here (lot G
  renames video's).
- Import `Status`, `stop`, `plural` from `src/ui` (not `listening/list`).

## Contracts
- Strategy's page shell (tabs, brief, pile) is lot F's. Your files only.
- Verify Iris's profile tabs (`insights/agent.tsx`, Alerts) in Agents › Iris.
