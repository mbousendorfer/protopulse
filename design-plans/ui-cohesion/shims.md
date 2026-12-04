# PR 0 compatibility shims (remove in the final pass, §8)

| Shim | Where | Remove when |
|---|---|---|
| `listening/list.tsx` re-exports `Status`, `stop`, `plural` from `src/ui` | src/features/listening/list.tsx | lots D, E, F import from `src/ui` |
| `onboarding/parts.tsx` re-exports `Field` from `src/ui` | src/features/onboarding/parts.tsx | lot H imports from `src/ui` |
| `ObjectPanel` re-exports `Metrics` from `src/ui` | src/ui/ObjectPanel.tsx | all panels import `Metrics` from `src/ui` |
| `Metrics` renders `dl.metrics.obj-metrics`; base `.obj-metrics` rules kept | src/ui/index.tsx, base.css | lot D drops `.adv-score .obj-metrics` |
| `.section-title`, `.side-title`, `.stat`, `.link-btn`, `.select-btn` classes used directly | base.css | callers move to `SectionHead`, `Metric`, `Btn ghost`, `Select` (`.link-btn` stays for links inside a sentence) |
| `.onb-error` style kept (Pick, Connect, Steps) | onboarding.css | lot H moves those to `Field`/`Select` |
