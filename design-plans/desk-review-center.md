# Desk and Focus: review center layout

Brief: `desk-review-center-prompt.md`. Reference: `previews/reference-review-center.png`.

## What changed

- **One header line for the session.** Desk: « Your day », a thin bar, « 3 of 21 handled · oldest 4h » (the oldest wait in caution ink), then Morning brief, the agent menu and Focus. Focus: the same line with Desk (Esc) and Undo (Z). « Oldest » is the age of the oldest Needs you card (`h.at`), no new data.
- **The morning brief is always there, in two short lines (≈120px).** Line 1: hello, then Need you, Urgent, Handled alone, Reach and Share of voice. Line 2: « For you », each agent with its count, and What they did. Each number does something: Need you resets the list to Needs you for all agents, Urgent narrows Needs you to urgent items (an « Urgent only × » chip in the header undoes it), an agent filters by agent (click again for all agents), and the facts open their module. The sparklines are cut. Day 1 still shows Welcome and the checklist.
- **The Desk fits the screen.** Brief, header line, then the two panes take what is left (no page scroll at 1440×900 or 1280×800); the list and the item scroll inside their own panes.
- **Master–detail in one card.** The list (34 %) sits on `--sunk`, the item on `--panel`, each scrolling on its own. The selected row is a white card with a `--line` border, no side bar and no shadow.
- **Quiet rows.** Each row has the agent's topic tile, the title on one line, « Agent · type » under it and the age on the right (28m, 2h). Only Urgent is named on the row. Worth a look and Good news use the same rows; the tiles and thumbnails are gone.
- **Filters as tabs** at the top of the list, the active one on a white pill. Needs you, Worth a look and Good news are tabs. Waiting on Claire, Later and Done sit behind « More » when they hold anything, and the button shows the active one (« Claire 1 »). The row always fits and no label is cut; on a phone it wraps.
- **Detail head.** Agent mark, name and urgency pill (`UrgencyPill`) on line 1. « needs you · Press · 07:12 · 1 of 12 » on line 2. Then the title, the context, and « **Why** reason · confidence ».
- **The object is the centre.** The preview sits in a bordered container whose first line names it (« Reply on LinkedIn », « Post on Instagram · Wed 18:00 », « Plan »…). Sources follow as one row of chips. Options are listed under the object.
- **One action bar**, shared by both screens (`Detail docked`), in the same delimited tray as every card (`.decide`): the decision (primary, Edit, Reject), a line, then not now (Snooze, Ask Claire, Skip) with Open and Discuss on the right. Always two lines: the decision on top, not now and the tools under a line; a line that runs out of room wraps its buttons, nothing is clipped. It sits right under the content: it sticks to the bottom of the pane only when the item is longer than the pane. It shows Approve A · Edit E · Reject R · Snooze S · Ask Claire C · Skip J, and each button carries its key. On the Desk, Open and Discuss sit in the detail head as icon-only buttons (with aria-label and title) so the bar stays on one line. In a narrow pane, the buttons tighten their padding and secondary buttons drop their icon; every button keeps its key chip. Focus keeps Open in the bar, as before. Edit stays visible but disabled when there is nothing to edit. Every mode is kept: edit, reject reasons, snooze, options (« Go with the recommended » A), field, promotion, news and waiting on Claire.
- **Skip** maps to an existing gesture, J / ↓ (next item without deciding), so it carries J. S stays Snooze.
- **375 px.** One pane at a time: the list first, a row opens the item with a back button, and the bar stays pinned. Focus shows the item only, with Desk as the way back.

## Kept

Bulk selection and BulkBar, batches (« Send 4 ready »), Thread / Discuss, the done dock with Undo, the Done view, All clear, and every key in `keys.ts`.

## Verified

`npm test` (542) and `npm run build` pass. In the preview: J moves; E opens the edit on a reply and ⌘↵ approves it; R then 1 rejects; S then 1 snoozes; A approves; Z and ⌘Z undo in Focus; Esc leaves Focus. At 375 px, list → item → back works with no horizontal scroll.

Screenshots: `previews/desk-review-before-*` and `previews/desk-review-after-*` (Desk and Focus at 1440 light, 1440 dark and 375 light).
