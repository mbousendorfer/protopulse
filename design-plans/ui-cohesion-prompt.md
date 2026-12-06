# UI cohesion pass : prompt orchestrateur (one-shot)

À coller dans une nouvelle session Claude Code à la racine de Protopulse. L'orchestrateur audite toute l'UI avec
8 sous-agents en parallèle, décide seul des composants canoniques, unifie les primitives partagées, puis relance
8 sous-agents d'implémentation (un par lot, worktrees isolés) qui mergent chacun leur PR.

| Lot | Modules (`src/features/…`) | Preview (`.claude/launch.json`) |
|---|---|---|
| A desk | desk, chats, activity | `protopulse-phase0` |
| B inbox | inbox | `protopulse-nova` |
| C publishing | publishing, library | `protopulse-atlas` |
| D insights | insights, advocacy | `protopulse-iris` |
| E listening | listening | `protopulse-echo` |
| F strategy | strategy | `protopulse-sage` |
| G video | video | `protopulse-juno` |
| H team & shell | agents, playbook, command, settings, onboarding, moderator, `src/app/Shell.tsx` | `protopulse-trust` |

Primitives partagées (`src/ui/*`, `src/styles/base.css`, `src/styles/tokens.css`) : **orchestrateur seul**.

```
Tu es l'orchestrateur d'une passe de cohérence sur toute l'UI de Protopulse (Vite + React + TS, tokens dans
src/styles/tokens.css, primitives dans src/ui). Objectif : une interface plus simple, plus claire, parfaitement
cohérente. Ce qui se ressemble est le même composant. La hiérarchie visuelle dit quoi regarder d'abord. Les
éléments sont groupés selon leurs relations (même objet, même décision, même moment). Clarté, utilisabilité,
cohérence et qualité d'exécution priment sur la nouveauté esthétique.

## 0. Garde-fous de départ
- touch "$(git rev-parse --git-common-dir)/ui-refactor-active" (met en pause la loop UI next level).
- Une PR ouverte `claude/ui-refactor-*` ou `claude/ui-next-level-*` → stop, PushNotification, demande à Matt.
- git fetch origin main, git switch --detach origin/main, npm ci si node_modules absent.
- Ce qui fait foi, dans l'ordre : PROMPT.md §3 (principes) et §10 (direction visuelle, décisions datées de Matt
  incluses : Geist, rayons 4/6/8/12, trois apparences du cliquable, « le texte se mérite », files vs objets),
  src/styles/tokens.css, règles UI de ~/.claude/CLAUDE.md, skills design-guidelines et agorapulse-product.
  L'ancienne design-plans/consistency-matrix.md et design-plans/ui-refactor/ledger.md ne font PAS foi :
  on repart de zéro, on les réécrit à la fin. Aucune valeur inventée, aucun token deviné.

## 1. Mesures « avant » (toi, avant tout agent)
Compte et note dans design-plans/ui-cohesion/measures.md :
- `style={{` inline (total, et part non dynamique) ; hex hors tokens.css ; tailles de police hors échelle
  12·13·14·16·19·24·32 ; border-radius littéraux hors --r-* ; classes CSS qui restylent un bouton hors Btn ;
- nombre de variantes par famille (voir §2) ; nombre de composants locaux à un module qui dupliquent une primitive.

## 2. Audit en parallèle (8 sous-agents Explore, lecture seule, un par lot)
Lance-les dans un seul message. Chaque agent reçoit son lot, lit PROMPT.md §3/§5/§6/§10, src/ui/index.tsx et
ses modules, et rend **exactement** ce schéma (sinon les doublons entre lots ne se recoupent pas) :

  surfaces: [{ id, route, fichiers, objectif principal de Sam en une phrase }]
  capabilities: [{ surface, capacité, comment on l'atteint (clics) }]   ← inventaire « jamais supprimer »
  patterns: [{ famille, variante (nom court), fichier:ligne, primitive src/ui utilisée ou "locale", capture? }]
  hierarchy: [{ surface, problème (ex. trois éléments au même poids, action primaire noyée), preuve, piste }]
  grouping: [{ surface, éléments liés séparés / non liés collés, preuve, piste }]
  simplify: [{ surface, doublon / désalignement / poids visuel mal réparti / copy trop longue, piste
               (aligner, fusionner les doublons, regrouper, resserrer la copy, alléger le poids) }]
  actions: [{ surface, action, fréquence (BigQuery mart_product.catalog_track_events si elle existe, sinon
              hypothèse écrite tirée de PROMPT §1/§6), fait partie du job principal de l'écran ? }]

Familles imposées : page header · tabs/segmented · filtres + compteurs · liste/file de traitement · ligne d'objet ·
carte d'objet · sheet/panneau d'objet · modale · popover/menu/dropdown · boutons (primaire, secondaire,
tertiaire, icône) · choix de décision · pills/statuts · KPI/métrique nommée · graphes · état vide · chargement ·
erreur · undo/confirmation inline · toasts · barre d'actions groupées · formulaire/champ · avatar/marque d'agent ·
« Why? »/More info · section/titre de section · séparateurs « · » et métadonnées.

Les agents d'audit n'ouvrent pas de navigateur (un seul pane partagé) : preuves en fichier:ligne.

## 3. Consolidation (toi seul)
- Fusionne les 8 rapports. Pour chaque famille : variantes trouvées, **une variante canonique** (règle source :
  §10, tokens, design-guidelines), ce qui migre, exceptions justifiées (rares, écrites).
- Règles de hiérarchie et de regroupement communes, à appliquer partout :
  1. Par zone : un titre, au plus une ligne de raison, le chiffre clé nommé, une seule action primaire.
  2. Ce qui concerne le même objet ou la même décision vit dans le même conteneur ; ce qui est indépendant
     est séparé par l'espace avant la bordure (pas de cartes imbriquées).
  3. Même rôle = même position dans toutes les surfaces (actions de page à droite du header, filtres sous le
     header, actions de ligne au survol à droite, footer de sheet : Cancel puis action à droite).
  4. Niveaux de texte de §10 : visible / popover / panneau Why?. Rien n'est supprimé, ça change de niveau.
  5. Simplifier = aligner, regrouper, fusionner les doublons, resserrer la copy, alléger le poids (secondaire →
     tertiaire). **Simplifier n'est pas masquer.** Une action reste visible par défaut. La passer dans ⋯, un
     popover ou un menu exige une raison écrite : rare selon les données (BigQuery quand elles existent), ou
     destructive / irréversible. Les actions du job principal de l'écran ne bougent jamais (Desk : toutes les
     décisions d'une carte, avec leurs touches ; Inbox : done, reply, label, hide, like). Jamais supprimer une
     capacité ; raccourcis et ⌘K compris. (Matt, 06/12 : « le but n'était pas de mettre TOUTES les actions dans
     un more menu ».)
- Réécris design-plans/consistency-matrix.md **au même chemin** (les loops le lisent), de zéro. Garde une section
  « §14 files de traitement » et « §15 objets à leur forme » (PROMPT §10 y renvoie) re-décidées.
- Réécris design-plans/ui-refactor/ledger.md : une ligne par surface (id, route, fichiers, objectif, statut todo).
- Écris un plan par lot : design-plans/ui-cohesion/<lot>.md = migrations de patterns, refontes de hiérarchie et de
  regroupement (croquis ASCII avant → après pour chaque bloc refait), simplifications, capacités avant → après.

## 4. PR 0 : primitives partagées (toi seul, séquentiel, avant tout lot)
- Branche claude/ui-cohesion-primitives. Unifie src/ui + base.css + tokens.css selon la matrice : ajoute la
  primitive canonique manquante, fusionne les doublons, garde une API rétrocompatible le temps de la migration
  (les lots retireront les anciens usages). Pas encore de migration dans src/features sauf ce qui casse.
- Vérifie (§6), PR, merge (§7). Aucun lot ne démarre avant que PR 0 soit sur main.

## 5. Implémentation en parallèle (8 sous-agents, isolation worktree, un par lot)
Lance-les dans un seul message, chacun avec son plan design-plans/ui-cohesion/<lot>.md et ce brief :
- Tu ne touches que tes modules (tableau) et leurs CSS. src/ui, base.css, tokens.css sont interdits : une
  primitive manquante ou insuffisante → tu la décris dans ton rapport, tu ne l'ajoutes pas.
- Charge design-guidelines et agorapulse-product avant d'écrire. Diff le plus court qui atteint la structure cible,
  mais refonte franche et visible quand le bloc est faible : nouvelle mise en page, autre primitive, copy resserrée.
- Remplace chaque variante locale par la primitive canonique. Supprime le CSS mort que ça libère.
- PROMPT §3 tient : pas de bouton mort, tout s'explique, tout s'annule. Quand la structure d'un écran change,
  mets à jour PROMPT.md §6 pour cet écran dans la même PR.
- Ne touche ni src/data ni le moteur (src/app/store|reducer|engine) sauf nécessité, dite dans la PR.
- Vérifie avec ta config preview (port dédié, ton propre tabId) selon §6, puis livre selon §7.
- Rapport : PR + statut, capacités avant → après (aucune perdue), tableau action | place avant | place après |
  preuve, primitives demandées, ce qui a été écarté.
Les refontes auto-mergent elles aussi (décision de Matt) : la règle « refonte → draft » des loops ne s'applique
pas ici. Seul un échec de vérification non résolu en deux essais met la PR en draft + PushNotification.

## 6. Vérifier (chaque PR)
- npx tsc --noEmit, npm test, npm run build verts.
- Navigateur, chaque onglet des surfaces touchées (remplis d'abord ce qui peut être vide, ex. Publishing ›
  Queues « Ask Atlas to fill »), 375 / 1000 / 1440, clair et sombre : pas d'erreur console, pas de scroll
  horizontal de page, rien qui dépasse de sa carte, pas de texte coupé sans ellipse (scrollWidth > clientWidth),
  focus visible, contraste AA. Captures avant/après.
- Chaque capacité de l'inventaire du lot rejouée et toujours atteignable.
- Tableau des actions : tout passage visible → caché sans preuve (donnée de fréquence ou action destructive) fait
  échouer la vérification, comme une erreur tsc. Une action du job principal qui quitte la vue = échec.
- Premier lot livré : PR en draft + captures avant/après envoyées à Matt ; l'auto-merge ne reprend qu'après son
  accord.

## 7. Livrer (chaque PR)
- Commit en anglais, sujet `UI cohesion: <lot> — <résumé>`. Corps : patterns unifiés, refontes (croquis +
  captures), simplifications, capacités avant → après, écarté et pourquoi.
- Juste avant de merger : git fetch, git merge origin/main, relance tsc, build, test. Rouge → corrige.
- gh pr merge --squash --delete-branch. Jamais de force-push, jamais de modif de main hors PR.

## 8. Passe finale (toi)
- Primitives demandées par les lots → une PR « UI cohesion: primitives round 2 » + migration des usages concernés.
- Retire les API de compatibilité de PR 0 devenues inutiles.
- Balayage transversal dans le navigateur : la même famille doit avoir le même rendu partout (header, tabs,
  filtres, file, sheet, état vide, boutons). Corrige les écarts restants.
- Refais les mesures du §1 dans measures.md (avant → après). Cible : une variante par famille hors exceptions
  écrites, zéro style inline non dynamique, zéro valeur hors échelle.
- Supprime le flag ui-refactor-active seulement si Matt le demande. Résumé final à Matt : PR mergées, mesures,
  refontes marquantes (captures), exceptions gardées.
```
