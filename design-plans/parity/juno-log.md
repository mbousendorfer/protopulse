# Juno — journal de décisions (parité)

`date · capacité · choisi · écarté · pourquoi`

- 2026-11-30 · Transfert médiathèque · données, règles, écran et CSS déplacés vers `features/library` + `data/library.ts` ; `data/publishing.ts` ré-exporte `MEDIA`/`Media` · déplacer aussi l'état `uploads`/`mediaTags` et les actions `publishing/*` · ces actions planifient des posts et ferment la carte Licence d'Atlas, et changer la forme de l'état persisté pendant qu'Atlas édite `slice.ts` crée conflit et migration ; ça bougera avec la première feature Library qui en a besoin.
- 2026-11-30 · Transfert médiathèque · PR de transfert d'abord, backlog `juno-backlog.md` dans la PR suivante · backlog dans la même PR · Atlas travaille sur les fichiers voisins, le transfert devait merger vite.
- 2026-11-30 · Bug 3 (titre YouTube) · `clipPosts` met `options.title` sur le post YouTube ; la couverture n'est pas copiée dans `options` · copier la couverture en chaîne dans `options` · le post pointe déjà sur `clip:<id>`, Atlas lit `clip.cover` par là ; une copie divergerait au premier changement de couverture.
- 2026-11-30 · Pitch L1 Asset notes + alt text · **Go** (humain) · — · —
- 2026-11-30 · Pitch L2 Folders + Move · **Go** (humain) · — · —
- 2026-11-30 · Pitch L3 Video upload, conversion, erreurs, source · **Go** (humain) · — · —
- 2026-11-30 · Pitch L4 Emplacement · **Stay in Publishing** (humain) · Video › Library, les deux · comme Agorapulse ; les actions de Juno y portent sa marque.
