# UI cohesion: mesures

Script : `node design-plans/ui-cohesion/measure.mjs` (mêmes règles avant et après).

## Règles de comptage
- **Inline non dynamique** : `style={{…}}` dont le contenu, une fois retirés chaînes, nombres et clés, ne contient plus aucun identifiant (aucune variable, aucun `${}`).
- **Hex hors tokens** : `#rgb…#rrggbbaa` dans tout `.css`/`.tsx`/`.ts` de `src/` sauf `tokens.css`, SVG inclus ; `src/data` compté à part (couleurs de marques mockées).
- **Police hors échelle** : `font-size: Npx` / `fontSize: N` avec N ∉ {12,13,14,16,19,24,32}. « Littéraux » = toute taille en px au lieu de `var(--t-*)`.
- **Rayon littéral** : `border-radius` / `borderRadius` qui n’st ni `var(--r-*)`, ni `50%`, ni `999px`, ni `0`, ni `inherit`.
- **Bouton restylé hors Btn** : règle CSS hors `src/ui` et `base.css` dont le sélecteur nomme `.btn` ou `button`.
- **Exceptions écrites** (comptées à part) : aperçus réseau (`.pv`, `.ig-`, `.tt-`, `.yt-`, `.li-`, `.fb-`, `.x-`, `.g-`, `publishing/previews`, `Previews.tsx`), texte posé sur une image vidéo (`.frame-`, `.cover-text`, `.cap-`), photos générées et glyphes réseau (`ui/Photo.tsx`, `ui/SocialAvatar.tsx`), wordmark (logo).
- **Look-alikes locaux** : classes locales que les audits ont nommées comme doublons d'une primitive (`local-duplicates.json`) ; compté = encore stylée dans un `.css` de `src`.
- **`<button>` à la main** : balise `<button` écrite dans un fichier hors `src/ui`.

## Avant (origin/main 4117bd2, 2026-12-04)

| Mesure | Total |
|---|---|
| style={{ }} inline (total) | 71 |
| … dont non dynamiques | 6 |
| hex hors tokens.css | 41 |
| font-size px hors échelle | 9 |
| font-size px littéraux (toutes valeurs) | 9 |
| border-radius littéraux hors --r-* | 53 |
| règles CSS de feature qui restylent un bouton | 33 |
| <button> écrits à la main hors src/ui | 144 |

Exceptions écrites, comptées à part : hex 150 · polices 34 · rayons 23

| Zone | inlineStyle | inlineStatic | hex | fontOff | fontLiteral | radiusLiteral | btnRestyle | rawButton |
|---|---|---|---|---|---|---|---|---|
| activity | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| advocacy | 2 | 0 | 0 | 0 | 0 | 1 | 3 | 3 |
| agents | 1 | 0 | 0 | 0 | 0 | 4 | 4 | 5 |
| app | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 7 |
| chats | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| command | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| data | 0 | 0 | 22 | 0 | 0 | 0 | 0 | 0 |
| desk | 2 | 0 | 0 | 0 | 0 | 3 | 3 | 11 |
| inbox | 0 | 0 | 3 | 0 | 0 | 2 | 3 | 24 |
| insights | 2 | 0 | 0 | 0 | 0 | 6 | 2 | 4 |
| library | 0 | 0 | 2 | 0 | 0 | 1 | 0 | 4 |
| listening | 4 | 1 | 0 | 0 | 0 | 1 | 4 | 6 |
| moderator | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| onboarding | 1 | 0 | 4 | 0 | 0 | 3 | 5 | 17 |
| publishing | 3 | 1 | 0 | 1 | 1 | 3 | 9 | 39 |
| strategy | 4 | 0 | 0 | 0 | 0 | 6 | 0 | 6 |
| styles | 0 | 0 | 0 | 3 | 3 | 9 | 0 | 0 |
| ui | 30 | 3 | 1 | 0 | 0 | 2 | 0 | 0 |
| video | 20 | 1 | 9 | 5 | 5 | 12 | 0 | 13 |

Look-alikes locaux nommés par l'audit encore stylés : 56 / 57

### Variantes par famille (audit des 8 lots, `audit/*.md` › patterns)

Une ligne = une façon distincte de rendre la famille dans un module. « Locales » = sans primitive `src/ui` derrière.
Total : 666 lignes, 300 locales ; 166 composants ou classes locaux qui doublonnent une primitive (`local_duplicates`).

| Famille | Variantes | dont locales |
|---|---|---|
| buttons | 53 | 16 |
| pills/status | 46 | 19 |
| object row | 40 | 35 |
| KPI/named metric | 33 | 27 |
| section/section title | 32 | 17 |
| decision choice | 32 | 13 |
| object card | 31 | 27 |
| form/field | 31 | 18 |
| popover/menu/dropdown | 28 | 5 |
| page header | 26 | 16 |
| list/processing queue | 26 | 16 |
| empty state | 26 | 12 |
| avatar/agent mark | 26 | 6 |
| undo/inline confirm | 24 | 7 |
| filters+counts | 23 | 8 |
| Why?/More info | 22 | 9 |
| · separators and metadata | 21 | 15 |
| tabs/segmented | 19 | 1 |
| object sheet/panel | 15 | 3 |
| charts | 15 | 6 |
| modal | 14 | 1 |
| error | 14 | 8 |
| loading | 12 | 4 |
| bulk action bar | 7 | 2 |
| toasts | 6 | 0 |
| media | 1 | 0 |
