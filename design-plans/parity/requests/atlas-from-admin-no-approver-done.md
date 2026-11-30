# Atlas ← Admin : pas de « Ask Claire » sans valideur actif

**Besoin.** Au Jour 1, Claire n'existe que si Sam l'a invitée à l'inscription, et seulement une fois qu'elle a
rejoint (4 min après le démarrage). Avant, « Ask Claire » ne doit pas s'afficher (Desk et top bar le font déjà).

**Contrat (sur `main`).** `approverOf(s).status` dans `src/features/settings/team.ts` : `'active' | 'pending' | 'none'`.
`core/askClaire` ne fait plus rien si le statut n'est pas `active`.

**Chez toi.** `publishing/Bulk.tsx:125` (lot « Ask Claire ») et `publishing/bulk` op `claire` : masquer l'action tant
que `approverOf(s).status !== 'active'`.

**Scénario de test.** ⇧D › Day 1 Desk (sans valideur) : la sélection de posts ne propose pas Ask Claire.

**En attendant.** Rien ne casse : l'action reste visible chez toi.

**Fait :** https://github.com/mbousendorfer/protopulse/pull/236
