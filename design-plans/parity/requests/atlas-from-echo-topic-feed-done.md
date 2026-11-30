# Atlas ← Echo : afficher le Topic Feed dans Publishing › Ideas

**Besoin.** Le Topic Feed d'Archie (To review / Used / Ignored) existe maintenant chez Echo : des sujets nés des
recherches de Sam (« The Moss colourway », « Hose tests », « Free repairs », et « Layering the Ember Fleece » via
l'événement `ev-topic-layer`), plus les tendances seedées. Validé par l'humain le 30/11 (Go) avec l'affichage dans Ideas.

**Scénario de test.** Un SMM venu d'Archie ouvre Publishing › Ideas et retrouve « les sujets du moment » : chacun dit
d'où il vient (« Born from your “Brand” search: 4 of 5 positive »), et ceux qu'Echo a passés à Atlas sont marqués Used.

**Contrat (sur main, `src/features/listening/model.ts`).**
```ts
topicsOf(s: State): (Trend & { status: 'review' | 'used' | 'ignored' })[]
// Trend = { id, name, networks, growth, fit: 'High' | 'Medium' | 'Low', fitWhy, examples: string[], search?: string }
// search défini = né d'une recherche de Sam ; absent = tendance vue hors des recherches.
```
Actions existantes, à dispatcher tel quel :
- `{ type: 'listening/trend', id, hand: true }` → Atlas reçoit sa carte « Trend post » (ref `trend:<id>`), statut Used.
- `{ type: 'listening/trend', id, hand: false }` → Ignored ; `{ type: 'listening/reopen', kind: 'trends', id }` → retour To review.

**Forme proposée.** Une section ou un filtre « From Echo » dans Ideas, lu dans `topicsOf(s)` (jamais recopié), avec
« Use it » (= hand) et « Ignore ». Pas besoin de toucher le dossier Listening.

**En attendant.** Les sujets vivent dans Listening › Needs you › Trends (To review), Watching (Medium fit) et Done ;
« Hand to Atlas » crée déjà la carte Desk d'Atlas. Aucun bouton mort.

**Fait :** https://github.com/mbousendorfer/protopulse/pull/255
