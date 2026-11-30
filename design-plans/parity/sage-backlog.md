# Sage — backlog de parité (Strategy · Advocacy · Playbook)

Audit du 30/11/2026 sur `origin/main` 2a70b33. Référence : skill `agorapulse-product`, `modules/advocacy.md` et la
partie Playbooks de `modules/archie.md`. Ordre : bugs, puis valeur pour le test. Taille S/M/L.

Colonnes : `# · Zone · Capacité Agorapulse (EN) · État · Version agentique · Valeur · Taille · Statut`.

## Bugs « À corriger d'abord »

| # | Zone | Capacité | État | Version agentique | V | T | Statut |
|---|---|---|---|---|---|---|---|
| B1 | Playbook | Fait Trail Week | Faux : `data/playbook.ts:54` (remise, TRAIL10, 1–7 déc.) ; `checkMessage` met TRAIL10 en liste blanche | Fait aligné sur la campagne (24 nov – 7 déc, challenge gratuit, pas de code) ; tout code est signalé ; demande à Atlas pour son Ideas | 3 | S | done |
| B2 | Stratégie | `sage-reassign` en Act | Sans effet (`data/agents.ts:386`) | `coverPaused` : agent en pause pendant une campagne live → Act déplace ses tâches ouvertes (journal, 30 min d'Undo), Draft carte Desk, Suggest carte news | 3 | M | done |
| B3 | Playbook | « Finish your Playbook » (Jour 1) | Renvoie vers des champs absents, « done » à la visite (`onboarding/day1.ts:286-290`) | Demande à Admin (`requests/admin-from-sage-finish-playbook.md`) ; les champs arrivent avec la section Brand (P1, à pitcher) | 3 | S | done (Brand) |
| B4 | Stratégie | Refus d'un plan au Desk | Supprime la campagne sans journal ni Undo (`strategy/slice.ts:349`) | `discardPlan` partagé Desk / page : journal + 10 min d'Undo qui ramène plan et carte | 3 | S | done |
| B5 | Stratégie | Ligne UTM périmée | `agent-depth/sage-backlog.md` #12 « later » | Corrigée : `utm_campaign` posé par Atlas, ROI par campagne chez Iris | 1 | S | done |

## Déjà là (vérifié)

| # | Zone | Capacité | État vérifié | Statut |
|---|---|---|---|---|
| D1 | Stratégie | Labels partagés Inbox / Publishing | `askNovaToLabel`, `labelStats` (`strategy/slice.ts`) | done |
| D2 | Stratégie | Temps forts (≈ Calendar notes) | `MOMENTS`, `raiseMoment`, bandeau Atlas (`themesOf`) | done |
| D3 | Stratégie | UTM par campagne | `publishing/links.ts:21`, ROI Iris `insights/metrics.ts` | done |
| D4 | Stratégie | Brief → plan, Approve / Request changes / Discard | `strategy/create`, `approve`, `changes`, `discard` | done |
| D5 | Stratégie | Objectif, KPI, trajectoire | `trackCampaigns`, `watchTrajectory` | done |
| D6 | Stratégie | Piliers et cadence | `strategy/pillars`, `strategy/cadence`, `pillarCheck` | done |
| D7 | Stratégie | Bilan de campagne | `endCampaign`, `recapOf`, rapport d'Iris | done |
| D8 | Playbook | Onboarding « Let's understand your brand. » | `onboarding/Playbook.tsx` | done |
| D9 | Stratégie | Concurrents (via Echo) | Listening › Competitors | done |
| D10 | Playbook | Try a message, `checkMessage` | `SharedRules.tsx`, `data/playbook.ts:100` | done |

## Advocacy (module orphelin, tout `Missing`)

| # | Zone | Capacité Agorapulse (EN) | État | Version agentique | V | T | Statut |
|---|---|---|---|---|---|---|---|
| A0 | Advocacy | Cadre : ~40 advocates seedés, onglet Advocates sous Strategy, 4 actions Sage, garde-fous | Missing | Voir `sage.md` « Forme proposée » | 3 | M | done (Advocates) |
| A1 | Campaigns | Campaigns list (Active / Draft / Archived, sort, Topic) | Missing | Sous Strategy › Campaigns, à envoyer en tête | 3 | M | done (Advocacy campaigns) |
| A2 | Campaigns | New campaign (4 étapes) | Missing | Sage prépare tout ; carte « Advocacy campaign ready » (Draft), pas de wizard | 3 | M | done (Advocacy campaigns) |
| A3 | Campaigns | Start campaign (irréversible : emails) | Missing | Draft = carte ; Act = envoi après 10 min d'Undo annoncées | 3 | S | done (Advocacy campaigns) |
| A4 | Campaigns | Audience : diffusion lists, advocates, emails en bulk | Missing | Sage choisit la liste selon le pilier ; Sam retouche | 3 | S | done (Advocacy campaigns) |
| A5 | Campaigns | Shared content Link + Suggested copies | Missing | Atlas rédige 2–3 copies par réseau dans la voix | 2 | S | done (copies écrites par Sage en attendant Atlas, demande `atlas-from-sage-advocacy-copies.md`) |
| A6 | Campaigns | Shared content Post (« Create Advocacy campaign » sur un post publié) | Missing | Sur un post d'Atlas ; Active quand le post sort → demande à Atlas | 2 | M | done (Share a post ; bouton chez Atlas : demande `atlas-from-sage-share-post.md`) |
| A7 | Campaigns | Statuts Draft / Active / Archived, archivage à la date de fin | Missing | Réutilise `closeCampaigns` | 3 | S | done (Advocacy campaigns) |
| A8 | Campaigns | Stop & archive, Delete draft, Edit | Missing | Mêmes chemins que les plans (journal, Undo) | 2 | S | à pitcher |
| A9 | Campaigns | Send reminders | Missing | Sage relance à J+2 ceux qui n'ont pas partagé (Act, une fois) | 3 | S | done (Advocacy stats) |
| A10 | Campaigns | Campaign preview (email + vue advocate) | Missing | Dans la carte d'approbation | 2 | S | à pitcher |
| A11 | Campaigns | Auto UTMs | Partial : `utm_campaign` | `utm_medium=advocacy` + source de l'advocate ; Iris attribue | 2 | S | à pitcher |
| A12 | Campaigns | Topics (onglet, CRUD) | Missing | Les piliers servent de topics | 1 | S | à pitcher |
| A13 | Campaigns | Internal notes, labels, cover | Partial : label | Note « why this campaign » écrite par Sage, cover = média de Juno | 1 | S | à pitcher |
| A14 | Campaigns | Save audience as a new distribution list | Missing | Sage le propose (Suggest) | 1 | S | à pitcher |
| S1 | Stats | Overview : Contacted · Opened · Clicks · Shares · Visits | Missing | Iris calcule, Sage affiche → demande à Iris | 3 | M | done (Advocacy stats) |
| S2 | Stats | Performance : funnel, best advocate, par réseau | Missing | Entonnoir, meilleur advocate | 2 | M | done (Advocacy stats) |
| S3 | Stats | Audience par advocate (opened, clicked, shared…), remove, tri | Missing | Table ; Sage marque les inactifs | 2 | S | done (Advocacy stats) |
| S4 | Stats | Bilan de fin avec partages et visites | Partial (bilan Sage) | La leçon devient une proposition | 2 | S | à pitcher |
| V1 | Advocates | Advocates table (email, locale, type, last contacted, participation, visits, shares, likes, comments) | Missing | Table dense §6.0 | 3 | M | done (Advocates) |
| V2 | Advocates | Create advocate / in bulk (emails) | Missing | Sage propose des candidats (Suggest) ; Sam colle des emails | 2 | M | done (Recruiting) |
| V3 | Advocates | Internal / External, transfer | Missing | Posé par Sage selon l'origine | 2 | S | done (Advocates) |
| V4 | Advocates | Invitation Pending / Confirmed, Resend | Missing | Sage relance après 3 jours (Act) | 2 | S | done (Recruiting) |
| V5 | Advocates | Edit, bulk edit, delete, add to list | Missing | Lots de Sam, Undo | 2 | S | done (Advocates) |
| V6 | Advocates | Diffusion lists (CRUD) | Missing | Listes tenues par Sage, ajouts en Act journalisés | 2 | M | done (Advocates) |
| V7 | Advocates | Locale (en/fr/es/de) | Missing | Atlas écrit dans la langue de l'advocate (`r-german`) | 1 | S | à pitcher |
| V8 | Advocates | Advocate space : name, Welcome message, Leaderboard on/off | Missing | Sage rédige le message ; Sam bascule | 1 | S | à pitcher |
| V9 | Advocates | Preview what your advocates can see | Missing | Aperçu en lecture seule | 2 | S | à pitcher |
| V10 | Advocates | Leaderboard (rang au % de partage, pas de points) | Missing | Sous Advocates ; Sage cite le top au bilan | 1 | S | done (Advocates) |

## Playbook (Archie Playbooks ↔ Shared rules)

| # | Zone | Capacité Agorapulse (EN) | État | Version agentique | V | T | Statut |
|---|---|---|---|---|---|---|---|
| P1 | Playbook | Audience and goals (business summary, audience, objective, content action, CTA URLs) | Partial : `setup.pb.brief` invisible après le Jour 1 | Section Brand dans Shared rules ; Atlas lit les CTA URLs ; débloque B3 | 3 | M | done (Brand) |
| P2 | Playbook | Voice and style + profil de voix et source | Partial : curseurs (`SharedRules.tsx:286`) | Profil et source affichés ; corrections → règles proposées | 2 | S | done (Voice) |
| P3 | Playbook | Re-analyse (site, posts, document, texte) | Partial : Jour 1 (`onboarding/model.ts:166`) | « Re-read the website » : écarts → règles proposées (Suggest) | 2 | S | done (Voice) |
| P4 | Playbook | Visual identity (couleurs, polices, logo, images) | Partial : Brand kit de Juno (`video/BrandKit.tsx`) | Le brand kit de Juno affiché dans le Playbook → demande à Juno | 1 | S | à pitcher |
| P5 | Playbook | Language | Partial : `r-german` | Champ langue dans Brand | 1 | S | done (Brand) |
| P6 | Playbook | Quality scores des contenus générés | Partial : Try a message | Score « Playbook check » sur chaque brouillon d'Atlas → contrat | 2 | S | à pitcher |
| P7 | Playbook | Competitors (section du Playbook Archie) | Partial : chez Echo | Liste d'Echo lue dans Brand (oubli de la checklist) | 1 | S | done (Brand) |
| P8 | Playbook | Galerie de plusieurs Playbooks (create, duplicate, delete) | Partial : un seul | Variante Fernway Repair : À CONFIRMER | 1 | S | à trancher |
| P9 | Playbook | Knowledge sources (Notion, Confluence…) | Partial : faits avec origine | À CONFIRMER côté Agorapulse | 1 | S | à trancher |

## Stratégie (trous existants)

| # | Zone | Capacité | État | Version agentique | V | T | Statut |
|---|---|---|---|---|---|---|---|
| T1 | Stratégie | Réallocation des tâches en Act | Missing | Livrée avec B2 | 2 | M | done (B2) |
| T2 | Stratégie | Revue mensuelle du 1er | Missing (annoncée `data/agents.ts:379`) | Livrée le 1er, déclenchable au modérateur | 2 | M | dropped — décision de l'humain au pitch (sans commentaire) |
| T3 | Stratégie | Budget de campagne (dépensé, engagé, rythme) | Missing | Boosts d'Iris imputés à la campagne | 1 | M | à pitcher |

## Hors sujet (`out`)

| Capacité | Raison |
|---|---|
| Add-on, slots, bannières de limite | Pas de facturation (§14) |
| Permissions Advocacy, éditeur de rôles | Session Admin |
| Refresh data | Les chiffres sont calculés depuis l'état, toujours à jour |
| App côté advocate (magic link, My feed, pages publiques) | Pas d'app advocate jouable ; seul l'aperçu (V9) |
| Chats, sessions, Sources / Ideas d'Archie | Remplacés par Atlas et les agents |
| Crédits IA, plan Archie standalone | Pas de facturation |
| Validation par Claire | `dropped` vague 1 (backlog #6) |
| Journal d'activité Advocacy de l'organisation | Le journal des agents (Activity, Admin) le couvre |
