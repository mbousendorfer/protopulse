# Lot G — Video

Module: `src/features/video`. Preview: `protopulse-juno` (5186). Audit: `audit/G-video.md` (7 surfaces, 85
capabilities). Media styling (player, frame text `.frame-` / `.cover-text` / `.cap-`, overlays on thumbnails) is an
exception: keep it.

## Revision 2026-12-06: actions stay visible (matrix §1)
The reversed rule overrides every line below that puts an action into ⋯, a popover, « More » or « Not now ▾ ». An action stays visible unless the data says it's rare or it's destructive. The PR carries the table: action | before | after | evidence. Information (hints, explanations, secondary figures) may still fold. Specifically:
- Clip and editor: no « Not now ▾ » / `ClipNotNow` container. The clip's decisions (Release signed, Recut, Send to Atlas, Snooze / Skip if they exist) stay visible, like the Desk tray (#309). Undo and redo stay visible in the transport bar.
- Ask Juno: the presets stay visible as prompts (like the Chats prompts). Don't put them in a `Pop`.
- `ed-results`: 3 `Metric`s visible, the remaining figures in a `Pop` (information, OK).
- `.block`: publishing renamed its global `.block` to `.pub-block` and keeps a `.block` alias. Migrate Editor.tsx to your own class (`vd-…`) so the final pass can drop the alias.

## Refontes

**1. Editor header** (matrix §2, §12.1) — 12 items at one weight today; held clip disables Send while its fix is a plain
secondary.
```
before
[←][◉][title ✎][Pill][Virality 82][12k · 4%][↶][↷][Not now ▾][Release signed][Recut][Send to Atlas]
after
← Clips
Bivouac above Chamonix ✎ (h1)   Pill Held          [Not now ▾] [Recut] [Send to Atlas]     ← when held: [Release signed] is the primary, Send secondary/disabled
Virality 82 · 12k views · 4% engagement (Meta, Virality opens its Why)
                                         ↶ ↷ move to the transport bar (with the timeline)
```
- `PageHead back status meta` (inline-edit title kept). The held reason and its fix live together: one held line
  under the head with « Release signed » as the zone's primary (also removes the repeated Post-tab flag).

**2. Inspector regrouped by job** (matrix §12.2): Layout (version, aspect, safe zones, framing — today in 3 places),
Captions (slip fix, styles, language, per-network text — today 4 places), Trim (extend links, start/end, handles,
« Shorter » — one group with the timeline), Hook (hook choice, trial, hook card, cover). Brand keeps logo, colours,
B-roll suggestions (also offered on the timeline's empty lane).
- Post tab: send-critical first (captions checks, networks, slots); Virality parts, « Why this moment », track record,
  autonomy sentences, Label/campaign/Atlas slots → `Why` / `InfoPop` / « Details » fold. `ed-results` → 3 `Metric`s
  + the rest in a `Pop`.
- One `Suggests` per Juno proposal (head + actions); never a bare `.suggests-acts` (×4 today). Juno's mark appears
  once per block.
- Ask Juno dock: one input; presets in a `Pop`.

**3. ⌘Z** — PR 0 made the dock skip ⌘Z while an element with `data-own-undo` is on the page. Put `data-own-undo` on
the editor's root: its own history owns ⌘Z there; the dock's notice keeps its Undo button.

**4. Clips landing** — « Add a video » = `primary blue` (orange stays Juno's suggestion) and opens the add form in a
`Pop` (the always-open card on Sources goes). « Send N to Atlas » becomes the pile's `Suggests` primary when Juno's batch
has more than one clip. Clip tile foot: information as `Meta` (no `.decide` tray without an action). Virality next to
the proof, not in the meta. One « Not now ▾ » for a clip everywhere (`ClipNotNow`).

**5. Sources and Brand kit** — source head → `PageHead back meta` (quota as a named figure); People on screen → status on
clips + `Pop`; sample-transcript note → `InfoPop`. Settings page: `SectionHead` « Watching », then « Brand kit »;
brand kit and per-clip controls share options and labels.

## Migrations
- Radio cards (framing, hook, templates, cover, swatches) → `RadioCards`; `choice-row` → `RadioCards` or `Choice`.
- `Field` (`ed-field` / `ed-label`) → `Field`; `.field-error` local → `Field error`; add-link rows → `.input` + `Btn sm`;
  check rows → `.check` in `Field`; `CommitRange` keeps its slider inside `Field`.
- `.kit-row` → `vd-kit-row` (collides with advocacy). `ScoreBadge` text → `Pill` (media overlay variant stays).
- Filter-look action chips (`button.filter`) → `Btn xs`. Muted empty sentences → `Empty inline`.
- Inline style objects (20 at baseline) → classes unless the value is dynamic; off-scale `font-size` (outside frame
  text) → tokens.

## Contracts
- Verify Juno's profile tabs (`video/agent.tsx`) in Agents › Juno.
