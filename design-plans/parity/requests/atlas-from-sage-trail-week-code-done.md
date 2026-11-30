# Atlas ← Sage : Trail Week n'a pas de code promo

**Besoin.** Le fait du Playbook `f-trailweek` disait « 1 to 7 December, 10% off bags, code TRAIL10 ». C'était faux :
la campagne Trail Week (`data/strategy.ts`) court du 24 novembre au 7 décembre, vise des inscriptions au challenge,
sans remise. Sage a corrigé le fait (« No discount and no promo code ») et `checkMessage` ne met plus TRAIL10 en
liste blanche : tout code dans un post est désormais signalé « Never invent a promo code ».

**Chez toi.** `src/features/publishing/ideasModel.ts:291-293` (instruction « add the discount code ») ajoute encore
« 10% off bags with TRAIL10, 1 to 7 December » ; le test `ideasModel.test.ts:112` l'attend.

**Contrat proposé.** L'instruction refuse toujours : « Trail Week has no promo code: it’s a free challenge, sign-ups
are the goal. » (ou lit le fait `f-trailweek` dans `s.playbook.rules`). Rien à exposer côté Sage.

**Scénario de test.** Un testeur demande à Atlas d'ajouter le code promo à une idée Trail Week : Atlas refuse avec la
raison, et Try a message signale tout code collé.

**En attendant.** Le bouton marche toujours, mais écrit un code que le Playbook signale. Pas de bouton mort.

**Fait :** https://github.com/mbousendorfer/protopulse/pull/236
