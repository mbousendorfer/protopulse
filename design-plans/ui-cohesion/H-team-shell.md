# Lot H — Team & shell

Modules: `src/features/agents`, `playbook`, `command`, `settings`, `onboarding`, `moderator`, `src/app/Shell.tsx`
and `src/app/shell.css` (shell layout moved out of base.css in PR 0: yours now). Preview: `protopulse-trust` (5187).
Audit: `audit/H-team-shell.md` (10 surfaces, 102 capabilities).

## Revision 2026-12-06: actions stay visible (matrix §1)
The reversed rule overrides every line below that puts an action into ⋯, a popover, « More » or « Not now ▾ ». An action stays visible unless the data says it's rare or it's destructive. The PR carries the table: action | before | after | evidence. Information (hints, explanations, secondary figures) may still fold. Specifically:
- Shared rules: « Check a message » stays visible (main tool of the page). « What's the Playbook? » is help and may go into an `InfoPop`.
- Settings: Resync may go to ⋯ with a written assumption (rare). Reconnect / Connect stay visible.
- Agent profile: Pause stays visible in the head (as planned). The request actions (Allow / Try for a week / Decline) stay visible.
- Row quick actions shown only on hover count as visible (Matt, matrix §1.5) as long as they stay reachable on touch and at 375 px and show on keyboard focus; moving one into ⋯ still needs evidence.

## Refontes

**1. Same decision, same weight and order** (matrix §18). Autonomy request: Allow primary first, « Try for a week »
secondary, Decline ghost — in the featured card and in rows (rows today: Allow last, secondary). Rule proposals and
website findings → `DecisionRow` with `Suggests` (Add to Playbook primary, Dismiss); proposals sit in a « Needs you »
block above the rules list, not styled like rule rows.

**2. Agent profile** (matrix §2, §15, §17).
```
before                                       after
[96px mark] PageHead · Pill · [Pause]        ◉(44) Nova · Inbox (h1)  Pill Active          [Pause]   (PageHead agent)
Requests                                     Requests (NeedCard pile, only when any)
Autonomy card: [preset Seg] + ~20 Segs        Autonomy: preset as the lead control + its volume line, then per-action rows
how-grid: Guardrails · Escalation · Playbook   Guardrails · Escalation (sections, SectionHead)
  (rules 12 / facts 30 at t-2xl)               Playbook: « 12 rules · 30 facts · Open in Shared rules » (Meta line)
Track record: chart + key + 20 actions + hist  Track record: chart + 10 actions + Full journal; History folded under Autonomy
```
- Pause in the same place as on the Team card (header action; card keeps its ⋯ entry). Team card pill « Asks for more
  autonomy » jumps to its request.

**3. Shared rules** — one toolbar: `Seg` (Rules / Facts / Words / Voice / Brand) left, `SearchField` + `Select` (agent)
+ Add right; « Check a message » and « What's the Playbook? » → ⋯; agent scope visible on every section it filters.
Voice: sliders + live example in one card. Brand: Competitors as one link line (owned by Listening).

**4. Settings** — accounts: Reconnect / Connect visible, Resync in ⋯; invitations as their own section; theme control
worded the same as the top bar. Removal: one pattern (dock Undo) — no Modal + Undo, add Undo to Words, audiences,
links, Cancel invitation (`logAndNotify`).

**5. Shell** — Chats joins the Team group with Agents; bell footer: one tertiary look for « View more » and
« Settings »; shortcut help grouped (Navigation · Desk & Focus · Lists); command bar: pause/resume and profile rows only
when typing; `.route-btn` → `Btn xs`.

**6. Onboarding** — `Pick` → `Select` (in `Field`); `Field` from `src/ui` (shim in parts.tsx removed); `.onb-error`
callers → `Field error`; radio cards (`onb-source`, `onb-reason`, `mod-preset`, `onb-net`) → `RadioCards`; KPI
`onb-counts` → `Metric`; Results: one primary per zone, « Open my Desk » is the final primary.

## Migrations
- KPI: `agent-facts`, `how-play`, `record-key`, `onb-counts`, `mod-counters` → `Metric` / `Metrics`.
- Section titles: `.h2`, `HowHead`, `.alist-group`, `.onb-group`, `.mod h3` → `SectionHead`.
- Filters: Toggles, Applies-to, agent-filter Menu ×2 → `Toggles` / `Select`; `.pb-search` → `SearchField`.
- Inline row forms → `.input` + `Btn sm`; native `<details>` in Moderator → `MoreInfo` or a fold with a `Btn`.
- Empty `<li>`/`<p>` sentences → `Empty inline`; `pb-kind` Do/Don't → text + icon (not red text).
- Escalation: « Add a rule » form folded behind a button (as Shared rules).

## Kept on purpose (écarté)
- Rail counts stay mono numbers (exception, matrix §20). Onboarding frame keeps its own head/foot (exception).

## Contracts
- Shell class names are frozen (Insights print CSS hides by them): restyle, don't rename.
- Each module's `agent.tsx` renders inside your profile page; you own the frame, the other lots own their tab content.
