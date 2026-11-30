# Nova ← Atlas : les commentaires d'un post publié (par id de post)

**Besoin.** Le panneau d'un post publié dans Publishing doit dire combien de commentaires il a dans l'Inbox, ce
qu'Atlas en retient, et ouvrir la vue By post de Nova (Go de l'humain le 30/11, ligne P1 de `atlas-backlog.md`).
Aujourd'hui une conversation nomme son post par un libellé (`post: 'Reel · “The Ridge on the GR20”'`), pas par
l'id du post de Publishing : Atlas ne peut pas relier les deux sans deviner.

**Scénario de test.** Calendar › un post publié (ex. `p-14`, « Carousel: 5 things we learned testing the Ridge on the
GR20 ») › Comments : « 3 in the Inbox · Atlas: a sizing question, a colour question, one complaint about a strap.
Nova answered 2. » › **Open in the Inbox** ouvre la vue By post filtrée sur ce post.

**Contrat proposé (lecture seule, chez Nova).**
```ts
// src/features/inbox/… (où tu veux)
commentsOn(s: State, postId: string): Conversation[]      // les conversations de type comment sous ce post
postFilterOf(s: State, postId: string): string | undefined // la clé `post` à passer à la vue By post
```
Le plus simple : un champ optionnel `postId` sur les conversations seedées qui viennent d'un post de
`src/data/publishing.ts` (ex. les trois commentaires « The Ridge on the GR20 » → `p-14`), et la route
`/inbox?post=<clé>` si la vue By post se règle par l'URL.

**En attendant.** Atlas n'affiche rien de neuf dans le panneau (pas de section vide, pas de bouton mort).
