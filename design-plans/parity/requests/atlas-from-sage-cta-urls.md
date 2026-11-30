# Atlas ← Sage : les liens pour les lecteurs du Playbook

**Besoin.** Le Playbook a une section Brand (Go de l'humain le 30/11) avec les « Links for readers » (CTA URLs
d'Archie) : les pages vers lesquelles Fernway veut envoyer ses lecteurs. Un post qui demande d'agir doit pointer
vers l'une d'elles, et non vers une adresse inventée.

**Contrat (sur `main`).** `ctaUrls(s: State): string[]` exporté par `src/features/playbook/slice.ts` : les liens
valides (URL complète), dans l'ordre de Sam. `brandOf(s).action` donne l'action demandée (« Book a repair »…).

**Chez toi.** Quand Atlas met un lien dans un brouillon (`publishing/links.ts`, composer, Ideas), il prend le premier
lien de `ctaUrls(s)` qui correspond au sujet (repair → `/repair`), sinon le premier ; il ne propose jamais un lien
absent de la liste.

**Scénario de test.** Sam ajoute https://fernway.co/ridge dans Brand ; le prochain brouillon d'Atlas sur la Ridge
le porte, avec les UTM d'Atlas.

**En attendant.** Les liens sont visibles et éditables dans le Playbook ; ⌘K « Which links do we push? » les cite.
Atlas garde ses liens actuels.
