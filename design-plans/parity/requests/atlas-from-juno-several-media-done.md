# Atlas ← Juno : ouvrir le composer avec plusieurs photos

**Besoin :** depuis Media, Sam sélectionne 3 photos et clique « Publish » : le composer s'ouvre avec les 3
(carrousel sur Instagram), comme Agorapulse (Library › Publish plusieurs images).

**Contrat proposé :** `/publishing/new?media=a,b,c` — `Page.tsx` découpe sur la virgule et passe
`initial.media` en liste ; le composer fait un `Asset` par nom, avec `altOf(s, name)` (déjà lu).

**En attendant :** Media n'affiche pas d'action Publish en lot (pas de bouton mort) ; une photo seule se publie
depuis son panneau (« Use in a new post »). Dès que c'est en place, Juno ajoute Publish au lot.

**Fait :** https://github.com/mbousendorfer/protopulse/pull/263
