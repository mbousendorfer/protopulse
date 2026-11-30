# Parité Agorapulse — Atlas (Publishing · Archie)

> Lis d'abord `design-plans/parity/_common.md` (méthode, pitch, Git, propriété, garde-fous).
> Ce fichier ne donne que ton périmètre. Port **5182** (`protopulse-atlas`). Branches
> `claude/parity-atlas-*`, commits et PR préfixés `Atlas: …`.

## Périmètre
- Tout le module **Publishing** d'Agorapulse : calendrier et ses vues, composer, brouillons, queues,
  approbation de publication, calendriers partagés, labels de publication, posts publiés et échoués.
  **Sauf la médiathèque** (Library › assets), qui passe à Juno (voir « Transfert » plus bas).
- Le module **Archie**, hors Playbooks (à Sage) et hors Extract video clips (à Juno) : chats de
  génération, drafts, topic feed. Dans Protopulse, Archie = Publishing › Ideas + Chats avec Atlas ;
  les sujets du topic feed sont **produits par Echo** et affichés par toi dans Ideas.

Référence : skill `agorapulse-product`, `references/modules/publishing.md`,
`references/modules/archie.md`, `references/domain-model.md`. La parité du composer a déjà été
livrée (PR #179, `design-plans/composer-parity-prompt.md`) : ne la refais pas, ferme ses restes.

Test visé : un SMM habitué à Publishing et Archie retrouve chaque vue du calendrier, chaque geste de
brouillon, de file, d'approbation et de post publié, et voit qu'Atlas remplit, range, route et
corrige à sa place.

Dossiers : `src/features/publishing/` (Page, Composer, ComposerParts, composerModel, Previews, Bulk,
Ideas, ideasModel, Plan, QueuesTab, queues, slots, labels, links, approvals, failures, checks,
guards, notes, formats, accounts, copilot, slice, agent.tsx, script.ts), `src/data/publishing.ts`,
`src/data/ideas.ts`, bloc Atlas de `src/data/agents.ts`. Chats appartient à Admin : tout ce qui
touche à `src/features/chats/` (pièce jointe, cartes de brouillon) passe par une demande.

## Transfert de la médiathèque à Juno
L'onglet Media (`Page.tsx:405-492`), `media.ts`, `visuals.ts`, `Media`/`MEDIA`
(`data/publishing.ts:182-207`), `s.publishing.uploads`, `mediaTags` et les actions `publishing/upload`,
`publishing/mediaTags`, `publishing/swapMedia` passent à Juno. **Ne touche plus à ces fichiers** :
Juno ouvre la PR de transfert et expose `libraryOf` / `pickVisual` en lecture. Tu gardes le picker du
composer, la carte « Missing visual » (Juno y répond) et les options vidéo du composer.

## À corriger d'abord (sans pitch)
1. **Bulk Approve programme des posts qui attendent quelque chose** : `Bulk.tsx:117` rend
   approuvables tous les posts `needs`, `slice.ts:380-383` les passe Scheduled sans régler leur carte
   Desk. `p-sale` part avec « code [code] », `p-repair` sans visuel, `h-code` / `h-visual` restent
   ouvertes.
2. **Duplicate garde des champs propres à l'original** (`slice.ts:407`) : `account`, `queue`,
   `format`, `approval`, `failure`, `alone`. Un post Fernway Repair dupliqué vers TikTok s'affiche
   « Fernway Repair · TikTok » ; la copie peut occuper le créneau de file de l'original ; un format
   `carousel` reste sur un réseau qui ne l'a pas.
3. **Assign to n'est jamais relu** (`Composer.tsx:101,195`) : ni dans le panneau (`Bulk.tsx:363-375`),
   ni en filtre (`labels.ts:21`), ni en action groupée.
4. **New post depuis Ideas renvoie au calendrier** (`Page.tsx:49`, `:85`) : Sam perd sa place.
5. **Code mort et suivi faux** : `publishing/delete` (`slice.ts:175`) sans appelant ni Undo ; le Go A1
   « Run a content test » (`atlas-wave2-backlog.md`) n'est pas construit ; la catégorie de brouillon
   du lot 3 §9 de #179 n'existe pas alors que B1 est noté fait. Corrige les statuts des backlogs.
6. **YouTube sans vidéo** : une photo satisfait `NEEDS_MEDIA` (`checks.ts:5`) ; bloquer et proposer
   un clip de Juno.

## Checklist de parité
État au 30/11/2026, à revérifier. **Done** = à confirmer puis `done` sans pitch. Les autres lignes
se pitchent. Taille entre parenthèses.

### Déjà là (à confirmer)
Week, Month, List views · sélecteur de profils · filtres status, label, campaign, pillar, author,
profile · best time (Iris) et `atlas-slot` en Act · composer complet (#179 : Profiles / Queue,
légende par réseau, emoji, hashtags, mentions, limites, writing assistant, 10 médias, alt text, lien
UTM et carte, options par réseau, X thread, first comment, Schedule / Publish now / Add another time
/ Add to queue / Save draft / Send for approval, labels, campagne, Comments, History, Discard
changes?) · Duplicate · files et créneaux modifiables, `atlas-fill` · Send for approval, Claire
simulée (Approve / Request changes), Sam approuve en Needs you, Desk et lot · labels sur un post,
bulk, « No label », Atlas étiquette ce qu'il écrit · panneau du post publié (aperçu, Properties,
Reports & ROI, Conversation, History) · Failed + Retry (lien refusé par X) · Ideas (« Why Atlas
suggests this », preuves, Ignore / Restore, versions) · programmation groupée d'idées.

### Calendrier
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Grid view** (Instagram) | Missing | Atlas propose un ordre du feed (alternance formats et visuels) (Suggest) (M) |
| Saut à une date / un mois | Partial (`Page.tsx:150-153`) | (S) |
| **Publishing timezones** par profil | Dropped-avant (B11 later) ; fuseau du navigateur seul | Re-pitchable changé de nature : Atlas programme dans le fuseau du profil, « 18:30 Paris · 17:30 London » (M) |
| Filtres **search, post type, notes on/off, organic/paid, post origin, link tracking** | Missing | Aussi en ⌘K : « unlabelled LinkedIn videos » (S) |
| **Day timeline** (panneau d'un jour) | Missing : le clic ouvre la semaine (`Page.tsx:219`) | Posts, notes et lecture d'Atlas sur la journée (S) |
| **Drag & drop** sur une heure | Partial : au jour seulement (B8 later) | Atlas commente le créneau, refuse un 4e post (S) |
| **Calendar notes** colorées, par profil | Partial (`notes.ts`) | Profils et couleur ; Atlas vide les jours calmes (S) |
| **Export** CSV du calendrier | Missing | (S) |

### Composer (restes de #179)
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Couverture vidéo** | Missing | Juno la choisit, Atlas l'affiche (relais Juno) (S) |
| **Assign to** réel | Partial (bug 3) | Atlas assigne selon le Playbook (SAV → Léo) (Act) (S) |
| **Upload vidéo** dans le composer | Missing : images seules (`Composer.tsx:540`) | La vidéo passe par Juno (versions, sous-titres) avant programmation → coordonner avec Juno (M) |

### Brouillons
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Drafts** en table groupée | Partial : cartes dans Ideas (`Ideas.tsx:328-371`) | Atlas trie : prêts / à compléter / créneau passé (Draft) (S) |
| **Draft categories** (grouper, déplacer, créer, supprimer) | Missing | Atlas range par pilier ou campagne (Act) ; Sam renomme (S) |
| **Drafts without profile** | Missing : `Post.network` obligatoire (`data/publishing.ts:19`) | Atlas propose les réseaux au moment de programmer (Suggest) (S) |
| Bulk **Move to category** | Missing | (S) |
| **Bulk import from CSV** | Dropped-avant (B12 later) | Re-pitchable changé de nature : Atlas vérifie chaque ligne (plafond, Playbook, médias, specs) et rend « Schedule 18 of 20 » (Draft) (M) |

### Queues
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Create / delete queue** | Dropped-avant (later) | Atlas propose une file quand un pilier revient à heure fixe (Draft) (S) |
| **Ajouter / retirer un créneau** | Missing (`QueuesTab.tsx:30-37`) | (S) |
| **Pause / activate a queue** | Missing | Atlas met une file en pause pendant une alerte (S) |
| **Liste de contenu** (ordre, re-queue) | Partial : réserve recyclée seule (`queues.ts:33-37`) | Atlas entretient la réserve depuis Ideas et les top posts ; Sam réordonne (Draft) (M) |

### Approbation
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Force approve / force reject** | Missing : rien en To approve (`Bulk.tsx:255-256`) | Journal et Undo (S) |
| **Approval workflows multi-étapes** (all / any, approbateurs) et leur réglage | Missing | Atlas déduit le circuit des escalades du Playbook et le propose ; Sam valide ; puis routage seul (Draft) (M) |
| Filtres **Assigned to me**, **Rejected** | Missing / Partial | (S) |
| **Mandatory labels** | Missing | Atlas pose le label obligatoire (Act) ; sinon la readiness line bloque (S) |
| Jeu de labels **partagé avec l'Inbox** | Partial : `knownLabels` sans lien avec Nova (`labels.ts:5-7`) | Un seul jeu, tenu par Admin → lire le contrat (S) |

### Calendriers partagés
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Shared calendar** (profils, viewers externes) + **approbation et commentaires externes** | Missing | Atlas prépare la vue de lecture pour Claire ou un partenaire (posts à valider, notes publiques) et relance (Draft). À pitcher en disant la frontière avec §14 (pas d'agence) (L) |

### Posts publiés et échoués
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| Post publié → **ses commentaires dans l'Inbox** | Missing | Lien vers la vue By post de Nova ; Atlas résume les commentaires (S) |
| **Supprimer un post publié** (avertit, retire l'élément Inbox) | Partial : sans avertissement | (S) |
| **Failed** : autres causes (token, média trop lourd) | Partial : une cause scriptée | À trancher au pitch (S) |
| **Publish now** depuis la liste ou le panneau | Partial | (S) |

### Archie
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Batch from a source** (document, URL, texte, audio → « Extract ideas ») | Missing : Chats n'a pas de pièce jointe | Sam dépose une source ; Atlas en tire des idées sourcées dans Ideas (Suggest) → demande à Admin pour la pièce jointe (L) |
| **Use top performing posts** (classés par métrique et période) | Partial : Recycle it par post | Atlas classe par la métrique demandée et propose 3 reprises (S) |
| **Drafts panel** All / **Needs fixes**, Save as drafts groupé | Partial | Atlas corrige seul le sûr, isole le reste dans « Needs fixes » (Draft) (S) |
| Par brouillon de chat : **Save as draft, Assign, Edit in composer** | Partial (`chats/Thread.tsx:128-135`) | → demande à Admin (S) |
| **Refine / Reference** (@ une source, une idée, un post) | Partial | (M) |
| **Quality scores** + vote | Partial : confiance + Playbook check | Score de Sage (contrat) affiché sur chaque brouillon (S) |
| **Topic feed** groupé par âge, filtres par état et source | Partial : Ideas sans groupement ni filtre par source | Sujets produits par Echo (`topicsOf`) affichés dans Ideas (S) |
| **Use in chat** | Partial | Passage vers un fil Chats avec l'idée en contexte (S) |
| **For later**, état **Updated** | Partial | (S) |

## Hors sujet (`out`)
Médiathèque (Juno) · Playbooks Archie (Sage) · Extract video clips (Juno) · Generate AI Image (agent
Creative, §14) · crédits IA, knowledge sources, plan Archie standalone · rôles et feature locks
(Admin) · Pinterest, Google Business, Bluesky, groupes Facebook, LinkedIn personnel, Canva, Drive,
sondages, ciblage (exclus par #179) · boosts (Iris) · calendriers partagés personnalisés et agence
(§14) · PulseLink in bio (à confirmer avec l'humain au pitch) · statuts internes du backend.

## Relais
- Juno : médiathèque (`libraryOf`, `pickVisual`), couverture et `.srt`, upload vidéo.
- Echo : `topicsOf` pour le topic feed. Iris : `bestSlotOf` à lire.
- Nova : vue By post, jeu de labels. Sage : score Playbook check, « Share with advocates ».
- Admin : pièce jointe et cartes de brouillon dans Chats, jeu de labels unique.
