# Campaign view — a chart that tells the truth (UI refactor pass 1, 30/11)

## Goal
« Is the campaign working? » — Strategy → Trail Week, 1440×900.

## Measured
The answer is above the fold: « 154 of 300 · 51 % of goal · day 5 of 14 », « 128 % of trajectory », goal bar, plan vs
actual chart. Page 2,175 px, 9 blocks, 16 controls.
The chart labelled its 9 points « Day 0 … Day 8 » while the campaign lasts 14 days (one point = 1.75 day): next to
« day 5 of 14 » the actual line stopped at « Day 2 », so the chart read as late and short.

## Finding
| heuristic | proof | fix |
|---|---|---|
| Nielsen 2 match the real world (sev 3) | x axis Day 0–8 for a 14-day campaign | labels are the real day of each point (`dayLabels`, Day 0 … Day 14), on the campaign page and the Strategy overview |

## Not done
The actual series is filled step by step as results arrive (`resultsDue`), so it can trail the header's day by one
step. 9 blocks on one page (progress, adjustments, plan, brief, label, who does what): candidate for « Overview /
Plan / Team » tabs in pass 2 if measurement shows the board is used.
