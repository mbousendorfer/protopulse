# Lot D insights: brandbook diagnostic

Surfaces: Insights (Reports, Explore, Audience, ROI, report view), Strategy (Campaigns, campaign view, New brief,
Pillars and cadence), Advocacy (Advocates, lists, leaderboard, kits). Checked at 1440, 1000 and 375, light and dark, with
a computed-style audit (agent colour on controls, base colour as text, weight 500, uppercase, letter-spacing on labels,
looping animation, clipped text, page horizontal scroll) plus a source grep.

| Rule (brandbook) | Proof | Fix |
|---|---|---|
| §7 Never sparkles for AI | `insights/StudioPanels.tsx:38` Ask Iris, `strategy/Page.tsx:47` New campaign brief, `strategy/Page.tsx:431` Build the plan, `advocacy/Kits.tsx:53` Ask Sage for one | Object icons: `ArrowUp` (send the ask), `Plus` (new brief), `ClipboardCheck` (the plan), `Megaphone` (a kit) |
| PR 279 (Geist, Matt 01/12): weight 500 is back | foundation mapped 500 → 600 in `insights.css` (`.cite`, `.qa .q`, `.pillar-er b`, `.ov-read`) and `strategy.css` (`.progress-top .stat b .faint`, `.off-target`, `.disclose`, `.st-mix-row b`) | restored to 500 |
| PR 279: radii through tokens, chips fully rounded | `advocacy.css:8-9` `.adv-chip` 12px, its button 10px | 999px, like `.pill` |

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

No request needed.
