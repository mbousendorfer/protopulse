# Lot F — Strategy

Module: `src/features/strategy` (the Strategy page shell, Campaigns, brief, campaign view, Pillars). Advocacy files
(`src/features/advocacy`, `/strategy/advocates`, kits) are lot D's: don't edit them. Preview: `protopulse-sage`
(5185). Audit: `audit/F-strategy.md` (6 surfaces in lot, 54 capabilities).

## Revision 2026-12-06: actions stay visible (matrix §1)
The reversed rule overrides every line below that puts an action into ⋯, a popover, « More » or « Not now ▾ ». An action stays visible unless the data says it's rare or it's destructive. The PR carries the table: action | before | after | evidence. Information (hints, explanations, secondary figures) may still fold. Specifically:
- LabelCard: the links (open in the calendar, in Insights) stay visible as tertiary links. ⋯ only for rare ones.
- Adjustments and campaign decisions: Approve / Request changes / Discard stay visible together (Discard tertiary).
- KitList stays on Campaigns (as planned). The final pass removes it once lot D has merged.

## Refontes

**1. Campaign view: one header, the decision with its reasons** (matrix §2, §16, §12.2).
```
before                                      after
Strategy (PageHead h1)  [New campaign brief] ← Campaigns
[Campaigns][Pillars][Advocates] (Tabs)      Trail Week · 2–8 Dec (h1)   Pill Live · on track      [Request changes] [Approve]
[← Campaigns] (ghost)                       Sage · 14 posts · 3 agents (Meta)
Trail Week (2nd h1, t-2xl)                  ┌ Ask (only while waiting) ─────────────────────┐
[Approve][Request changes][Discard]          │ why it's blocked / the diff, next to Approve   │
launch-block paragraph, diff, request form  └───────────────────────────────────────────────┘
goal 2xl (progress) … goal 2xl (aside)      [Plan] [Who does what] [Brief]   (tabs inside the campaign)
                                            Plan: goal Meter (X of Y named) · posts · adjustments (Suggests, Apply primary)
```
- `PageHead back lead meta status`; no module Tabs; one goal number (the aside drops its big goal once live).
- The adjustment decision = `Suggests` with Apply as its primary (same as in Needs you), never a bare `.suggests-acts`.
- Trajectory: one function decides the pill for card and view (ok / caution thresholds identical).
- « Who does what » and the Brief become tabs inside the campaign (empty agent columns folded into a « Move to »
  menu); LabelCard = stats `Meta` line + links in ⋯; « See them in Atlas's calendar » once.

**2. Landing pile** — every NeedCard lead = `TopicIcon` (Sage wash) or Sage's mark, never the grey `st-need-lead`; why
slot = `gist(why)` + `Why`; `st-facts` → `Props` (2 facts, rest behind Open). Moments: one MomentRow with the same verbs
in Needs you and Coming up (« Add » / « Not this year »); Coming up folds behind a count.

**3. CTA** — « New campaign brief » is a `primary blue` routine CTA, shown on the Campaigns tab (tied to the tab, not
the URL segment: `/strategy` and `/strategy/campaigns` both) and only when no orange decision shares the zone.

**4. Brief page** — Sage's question options = `Choice` with bound number keys (or no `kbd` shown); example briefs in a
« Try an example » `Pop`; network toggles → `Toggles`.

**5. Pillars** — description → `InfoPop` on the pillar name; lock note → `InfoPop`; decided proposals folded under
« Decided (N) » (open ones stay in the pile).

## Migrations
- `GoalBar` / `PillarBar` → `Meter`; `campaign-goal`, `goal-big` → `Metric`; diff-kind colours and `.tstatus`,
  `.off-target`, `.warn` → neutral text + icon / `Pill caution`; `.adjust` → `DecisionRow`; `.disclose` →
  `MoreInfo` / fold; `.bullets` → module-prefixed; stepper → `Seg` or `Select`; `phase-head`, `dcol h3`,
  `side-label` → `SectionHead`; Link.btn « Open » → `BtnLink` / `useHandoffTray().open`; dead classes
  (`.campaign-curve`, `.campaign-nets`) removed; literal px/radius → tokens.
- Borrowed `.sl-*` classes: they are `src/ui/list.css` now (global), keep using them; import helpers from `src/ui`.

## Kept on purpose (écarté)
- `KitList` stays on the Campaigns tab in your PR (lot D adds Kits under Advocates; the final pass removes the
  duplicate).
- `.sl-foot` (strategy.css:113) is used only by advocacy: leave the rule, lot D copies it to advocacy.css; the final
  pass deletes yours.

## Contracts
- Verify Sage's profile tabs (`strategy/agent.tsx`) in Agents › Sage.
