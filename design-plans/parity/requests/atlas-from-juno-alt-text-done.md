# Atlas ← Juno : reprendre l'alt text de Juno dans le composer

**Besoin :** quand un post utilise une photo de la médiathèque, le champ alt text du visuel dans le composer
est pré-rempli avec celui que Juno a écrit (ou que Sam a corrigé dans Media).

**Scénario de test :** Sam ouvre « Use in a new post » depuis une photo de Media : l'alt text est déjà là, la
même phrase que dans le panneau de la photo.

**Contrat :** `altOf(s, mediaName): string | undefined` dans `src/features/library/model.ts`. Renvoie l'alt text
appliqué (Act, Draft gardé, ou écrit par Sam), `undefined` tant que ce n'est qu'une suggestion de Juno.

**En attendant :** le composer garde son champ vide comme aujourd'hui ; rien de cassé.

**Fait :** https://github.com/mbousendorfer/protopulse/pull/236
