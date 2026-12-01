# Request (lot D): weight 500 on shared mono counters

What: `src/styles/base.css` sets `font: 500 … var(--mono)` on `.rail-link .count` (77), `kbd`-style hint (142),
`.tab .count` (235), `.filter .count` (243), `.delta` (348), `.dock-notice .left` (464).
Why: brandbook §4 / PROMPT §10 list weights 400 / 600 / 700 / 800; the rebrand grep forbids `font-weight: 500`.
Proof: computed-style audit on Insights flags `span.count` and `span.delta` at 500.
Fix: 400 for counters and hints, 600 for `.delta` if it must stand out. Lot D fixed its own case (`.diff-kind`).
