# Lot C — publishing + library: brandbook diagnostic

Reviewed on `protopulse-atlas`: Ideas (list, idea sheet), Calendar (week, list), Drafts, Queues, Plan, Composer, Media;
1440 and 375, light and dark. Network previews (`.pv-*`) are out of scope.

| Rule (brandbook) | Evidence | Fix |
|---|---|---|
| §7 no sparkles / wands for AI | `Composer.tsx` "3 variants" (Sparkles), "Adapt for LinkedIn" (Wand2); `Ideas.tsx` Quick changes › 3 variants; `Page.tsx` calendar recommended slot + "Ask Atlas for a … idea"; `QueuesTab.tsx` "Ask Atlas to fill" | Object icons: `Copy` (variants), LinkedIn `Net` (adapt), `Lightbulb` (ask for an idea, matches the sibling idea card), `CalendarPlus` (fill slots) |
| §3.4 agent colour only says who, never a background band | `publishing.css` `.idea-why { background: var(--a-atlas-wash) }` (idea sheet), `.idea-rule` Atlas-wash band (rule proposal on idea cards) | Why zone neutral (mark + title say who); rule proposal on `--sunk` |
| §6.3 sizes: inline in a sentence = 16 px `mono` | `.cal-post-line .mark { 16px }` squeezed the 22 px tile ("Moved by Atlas", "Atlas would file it in…"); `.idea-dock .idea-zone-title .mark { 20px }` off-scale | `AgentAvatar mono size={16}` in the post line (Calendar card, list, Drafts); dock mark back to 22 |
| §9 a card entering uses `--beat` | `.idea-card.arrive` used `--slow` | `--beat` |

Checked, no change: chart bars use `--chart`; `.idea-pick` / `.idea-series-icon` use Atlas ink / wash tile (who); no `font-weight: 500`,
letter-spacing or uppercase; no autonomy control rendered in these modules; Library video `#000` / play glyph `#fff` are media chrome.

Requests: none.
