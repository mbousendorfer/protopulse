# Prompt : refaire les dropdowns (`Menu`) au niveau du DS

**Objectif.** Les menus de Protopulse (96 usages de `Menu`, ex. « More ▾ » : Take over / Ask Claire / Hide) sont pauvres : fond gris sale, lignes arrondies serrées, hint collé au libellé (« Take over  Nova stays out »), hover gris qui ne dit pas « interactif », rien pour le choix courant ni pour une action destructrice. Les ramener au dropdown d'action ADS, sans nouveau composant : un seul fix dans la primitive partagée, tous les menus suivent.

**Références (à lire avant tout).**
- Primitive : `src/ui/index.tsx` (`Menu`, `MenuItem`). CSS : `src/styles/base.css` (`.menu`, `.menu-item`, `.menu-sep`, `.menu-label`).
- DS : `agorapulse/design` › `design-specs/components/display/action-dropdown.md` (via `gh`) + `references/components/action-dropdown.md` du skill design-guidelines. Valeurs : fond blanc, rayon 4, padding `8px 0`, lignes pleine largeur `8px 16px`, hover `electric-blue-10`, rouge `red-150` / hover `red-10`, description 12px grey-80, largeur 180–340, 4px sous le déclencheur.
- Règles maison : `~/.claude/CLAUDE.md` (bordures et séparateurs `--line` grey-20 même si le DS dit grey-10, bleu = interactif, pas de majuscules, pas d'élévation imbriquée, pas de flyout / sous-menu). Tokens : `src/styles/tokens.css`, aucune valeur inventée.

**Changements.**
1. **Surface.** `--panel` (blanc) au lieu de `--lift`, rayon `--r-sm`, padding vertical `--s2`, `min-width` 180 / `max-width` 340, `sideOffset` 4, `collisionPadding` 8. Ombre : `--float` inchangée.
2. **Lignes.** Pleine largeur, 36px mini, 16px de padding latéral, hover / clavier `--signal-wash`, icône `--ink-2` qui passe à `--action-ink` au survol. Plus de pastille arrondie dans la ligne.
3. **Choix courant (`checked`).** Libellé bleu `--action-ink` en 600 + coche à droite (`aria-label="Current"`), au lieu d'un `hint` contenant une icône (Listening).
4. **Destructif (`danger`).** Texte et icône `--alert-strong`, hover `--alert-tint` : Delete, Delete category, Report as spam, Ban, Delete…. Le libellé porte déjà le sens (pas seulement la couleur).
5. **Ligne à deux lignes (`desc`).** Libellé puis description 12px `--ink-2` sous lui, quand l'action a besoin d'une ligne de contexte (Take over / Nova stays out, Reply in private, Report as spam, Publish now désactivé avec sa raison). `hint` reste pour une valeur courte à droite (compteur, date, département).
6. **Séparateurs et intitulés.** Séparateur `--line` pleine largeur avec 8px de marge ; intitulé de section 12px en 600, jamais en majuscules.
7. **Mouvement.** L'entrée existe (`float-in`, depuis l'origine du déclencheur) ; ajouter la sortie (`float-out`, `--fast`). Chevron du déclencheur : rotation de 180° quand le menu est ouvert (`[aria-haspopup][data-state='open']`). Tout reste sous `prefers-reduced-motion`.

**Hors périmètre.** Pas de sous-menu / flyout (ADS n'en a pas), pas de nouveau composant React, pas de changement de libellés ni d'ordre, pas de refonte de `Pop` (popovers, « Why? »), `select-btn` inchangé.

**Livraison.** Branche `claude/dropdown-ui-improvement-a26a92`, un commit, une PR. Mettre à jour `design-plans/consistency-matrix.md` §9.

**Vérification.** Typecheck, tests, build verts. `preview_start` (`.claude/launch.json`), ouvrir Inbox › More ▾, un menu avec sections (Listening), un menu avec Delete (Publishing › Drafts) ; capture desktop, 375 px et dark mode ; clavier (flèches, Esc, focus rendu au déclencheur).
