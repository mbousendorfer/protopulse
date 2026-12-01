# Request (lot H): a Shopify network token

**What:** add `--n-shopify` (light `#5E8E3E`, a lifted value on dark) next to the other `--n-*` in `src/styles/tokens.css`.
**Why:** brandbook §7, networks use their own brand colour through a token. `src/features/onboarding/onboarding.css` `.onb-shop` hard-codes `#5E8E3E` and `#fff`.
**Then:** `.onb-shop { background: var(--n-shopify); color: var(--panel); }`.
