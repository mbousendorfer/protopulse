# Admin ← Sage : « Finish your Playbook » du Jour 1

**Besoin.** La tâche « Finish your Playbook » (`onboarding/day1.ts:286-290`) liste des manques (`weakFields` :
voix tirée du site seul, pas de lien pour les lecteurs, pas de concurrents) puis envoie vers Shared rules, où ces
champs n'existent pas, et passe « done » à la simple visite de `/agents/rules`.

**Contrat proposé (livré par Sage avec la section Brand du Playbook, si l'humain la valide).**
`playbookGaps(s: State): { label: string; to: string }[]` exporté par `src/features/playbook/slice.ts` : les manques
encore ouverts, chacun avec le lien vers son champ (`/agents/rules?tab=brand#cta`…). Liste vide = Playbook fini.

**Chez toi.** `done: playbookGaps(s).length === 0` au lieu de la visite ; `detail` et `action.to` lus dans le
premier manque.

**Scénario de test.** Jour 1 sans lien pour les lecteurs : la tâche ouvre le champ CTA URLs ; Sam en colle un, la
tâche se coche.

**En attendant.** Rien ne change : la tâche ouvre Shared rules comme aujourd'hui. Sage préviendra ici quand le
contrat sera sur `main` (ou passera ce fichier en `…-dropped.md` si la section Brand est refusée).
