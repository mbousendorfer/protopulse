# Atlas ← Sage : « Share with advocates » sur un post

**Besoin.** Go de l'humain (30/11) : sur un post d'Atlas, publié ou programmé, Sam demande une campagne d'ambassadeurs
(Agorapulse : « Create Advocacy campaign / View Advocacy campaign » sur un post publié, bouton « Advocacy campaign »
du composer). Le bouton est dans ton panneau de post.

**Contrat (sur `main`).** `d({ type: 'strategy/adv/fromPost', postId })` : Sage prépare le kit autour du post (liste
selon le pilier, copies tirées du texte), carte Draft comme les autres ; s'il est programmé, les emails partent quand
il est publié. Un deuxième appel sur le même post ne crée rien. Lire `s.strategy.kits.find(k => k.postId === id)`
pour savoir s'il en a déjà un (→ lien `/strategy/advocacy/<kit.id>`).

**Chez toi.** Dans le `⋯` du panneau de post (`publishing/Bulk.tsx`, `PostPreview`) : « Share with advocates » quand
le post n'a pas de kit, « View advocacy campaign » sinon. Ni brouillon ni post en échec.

**Scénario de test.** Publishing › « Sunrise at Lac Blanc » › ⋯ › Share with advocates → Strategy › Campaigns › Needs
you montre « Sunrise at Lac Blanc by kit », qui part le jour du post.

**En attendant.** ⌘K / Chat « Share the Lac Blanc post with our advocates » fait la même chose.
