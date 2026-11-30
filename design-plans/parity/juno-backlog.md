# Juno — backlog de parité (Video · Library)

Vérifié sur `main` le 30/11/2026, après #204 (médiathèque dans `src/features/library/`) et #208 (bugs).
Colonnes : `# · Zone · Capacité Agorapulse · État · Version agentique · Valeur (1–3) · Taille · Statut`.

## Bugs « À corriger d'abord »
| # | Zone | Capacité | État | Version agentique | V | T | Statut |
|---|---|---|---|---|---|---|---|
| B1 | Vidéo | Formats des posts de clip | Fixé #208 (`video/model.ts` `CLIP_FORMAT`) | — | 3 | S | done |
| B2 | Vidéo | Reel Facebook 9:16 | Fixé #208 (`NET_SPEC.facebook`) | — | 3 | S | done |
| B3 | Vidéo | Titre YouTube transmis | Fixé #208 (`options.title`) | — | 3 | S | done |
| B4 | Vidéo | Titre Shorts ≤ 100 | Fixé #208 (`shortsTitle`) | — | 2 | S | done |
| B5 | Rapports | Rétention affichée | Fixé #208 (Published, éditeur) | — | 3 | S | done |
| T1 | Library | Transfert de la médiathèque | Fait #204 | — | 3 | S | done |

## Déjà là (vérifié → done)
Extract video clips, sources, Find clips about… · Clip editor · sous-titres · reframe et versions · brand
kit, B-roll, musique · studio sound, doublage, overdub · score, Why this moment, Track record · couverture
· autorisations, quota · Send to Atlas · hook trial, recut · ⌘K et Chat · labels d'assets et recherche
(`library/Library.tsx`) · licences et remplaçant (`library/model.ts` `expiring`) · `pickVisual` · Publish
this asset (une image) · picker du composer (photos) · options YouTube et TikTok (`composerModel.ts:58-72`)
· Instagram reel + Also share to feed · indicators vidéo chez Iris. Statut : **done**.

## Library : stockage et organisation
| # | Capacité | État | Version agentique | V | T | Statut |
|---|---|---|---|---|---|---|
| L1 | Asset details + **Notes** + **Alternative text** | Partial : Rights, Used, Added, Tags (`Library.tsx`) | Juno écrit note, alt text, créateur, type, poids à l'upload (Act, journal, Undo) ; Sam édite | 3 | S | done (Go) |
| L2 | **Folders**, rename, **Move to a folder** | Missing | Juno range par pilier / produit / campagne (Act, Undo) ; Sam renomme, déplace | 3 | M | done (Go) — un niveau ; déplacer en lot avec L6 |
| L3 | **Upload** vidéos, **Video conversion**, **Upload errors** nommées | Partial : `accept="image/*"` (`Library.tsx:45`, `Composer.tsx:540`) | Juno reçoit tout, convertit (Act), nomme l'erreur et propose la correction ; une vidéo longue devient aussi une source | 3 | M | done (Go) |
| L4 | Emplacement de l'écran (Publishing › Media ou Video › Library) | Publishing › Media | — | 2 | S | done — reste dans Publishing (humain) |
| L5 | Filtres **Asset type, Creator, Used / Unused**, **Sort**, **List view** | Partial : tag seul, grille seule | Juno signale les médias jamais utilisés qui méritent un post (Suggest → Atlas) | 2 | S | done (Go) |
| L6 | **Bulk** (Move, Add labels, Delete, Restore, Publish) | Missing | Motif §6.0 (`ui/Selection.tsx`) | 2 | M | done (Go) — Move, Add a tag ; Publish attend Atlas, Delete attend L7 |
| L7 | **Recycle bin** 30 j, Restore, Delete permanently | Missing | Juno propose d'archiver l'expiré / l'inutilisé (Draft) ; définitif = humain | 2 | M | à pitcher |
| L8 | **Asset used by… / View this post**, historique | Partial : compteur | Posts cliquables + journal de Juno | 2 | S | à pitcher |
| L9 | **Publish** plusieurs images / une vidéo | Partial : une image | Plusieurs → carrousel ; un clip → post vidéo | 2 | S | à pitcher |
| L10 | Clips et vidéos dans le **picker du composer** | Missing | Version par réseau → contrat Atlas | 3 | S | à pitcher |
| L11 | **Edit image (crop)** | Missing | Juno recadre par réseau au post ; Sam ajuste | 1 | M | à pitcher |
| L12 | **Download** | Missing | — | 1 | S | à pitcher |
| L13 | **Canva, Google Drive** | Dropped #179 | Re-pitch changé de nature : Juno importe, tague, range | 1 | M | à pitcher |

## Vidéo dans Publishing
| # | Capacité | État | Version agentique | V | T | Statut |
|---|---|---|---|---|---|---|
| P1 | **Specs vidéo par réseau** (durée, ratio, fps, poids) | Partial : 15–60 s (`video/model.ts` `lengthSpec`) | Juno vérifie chaque version, corrige (Act), nomme l'impossible | 3 | M | later (humain) |
| P2 | **Upload video** dans le composer | Missing (`Composer.tsx:540`) | Passe par Juno avant qu'Atlas programme (Draft) → Atlas | 3 | M | à pitcher |
| P3 | **Cover / thumbnail** sur le post | Partial : clip seulement | Juno choisit ; Atlas l'affiche (lit `clip.cover` via `clip:<id>`) | 2 | S | à pitcher |
| P4 | **Subtitles** `.srt` joints au post | Partial : téléchargeables | Un `.srt` par langue (Act) | 2 | S | à pitcher |
| P5 | YouTube **Notify subscribers, Embeddable, License** | Missing (`composerModel.ts:65-72`) | Défauts → demande Atlas | 1 | S | à pitcher |
| P6 | TikTok **privacy level** libellés officiels | Partial : Public / Friends / Only me | Aligner → demande Atlas | 1 | S | à pitcher |
| P7 | Réseaux **sans vidéo** | Missing | Écartés avec la raison | 1 | S | à pitcher |
| P8 | **1 vidéo par post** | Missing | Règle du composer → Atlas | 1 | S | à pitcher |
| P9 | **Aperçu vidéo** par réseau | Partial : « No video » (`Previews.tsx:141,229`) | Atlas affiche version + couverture | 2 | S | à pitcher |

## Rapports vidéo
| # | Capacité | État | Version agentique | V | T | Statut |
|---|---|---|---|---|---|---|
| R1 | TikTok **completion, watched fully, replays** | Partial : rétention seule (#208) | Juno montre où l'on décroche, propose un recut | 3 | M | done (Go) |
| R2 | YouTube **Views, Watch time, Average time watched** | Missing | Juno relie la chute au transcript | 2 | M | à pitcher |
| R3 | **Recommendations** (complétion par type) | Missing | Règle Playbook proposée (Draft) | 2 | S | à pitcher |
| R4 | TikTok **Views, Reach, Engagement, Likes, Comments, Shares** | Partial : vues, ER | Mêmes chiffres partout | 2 | S | à pitcher |
| R5 | **Reels** | Partial | Longueur idéale | 1 | S | à pitcher |
| R6 | Section **Video** d'un rapport d'Iris | Missing (`insights/studio.ts`) | Juno l'écrit → Iris | 2 | S | à pitcher |
| R7 | Post vidéo › **Reports & ROI** | Partial | Vues, complétion, vues complètes | 1 | S | à pitcher |
| R8 | YouTube **Subscribers** | Missing | → demande Iris | 1 | M | à pitcher |
| R9 | YouTube **playlist adds / removes** | Missing | Lecture seule | 1 | S | à pitcher |

## Hors sujet (`out`)
Barre de stockage et quotas (pas de facturation) · limites techniques (200 par sélection, 4 niveaux) · vues
payantes et rapports Ads (§14) · Competitors › Video views (Echo) · queues, CSV, slideshow TikTok, rappel
mobile (Atlas) · Pinterest et Google Business (absents de `PUBLISH_NETWORKS`) · source audio d'Archie ·
rendu réel d'un clip (§14).
