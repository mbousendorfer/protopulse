# Lot C — Publishing, Library

Modules: `src/features/publishing`, `src/features/library`. Preview: `protopulse-atlas` (5182). Audit:
`audit/C-publishing.md` (15 surfaces, 108 capability rows). Fill empty views first (Queues › « Ask Atlas to fill »).
Network previews (`.pv`, `previews/`) are an exception: don't restyle them.

## Refontes

**1. One post row, one post chip, one status map** (matrix §4, §6). A post is drawn 5+ ways (week chip, month line,
list row, drafts row, queue row, plan item) with 5 status → colour maps.
- Export one `postTone(status)` (and label) next to the post type; every view uses it.
- One `PostRow` (lead thumb 40 · title · `Meta` (networks · slot · pillar) · `Pill` if ≠ filter · actions) for the
  lists (drafts, queues, plan items); one `PostChip` for calendar cells (week and month). Local CSS removed.

**2. Ideas grid: the visual leads, one decision per card** (matrix §15).
```
before (each card)                          after (each card)
┌ visual ──────────────┐                    ┌ visual (network preview) ─┐
│ angle                │                    │ angle (2 lines)            │
│ proof · pill · nets  │                    │ 4.2k saves · Reels · Gear  │ Meta (proof first)
│ Atlas suggests       │                    │ [◉ Schedule Tue 9:00] [Not now ▾] │ btn.suggested + MoreMenu
│ [Primary][Edit][Not this one] │           └────────────────────────────┘ card click = open the idea
└──────────────────────┘
```
- Edit = the card click (idea panel). « Not this one » + rule proposal → « Not now ▾ ». RuleProposal shows once (panel).
- Landing: « Reuse top posts » and « Pause all » move to `MoreMenu` in the head; « Schedule N ready » becomes the
  Ideas section's one action (`SectionHead action`).

**3. Calendar toolbar** — `‹ Today ›` · period `h2` · `Seg` (Week/Month) left; one « Filters ▾ » (networks, status,
queue) + Queues in `MoreMenu` right. The Atlas recommended slot gets its own idiom (blue dashed outline + Atlas mark),
distinct from a draft post (grey dashed). A multi-day Sage moment = one spanning band per week.

**4. Post panel and composer** — the failed-post Ask uses `useHandoffTray` (same tray as its NeedCard). `Props`: core
set visible, secondary rows (written by, approval, link query) under « More info ». Results: See in Insights /
Recycle / In Ideas → ⋯. Composer: passing checks collapse to « All N checks pass » (failures listed), Delete into
More, Best times + Atlas slot note on one line with an `InfoPop`, per-network summary list dropped (tabs carry the
warning dot), link tracking → `InfoPop`. Comments / History → `Timeline`.

**5. Plan review** — warnings sit next to Approve; week-at-a-glance and per-day list merge (glance = the list head).

**6. Library (Media)** — 4 filter menus + Clear + sort + SelectAll + Grid/List → `SearchField` · one « Filters ▾ » ·
`Select` sort · `Seg` view. Juno banners (up to 4) → one line with a count + Show. Media sheet: one `Ask` with grouped
actions; file facts under « More info »; tags + note/alt with a visible save state.

## Migrations
- Filters: calendar checkbox popover, network `select-btn`, Media's pressed-button menus → `Select`/`Toggles`;
  Topics `Seg` with counts → `Filters`. Topics (Echo's) become a source of Ideas, not a filter beside Drafts.
- Queues slot editor at rest → « Edit slots » `Pop`.
- `font-size`/radius literals outside `.pv*` → tokens (8 off-scale sizes, 12 radii at baseline).
- Raw `<button>` (39) → `Btn` except preview controls and calendar cells.

## Kept on purpose (écarté)
- Network previews stay faithful (exception). Calendar stays a grid (§15).

## Contracts
- Verify Atlas's profile tabs (`publishing/agent.tsx`) in Agents › Atlas.
