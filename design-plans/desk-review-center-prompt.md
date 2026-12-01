# Prompt : Desk et Focus prennent la mise en page « Review center »

**Desk and Focus: take the « Review center » layout**

Référence : `design-plans/previews/reference-review-center.png` (liste à gauche, un élément à droite, barre d'actions fixe avec raccourcis). On prend sa mise en page et ses principes, pas ses pixels ni son contenu.

**What the reference does well (take these, not its pixels)**
1. **One header line for the session**: title, a thin progress bar, « 24 of 32 reviewed · oldest 28m ». The oldest wait is called out in warning ink, so urgency is one fact, not a colour on every row.
2. **Master–detail in two panes**: a narrow list on the left (≈35 %), the open item on the right. The list sits on a slightly tinted surface; the selected row is a raised white card. No accent bar on the side.
3. **Quiet rows**: agent mark (28–32px tile), title on one line with ellipsis, type below (« Refund », « Reply »…), age on the right in tabular figures. Nothing else on the row.
4. **Filter tabs with counts** above the list (« All 8 · High risk 2 · Unsure 4 »): segmented, the active one on a white pill.
5. **Detail head**: agent mark + name + one status chip on line 1, a secondary line under it (for us: autonomy level or account), then a big title, then « **Why** <reason> » as one sentence where Why is in ink and the reason is plain.
6. **The object is the centre**: the reference shows a diff in a bordered card with collapsible files and +/− counts. Our equivalent is the existing preview (post, reply, refund, plan, clip…) — give it the same bordered container and a header line naming what it is.
7. **Sources as a row of links** under the object → our sources / evidence chips.
8. **A fixed action bar** at the bottom of the detail pane, separated by a hairline: primary dark « Approve A », then Edit E, Reject R, Skip S, each with its key in a small kbd chip. Unavailable actions stay visible but muted (Edit when not editable).

**Map it onto our Desk and Focus**
- **Desk** (`src/features/desk/Desk.tsx`, `desk.css`, `today.css`): the list becomes the left pane; `Detail.tsx` the right pane. Keep the existing Filters row (Needs you / Worth a look / Good news / Waiting on Claire / Later / Done) as the tabs over the list. Keep batches (`Batch.tsx`), the Brief (`widgets.tsx`) and Day 1 (`Day1.tsx`); place the Brief so it doesn't push the list down (a collapsed line above the panes is fine).
- **Focus** (`Focus.tsx`, `focus.css`): the full-screen version of the same layout — header line with progress (« 3 of 9 handled · oldest 2h »), queue left, item right, action bar fixed. Undo (Z / ⌘Z) and Esc to leave stay.
- **One action bar**, shared by both, in `Detail.tsx`'s `decide` section. Keep every existing mode (edit, reject reasons, snooze, options, field, promotion, news, waiting on Claire) and every key in `keys.ts`: A, E, R, S, C, F, J/K, ↑/↓, 1–9, Esc. Add **Skip** only if it maps to an existing gesture (next item without deciding); otherwise leave it out.
- « Oldest » = age of the oldest Needs you item, from data already in `src/data/desk.ts` / the store. No new data model.
- Status chip: reuse urgency (`Urgency` in `Desk.tsx`), no invented « High risk » field.

**Rules**
- Reuse `src/ui` (`Btn`, `Kbd`, `Filters`, `TopicIcon`, `AgentAvatar`, `CountBadge`, `Selection`). No new UI library.
- Tokens only, both themes. Text ink never lighter than the secondary text token; borders/dividers on the subtle border token; blue only for interactive things; no nested shadows; no uppercase labels; no coloured side bar on the selected row; buttons auto-width; card hover = blue border, no added shadow.
- Agents are geometric marks (brandbook), never faces.
- Must work at 375px: one pane at a time (list → item, back button), action bar still fixed.
- Don't break: bulk selection + BulkBar, the done dock with Undo, Thread / Discuss, batches « Send 4 ready ».

**Done when**
- `npm test` and `npm run build` pass.
- Verified in the browser preview (`preview_start` name `protopulse`): Desk and Focus at 1440 light, 1440 dark, 375 light. Approve / Edit / Reject / Snooze / Undo by keyboard work in both.
- Before/after screenshots in `design-plans/previews/` (`desk-review-before-*`, `desk-review-after-*`), short write-up in `design-plans/desk-review-center.md`.
- Draft PR on this branch, title « Desk: review center layout for Desk and Focus », screenshots in the description. Don't merge.
