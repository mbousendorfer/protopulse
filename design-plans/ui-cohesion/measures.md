# UI cohesion: mesures

Script : `node design-plans/ui-cohesion/measure.mjs` (mêmes règles avant et après).

## Règles de comptage
- **Inline non dynamique** : `style={{…}}` dont le contenu, une fois retirés chaînes, nombres et clés, ne contient plus aucun identifiant (aucune variable, aucun `${}`).
- **Hex hors tokens** : `#rgb…#rrggbbaa` dans tout `.css`/`.tsx`/`.ts` de `src/` sauf `tokens.css`, SVG inclus ; `src/data` compté à part (couleurs de marques mockées).
- **Police hors échelle** : `font-size: Npx` / `fontSize: N` avec N ∉ {12,13,14,16,19,24,32}. « Littéraux » = toute taille en px au lieu de `var(--t-*)`.
- **Rayon littéral** : `border-radius` / `borderRadius` qui n’st ni `var(--r-*)`, ni `50%`, ni `999px`, ni `0`, ni `inherit`.
- **Bouton restylé hors Btn** : règle CSS hors `src/ui` et `base.css` dont le sélecteur nomme `.btn` ou `button`.
- **`<button>` à la main** : balise `<button` écrite dans un fichier hors `src/ui`.

## Avant (origin/main 4117bd2, 2026-12-04)

| Mesure | Total |
|---|---|
| style={{ }} inline (total) | 71 |
| … dont non dynamiques | 6 |
| hex hors tokens.css | 191 |
| font-size px hors échelle | 19 |
| font-size px littéraux (toutes valeurs) | 43 |
| border-radius littéraux hors --r-* | 64 |
| règles CSS de feature qui restylent un bouton | 33 |
| <button> écrits à la main hors src/ui | 144 |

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
| publishing | 3 | 1 | 0 | 8 | 32 | 12 | 9 | 39 |
| strategy | 4 | 0 | 0 | 0 | 0 | 6 | 0 | 6 |
| styles | 0 | 0 | 0 | 4 | 4 | 9 | 0 | 0 |
| ui | 30 | 3 | 146 | 0 | 0 | 2 | 0 | 0 |
| video | 20 | 1 | 14 | 7 | 7 | 14 | 0 | 13 |
