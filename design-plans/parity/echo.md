# Parité Agorapulse — Echo (Listening)

> Lis d'abord `design-plans/parity/_common.md` (méthode, pitch, Git, propriété, garde-fous).
> Ce fichier ne donne que ton périmètre. Port **5184** (`protopulse-echo`). Branches
> `claude/parity-echo-*`, commits et PR préfixés `Echo: …`.

## Périmètre
Tout le module **Listening** d'Agorapulse (recherches regular et competitive, flux, sentiment,
analytique, alertes, export) **plus Analytics › Competitors** (benchmark, rapports concurrents), et
la production du **Topic Feed** d'Archie (sujets qui montent, nés des recherches). Référence : skill
`agorapulse-product`, `references/modules/listening.md`, la section Competitors de
`references/modules/analytics.md`, `references/domain-model.md`.

Test visé : un SMM habitué à Listening crée une recherche (ou une recherche concurrentielle), lit son
volume, son sentiment et ses sujets, règle une alerte et exporte un rapport, et voit qu'Echo écarte
le bruit, chiffre, alerte et transforme ce qu'elle entend en objets pour les autres agents.

Dossiers : `src/features/listening/` (Page, Needs, Overview, Manage, model, slice, tags, agent.tsx),
`src/data/listening.ts`, bloc Echo de `src/data/agents.ts`. Routes : `/listening` (Needs you),
`/listening/mentions`, `/listening/competitors`. PROMPT.md §6.5 décrit encore des onglets Searches,
Creators et Trends qui n'existent plus : à réaligner à la clôture.

## À corriger d'abord (sans pitch)
1. **Une alerte sur une recherche créée par Sam ne se déclenche jamais** : `alertValue`
   (`model.ts:115`) filtre `m.search === a.subject` alors que `searchMentions` (`model.ts:195`) passe
   par `inSearch`. Au même endroit, `a.condition` n'est jamais lue : « grows faster than » se comporte
   comme « gets more than ».
2. **Le cran `echo-trend` n'a aucun effet** : `handTrend` (`slice.ts:141`) ne lit pas `actionOf`, aucun
   battement ne passe une tendance à Atlas.
3. **Les filtres de Mentions ignorent un changement d'URL** : `show` et `product` lus une fois au
   montage (`Page.tsx:311-312`) ; ⌘K « negative mentions » et le déclencheur `ev-spike` ne changent
   rien si on est déjà sur la page.
4. **Mentions Web et Reddit : cul-de-sac.** « Reply » et « Ask Nova to reply to N »
   (`Page.tsx:415`, `Needs.tsx:116,234,254`) sont proposés mais Nova les saute (`MENTION_NET`,
   `slice.ts:69`) ; elles restent dans Needs you. Proposer ce qui marche (Mark seen, Hand to Atlas,
   View on network).
5. **⌘K et Chat se contredisent sur les concurrents** : la barre lit `eventsOf`, le Chat lit
   `s.handoffs` (`agent.tsx:108`) ; la réplique d'Atlas sur Peakline est écrite en dur (`:112`).

## Checklist de parité
État au 30/11/2026, à revérifier. **Done** = à confirmer puis `done` sans pitch. Les autres lignes
se pitchent. Taille entre parenthèses.

### Déjà là (à confirmer)
Search slots « N of 15 » appliqués à la création et à la reprise · nom, édition, Discard, pause,
suppression (avec Undo) · synchronisation « Collecting n% » · Unseen count, Mark as seen, Mark all as
seen · panneau de détail avec précédent / suivant · filtre Sentiments · Change sentiment (unité et
lot) · Reply via Nova · Share of voice (6 semaines) · alertes par recherche évaluées à chaque
battement (fiche Echo › Alerts) · CSV des mentions · Competitors dashboard, onglet Competitors par
réseau, add / remove competitor, quota « 4 of 6 », métriques benchmark · intents ⌘K et Chat
(mentions, creators, benchmark, competitor).

### Accueil et recherches
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Your searches** (une carte par recherche : Volume, Engagement, Sentiment score, 7 j) | Partial : volume et statut dans la feuille Manage searches (`Page.tsx:480`) | Echo résume chaque recherche et nomme ce qui bouge ; Sam ne lit que les écarts (S) |
| Infoboxes d'erreur (token expiré, quota atteint) | Missing | Echo voit la recherche arrêtée et lève « reconnect » (Suggest) (S) |
| Au plafond de slots | Done (refus) | Echo propose la recherche la moins utile à mettre en pause (Suggest) (S) |
| **Search type** : Regular / **Competitive listening search** | Missing : s5–s8 sont des recherches ordinaires (`data/listening.ts:253-256`) | Ajouter un concurrent crée sa recherche concurrentielle (Act, Undo) (M) |
| **Competitive builder** (Your brand + Competitor #n, mots-clés, exclusions) | Missing | Echo pré-remplit marque et concurrents depuis le Playbook ; Sam valide (Draft) (M) |
| **Keyword groups** (include / exclude, any / all, plusieurs groupes) | Partial : une liste en OR + un champ Exclude (`model.ts:189`) | Echo propose d'affiner depuis le bruit (« add NOT trail? ») (Suggest) (S) |
| Types **Keyword / Mention / Hashtag** | Partial : `@` et `#` retirés au matching (`model.ts:192`) | Echo type chaque terme et l'explique (S) |
| **Advanced query** (AND / OR / NOT) | Missing (F3 later) | Echo écrit la requête depuis une phrase ; Sam valide (Draft) (M) |
| **Sources** (réseaux, News, Blog, Forum) | Missing, alors que l'InfoPop les annonce (`Page.tsx:491`) | Sources par défaut choisies et expliquées ; Sam coche (S) |
| Filtres **country & language** | Missing (F3 later) | Echo les déduit des mentions (Suggest) (S) |
| **Search screening / Topic focus** (PASS / REJECTED, Include, Screen this item) | Partial : Hide manuel seulement (`Page.tsx:383`) | Echo écarte le hors-sujet (Act), affiche « 30% screened » ; Include avec Undo (M) |

### Search view et flux
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Search view** (Edit search, Manage alerts, Export depuis la vue) | Partial : ligne de portée et InfoPop (`Page.tsx:363-368`) | Lecture d'Echo + quatre chiffres nommés ; Edit et alerte à un clic (S) |
| Filtre **période** | Missing | Echo choisit la fenêtre utile (24 h en pic, 7 j sinon) ; Sam la change (S) |
| Filtres **Networks**, **Competitors** | Missing dans Mentions (`Page.tsx:345`) | (S) |
| Tri **Oldest / Engagement** | Partial : Newest seul (`Page.tsx:326`) ; pas d'engagement sur une mention | Défaut « needs you » puis portée (S) |
| **Mark as unseen** | Partial : via l'Undo seulement | (S) |
| **See translation** | Missing | Echo traduit d'office (Act), l'original à un clic (S) |
| **View on network** | Missing | (S) |
| Change sentiment → apprentissage | Partial : manque Undefined ; le journal dit « Echo learns », rien n'apprend | La correction nourrit une règle du Playbook (S) |
| Mentions X : **Like, Repost** | Missing | Echo aime les mentions positives selon une règle (Act, Undo) ; Repost en Draft (S) |
| **Review / Reviewed** | Partial : replied / handed / seen | Ce qu'Echo classe seule compte comme traité (Act) (S) |
| Clic sur un point de graphe ou un mot pour filtrer | Dropped-avant (séries refusées) | Re-pitchable seulement changé de nature |

### Analytique Listening
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Engagement** des mentions | Missing | Echo chiffre et nomme ce qui le porte (S) |
| **Sentiment score** (0–100, par recherche) | Partial : MoodBar % sur 7 j (`Overview.tsx:20`) | Score nommé avec la lecture d'Echo (S) |
| **Conversation trends** (word cloud) | Partial : un seul mot (`model.ts:200-229`) | Les 3 sujets qui montent ; un clic filtre le flux (S) |
| **Unique authors** | Missing (`Page.tsx:365`) | (S) |
| **Total volume breakdown** (competitive) | Partial : part de voix seulement | Volume par concurrent (S) |
| Volume en série | Dropped-avant (F2) | — |

### Alertes et export
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| Métrique **positive volume** et conditions réelles | Partial (bug 1) | (S) |
| **Sensitivity** small / medium / large (vs moyenne du mois) | Missing : seuils absolus | Echo propose le seuil depuis l'historique (« 3× your average ») (Suggest) (S) |
| Liste des alertes levées, **N unseen alerts**, See metrics | Partial : une alerte = une carte Desk | Historique sur la recherche, avec ce qu'Echo a fait (S) |
| **Export search** (PDF, sections choisies) | Missing (F9 later) ; CSV Done | Echo rédige le rapport Listening (Draft) ; Sam télécharge ou le partage à Claire (M) |

### Competitors et liens transverses
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Suggested competitors** | Missing | Echo propose les marques que l'audience cite avec Fernway (Suggest → Start watching) (S) |
| **Période et comparaison** du benchmark | Missing : 30 j fixes | (S) |
| Rapport concurrents **CSV / planifié** | Partial : section Benchmark chez Iris (`insights/studio.ts:133`) | Echo fournit, Iris écrit ; CSV → demande à Iris (S) |
| **Topic Feed** (To review / Used / Ignored) né de recherches | Partial : TRENDS seedées (`Needs.tsx`) | Les sujets naissent des recherches et passent à Atlas selon `echo-trend` ; Atlas les affiche dans Ideas (M) |
| Widgets Listening de **Report Studio** | Partial : sentiment et part de voix chez Iris (`studio.ts:103`) | Section « Listening » chez Iris lue dans `model.ts` → demande à Iris (S) |
| Mention → **Inbox** | Partial (F6 later) : conversations virtuelles chez Nova | Contrat `inbox/ingest` de Nova (M) |

## Hors sujet (`out`)
Lock screens, trial, add-ons et prix des slots (pas de facturation ; le plafond reste un garde-fou)
· quotas X, quota live, budget de backfill (pas de backend) · historique 2 mois – 2 ans (F12 skipped)
· permissions granulaires Listening (Admin) · alertes et PDF par email (§14) · pool de concurrents à
l'échelle de l'organisation · flags de rollout réseau.

## Relais
- Atlas : affiche le Topic Feed dans Ideas (contrat à proposer : `topicsOf(s)`).
- Iris : section Listening de Report Studio, CSV du benchmark.
- Nova : `inbox/ingest` pour les mentions qui demandent une réponse.
- Sage : la correction de sentiment devient une règle du Playbook par `addRule`.
