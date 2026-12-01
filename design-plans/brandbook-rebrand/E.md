# Lot E · Listening: diagnostic

| Rule (brandbook) | Proof | Fix |
|---|---|---|
| Agent colour never on a button (§3.4, product.html "Don't: Send reply") | `Needs.tsx` 119, 169, 237, 257, 286, 289, 310; `Page.tsx` 437, 438, 658: `<Btn><Mark agent=…/>…</Btn>` | Mark removed from buttons. Reply keeps `MessageSquareReply`, Hand to Atlas keeps `Send` (same icons as the bulk bar); the label or `aria-label` names the agent |
| Agent colour never groups content (§3.4) | `listening.css:54` `.ls-tag` on Echo wash/ink | Tags are plain `.chip` info text with `·` |
| No sparkles for AI (§7) | `Needs.tsx:300` trend lead `Sparkles` | `TrendingUp` (object icon) |
| Mono only for timestamps (§4) | `Needs.tsx:190`, `Page.tsx` 87, 208, 684, 685: metrics in `.mono` | `.num` (tabular figures) |
| Figures tabular (§4.3) | `.comp-vs dd b` | `font-variant-numeric: tabular-nums` |
| Charts: data-navy, never grey for a series (§3.6) | `Overview.tsx:198` share-of-voice spark in `--ink-3` | `--chart`, like the competitor cards |
| Title 24/700, no tracking; subtitle 19/600 tracking 0 (§4.1) | `.event-title` 600 −0.015em, `.ls-feature h2` −0.01em | weights and tracking per table |
| Statuses: tinted pill, no border (§3.3) | `.ls-mood.neutral` inset border | `--lift-2` fill, like `.pill` |
| Mark sizes (§6.3) | `.tp-take .mark` 18px | default 22px row size |

Kept, with reason: Echo's sparkline in `--a-echo` (Echo signs brand mentions, §3.6); marks as lead in choice rows and
move menus (they say who acts, in a row, not on a control); sentiment bar in ok/alert (sentiment is a state);
`list.css` `.dec-acts .btn .mark` size kept because Insights and Strategy still use it until lot D lands.
