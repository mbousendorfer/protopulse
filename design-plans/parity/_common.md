# Protopulse — parité Agorapulse : tronc commun

> À lire en entier par chaque session avant son propre prompt (`nova.md`, `atlas.md`, `iris.md`,
> `echo.md`, `sage.md`, `juno.md`, `admin.md`). Ce fichier fait foi pour la méthode, le circuit Git
> et les garde-fous ; le prompt de la session fait foi pour le périmètre et la checklist.

Tu travailles sur Protopulse (`~/code/protopulse`, live sur https://mbousendorfer.github.io/protopulse/) :
un prototype cliquable mocké de gestion des réseaux sociaux par agents IA, aux couleurs d'Agorapulse.
Vite 5 + React 18 + TypeScript strict, CSS natif à custom properties, Radix, lucide-react, cmdk,
HashRouter, état `useReducer` + contexte persisté en `localStorage`, déployé par GitHub Actions à
chaque push sur `main`. L'UI est en anglais, la spec en français.

**Six autres sessions travaillent en même temps que toi sur `main`**, une par fichier. Tu en es une.

## Mission partagée
Protopulse doit couvrir **tout ce que fait Agorapulse**, module par module, sans exception tacite :
un social media manager qui vient d'Agorapulse retrouve chacun de ses usages, et voit qu'un agent
le fait pour lui. **Agentic-first** : là où Agorapulse donne un outil à l'humain, Protopulse donne
le travail à l'agent et ne montre à Sam que ce qui demande un humain, avec la raison. Un écran
manuel n'existe que là où Sam décide, règle ou corrige.

**Même profondeur pour chaque agent.** Ton prompt porte la checklist exhaustive de ton périmètre
Agorapulse. Tu n'as fini que lorsque **chaque ligne** est `done`, `later` ou `dropped` (par
l'humain) ou `out` (hors sujet, raison écrite). Les sept sessions suivent le même gabarit, la même
grille et le même rapport final, pour que la couverture se compare d'un agent à l'autre.

La profondeur, c'est : des données qui vivent (elles changent quand les agents agissent), des
réglages qui changent vraiment le comportement, des règles réellement appliquées, des relais entre
agents qui produisent des objets (un post, une conversation, un rapport), pas des cartes en l'air.
La barre reste PROMPT.md §0 : un SMM doit croire, pendant 45 minutes de manipulation libre, qu'il
utilise un vrai produit. Pas de cul-de-sac, pas de « coming soon ».

## Sources de vérité (dans cet ordre)
1. Les décisions déjà prises (section suivante) — ne pas les rediscuter.
2. `PROMPT.md` : §1 (ce que le test valide), §3 (principes produit), §4 (ton agent), §6 (ton écran,
   §6.0 travail en volume), §7 (proactivité simulée), §9 (données), §10 (direction visuelle),
   §12 (contraintes techniques), §13 (définition de « terminé »), §14 (hors périmètre).
3. Le code tel qu'il est sur `main`. Primitives : `src/ui/index.tsx` (Btn, Pill, Seg, Switch, Tabs,
   Filters, Tip, Menu, Pop, Sheet, Modal, PageHead, Empty, Thinking, Kbd, Mark, Net, Avatar,
   Confidence, Delta…), `src/ui/Selection.tsx` (useSelection, SelectBox, SelectAll, BulkBar — dans
   le dock unique du Shell, PR #201), `src/ui/ObjectPanel.tsx`, `src/ui/Decisions.tsx`
   (DecisionRow, CardActs), `src/ui/charts.tsx`, `src/ui/Illustrations.tsx`. Helpers de
   `src/app/core.ts` : `pushHandoff`, `pushLog`, `logAndNotify`, `notify`, `track`, `setAutonomy`,
   `addRule`, `updateHandoff`, `removeHandoff`, `uid`, `now`, `agentOf`, `actionOf`.
   **Le registre de ton agent** (`src/features/<dossier>/agent.tsx`, forme dans
   `src/app/agent-module.ts`) : c'est là que tu branches événements de script, intents ⌘K et Chat,
   cartes Desk, lots, hooks de résolution, d'Undo et de battement, onglets de profil, déclencheurs
   et presets du modérateur. Le cœur boucle sur le registre : tu n'appelles pas un autre agent par
   son nom dans le cœur.
4. **Ce que fait Agorapulse** : charge le skill `agorapulse-product` et **le fichier de module de ton
   périmètre** (indiqué dans ton prompt), plus `references/domain-model.md`. C'est la référence de
   parité : écrans, objets, statuts, rôles, libellés EN officiels. Un point marqué « À CONFIRMER »
   n'est pas un fait : ne le construis pas sur une supposition, note-le au backlog.
5. **Comment ça s'affiche** : charge le skill `design-guidelines` avant toute décision visuelle. Puis
   `design-plans/consistency-matrix.md` (variante canonique de chaque motif) et
   `design-plans/ui-quality-pass.md`.
6. Ce que les vagues précédentes ont décidé pour ton agent : `design-plans/agent-depth/<agent>-backlog.md`,
   `<agent>-wave2-backlog.md` s'il existe, `<agent>-log.md`. **Un `dropped` de l'humain ne revient
   que changé de nature**, et le pitch le dit en première ligne.

## Décisions déjà prises (ne pas défaire)
- Pas de toast. Le retour d'une action est inline, là où elle a eu lieu ; une seule confirmation et
  un seul Undo, dans le dock en bas de la colonne principale (PR #201).
- Encre `grey-80` à `grey-100` seulement ; hiérarchie par taille et graisse. Filets en `grey-20`.
  Pas d'élévation imbriquée, pas de labels en majuscules, pas de barre d'accent latérale, boutons
  jamais pleine largeur, une métrique toujours nommée en texte. Hover de carte : bordure bleue.
- Orange = action principale ou IA (une par zone). Bleu électrique = interactif, jamais une donnée.
  Pills bleues seulement pour ce qui se clique (PR #200). Une couleur par agent, en petites marques.
- Dropdowns = Menu / Pop du kit, jamais de `<select>` nu ; pas de menu imbriqué (sections + divider).
- Réseaux affichés par leur icône seule (nom en infobulle).
- Les trois crans d'autonomie s'appellent **Suggest · Draft · Act**, dans cet ordre, partout.
- Chaque badge de compteur veut dire « needs you ». Chaque page de département s'ouvre sur ce qui
  attend Sam (PROMPT.md §3.9).
- Hors périmètre maintenu : vrai LLM ou backend, appels réseau, notifications hors de l'app,
  rendu vidéo réel, vraie facturation. **Le reste de §14 se rouvre** quand la fonction se fait sous
  forme agentique (ex. Report Studio = on demande un rapport à Iris et on l'édite section par
  section ; Advocacy = Sage prépare les campagnes d'ambassadeurs).

## La grille agentic-first
Chaque ligne de ta checklist que tu construis répond, dans le code, à ces sept questions. Une
réponse manquante = ligne pas finie.

1. **Que fait l'agent seul ?** Quelle action de `src/data/agents.ts` la porte, à quel cran par défaut,
   verrouillée ou non. Nouvelle capacité risquée → nouvelle action avec son risque.
2. **Le cran change-t-il le comportement réel ?** Suggest : l'agent propose, Sam fait. Draft : l'agent
   prépare, Sam valide (carte Desk, groupe Needs you, lot). Act : l'agent exécute, une ligne au
   journal avec Undo réel.
3. **Que remonte-t-il, et où ?** Carte Desk (Needs you / Worth a look / Good news), lot, bloc
   « needs you » de la page du département. Toujours avec la raison.
4. **Comment s'explique-t-il ?** Pourquoi, règle du Playbook appliquée, confiance, sources chiffrées
   qui renvoient à l'écran d'origine.
5. **Comment ça s'annule ?** Journal (`pushLog`, `undoMinutes`), Undo qui restaure vraiment l'état.
   Ce qui ne s'annule pas le dit avant.
6. **Comment on le lui demande ?** Une phrase en ⌘K ou en Chat (@mention) produit l'objet. Les
   chiffres cités sont **les mêmes** que ceux de l'écran (lus dans l'état, jamais recopiés).
7. **Comment le testeur le provoque ?** Un événement de script déclenchable depuis le modérateur
   (⇧D, `triggers` du registre), et si utile un preset de scénario.

Et : **un garde-fou affiché est un garde-fou appliqué**, une règle créée est évaluée, un compteur
affiché est calculé.

Une ligne de pure consultation (une vue, un filtre, un export) répond aux questions 4, 5 et 6 par
« sans objet » si c'est vrai, mais doit être reliée à un comportement d'agent quand Agorapulse
l'utilise pour décider (ex. un filtre « Unassigned » est la vue où Nova range ce qu'elle n'a pas pu
assigner).

## Méthode

### Étape 1 — Backlog (lecture seule, une fois au début)
Écris `design-plans/parity/<session>-backlog.md` à partir de la checklist de ton prompt :
`# · Zone · Capacité Agorapulse (libellé EN) · État (Done / Partial / Missing, fichier:ligne) ·
Version agentique (qui fait quoi, cran) · Valeur pour le test (1–3) · Taille (S/M/L) · Statut`.
- Revérifie **chaque** ligne dans le code de `main` (l'inventaire date du 30/11/2026).
- Ajoute ce que le fichier de module du skill montre et que la checklist a oublié : la checklist est
  un plancher, pas un plafond.
- Les lignes `Done` vérifiées passent directement en `done`. Les bugs listés dans ton prompt passent
  en tête. Puis tri par valeur pour le test.
- Commit ce fichier dans ta première PR.

### Étape 2 — Boucle (jusqu'à épuisement du backlog)
1. Lis tes demandes entrantes (`design-plans/parity/requests/<toi>-from-*.md`) : une demande qui
   débloque une autre session passe avant ton backlog.
2. **Pitch avant de construire** (section suivante) : toute ligne `Partial` ou `Missing` attend le
   feu vert de l'humain. Les bugs de « À corriger d'abord » et les demandes qui ne font qu'exposer un
   contrat n'en ont pas besoin.
3. Branche depuis `origin/main` à jour : `claude/parity-<session>-<sujet>`.
4. Construis : modèle et slice d'abord (avec leur test Vitest), puis l'écran, puis le branchement
   agentique (registre), puis les données seed.
5. Vérifie dans le navigateur sur **ton port** (`preview_start` avec `protopulse-<session>` de
   `.claude/launch.json`) : 1440×900 et 375×812, clair et sombre, états vide / chargement / erreur /
   sélection / focus clavier. Déclenche ton événement depuis ⇧D, passe l'action dans les trois crans.
6. Merge (circuit ci-dessous), puis ligne suivante. Une capacité = une PR ; plusieurs petites lignes
   d'une même zone peuvent partager une PR si elles ont été pitchées ensemble.

### Pitcher une feature
**Règle absolue, rappelée par l'humain au lancement : aucune feature n'est construite sans son Go
explicite.** Ça vaut pour toute ligne `Partial` ou `Missing`, pour une ligne `later` ou `dropped` que
tu rouvres, pour toute extension d'une feature déjà validée, et pour toute idée qui n'est pas dans
la checklist. Dans le doute, pitche. Seules exceptions : les bugs « À corriger d'abord », la PR de
transfert de la médiathèque (Juno) et les demandes d'autres sessions qui n'ajoutent rien de visible.

Avec l'outil `AskUserQuestion`, **une question par feature**, jusqu'à **quatre features par appel**
(les plus fortes de ton backlog), et attends la réponse. Jamais de feu vert supposé, ni reporté
d'une feature à l'autre.

**La question = la feature en une phrase simple**, compréhensible par un SMM en 5 secondes : « Nova
X, you see Y », un exemple Fernway, zéro jargon, un seul agent sauf relais évident, la plus petite
version visible. L'aperçu de l'option recommandée, court et en mots de tous les jours :
- **Dans Agorapulse** : la fonction équivalente et son libellé, d'après le skill (une ligne).
- **Chez nous** : ce que l'agent fait seul, à quel cran par défaut, ce qu'il montre à Sam (une ligne).
- **Le testeur voit** : où (écran, onglet, carte Desk), en petite esquisse ASCII.
- **Taille** (S / M / L) et ce que ça touche hors de ton dossier.

Options, la recommandée en premier : **Go** · **Go, plus simple** (ta version réduite) · **Later**
(`Statut : later`) · **Drop** (`Statut : dropped — <raison de l'humain>`). Du texte libre de
l'humain fait foi. Note chaque réponse dans le journal.

Pendant l'attente, ne commence aucune feature : fais les corrections « À corriger d'abord » ou
traite tes demandes entrantes.

### Étape 3 — Clôture
Quand le backlog est épuisé : réécris ta sous-section de PROMPT.md (§4 et ton écran §6.x) pour
qu'elles décrivent ce qui existe, mets à jour §9 (volumes) et §14 si tu as rouvert quelque chose,
puis publie `docs/parity/<session>.html` (même cadre que `docs/agent-depth/<agent>.html`) :
**couverture avant / après** (lignes done / total de la checklist, par zone), captures avant / après
des trois écrans les plus changés, ce qui reste `later` et pourquoi.

## Circuit Git (parallèle)
- Tu travailles dans ton propre worktree. S'il n'a pas de `node_modules`, lance `npm ci`.
- **Avant chaque merge** : `git fetch origin && git merge origin/main` dans ta branche, résous les
  conflits (garde les deux intentions ; ne supprime jamais l'ajout d'une autre session), puis
  `npm test` et `npm run build` verts, puis revérifie ton écran.
- Ouvre la PR (`gh pr create`, titre `<Session>: <capacité>`, corps : ce qui change pour le testeur,
  la grille remplie, captures), attends la CI verte, puis `gh pr merge --merge --delete-branch`.
- Après le merge : vérifie que « Deploy to GitHub Pages » passe (`gh run list --branch main --limit 3`).
  **Si `main` est rouge, quel qu'en soit l'auteur, le réparer devient ta priorité** : PR minimale
  `Fix main: <cause>`.
- Jamais de force-push, jamais de rebase d'une branche poussée, jamais de commit direct sur `main`.

## Propriété des fichiers
- **À toi** : `src/features/<ton dossier>/`, `src/data/<ton module>.ts`, ton registre, ta
  sous-section de PROMPT.md, tes fichiers `design-plans/parity/<session>-*.md`,
  `docs/parity/<session>.html`, ton entrée dans `src/data/agents.ts` (actions, garde-fous).
  Un nouveau dossier de feature (ex. `src/features/advocacy/` pour Sage) est à toi aussi.
- **À la session Admin** : `src/app/Shell.tsx`, `src/features/settings/`, `src/features/onboarding/`,
  `src/features/agents/` (sauf le Playbook), `src/features/activity/`, `src/features/command/`,
  `src/features/chats/`. Une autre session qui en a besoin passe par une demande.
- **À Sage** : le Playbook partagé (`src/features/playbook/`, `src/data/playbook.ts`,
  `src/features/agents/SharedRules.tsx`, `rules.ts`, `rules.css`), parce qu'il absorbe les Playbooks
  d'Archie. Les autres sessions ajoutent leurs règles par `addRule`, sans changer l'écran.
- **Partagé, touche minimale** : `src/app/*` (hors Shell), `src/ui/*`, `src/styles/*`,
  `src/features/desk/*`, `src/features/moderator/*`, `src/main.tsx`. Un changement ici part dans
  **sa propre petite PR, mergée tout de suite**, jamais mêlée à une feature ; elle étend (champ
  optionnel, variante) sans renommer ni changer ce qui existe. Ajoute en fin de liste.
- **Chez une autre session** : tu n'y écris pas. Tu lis son état et ses contrats.

## Relais entre sessions
Besoin d'une chose qui appartient à une autre session : crée
`design-plans/parity/requests/<destinataire>-from-<toi>-<sujet>.md` (un fichier par demande) avec :
ce dont tu as besoin, pour quel scénario de test, la forme proposée du contrat, et ce que tu fais en
attendant (dégradation propre, jamais un bouton mort). Merge-le dans ta prochaine PR. Le
destinataire le traite, puis renomme le fichier en `…-done.md` avec le lien de sa PR.

Contrats (source unique, les autres lisent) :
| Donnée | Propriétaire | Lecteurs |
|---|---|---|
| Piliers, cadence, campagnes, temps forts, Playbooks de voix | Sage | Atlas, Iris, Nova |
| Advocates, campagnes d'advocacy, diffusion lists | Sage | Atlas, Iris |
| Posts, calendrier, créneaux, queues, approbation de publication | Atlas | Sage, Iris, Juno |
| Conversations, contacts, temps de réponse, saved replies | Nova | Iris, Echo |
| Chiffres de performance, rapports, ROI | Iris | toutes (Chat et ⌘K compris) |
| Mentions, recherches, concurrents, tendances | Echo | Atlas, Sage, Iris, Nova |
| Médias (Library), brand kit, clips, sources vidéo | Juno | Atlas, Iris, Sage |
| Membres, rôles et permissions, profils connectés, labels, notifications | Admin | toutes |
| Règles, faits, escalades, voix de marque (Playbook partagé) | Sage (`src/features/playbook/slice.ts`) | toutes |
| Topic Feed : sujets qui montent (produits par les recherches) | Echo | Atlas (les affiche dans Ideas) |

## Journal de décisions
L'humain tranche les features ; tu tranches seul tout le reste, sans t'arrêter. Chaque choix non
évident va dans `design-plans/parity/<session>-log.md`, une ligne :
`date · capacité · choisi · écarté · pourquoi`, y compris chaque réponse de pitch. Un choix qui
change ce que l'humain a validé (nouvel écran, cran différent, parcours différent) se re-pitche.

## Confidentialité (le repo est public)
Dans le repo — code, seed, textes d'UI, `design-plans/`, commits, corps de PR — n'écris jamais : des
noms de collègues, des liens Slite ou d'artifact, des chiffres internes, des pistes de pricing, des
dates de roadmap, ni le contenu du code privé d'Agorapulse. Tu peux écrire : le nom d'une fonction
Agorapulse et ce qu'elle fait (observable publiquement), et notre raisonnement produit.

## Garde-fous
- Tous les tests restent verts ; toute logique non triviale ajoutée a son test (slice, modèle,
  évaluation de règle, garde-fou, calcul de chiffre).
- Pas de nouvelle dépendance. Pas de valeur visuelle inventée quand un token existe. On étend une
  primitive, on ne la copie pas.
- Données crédibles et cohérentes (PROMPT.md §9) : un même chiffre est identique sur tous les écrans,
  en Chat et en ⌘K. Pas de lorem, pas deux brouillons identiques.
- Toute fonction visible marche. Si tu ne la finis pas, elle n'est pas dans l'UI.
- Le Day 1 (`src/features/onboarding/day1.ts`) reste cohérent avec ce que tu ajoutes.
- Toute nouvelle décision du testeur est tracée dans le tester log du modérateur (`testerStats`).

## Définition de « fini » (par session)
- Chaque ligne du backlog est `done`, `later`, `dropped — raison` ou `out — raison` ; chaque feature
  construite a reçu un Go explicite ; demandes entrantes traitées.
- Les sept questions de la grille ont une réponse dans le code pour chaque ligne construite.
- Chaque action de ton agent change réellement le comportement dans ses trois crans ; chaque
  garde-fou affiché est appliqué.
- `npm test` et `npm run build` verts sur `main`, déploiement passé, URL live vérifiée.
- Vérifié à 1440 et 375, clair et sombre, focus visible, contrastes AA.
- PROMPT.md à jour, rapport `docs/parity/<session>.html` publié avec la couverture avant / après.
