# Admin ← Sage : « Finish your Playbook » du Jour 1

**Besoin.** La tâche « Finish your Playbook » (`onboarding/day1.ts:286-290`) liste des manques (`weakFields` :
voix tirée du site seul, pas de lien pour les lecteurs, pas de concurrents) puis envoie vers Shared rules, où ces
champs n'existent pas, et passe « done » à la simple visite de `/agents/rules`.

**Contrat (livré : PR Sage « Playbook › Brand »).**
`playbookGaps(s: State): { label: string; to: string }[]` exporté par `src/features/playbook/slice.ts` : les manques
encore ouverts (« no business summary », « no primary audience », « no objective », « no link for readers yet »,
« no competitors for Echo »), chacun avec le lien vers son champ (`/agents/rules?section=brand`, ou
`/listening/competitors`). Liste vide = Playbook fini. Le Jour 1, `brandOf(s)` lit le brief de l'onboarding tant
que Sam ne l'a pas modifié.

**Chez toi.** `done: playbookGaps(s).length === 0` au lieu de la visite ; `detail` et `action.to` lus dans le
premier manque.

**Scénario de test.** Jour 1 sans lien pour les lecteurs : la tâche ouvre le champ CTA URLs ; Sam en colle un, la
tâche se coche.

**En attendant.** Rien ne change : la tâche ouvre Shared rules comme aujourd'hui.
