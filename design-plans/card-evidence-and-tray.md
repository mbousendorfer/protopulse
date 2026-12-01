# Cards: evidence you can scan, options inside the tray

Written against: 7d3e713 (origin/main, PR #297 merged). Skills: ux-heuristics (audit), frontend-design (direction),
within the ADS rules (tokens.css only, ink ≥ grey-80, `--line` dividers, blue only on links and controls).

## Prompt

> Audit the « Evidence » and « Plan » blocks of every Desk / Focus card, and where their options sit, with
> /anthropic-skills:ux-heuristics and /anthropic-skills:frontend-design. Evidence must show each proof as the object it
> is (a conversation like an Inbox row, named numbers, a split as a bar, a person and an amount, a limit), reusing the
> widgets the features already have, never a dash list of strings. Plan ideas show their network. The card's options
> live in the decision tray: the recommended option is the primary and names its action, the others follow on their
> number key. One renderer everywhere a card's proof is shown (Desk, Focus, Agents, Strategy, Insights).

## Evidence chain

- Surface: Desk → any card with `preview.type === 'evidence'` (Nova response time, autonomy requests, Inbox rule
  proposals, spam, compliments) or `plan` (Sage calendar moment, advocacy campaign). Same cards on Focus, Agents › Team,
  Strategy needs.
- Problem: evidence was `lines: string[]` built from typed data (`${c.author} · waiting ${dur(...)}`), rendered as
  dashes under a second « Evidence » caption. No avatar, network, quote, wait state or link. Options floated above the
  tray; the primary « Go with the recommended » repeated option 1 without saying what it does.
- Design evidence: Inbox `NeedRow`, `Kind`, `WaitTag`; `Metrics`, `StackBar`; agent pages already put options in the tray
  (`useHandoffTray`, `src/ui/Decisions.tsx`).

## Heuristic audit — 5/10 before, 10/10 target

| # | Issue | Heuristic | Sev |
|---|---|---|---|
| 1 | Evidence is a string dump; nothing links to the conversation | N6, N8, Krug #1 | 3 |
| 2 | Options outside the tray; the recommended one appears twice | N4, N8 | 3 |
| 3 | Primary « Go with the recommended » hides the action | Krug #1, N2 | 2 |
| 4 | Plan ideas « Instagram: … » strings | N6 | 2 |
| 5 | Desk tray differs from the agent-page tray for the same card | N4 | 2 |
| 6 | « Evidence » header + « Evidence » caption | N8 | 1 |

## Design decision

- `PreviewTypes.evidence` = `{ title?; items: EvidenceItem[] }`, items `conv` (id + optional note) · `stats` · `split` ·
  `person` · `note`. Producers keep the data, never format it. `objectLabel` uses `title`.
- `EvidenceList` (`src/features/desk/Evidence.tsx`): conversation row = `SocialAvatar` 32 + author link + `Kind` + stars +
  one-line quote + `WaitTag` or the agent's note; `stats` = `Metrics`; `split` = `StackBar` with counts; `person` =
  avatar + name + amount + reason; `note` = shield icon + text. Hairline `--line` between items.
- `plan.items` (network, title, media) render as `Net` + title + thumbnail rows (`PlanItems`), above any `lines`.
- `Detail` tray: options become buttons in `.decide-main` (recommended = primary, kbd A; others kbd `n`). The `ol.options`
  rows are gone from cards.
- `STATE_VERSION` 6: saved states carry the old evidence shape.

## Verify

1. `npm run build`, `npm test`.
2. Desk: response-time card (avatar, link to the conversation, wait), autonomy requests (bar + numbers + limit), the
   2 undone refunds, Sage Black Friday (network icons and thumbnails; tray « Add to the calendar » A, « Not this year » 2).
3. Keys A / 2 / S / C / J. Agents › Team shows the same proof. 375 px: no horizontal scroll.
