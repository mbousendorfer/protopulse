# Brandbook rebrand: sub-agent prompt (8 lots)

Reprend chaque module de Protopulse avec le brandbook Agorapulse v2 (`mbousendorfer/deskmates`). La fondation est
déjà sur main (PR « Brand: foundation ») : couleurs d'agents exactes + jeu sombre, marques géométriques
(`AgentAvatar` / `Mark`), schemes à la place des illustrations, wordmark dans le rail, tokens `--beat`, `--spring`,
`--mark`, `PROMPT.md` §10 réécrit. Chaque lot touche des fichiers disjoints, ouvre sa PR et la merge.
À coller dans une nouvelle session Claude Code, en remplaçant `<LOT>` par une lettre du tableau. Routes en
HashRouter : `/protopulse/#/<route>`.

| Lot | Modules (`src/features/…`) | CSS possédé | Preview (`.claude/launch.json`) |
|---|---|---|---|
| A desk | desk, chats | desk, today, focus, chats | `protopulse-phase0` |
| B inbox | inbox | inbox | `protopulse-nova` |
| C publishing | publishing, library | publishing, library | `protopulse-atlas` |
| D insights | insights, strategy, advocacy | insights, alerts, strategy, advocacy | `protopulse-iris` |
| E listening | listening | listening, list | `protopulse-echo` |
| F video | video | video | `protopulse-juno` |
| G agents | agents, activity, playbook | agents, rules, activity | `protopulse-trust` |
| H onboarding | onboarding, settings (sauf `bell.css`), command, moderator | onboarding, settings, command, moderator | `protopulse-admin` |

```
Tu travailles dans le repo Protopulse (Vite + React + TS, tokens CSS dans src/styles/tokens.css) sur le lot <LOT>
de design-plans/brandbook-rebrand-prompt.md (tableau en tête du fichier : modules, CSS possédé, config preview).

Lis d'abord :
- Le brandbook, via gh (repo public) :
  gh api repos/mbousendorfer/deskmates/contents/brand/BRAND.md --jq .content | base64 -d
  → §1 (l'idée), §3 (couleur, surtout 3.2 action, 3.4 agents, 3.6 dataviz), §4 (typo), §6 (marques), §7 (icônes),
    §9 (mouvement), §10.1 (layout), §12 (accessibilité).
  gh api repos/mbousendorfer/deskmates/contents/brandbook/product.html --jq .content | base64 -d
  → la règle produit : ADS possède l'interface, la marque ajoute qui a fait quoi.
- PROMPT.md §3 et §10 (déjà réécrit pour le brandbook), design-plans/consistency-matrix.md, ~/.claude/CLAUDE.md.
- src/ui/index.tsx (Mark, TopicIcon, Pill, Btn…), src/ui/Avatar.tsx (AgentAvatar, prop mono), src/styles/base.css.
Charge les skills agorapulse-product (pour tes modules) et design-guidelines avant d'écrire.

But : tes modules appliquent le brandbook côté produit. Périmètre = visuel + marques. La copy ne change pas, sauf
violation flagrante du brandbook (emoji dans un titre, tiret cadratin, « AI-powered », majuscules).

1. Review (sur la surface rendue)
   - preview_start avec ta config du tableau. Visite chaque onglet de tes modules, en remplissant d'abord ce qui peut
     être vide (ex. Publishing › Queues « Ask Atlas to fill »), à 1440×900 et 375×812, clair et sombre.
     Captures « avant ».
   - Cherche, avec preuve (capture ou file:line) :
     a. Couleur d'agent hors de son rôle : sur un bouton, un lien, un statut, une sélection, un focus, une bande de
        fond, un dégradé, une barre latérale d'élément actif. Elle ne dit que « qui » : tuile, nom en encre
        (`--a-x-ink`, jamais la base pour du texte), ligne de graphe signée.
     b. Agents dessinés à la main dans tes fichiers (SVG, cercles colorés, initiales, emoji) au lieu de
        `Mark` / `AgentAvatar` ; tailles hors brandbook (rangée 22-24 px, tête de carte 28-32, profil 44-96,
        en ligne dans une phrase 16 px `mono`).
     c. Marque animée en boucle pour dire « travaille » → l'état s'écrit en texte à côté de la tuile.
     d. Contrôle d'autonomie : toujours Suggest · Draft · Act dans cet ordre, en bleu (contrôle), jamais coloré par
        l'agent ; action verrouillée = « Always you » + cadenas, sans contrôle.
     e. Cartes de décision : tuile + titre qui nomme la chose + nom de l'agent en encre ; statut ADS seulement s'il
        diffère de l'onglet ; « why » (confiance, sources, règle) en texte séparé par « · », jamais en chips ; une
        seule action orange, le reste secondaire/tertiaire.
     f. Icônes : `Sparkles`, robots, puces, cerveaux, baguettes pour dire IA → interdits. Remplace par une icône
        d'objet lucide (le jeu 24u / trait 2u / bouts ronds reste) ou par la marque de l'agent.
     g. Typo : le produit garde Geist et sa densité (divergence assumée, Matt 01/12) ; letter-spacing sur des labels, majuscules,
        hiérarchie par gris plus clair que grey-80. Chiffres en colonnes : `font-variant-numeric: tabular-nums`.
     h. Graphes : série d'un agent = sa base ; sinon `--chart` (data-navy). Jamais le bleu interactif. Métrique
        nommée en texte, séries étiquetées directement.
     i. Mouvement : transform/opacity seulement, `--fast/--base/--slow` pour l'UI, `--beat` pour une carte qui
        entre, `--spring` pour un pop ; rien qui dépasse `--slow` hors signature de marque.
     j. Sombre : rien de codé en dur qui casse le jeu on-dark (lavis sombre, encre claire).
   - Écris le diagnostic dans design-plans/brandbook-rebrand/<lot>.md : règle (section du brandbook) | preuve | fix.

2. Implémenter
   - Densité : ne rajoute ni padding ni gap. Rayons ≥ 8 px en dur → tokens `--r-ctl` / `--r-card` / `--r-sheet`.
   - Diff le plus court qui règle la cause, avec les tokens et primitives existants. Aucune valeur inventée, aucun
     hex en dur (sauf `--pv-*` des aperçus réseaux et données mock), aucun nouveau composant si une primitive existe.
   - Tu ne touches QUE tes modules et ton CSS. Interdits : src/styles/tokens.css, src/styles/base.css,
     src/app/Shell.tsx, src/ui/*, src/data/*, le moteur (src/app/reducer, store, core). Si un fix demande un
     changement partagé, écris design-plans/brandbook-rebrand/requests/<lot>-<sujet>.md (quoi, pourquoi, preuve)
     et continue sans : le balayage final le traite.
   - Un même motif ailleurs dans tes modules → corrige-le partout.

3. Vérifier
   - npm test et npm run build verts.
   - Repasse chaque onglet de tes modules à 375, 1000 et 1440, clair et sombre : pas d'erreur console, pas de
     scroll horizontal de page, pas d'élément qui dépasse sa carte, pas de texte coupé sans ellipse
     (scrollWidth > clientWidth hors .sr-only), focus visible, contraste AA du texte. Captures « après ».
   - grep sur tes fichiers : plus de Sparkles, aucune `var(--a-` dans un style de
     bouton ou de pill de statut.

4. Livrer
   - git fetch origin main ; branche claude/brand-<lot> depuis origin/main (déjà créée si tu es en worktree :
     renomme-la). Commit en anglais, sujet « Brand: <lot> — <résumé> », fin du message :
     Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   - Push, gh pr create : même titre ; corps = findings (règle / preuve / fix), ce qui est écarté et pourquoi,
     requests écrites, captures avant/après ; fin du corps :
     🤖 Generated with [Claude Code](https://claude.com/claude-code)
   - Juste avant de merger : git fetch && git merge origin/main, puis npx tsc --noEmit, npm run build, npm test sur
     le résultat (deux PR vertes peuvent casser main ensemble). Rouge → corrige, repousse, recommence.
   - CI GitHub verte → gh pr merge --squash --delete-branch (autorisé par Matt pour cette campagne).
   - Un échec que tu ne sais pas corriger en deux essais → PR en draft, pas de merge, et dis pourquoi dans ton
     rapport final.
   - Rapport final : lien de la PR, état (mergée / draft), findings corrigés, requests écrites.
```

## Balayage final (après les 8 lots)

Main à jour. Traite `design-plans/brandbook-rebrand/requests/*.md` (renomme en `-done.md`), tour complet de l'app
(tous modules, 375 et 1440, clair et sombre), grep global (`Averta`, `Sparkles`, rayons ≥ 8 px en dur,
visages dans `src/ui/Avatar.tsx`), checklist `brandbook/PROCESS.md` du repo deskmates. Correctifs en une PR
« Brand: sweep », mergée.
