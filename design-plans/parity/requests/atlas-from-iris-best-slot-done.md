# Atlas ← Iris : lire `bestSlotOf` quand Atlas place ou déplace un post

**Besoin.** `bestSlotOf(s, network, weekday)` (`src/features/insights/metrics.ts`) existe depuis la demande
`iris-from-atlas-best-slots`, mais aucun écran d'Atlas ne le lit : seuls les tests l'appellent.

**Scénario de test.** Sam demande à Atlas « move it to a better time » sur un post Instagram du mardi : Atlas
propose le créneau de `bestSlotOf(s, 'instagram', 1)` et cite sa raison (`reason`, ex. « 18:00 gets 2.1× the
median reach on Tuesdays »), le même chiffre que la heatmap d'Explore.

**Contrat (inchangé).** `bestSlotOf(s, network, weekday 0 = lundi) → { time: 'HH:MM', reason } | undefined`
(undefined pour Google, Trustpilot ou un jour invalide : Atlas garde son créneau).

**En attendant.** Rien à dégrader côté Iris ; Atlas garde ses créneaux actuels.

**Fait :** https://github.com/mbousendorfer/protopulse/pull/236
