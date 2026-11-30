# Listening › Needs you — mentions as one batch (UI refactor pass 1, 30/11)

## Goal
« Handle what Echo found »: a spike, competitor moves, creators, trends, and the mentions that need a reply.

## Measured (1440×900)
Before: Needs you 47 = 1 featured spike + 10 strategic rows + 36 mention rows, paginated 8 at a time. The mentions
came last, behind « Show 8 more of 38 » ×4, while the list head's primary button « Ask Nova to reply to 36 » acted on
them: a bulk action on rows nobody had seen. At 10× (360 mentions) the strategic rows stay on top but the list is
45 pages long.
After: the 36 mentions are one batch row right under the urgent ones: « 36 mentions waiting for a reply », pills
« 30 at risk · 32 negative », three authors and « 33 more », newest time, then « Ask Nova to reply to 36 » ·
« Read them ». « Read them » opens `?kind=mentions` with selection and the per-mention verbs. The list is 11 rows at
any volume.

## Findings
| heuristic | proof | fix |
|---|---|---|
| Nielsen 1 visibility / trust (sev 3) | bulk reply to 36 rows hidden under pagination | the batch row states what it acts on |
| Scalability (sev 3) | queue length grows with mentions; strategic items fine, but the list never ends | one row whatever the count |
| Consistency with the Desk lots (sev 2) | Desk batches similar items; Listening didn't | same concept |

## Not done
The list head's « Hand 4 trends to Atlas » still acts on the trend rows near the bottom. Next pass: move it onto a
trends batch row the same way.
