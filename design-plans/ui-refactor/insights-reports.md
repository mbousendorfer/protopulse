# Insights › Reports — tell one brief from the next (UI refactor pass 1, 30/11)

## Goals and paths (1440×900)
- « See how last week went »: Insights → overview band (4 KPIs + 4-week reach) above the fold, or the weekly report
  card, 1 click. Fine.
- « Read this morning's brief »: before, three cards all titled « Morning brief » with the same footer
  (« TikTok views per video · Since Mon 24… ») and near-identical sparks: you had to open them to know which day.
  After: kicker « Morning brief », title = its day (« Yesterday », « Wed 26 Nov », « Tue 25 Nov »), like weekly
  reports show their period.

## Finding
| heuristic | proof | fix |
|---|---|---|
| Nielsen 6 recognition (sev 2) | 3 identical « Morning brief » cards | title = the brief's day |

Landing measured: 1,215 px, 27 controls, Needs you 3 with a featured anomaly. Score 3.5.

## Not done
One brief per day accumulates in the grid (30 cards after a month, before the weekly reports). Pass 2: latest brief
+ « Older briefs » or a period filter. Report view (studio tools inside the reading view) still todo.
