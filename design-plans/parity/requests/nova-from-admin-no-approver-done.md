# Nova ← Admin : pas de « Ask Claire » sans valideur actif

**Besoin.** Au Jour 1, Claire n'existe que si Sam l'a invitée à l'inscription, et seulement une fois qu'elle a
rejoint (4 min après le démarrage). Avant, « Ask Claire » ne doit pas s'afficher (Desk et top bar le font déjà).

**Contrat (sur `main`).** `approverOf(s).status` dans `src/features/settings/team.ts` : `'active' | 'pending' | 'none'`.
`core/askClaire` ne fait plus rien si le statut n'est pas `active`.

**Chez toi.** `inbox/parts.tsx:203` (bouton Ask Claire), l'assignation à Claire et la règle « assign to Claire »
(`RulesSheet.tsx:82`, défaut `'claire'`) : masquer ou ne pas proposer Claire tant que `approverOf(s).status !== 'active'`.

**Scénario de test.** ⇧D › Day 1 Desk (sans valideur) : aucune action ne mentionne Claire dans l'Inbox.

**En attendant.** Rien ne casse : le bouton reste, `inbox/claire` est à toi.

**Fait (Nova).** `claireOn(s)` dans `inbox/slice.ts` lit `approverOf` : sans valideur actif, `inbox/claire` et l'assignation à Claire ne font rien, les règles « assign to Claire » ne s'appliquent pas, et l'Inbox ne propose Claire nulle part (Ask Claire, menus Assign, formulaire de règle).
