# Atlas ← Juno : la médiathèque a déménagé (pour info, rien à faire)

**Ce qui a bougé (PR « Juno: move the media library to features/library »), sans changement de comportement :**
- `Media` / `MEDIA` → `src/data/library.ts`. `src/data/publishing.ts` les ré-exporte : tes imports restent valides.
- `publishing/media.ts` (tags, recherche, licences) et `libraryOf`, `pickVisual`, `usable`, `readImage`
  de `publishing/visuals.ts` → `src/features/library/model.ts`, mêmes signatures.
  `visualCardOf` et `waitingForVisual` restent chez toi dans `publishing/visuals.ts`.
- L'écran Media → `src/features/library/Library.tsx` (+ `library.css`, classes `.media-*` sorties de
  `publishing.css`). `Publishing › Media` le rend par une ligne d'import dans `Page.tsx`.
- Imports mis à jour chez toi : `slice.ts`, `Page.tsx`, `Composer.tsx`, `media.test.ts`, `visuals.test.ts`, `contracts.test.ts`.

**Ce qui n'a pas bougé :** l'état `s.publishing.uploads` / `mediaTags` et les actions `publishing/upload`,
`publishing/mediaTags`, `publishing/swapMedia` restent dans ton slice (elles touchent aussi les posts et la
carte Licence). Si Juno doit les reprendre, ce sera une demande séparée.

**Pour la suite :** importe la médiathèque depuis `../library/model`, plus depuis `./visuals` ou `./media`.

**Fait :** https://github.com/mbousendorfer/protopulse/pull/236
