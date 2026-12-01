# G · profile mark motion signature

What: the agent profile header (`Mark size="xl"` in `src/features/agents/Agents.tsx`) should play the agent's motion signature once on first visit.
Why: brandbook product.html, sizes table: "Agent profile header 64–96px tile, wash tile, motion signature once on first visit" (BRAND.md §6.5).
Proof: `src/ui/index.tsx` `Mark` and `src/ui/Avatar.tsx` `AgentAvatar` have no signature prop; `--beat`/`--spring` tokens exist but no keyframes per mark.
Ask: a `signature` prop on `Mark` (once, respects prefers-reduced-motion); lot G then passes it on the profile.
