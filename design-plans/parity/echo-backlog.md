# Echo — backlog de parité (Listening + Competitors)

> Gabarit : `design-plans/parity/_common.md`. Revérifié sur `main` le 30/11/2026 (après #202).
> Statuts : `todo`, `pitched`, `doing`, `done (PR)`, `later`, `dropped — raison`, `out — raison`.
> Valeur pour le test : 3 = le testeur Listening le cherche dans les 45 minutes, 1 = rarement.

## À corriger d'abord (sans pitch)

| # | Zone | Bug | Statut |
|---|---|---|---|
| B1 | Alertes | Alerte sur une recherche créée par Sam jamais levée (`alertValue` filtrait `m.search`), « grows faster than » lu comme « gets more than » | done (PR fixes) |
| B2 | Tendances | Cran `echo-trend` sans effet : Suggest note, Draft demande, Act passe la tendance à Atlas (événement et battement), Undo retire le brouillon | done (PR fixes) |
| B3 | Mentions | Filtres Sentiment / Produit lus une fois au montage : ils suivent maintenant l'URL (⌘K, Desk, spike) | done (PR fixes) |
| B4 | Mentions | Web et Reddit : plus de « Reply » ni « Ask Nova » ; Hand to Atlas (flux) ou Mark seen (Needs you) ; l'alerte presse renvoie vers ses mentions | done (PR fixes) |
| B5 | ⌘K / Chat | Concurrents : ⌘K et Chat lisent les mêmes `openEvents` ; Atlas cite le brouillon que la carte Desk recevrait | done (PR fixes) |

## Checklist

| # | Zone | Capacité Agorapulse (libellé EN) | État sur main | Version agentique (qui, cran) | Valeur | Taille | Statut |
|---|---|---|---|---|---|---|---|
| D1 | Recherches | Search slots « N of 15 », création et reprise | Done : `slice.ts` searchSave / searchToggle, garde-fou g3 | — | 3 | — | done |
| D2 | Recherches | Name, Edit, Discard, pause, Delete search (Undo) | Done : `Page.tsx` ManageSearches / SearchForm | — | 3 | — | done |
| D3 | Recherches | Sync « Collecting n% » | Done : `model.ts` searchVolume | — | 2 | — | done |
| D4 | Flux | Unseen count, Mark as seen, Mark all as seen | Done : `model.ts` unseenNeeds, `Page.tsx` « Mark N as seen » | — | 2 | — | done |
| D5 | Flux | Panneau de détail précédent / suivant | Done : `Page.tsx` Sheet nav | — | 2 | — | done |
| D6 | Flux | Filtre Sentiments | Done (B3) | — | 3 | — | done |
| D7 | Flux | Change sentiment (unité et lot) | Done : op `sentiment` | — | 3 | — | done |
| D8 | Flux | Reply via Nova | Done (B4 : réseaux connectés seulement) | — | 3 | — | done |
| D9 | Competitors | Share of voice (6 semaines) | Done : `model.ts` sovTrend, Profile | — | 2 | — | done |
| D10 | Alertes | Alertes par recherche évaluées à chaque battement (Echo › Alerts) | Done (B1) | — | 3 | — | done |
| D11 | Export | CSV des mentions | Done : `Page.tsx` exportCSV | — | 1 | — | done |
| D12 | Competitors | Dashboard, onglet par réseau, add / remove, quota « 4 of 6 », métriques | Done : Benchmark, NetworkBench, Manage, g2 | — | 3 | — | done |
| D13 | ⌘K / Chat | Intents mentions, creators, benchmark, competitor | Done (B5) | — | 2 | — | done |
| A1 | Accueil | **Your searches** (Volume, Engagement, Sentiment score, 7 j) | Partial : volume et statut dans la feuille Manage searches (`Page.tsx:480`) | Cartes « Your searches » en tête de Mentions : volume 7 j, Engagement (part de portée stable par mention, rapportée au volume), Sentiment score 0–100 ; Echo met devant celles qui bougent (≥ 10 pts sur 24 h, 2 négatives min. pour une baisse) et nomme le mot ; calmes repliées ; ⌘K / Chat « how are my searches doing » | 3 | S | done (PR searches) |
| A2 | Accueil | Infoboxes d'erreur (token expiré, quota) | Missing | Echo voit la recherche arrêtée et lève « reconnect » (Suggest) | 1 | S | todo |
| A3 | Accueil | Au plafond de slots | Done (refus) | Echo propose la recherche la moins utile à mettre en pause (Suggest) | 2 | S | todo |
| A4 | Recherches | **Competitive listening search** | Missing : s5–s8 ordinaires (`data/listening.ts:253-256`) | Ajouter un concurrent crée sa recherche concurrentielle (Act, Undo) | 2 | M | pitched — Go 30/11 |
| A5 | Recherches | **Competitive builder** (Your brand + Competitor #n) | Missing | Echo pré-remplit marque et concurrents depuis le Playbook ; Sam valide (Draft) | 2 | M | todo |
| A6 | Recherches | **Keyword groups** (include / exclude, any / all) | Partial : OR + Exclude (`model.ts:189`) | Echo propose d'affiner depuis le bruit (« add NOT trail? ») (Suggest) | 2 | S | todo |
| A7 | Recherches | Types **Keyword / Mention / Hashtag** | Partial : `@` / `#` retirés au matching (`model.ts:192`) | Echo type chaque terme et l'explique | 1 | S | todo |
| A8 | Recherches | **Advanced query** (AND / OR / NOT) | Missing (F3 later) | Echo écrit la requête depuis une phrase ; Sam valide (Draft) | 2 | M | todo |
| A9 | Recherches | **Sources** (réseaux, News, Blog, Forum) | Missing, l'InfoPop les annonce (`Page.tsx:491`) | Sources par défaut choisies et expliquées ; Sam coche | 2 | S | todo |
| A10 | Recherches | Filtres **country & language** | Missing (F3 later) | Echo les déduit des mentions (Suggest) | 1 | S | todo |
| A11 | Recherches | **Search Screening / Topic focus** (Include, Screen this item) | Partial : Hide manuel (`Page.tsx:383`) | Echo écarte le hors-sujet (Act), « 30% screened » ; Include avec Undo | 3 | M | dropped — refusé au pitch (sans commentaire) |
| V1 | Search view | Edit search, Manage alerts, Export depuis la vue | Partial : ligne de portée + InfoPop (`Page.tsx:363`) | Lecture d'Echo + quatre chiffres nommés ; Edit et alerte à un clic | 3 | S | later — réponse au pitch 30/11 |
| V2 | Search view | Filtre **période** | Missing | Echo choisit la fenêtre utile (24 h en pic, 7 j sinon) ; Sam la change | 2 | S | todo |
| V3 | Search view | Filtres **Networks**, **Competitors** | Missing | — | 2 | S | todo |
| V4 | Search view | Tri **Oldest / Engagement** | Partial : Newest seul | Défaut « needs you » puis portée | 1 | S | todo |
| V5 | Search view | **Mark as unseen** | Partial : via Undo | — | 1 | S | todo |
| V6 | Search view | **See translation** | Missing | Echo traduit d'office (Act), l'original à un clic | 2 | S | todo |
| V7 | Search view | **View on network** | Missing | — | 1 | S | todo |
| V8 | Search view | Change sentiment → apprentissage, **Undefined** | Partial : le journal dit « Echo learns », rien n'apprend | Nouvelle action `echo-learn` (Draft) : 3 corrections du même mot → règle du Playbook (`addRule`) ; Suggest = proposition sur Mentions, Draft = + carte Desk, Act = ajoutée seule (Undo) ; règle en pause = plus appliquée ; ⌘K / Chat « read “sick” as positive » ; Undefined ajouté | 3 | S | done (PR sentiment) |
| V9 | Search view | Mentions X : **Like, Repost** | Missing | Nouvelle action `echo-like` (Act) : à chaque vérification Echo aime les mentions X positives (journal, Undo 30 min) ; Draft = lot sur le Desk ; Suggest = rien d'automatique ; Like / Unlike et Repost à la main (More) ; Repost = carte Draft « no Undo », journal à l'approbation | 2 | S | done (PR like) |
| V10 | Search view | **Review / Reviewed** | Partial : replied / handed / seen | Ce qu'Echo classe seule compte comme traité (Act) | 1 | S | todo |
| V11 | Search view | Clic sur un point / un mot pour filtrer | Dropped-avant (séries refusées) | Re-pitchable seulement changé de nature | 1 | — | dropped — séries refusées (F2) |
| N1 | Analytique | **Engagement** des mentions | Missing | Echo chiffre et nomme ce qui le porte | 2 | S | todo |
| N2 | Analytique | **Sentiment score** 0–100 par recherche | Partial : MoodBar % (`Overview.tsx:20`) | Score nommé avec la lecture d'Echo | 2 | S | todo |
| N3 | Analytique | **Conversation trends** | Partial : un mot (`model.ts` topWord) | Dans la vue d'une recherche, « Talked about » : les 3 sujets du Topic Feed les plus présents sur 7 j (≥ 2 mentions), en filtres ; un clic filtre le flux (`?topic=`), « Every topic » le retire | 3 | S | done (PR convtrends) |
| N4 | Analytique | **Unique authors** | Missing | — | 1 | S | todo |
| N5 | Analytique | **Total volume breakdown** (competitive) | Partial : part de voix | Volume par concurrent | 1 | S | todo |
| N6 | Analytique | Volume en série | Dropped-avant (F2) | — | — | — | dropped — refusé au pitch (F2) |
| L1 | Alertes | Métrique **positive volume**, conditions réelles | Partial (B1 corrige les conditions) | Unité « positive mentions in 1 h », réellement comptée ; conditions corrigées (B1) | 2 | S | done (PR sensitivity) |
| L2 | Alertes | **Sensitivity** small / medium / large | Missing : seuils absolus | Echo › Alerts › Sensitivity : small 1,5× / medium 2× / large 3× son volume habituel (volume hebdo de la recherche ÷ 168 × part du sentiment ; négatives marque = sa base de 8/h, la même que le garde-fou) ; un clic réécrit le seuil ; « Your number » si Sam a tapé le sien ; la1 passe à 24 (large) | 2 | S | done (PR sensitivity) |
| L3 | Alertes | Alertes levées, **N unseen alerts**, See metrics | Partial : une alerte = une carte Desk | Historique sur la recherche, avec ce qu'Echo a fait | 2 | S | todo |
| L4 | Export | **Export search** (PDF, sections) | Missing (F9 later) | « Export search » dans la vue d'une recherche : Echo écrit le rapport (Volume et engagement, Sentiment, Conversation trends, Mentions les plus lues) avec les chiffres de l'écran ; Sam coche les sections (Switch), télécharge (.md) ou l'envoie à Claire (couloir Claire, Undo 10 min) ; ⌘K / Chat « listening report on Storm Jacket » | 2 | M | done (PR report) |
| C1 | Competitors | **Suggested competitors** | Missing | Echo compte les marques citées avec Fernway (≥ 3 mentions) dans Manage competitors (Suggest) ; Start watching = même ajout que la main (plafond, backfill, premier événement) ; Dismiss avec Undo ; ⌘K / Chat « which competitors should we watch » | 3 | S | done (PR suggested) |
| C2 | Competitors | Période et comparaison du benchmark | Missing : 30 j fixes | — | 1 | S | todo |
| C3 | Competitors | Rapport concurrents CSV / planifié | Partial : section Benchmark chez Iris | Echo fournit, Iris écrit → demande à Iris | 1 | S | todo |
| C4 | Archie | **Topic Feed** né des recherches | Partial : TRENDS seedées | Sujets nommés écoutés dans chaque recherche (`TOPIC_SEEDS`), nés à 3 mentions sur 7 j, jamais négatifs ; mêmes rangées que les tendances (Needs you / Watching / Done) avec « From “recherche” » ; `echo-trend` : Suggest note, Draft carte Desk, Act passe à Atlas (Undo) ; contrat `topicsOf(s)` ; événement `ev-topic-layer` ; affichage dans Ideas → demande à Atlas | 3 | M | done (PR topics) — Ideas : demande `atlas-from-echo-topic-feed` |
| C5 | Report Studio | Widgets Listening | Partial : sentiment et SOV chez Iris | Section « Listening » lue dans `model.ts` → demande à Iris | 1 | S | todo |
| C6 | Inbox | Mention → Inbox | Partial (F6 later) | Contrat `inbox/ingest` de Nova | 2 | M | pitched — Go 30/11 |

## Hors sujet (`out`)
- Lock screens, trial, add-ons, prix des slots : out — pas de facturation ; le plafond reste un garde-fou.
- Quotas X, quota live, budget de backfill : out — pas de backend.
- Historical data 2 mois – 2 ans : out — F12 skipped, sans objet dans un mock.
- Permissions granulaires Listening : out — Admin.
- Alertes et PDF par email : out — §14 (pas de notification hors de l'app).
- Pool de concurrents à l'échelle de l'organisation, flags de rollout réseau : out — un seul workspace mocké.
