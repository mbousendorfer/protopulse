# Lot G · agents, activity, playbook

Review on `protopulse-trust` at 1440×900 and 375×812, light and dark (Agents › Team, Shared rules, Escalation, Activity, Nova profile).

| Rule (brandbook) | Proof | Fix |
|---|---|---|
| Product · Autonomy control: blue, never the agent colour | `agents.css` `.alist .seg input:checked + span` used `--tone-wash`/`--tone-ink` (Nova pink on Act/Draft) | Scoped to `.aset`, `--signal-wash` + `--action-ink` + `--signal-edge`; preset Seg (Cautious…Custom) gets it too |
| Same | `.alevels li.cur` (level detail) in agent colour | Blue wash/ink |
| Product · Locked = "Always you" + padlock, no control | Lock only in the group heading, control slot empty | Padlock + "Always you" in each locked row's control slot (`.alock`) |
| §3.4 · agent colour says who only | Action icon tiles (`.arow-icon`, How it works heads) in the agent wash | Neutral `--sunk` / `--ink-2` tiles |
| Product Don't · background band | `.req-proof` filled with the agent wash; `.req-feature` border tinted | Plain list, ADS green check, default card border |
| §3.4 · agent colour says who only | Team cards and How it works grid carried `--tone` vars | Removed |
| §7 · no Sparkles for "AI" | `autonomy.tsx` fallback icon `Sparkles` | `ClipboardList` (object icon) |
| Product sizes · decision card head 32, agent list 32 | `Mark size="lg"` (44) on featured request and Team cards | `md` (28) |
| Product sizes · row in activity log 24 | Activity rows `Mark size="md"` (28) | Default (22), grid column 22px |
| Product sizes · profile header 64–96 tile | 240×160 wash scene (`AgentScene`), hidden under 820px | `Mark size="xl"` (96), 64 on phone, always shown |
| Product sizes · inline in a sentence 16 mono ink | Shared rules (Facts found, Brand, Competitors) used 22px tiles inline | `AgentAvatar size={16} mono` |
| Product · Why = text, never chips | Activity detail "Playbook rule:" in `.chip`; "Proposed by" in a Pill | Plain text |
| Layout | Preset Seg overflowed the card at 375 | Full width under 560px |

Kept: agent base on the Track record chart (series it signs), agent ink on names in Activity, ADS green/amber state dots on the Mark.

Not done: profile mark motion signature on first visit (no signature primitive in `src/ui` yet; belongs to the sweep).
