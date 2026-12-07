# PR 0 compatibility shims

All removed in the final pass (§8, « UI cohesion: primitives round 2 + shim removal »):

- `listening/list.tsx` re-exports and the `Field` re-export in `onboarding/parts.tsx`: already gone with lots E and H.
- `ObjectPanel` re-export of `Metrics`: removed; panels import `Metrics` from `src/ui`.
- `Metrics` renders `dl.metrics` only; the `.obj-metrics` rules are gone.
- `.section-title`, `.side-title`, `.stat`, `.select-btn` written directly: gone. Callers use `SectionHead`, `Metric`,
  `Select` / `SelectBtn` (the select-looking trigger of a `Pop` or a grouped `Menu`). `.link-btn` stays for a link
  inside a sentence. Standalone `.link-btn` left (follow-up): Drafts category toggle, Shell breadcrumb, Kits back link,
  Insights « Targets in Strategy », Video « See clips » / « New cut », the Escalation link in the bell.
- `.onb-error`: already gone with lot H.
