# Inbox rows — one place to look (30/11)

Prompt: `design-plans/inbox-rows-redesign-prompt.md`. Scope: the flat list (To review, Handled by Nova, Hidden, All,
labels, filters). Needs you pile and `NeedRow` untouched. Matt's frame: a chronological feed, every row the same base
weight, nothing removed, reorganise only, quick actions on hover.

## Measures (Inbox › All, 59 rows, 1440×900, same script before and after)
| | before | after |
|---|---|---|
| x positions of the status pill | 14 (spread 90 px) | **1** |
| x of the time (right edge) | 1 | 1 |
| row heights | 70 / 103 (+79/81 when the wait was over target) | **70 / 95** |
| strong hues per row (saturation > 0.5, avatars excluded) | avg 1.22, 13 rows with 2 | **avg 0.34**, 6 rows with 2 |
| filled reply bubbles | 39 | **0** |
| horizontal overflow at 768 / 375 | none | none |

The 6 rows left with 2 hues: Draft ready (amber) on a negative message still waiting (red mood). Kept on purpose:
an unanswered negative is a risk.

## Findings
| heuristic | proof | fix |
|---|---|---|
| Nielsen 4 consistency, Gestalt alignment (sev 3) | status column `minmax(150px, auto)` on a per-row grid: pill at 14 x positions | fixed columns `1fr 168px 96px`, status and time at one x |
| Nielsen 8 minimalist (sev 3) | sentiment green/red, 5 pill tones, iris labels, Nova's pink bubble: avg 1.22 strong hues per row, the customer's message is the quietest thing on the row | colour only for Escalated / Draft ready / over target and for a negative that still waits; settled statuses neutral; positive mood neutral |
| house rule: blue is interactive (sev 2) | « Waiting on Claire » used the action blue (`tone: signal`) on static data | neutral pill on the row |
| Nielsen 8 (sev 2) | Nova's reply as a filled pill bubble, 28 px tall, louder than the message it answers | quiet quote line: Nova's mark 16 px + grey-80 text |
| rhythm (sev 2) | 4 row heights; an over-target wait wrapped the status to 3 lines | status gap 2 px, wait line 16 px, assignee beside the time: 2 heights |
| Nielsen 8 (sev 2) | labels and assignee columns empty on most rows, dead band between message and status | labels as outlined neutral tags at the end of the meta line; assignee beside the time |
| Nielsen 7 flexibility (sev 2) | every move needs opening the conversation | on hover or keyboard focus, in place of time/assignee: Send (draft), Unhide (hidden), Mark reviewed (not reviewed); existing `inbox/bulk` ops, with Undo |
| Nielsen 8 (sev 1) | a hidden spam row had the same ink as an escalation | hidden: message in grey-80, neutral pill |

## Kept
Row anatomy of `shape-inbox.md` (avatar + network badge, name · type · mood, message, Nova's line, wait named, labels,
assignee, time); day headers; selection and bulk bar; 980 / 560 breakpoints (labels now stay visible at 980, they were
hidden before).

## Not done
- Done in a follow-up commit: « Waiting on Claire » neutral at the source (`STATUS`), so the panel and the With the team rows follow.
- Labels clip at the end of the meta line on narrow lists (tablet); the full list stays in the panel.
- On phones the hover moves are hidden (no hover): they stay in the conversation.
