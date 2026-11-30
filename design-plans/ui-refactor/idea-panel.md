# Idea panel — keep the post in view (UI refactor pass 1, 30/11)

## Goal
« Decide on Atlas's idea: schedule it, change it, or pass ». 1440×900, `#/publishing/ideas/idea-storm-snow`.

## Measured
Before: the docked « Ask Atlas for changes » zone was 3 lines at rest (title, input + Send, 7 chips: Shorter, More
playful, Customer angle, Repair angle, As a carousel, For LinkedIn, 3 variants). The network preview of the post —
the thing being decided — showed ~110 px. After: one line (Atlas mark, input, « Quick changes ▾ », Send); the preview
shows ~165 px (+50 %). Picking « Shorter » from the menu still rewrites and shows Atlas's reply above the line.

## Findings
| heuristic | proof | fix |
|---|---|---|
| Nielsen 8 minimalist + 1 visibility (sev 3) | 7 rewrite chips at rest hid the post under them | chips → one menu |
| Nielsen 6 (sev 1) | the title « Ask Atlas for changes » repeated the placeholder | title kept for screen readers, placeholder says it |

## Not done
Landing: tab « Ideas 30 » contains a second « Ideas 8 · Drafts 3 » toggle; drafts are posts, not ideas. Next pass.
