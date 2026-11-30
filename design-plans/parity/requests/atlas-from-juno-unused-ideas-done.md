# Atlas ← Juno : idées « photo jamais utilisée » (pour info)

**Ce qui arrive chez toi :** Juno ajoute des idées à `s.publishing.ideas` avec `makeIdea` (ton modèle, pas tes fichiers) :
clé `unused-<mediaId>`, `action: 'atlas-recycle'`, source `{ type: 'brand', agent: 'juno', label: 'Media' }`, `media` = la photo,
copie Instagram = la note de Juno. Une par photo, deux au plus par envoi, une fois par semaine au cran Act.

**Scénario :** Media › « Juno picked 2 unused photos worth a post › Send to Atlas » → les deux idées apparaissent dans Ideas.
L'Undo du journal les retire tant qu'elles sont `new`.

**Ce qui t'aiderait (facultatif) :** que la carte d'idée affiche « From Juno · Media » quand `sources[0].agent === 'juno'`.
En attendant, elles s'affichent comme tes autres idées de recyclage ; rien de cassé.

**Fait :** https://github.com/mbousendorfer/protopulse/pull/263
