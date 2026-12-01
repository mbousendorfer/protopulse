# Lot D insights: brandbook diagnostic

Surfaces: Insights (Reports, Explore, Audience, ROI, report view), Strategy (Campaigns, campaign view, New brief,
Pillars and cadence), Advocacy (Advocates, lists, leaderboard, kits). Checked at 1440, 1000 and 375, light and dark, with
a computed-style audit (agent colour on controls, base colour as text, weight 500, uppercase, letter-spacing on labels,
looping animation, clipped text, page horizontal scroll) plus a source grep.

| Rule (brandbook) | Proof | Fix |
|---|---|---|
| §7 Never sparkles for AI | `insights/StudioPanels.tsx:38` Ask Iris, `strategy/Page.tsx:47` New campaign brief, `strategy/Page.tsx:431` Build the plan, `advocacy/Kits.tsx:53` Ask Sage for one | Object icons: `ArrowUp` (send the ask), `Plus` (new brief), `ClipboardCheck` (the plan), `Megaphone` (a kit) |
| §4 Averta has no 500 | `strategy/strategy.css:17` `.diff-kind { font: 500 … mono }` | 400, as a mono label |

Checked and kept:
- Charts in `var(--a-iris)` (Insights) and `var(--a-sage)` (Strategy, Advocacy): series each agent signs (§3.6). Plan lines
  stay dashed and faint.
- `.kpi-icon` Iris wash tile with ink icon: tinted object tile (PROMPT §10).
- 22 px marks leading a "why" line (`.anomaly-cause`, `.in-feature-why`, `.qa .a`): label/row size (§6.3 20–24 px).
- Negative tracking on 24–32 px figures and titles: display settings (§4.3), not labels.
- `Pill tone="caution"` "Ahead" past 120 % trajectory: off plan both ways, a real status.
- Campaign label shown as `Pill`: it is an ADS label, not metadata.
- Audit clean on every tab in light, dark and 375: no agent colour on a control, no base colour as text, no loop,
  no clipped text, no page scroll.

Request: `requests/D-mono-weight.md` (shared `font: 500 … var(--mono)` in `base.css`).
