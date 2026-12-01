# Lot H · onboarding, settings, command, moderator

| Rule (brandbook) | Proof | Fix |
|---|---|---|
| §5 wordmark: live text, never redrawn | `onboarding/Page.tsx:44-47` hand-drawn pulse glyph + "Protopulse" | Same `.wordmark` markup as the rail (agora · pulse · v2 pill) |
| §2 voice: no emoji in headlines | `onboarding/Account.tsx:64` "Welcome aboard 👋" | "Welcome aboard" |
| §5 / one name: the wordmark says Agorapulse | `Account.tsx:83`, `Connect.tsx:70,106,123` say "Protopulse" | "Agorapulse" in user-facing copy |
| §7 no sparkles for AI | `onboarding/Steps.tsx:85` Sparkles on "Start my team" | Icon removed, label alone |
| §7 no robots | `command/CommandBar.tsx:75` `Bot` in the command input | lucide `Search` |
| §4 mono only for timestamps | `command/command.css` `.route-btn { font: 500 … var(--mono) }` (agent name in mono) | Product font, weight 500 (Geist kept, per Matt) |
| §6.3 mark always with its name | `onboarding/Results.tsx` "What takes longer" rows: mark only | `· Agent` after the item, as on the Team step |
| §9 stagger 30ms in UI | `onboarding.css` sign-up list 60ms steps | 30ms steps |

## Set aside

- `day1.ts` Nova's mock draft ends with 👀: customer-facing reply data, not a headline.
- Spinners (`.spin`) in onboarding phases: ADS loading pattern, state is written in text beside it; not a mark.
- ⌘K blinking caret: a text cursor at 1 Hz, not a mark, under the 3/s flash limit.
- Moderator rows show marks without names: tester-only sheet hidden from the product (⇧D), label already says the event.
- Headline tracking (-0.025em at 32px, -0.02em on metrics) matches §4.1 display/section tracking.
- `.onb-shop` Shopify green `#5E8E3E`: no `--n-shopify` token → request `requests/H-shopify-token.md`.
