# Lot A: desk, chats

Review on the rendered surface (`protopulse-phase0`): Desk (Needs you, Worth a look, Good news, Done), Focus, Chats list and threads, at 1440×900 and 375×812, light and dark. Computed-style audit found no agent base colour on any button, link, status, selection, band or active bar; no hand-drawn agents; no Sparkles or AI glyphs; no `font-weight: 500`, uppercase or tracked labels in owned files; no page-level horizontal scroll.

| Rule (BRAND.md) | Proof | Fix |
|---|---|---|
| §6.3 never cropped; §6.4 tile = 25% radius | `chats.css` `.chat-item .faces .mark svg`, `.team-faces .mark svg`; `desk.css` `.slip .chain .mark svg`: `border-radius: 50%` turned the wash tile into a disc | Rule removed, the tile keeps its 25% corner |
| §6.6 clear space 25% of size, never combined | Same three groups overlapped marks with negative margins and a ring | Marks sit side by side with a 4px gap (8px for the team row) |
| §6.3 16px inline = ink mono mark with the name | `chats/Thread.tsx` mention chips and "X will answer" hint shrank the 22px tile to 18 / 16px; `desk/today.css` `.day-meta .mark` at 18px in row metadata (Desk, Focus) | `AgentAvatar mono size={16}`; `title` with the agent's name where the row does not print it |
| §3.6 an agent's series takes its base colour | `Desk.tsx` Thumb + Detail, `parts.tsx` metric preview, `chats/Thread.tsx` chart card turned the agent's sparkline red when the metric fell | Series stays in the agent's colour; the red `delta` next to it still says "down" |
| §3.4 agent colour only says who | `desk.css` Shift board legend tick hard-coded to Nova for a legend that covers all six rows; `.preview .attach` filename in the agent's ink | Legend tick `--ink-2`; attachment text `--ink-2` |
| §9 stagger 30ms, durations from tokens | `today.css` detail cascade 20/40/60ms; stamp `float-in 160ms` | 30/60/90ms; `var(--base)` |

Set aside:
- `font-weight: 500` on `.kbd`, `.count`, `.delta` (base.css) is the system mono (`--mono`), not Averta, so the weight exists. Not owned here.
- Negative letter-spacing on large numerals (`-0.02em`) is display tightening, not tracked labels.
- `Rocket` / `Scissors` icons in chat cards are object icons (launch, shorten), not AI glyphs.

No requests written.

## Follow-up: Geist and density (Matt, 01/12)

The product keeps Geist and its density. The six `font-weight: 500` → 600 changes from foundation commit 45907c5 in this lot's CSS are reverted (row titles, mention chips, Focus progress, band "for" counts, "or" label). No literal radius ≥ 8px exists in desk/today/focus/chats CSS; nothing to tokenise. No spacing changed.
