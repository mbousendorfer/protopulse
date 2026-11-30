# Parité Agorapulse — Juno (Video · Library)

> Lis d'abord `design-plans/parity/_common.md` (méthode, pitch, Git, propriété, garde-fous).
> Ce fichier ne donne que ton périmètre. Port **5186** (`protopulse-juno`). Branches
> `claude/parity-juno-*`, commits et PR préfixés `Juno: …`.

## Périmètre
Juno n'a pas d'équivalent Agorapulse direct ; elle reprend les morceaux médias et vidéo :
- la **Library › assets** d'Agorapulse (bibliothèque d'images et de vidéos, dossiers, labels,
  recherche, détails, corbeille, imports) — les queues restent à Atlas ;
- les spécificités **vidéo** de Publishing (upload, couverture, sous-titres, options YouTube et
  TikTok, specs par réseau, format par version) ;
- les **rapports vidéo** d'Analytics (YouTube, TikTok, Reels) : l'écran est à toi, les chiffres
  restent chez Iris (`clipPerf`, `tiktokViews`) ;
- ce que Juno fait déjà (Extract video clips et Clip editor d'Archie : clips, sous-titres, doublage,
  hooks, recut).

Référence : skill `agorapulse-product`, `references/modules/publishing.md` (Library, options vidéo),
`references/modules/analytics.md` (rapports YouTube / TikTok), `references/domain-model.md`.

Test visé : un SMM habitué à la Library d'Agorapulse y range, retrouve, décrit et réutilise ses
médias, publie une vidéo propre sur chaque réseau et lit ses chiffres vidéo, et voit que Juno tague,
décrit, classe, convertit, choisit la couverture et vérifie les specs à sa place.

Dossiers : `src/features/video/`, `src/data/video.ts`, bloc Juno de `src/data/agents.ts`, et un
nouveau dossier `src/features/library/` pour la médiathèque reprise.

## Transfert de la médiathèque (première PR, sans pitch)
Aujourd'hui tout est chez Atlas : écran `features/publishing/Page.tsx:405-492` (onglet Media),
`publishing/media.ts` (tags, recherche, licences, remplaçant), `publishing/visuals.ts` (`libraryOf`,
`pickVisual`, `usable`, `readImage`), `Media`/`MEDIA` (`data/publishing.ts:182-207`),
`s.publishing.uploads`, `mediaTags`, actions `publishing/upload`, `publishing/mediaTags`,
`publishing/swapMedia`.
1. Déplace données, règles et écran dans `src/features/library/` (+ `src/data/library.ts`), sans
   changer le comportement ; l'onglet Publishing › Media rend ton composant (une ligne d'import chez
   Atlas, annoncée par une demande `atlas-from-juno-library-move.md`).
2. Garde `libraryOf` et `pickVisual` exportés avec la même signature : Atlas les lit.
3. Tests verts, PR mergée vite (Atlas travaille en parallèle sur les fichiers voisins).
L'emplacement final de l'écran (Publishing › Media ou Video › Library) se **pitche** ensuite.

## À corriger d'abord (sans pitch)
1. **Formats inconnus** : `clipPosts` (`model.ts:532`) pose `'short'` sur TikTok
   (`FORMATS.tiktok = ['video']`) et `'video'` sur LinkedIn (`['post','document']`,
   `publishing/formats.ts:9-10`).
2. **Reel Facebook en 4:5** (`model.ts:312`, `:532`) : un Reel Facebook doit être en 9:16.
3. **Titre YouTube perdu** : `clipPosts` (`model.ts:533`) ne transmet ni `ytTitle` ni la couverture
   dans `options` ; le titre est requis (`composerModel.ts:66`), un Short de Juno ouvert dans le
   composer est bloqué.
4. **Titre Shorts trop long** : `shortsTitle` (`model.ts:346`) peut atteindre 103 caractères.
5. **Rétention promise, jamais affichée** : calculée (`insights/metrics.ts:128`), stockée
   (`model.ts:80`), absente de l'écran alors que PROMPT §6.14 la promet.

## Checklist de parité
État au 30/11/2026, à revérifier. **Done** = à confirmer puis `done` sans pitch. Les autres lignes
se pitchent. Taille entre parenthèses.

### Déjà là (à confirmer)
Extract video clips, sources (Add video, Add URL, chaîne surveillée, lives), Find clips about… avec
preuves · Clip editor (transcript, fillers, pauses, trim) · style et correction des sous-titres ·
reframe et versions par réseau · brand kit, B-roll, musique · studio sound, doublage, overdub
verrouillé · score, Why this moment, Track record · couverture du clip · autorisations, quota de 5 ·
Send to Atlas · hook trial, recut · ⌘K et Chat · labels d'assets et recherche (chez Atlas) · licences
et remplaçant · `pickVisual` · Publish this asset (une image) · picker du composer (photos) · options
YouTube (catégorie, tags, playlist, made for kids, privacy) et TikTok (comments, duets, stitches,
branded content) · Instagram reel + Also share to feed · indicators vidéo chez Iris.

### Library : stockage et organisation
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Upload** photos et **vidéos**, drag and drop | Partial : `accept="image/*"` | Juno reçoit tout ; une image est taguée et décrite, une vidéo longue devient aussi une source à découper (Act, journal) (M) |
| **Folders / subfolders / rename** | Missing | Juno classe par pilier, produit, campagne (Act, Undo) ; Sam renomme et déplace (M) |
| **Move to a folder** | Missing | En sélection ; Juno propose le dossier (S) |
| **List view**, tailles de vignettes | Partial : grille seule | (S) |
| Filtres **Asset type, Creator, Used / Unused** | Partial : tag seul | Juno signale les médias jamais utilisés qui méritent un post (Suggest vers Atlas) (S) |
| **Sort** (Name, Oldest / Newest, Size) | Missing | (S) |
| **Asset details** (creator, date, size, type) | Partial : Rights, Used, Added, Tags | Juno remplit les champs (S) |
| **Notes** (description) | Missing | Juno écrit une ligne de contexte (qui, où, produit), éditable (S) |
| **Alternative text** sur l'asset | Partial : par visuel dans le composer | Juno l'écrit à l'upload (Act) ; Atlas le reprend (S) |
| **Edit image (crop)** | Missing | Juno recadre par réseau au moment du post ; Sam ajuste (M) |
| **Asset used by… / View this post**, historique | Partial : compteur | Posts cliquables + journal de Juno (S) |
| **Download** | Missing | (S) |
| **Recycle bin** (30 jours), Restore, Delete permanently | Missing | Juno propose d'archiver l'expiré ou l'inutilisé (Draft) ; la suppression définitive reste humaine (M) |
| **Bulk** (Move, Add labels, Delete, Restore, Publish) | Missing dans Media | Motif de sélection §6.0 (M) |
| **Publish** plusieurs images / une vidéo | Partial : une image | Plusieurs images → carrousel ; un clip → post vidéo (S) |
| Clips et vidéos dans le **picker du composer** | Missing | Avec leur version par réseau → contrat lu par Atlas (S) |
| **Video conversion** | Missing | Juno convertit à l'import (Act, une ligne de journal) (S) |
| **Upload errors** nommées | Partial | Juno propose la correction (conversion, compression) (S) |
| **Canva, Google Drive** | Dropped-avant (#179) | Re-pitchable changé de nature : Juno importe, tague et range (M) |

### Vidéo dans Publishing
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Upload video** dans le composer | Missing (`Composer.tsx:246-253,540`) | Toute vidéo passe par Juno (versions, sous-titres, couverture) avant qu'Atlas programme (Draft) → coordonner avec Atlas (M) |
| **Cover / thumbnail** sur le post | Partial : clip seulement (`Editor.tsx:605-635`) | Juno choisit (Act, au cran de reframe) ; Atlas l'affiche (S) |
| **Subtitles** `.srt` joints au post | Partial : téléchargeables, pas joints | Un `.srt` par langue (Act) (S) |
| YouTube **Notify subscribers, Embeddable, License** | Missing (`composerModel.ts:65-72`) | Défauts du Playbook → demande à Atlas (composer) (S) |
| TikTok **privacy level** (libellés officiels) | Partial : « Friends / Only me » | Aligner → demande à Atlas (S) |
| **Specs vidéo par réseau** (durée, ratio, fps, poids) | Partial : règle maison 15–60 s (`model.ts:299`) | Juno vérifie chaque version, corrige seule (Act), nomme l'impossible (M) |
| Réseaux **sans vidéo** (LinkedIn perso, Google Business) | Missing | Écartés avec la raison (S) |
| **1 vidéo par post**, pas de mélange image / vidéo | Missing | Règle du composer (S) |
| **Aperçu vidéo** par réseau (composer, calendrier) | Partial : « No video » (`Previews.tsx:141,229`) | Atlas affiche la version et la couverture de Juno (demande N1 encore ouverte) (S) |

### Rapports vidéo (écran Juno, chiffres Iris)
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| YouTube **Subscribers** (total, gained, lost) | Missing | Iris garde les chiffres ; Juno lit « abonnés gagnés par clip » → demande à Iris (M) |
| YouTube **Views, Watch time, Average time watched** | Missing sauf une alerte | Juno relie la chute au moment du transcript (M) |
| YouTube **playlist adds / removes** | Missing | Lecture seule (S) |
| TikTok **Views, Reach, Engagement, Likes, Comments, Shares** | Partial : vues et ER affichés (`video/Page.tsx:332`) | Mêmes chiffres partout (S) |
| TikTok **completion rate, watched fully, replays** | Partial (bug 5) | Juno montre où l'on décroche et propose un recut (M) |
| **Reels** | Partial : comparaison Reels / carrousels | Juno en tire la longueur idéale (S) |
| Section **Video** d'un rapport d'Iris | Missing dans `insights/studio.ts` | Écrite par Juno à la demande d'Iris (S) |
| **Recommendations** (complétion par type) | Missing | Juno propose une règle au Playbook (« clips under 30 s… ») (Draft) (S) |
| Post vidéo publié › **Reports & ROI** | Partial : portée et ER | Vues, complétion, vues complètes (S) |

## Hors sujet (`out`)
Barre de stockage et quotas (pas de facturation) · limites techniques (200 par sélection, 4 niveaux)
· vues vidéo payantes et rapports Ads (§14) · Competitors › Video views (Echo) · queues, import CSV,
slideshow TikTok, rappel mobile (Atlas) · Pinterest et Google Business (absents de `PUBLISH_NETWORKS`)
· source audio d'Archie · rendu réel d'un clip (§14).

## Relais
- Atlas : lit `libraryOf` / `pickVisual`, affiche couverture et version vidéo, options vidéo du composer.
- Iris : chiffres vidéo (abonnés, watch time), section Video du Studio.
- Sage : le brand kit reste à toi (`video/BrandKit.tsx`) et devient l'identité visuelle de toute la
  marque ; Sage l'affiche dans le Playbook, Atlas le lit pour ses visuels.
