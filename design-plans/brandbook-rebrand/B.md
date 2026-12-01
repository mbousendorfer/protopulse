# Lot B · Inbox: brandbook review

Surface: `src/features/inbox/*` (Needs you stack, With the team, To review, Handled by Nova, Hidden, All, the
conversation panel, Rules / Labels / Saved replies sheets), at 375 and 1440, light and dark.

## Fixed

| Rule (BRAND.md) | Proof | Fix |
|---|---|---|
| §7: never sparkles for AI | `Page.tsx` rule suggestion row: `<Sparkles>` before "Nova suggests: …" | Nova's mono mark, 16px, in her ink (`AgentAvatar mono`) |
| §6.3: 16px = mono mark in ink | Row reply line (`ReplyLine`) shrank Nova's 22px wash tile to 16px via `.ib-row .ib-said .mark` | `ReplyLine` renders `AgentAvatar mono size=16` (named "Nova" for screen readers); CSS overrides removed |
| §3.4: wash is the tile, not a band behind text | `.ib-said.nova` filled Nova's quote pill with her wash; `.ib-said b` in her ink for "Holding reply" (not her name) | Neutral pill (`--lift`), bold in `--ink` |
| §3.4: agent colour says who, nowhere else | `.ib-label` painted every conversation label in Iris's wash / ink (labels are not Iris's) | Neutral label: `--lift-2` fill, `--ink` text |
| §10.1: every border grey-20 | `.ib-draft` and `.ib-attach li` borders mixed from `--a-nova` (invented `color-mix` values) | `var(--line)` |
| §3.3 / §10.1: status is a pill with a word; cards bounded by grey-20 | `.ib-feature.urgent` tinted the whole card border red (45% `color-mix`) while "Your call" and "Waiting … · over 4 h" already say it | Rule and class removed |
| §3.6: a series takes an agent's colour only if the agent signs it | "New today" sparkline (customer volume per hour) drawn in Nova's base | `var(--chart)` (data-navy) |
| §9: `--beat` for a card entering | Stack front card entered on `--slow` | `ib-rise` on `--beat`; the leave transition stays on `--slow` |
| §6.3: 16px = mono mark | Claire's 22px tile in the Assign menu and the 16px assignee slot | `AgentAvatar agent="claire" mono size=16` |

## Kept, on purpose

- Nova's messages in the thread and her outgoing reply bubble on her wash (`.ib-msg.nova .bubble`, `.ib-bubble.nova`):
  the bubble is the chat equivalent of her tile and says who wrote it. Same pattern as the Chats module.
- "Nova's reply" / "Nova's holding reply" labels in `--a-nova-ink`: the brandbook's own example (§3.4, "Nova's reply").
- `.ib-stars` letter-spacing: spaces star glyphs, not a text label.
- Orange: one primary per card or zone (Send / Take over / Send all N); bulk bar and stack keep a single orange each.

## Requests

None: every fix fits inside the inbox files.
