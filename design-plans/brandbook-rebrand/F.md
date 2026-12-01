# Lot F, video: brandbook diagnostic

Surface reviewed: Video › Clips, Sources, clip editor (transcript, framing, captions, cover, ask Juno), Brand kit.
Caption fonts and colours drawn over video frames (`.cap-*`, `.frame-*`, `--media-*`) are the user's video styling,
not UI chrome: left as they are.

| Rule (brandbook) | Evidence | Fix |
|---|---|---|
| §7 icons: no sparkles or wands for AI | `Editor.tsx:717` Sparkles on every "Ask Juno" chip; `Editor.tsx:715` Wand2 on Send | Chips keep their text only; Send uses lucide `Send` |
| §3.4 agent colour only says who; §3.6 data = data-navy | `Page.tsx:176` views sparkline and `Editor.tsx:275` "Still watching" retention curve in `--a-juno`: audience data, not a line Juno signs | `--chart` |
| §3.4 agent colour never on a status | `video.css:53` `.progress` fill (upload / clip making progress) in `--a-juno` | `--ink`, as the Focus progress bar |
| §3.4 never a background band | `video.css:311` `.ed-why` "Why this moment" box on `--a-juno-wash` | `--sunk` well; the Mark next to the title still says who |
| §3.4 agent colour never marks a state | `video.css:253` re-voiced word underlined in `--a-juno` | `--ink-2` wavy underline (italic kept) |
| §9 motion ≤ `--slow` | `video.css:267` reframing transition 400 ms | `--slow` |

Checked, no change:
- Marks: every agent is `Mark agent="juno"` (22 px row, 44 px in the overview line). No hand-drawn agents, no loops.
- No autonomy control in this module. Decision cards: one orange action ("Send to Atlas"), rest secondary.
- `--a-juno-ink` on "Juno's pick to send first" is the name in ink: allowed.
- Virality score green (`--ok-strong`) above 85 is a status reading of the score: kept.
- Typo: no weight 500, no letter-spacing on labels, no uppercase. Numbers already `.num` (tabular).

No shared request needed.
