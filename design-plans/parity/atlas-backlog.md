# Atlas — backlog de parité (Publishing · Archie)

Revérifié dans `main` le 30/11/2026. Valeur pour le test : 3 = un SMM Agorapulse le cherche dans les 45 minutes,
1 = rare. Statuts : `fix` (à corriger d'abord, sans pitch) · `done` · `to pitch` · `go` · `later` · `dropped — raison`
· `out — raison`.

## À corriger d'abord
| # | Zone | Bug | État | Statut |
|---|---|---|---|---|
| F1 | Approbation | Bulk Approve programmait des posts qui attendent un code, un visuel ou une vidéo, sans régler leur carte | `waitsFor` (`approvals.ts`), `bulk` (`slice.ts`) : seuls les posts qui n'attendent qu'un oui partent, leur carte Desk se règle, Undo la remet | done |
| F2 | Brouillons | Duplicate gardait profil, file, format, approbation, échec, fenêtre d'envoi | `duplicateTo` (`slice.ts`) : Atlas re-route le profil, garde le format seulement si le réseau l'a | done |
| F3 | Composer | Assign to jamais relu | Ligne « Assigned to » éditable dans le panneau, filtre « Assigned to » (Me, Nobody), action groupée Assign, journal + Undo | done |
| F4 | Navigation | New post / Edit depuis Ideas renvoyait au calendrier | Le composer s'ouvre au-dessus de la page d'origine (`state.from`) et y revient | done |
| F5 | Suivi | `publishing/delete` mort ; A1 et catégorie de brouillon notés à tort | Action supprimée ; statuts corrigés dans `agent-depth/atlas-backlog.md` (B1) et `atlas-wave2-backlog.md` (A1) | done |
| F6 | Composer | YouTube acceptait une photo | `needsVideo` (`checks.ts`) : bloque, propose le clip de Juno ; seeds p-22, n-07, n-b07 corrigés ; brouillons d'idées YouTube attendent un clip | done |

## Déjà là (vérifié)
| # | Zone | Capacité Agorapulse | État | Statut |
|---|---|---|---|---|
| K1 | Calendrier | Week, Month, List views | `Page.tsx` (Seg calview) | done |
| K2 | Calendrier | Sélecteur de profils, filtres status, label (+ No label), campaign, pillar, author, profile | `CalendarFilters` (`Page.tsx`), `labels.ts` | done |
| K3 | Calendrier | Best time (Iris) et déplacement Atlas en Act (`atlas-slot`) | `BEST_SLOT`, carte « Better slot » | done |
| K4 | Composer | Composer complet de #179 | `Composer.tsx`, `ComposerParts.tsx` | done |
| K5 | Brouillons | Duplicate | `Bulk.tsx` (+ F2) | done |
| K6 | Queues | Files et créneaux modifiables, `atlas-fill` | `QueuesTab.tsx`, `queues.ts` | done |
| K7 | Approbation | Send for approval, Claire simulée, Sam approuve (Needs you, Desk, lot) | `approvals.ts` | done |
| K8 | Labels | Labels sur un post, bulk, « No label », Atlas étiquette ce qu'il écrit | `labels.ts` | done |
| K9 | Publiés | Panneau du post publié (aperçu, Properties, Reports & ROI, Conversation, History) | `PostPreview` (`Bulk.tsx`) | done |
| K10 | Échoués | Failed + Retry (lien refusé par X) | `failures.ts` | done |
| K11 | Archie | Ideas (« Why Atlas suggests this », preuves, Ignore / Restore, versions), programmation groupée | `Ideas.tsx`, `ideasModel.ts` | done |
| K12 | Approbation | Filtre **Assigned to me** | F3 (filtre Assigned to › Me) | done |

## À pitcher (tri par valeur)
`#` · Zone · Capacité (EN) · État · Version agentique · Valeur · Taille · Statut

| # | Zone | Capacité Agorapulse | État | Version agentique | V | T | Statut |
|---|---|---|---|---|---|---|---|
| C1 | Calendrier | **Day timeline** | Missing : clic jour → semaine (`Page.tsx` openWeek) | Panneau du jour : posts, notes, lecture d'Atlas de la journée | 3 | S | done |
| D1 | Brouillons | **Drafts** en table groupée | Partial : cartes dans Ideas (`Ideas.tsx`) | Atlas trie : prêts / à compléter / créneau passé (Draft) | 3 | S | done |
| D2 | Brouillons | **Draft categories** + bulk **Move to category** | Missing | Atlas range par pilier ou campagne (Act) ; Sam renomme | 3 | S | done |
| A2 | Approbation | **Force approve / force reject** + filtre **Rejected** | Missing / Partial | Sam tranche un post chez Claire ; journal, Undo | 3 | S | done |
| Q2 | Queues | **Ajouter / retirer un créneau** | Missing (`QueuesTab.tsx`) | — | 3 | S | done |
| P4 | Publiés | **Publish now** depuis la liste ou le panneau | Partial (composer seul) | — | 3 | S | done |
| P1 | Publiés | Post publié → **ses commentaires dans l'Inbox** | Missing | Lien vers la vue By post de Nova ; Atlas résume | 3 | S | go — bloqué : demande `nova-from-atlas-post-comments` |
| C4 | Calendrier | **Drag & drop** sur une heure | Partial : au jour (B8 later) | Atlas commente le créneau, refuse un 4e post | 2 | S | to pitch |
| C3 | Calendrier | Filtres **search, post type, notes, organic/paid, origin, link tracking** | Missing | Aussi en ⌘K : « unlabelled LinkedIn videos » | 2 | S | to pitch |
| C2 | Calendrier | Saut à une date / un mois | Partial (prev/next/Today) | — | 2 | S | to pitch |
| C5 | Calendrier | **Calendar notes** colorées, par profil | Partial (`notes.ts` : texte + quiet) | Atlas vide les jours calmes (existe) | 2 | S | to pitch |
| C6 | Calendrier | **Export** CSV | Missing | — | 2 | S | to pitch |
| Q3 | Queues | **Pause / activate a queue** | Missing | Atlas met une file en pause pendant une alerte | 2 | S | to pitch |
| Q1 | Queues | **Create / delete queue** | Dropped-avant (later) | Changé de nature : Atlas propose une file quand un pilier revient à heure fixe (Draft) | 2 | S | to pitch |
| Q4 | Queues | **Liste de contenu** (ordre, re-queue) | Partial : réserve recyclée (`queues.ts`) | Atlas entretient la réserve depuis Ideas et les top posts ; Sam réordonne | 2 | M | to pitch |
| AP1 | Approbation | **Mandatory labels** | Missing | Atlas pose le label obligatoire (Act) ; sinon blocage | 2 | S | to pitch |
| AP2 | Approbation | **Approval workflows** multi-étapes (all / any) | Missing | Atlas déduit le circuit des escalades du Playbook, Sam valide, routage seul | 2 | M | to pitch |
| AP3 | Labels | Jeu de labels **partagé avec l'Inbox** | Partial (`knownLabels`) | Un seul jeu, tenu par Admin → demande | 2 | S | to pitch |
| P2 | Publiés | **Supprimer un post publié** avec avertissement | Partial : sans avertissement | — | 2 | S | to pitch |
| P3 | Échoués | **Failed** : autres causes (token, média trop lourd) | Partial : une cause | — | 2 | S | to pitch |
| D3 | Brouillons | **Drafts without profile** | Missing (`Post.network` obligatoire) | Atlas propose les réseaux au moment de programmer (Suggest) | 2 | S | to pitch |
| D4 | Brouillons | **Bulk import from CSV** | Dropped-avant (B12 later) | Changé de nature : Atlas vérifie chaque ligne et rend « Schedule 18 of 20 » (Draft) | 2 | M | to pitch |
| CM1 | Composer | **Assign to** réel par Atlas | Partial (F3 = lu) | Atlas assigne selon le Playbook (SAV → Léo) (Act) | 2 | S | to pitch |
| CM2 | Composer | **Couverture vidéo** | Missing | Juno la choisit, Atlas l'affiche (relais Juno) | 1 | S | to pitch |
| CM3 | Composer | **Upload vidéo** | Missing (images seules) | La vidéo passe par Juno avant programmation (relais Juno) | 2 | M | to pitch |
| C7 | Calendrier | **Grid view** (Instagram) | Missing | Atlas propose un ordre du feed (Suggest) | 2 | M | to pitch |
| C8 | Calendrier | **Publishing timezones** | Dropped-avant (B11 later) | Changé de nature : « 18:30 Paris · 17:30 London » | 1 | M | to pitch |
| SC1 | Partage | **Shared calendar** + approbation et commentaires externes | Missing | Atlas prépare la vue de lecture pour Claire ou un partenaire (Draft). Frontière §14 : pas d'agence | 2 | L | to pitch |
| A1 | Archie | **Run a content test** (Go wave 2, jamais construit) | Missing | Deux ouvertures, Iris lit, Atlas conclut et propose une règle | 2 | L | to pitch (re-confirmer) |
| AR1 | Archie | **Use top performing posts** | Partial : Recycle it par post | Atlas classe par métrique et propose 3 reprises | 3 | S | done |
| AR2 | Archie | **Drafts panel** All / **Needs fixes**, Save as drafts groupé | Partial | Atlas corrige le sûr, isole le reste | 2 | S | to pitch |
| AR3 | Archie | **Topic feed** groupé par âge, filtres état / source | Partial | Sujets d'Echo (`topicsOf`) dans Ideas | 2 | S | done |
| AR4 | Archie | **For later**, état **Updated** | Partial | — | 1 | S | to pitch |
| AR5 | Archie | **Quality scores** + vote | Partial : confiance + Playbook check | Score de Sage (contrat) | 1 | S | to pitch |
| AR6 | Archie | **Use in chat** | Partial | Fil Chats avec l'idée en contexte (demande Admin) | 1 | S | to pitch |
| AR7 | Archie | Par brouillon de chat : Save as draft, Assign, Edit in composer | Partial (`chats/Thread.tsx`) | Demande Admin | 1 | S | to pitch |
| AR8 | Archie | **Refine / Reference** (@ source, idée, post) | Partial | — | 1 | M | to pitch |
| AR9 | Archie | **Batch from a source** (« Extract ideas ») | Missing (pas de pièce jointe) | Sam dépose une source ; Atlas en tire des idées sourcées (demande Admin) | 2 | L | to pitch |
| X1 | Composer | Réseau **Threads** (oublié de la checklist, absent de l'exclusion #179) | Missing | — | 1 | M | to pitch |
| X2 | Collaboration | **@mentions** et commentaires **publics** (visibles sur un calendrier partagé) | Partial : commentaires internes | Avec SC1 | 1 | S | to pitch |

## Hors sujet (`out`)
Médiathèque (Juno) · Playbooks Archie (Sage) · Extract video clips (Juno) · Generate AI Image (agent Creative, §14) ·
crédits IA, knowledge sources, plan Archie standalone · rôles et feature locks (Admin) · Pinterest, Google Business,
Bluesky, groupes Facebook, LinkedIn personnel, Canva, Drive, sondages, ciblage (#179) · boosts (Iris) · calendriers
partagés personnalisés et agence (§14) · compteur « remaining posts » (quota de plan, facturation §14) · statut
`pending` et statuts internes du backend · chats : renommer, épingler, chercher (Admin, `src/features/chats/`) ·
PulseLink in bio (à confirmer au pitch).
