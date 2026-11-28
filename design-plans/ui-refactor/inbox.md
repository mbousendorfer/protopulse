# Inbox — setup out of the way, decide where you are (UI refactor pass 1, 28/11)

## Goals and paths (1440×900, Day 30)
- « Answer what waits on me »: landing → featured conversation → Send holding reply (1 click), or row → panel →
  Send (2 clicks). Unchanged; the panel no longer offers a detour to the Desk for the same decision.
- « Change a rule / a saved reply / a label »: before, 3 entry points in 2 places (two header buttons, « Manage
  labels… » at the bottom of the Views menu); after, one **Settings ▾** menu (like Video › Settings): 2 clicks each.

## Findings
| heuristic | proof | fix |
|---|---|---|
| Nielsen 8 minimalist (sev 2) | « Saved replies » and « Rules 6 » always in the header, used rarely | one Settings menu |
| Nielsen 4 consistency (sev 2) | labels managed from the Views menu, rules and replies from the header; Video uses one Settings | same pattern as Video |
| cross-decision (sev 2) | « Review on Desk » in the draft header while Send / Edit / More are right below | link removed |

## Kept
« Review on Desk » when Claire answered (« send it from the Desk »): the send of Claire's verdict lives on the Desk
only. To fold into the panel in a later pass.

## Not done (next Inbox pass)
6 state filters (Needs you · With the team · To review · Handled by Nova · Hidden · All) + Views: check overlap
with real users' words; panel header (Assign, Mark reviewed, More, + Label) before the conversation.
