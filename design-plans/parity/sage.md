# Parité Agorapulse — Sage (Strategy · Advocacy · Playbook)

> Lis d'abord `design-plans/parity/_common.md` (méthode, pitch, Git, propriété, garde-fous).
> Ce fichier ne donne que ton périmètre. Port **5185** (`protopulse-sage`). Branches
> `claude/parity-sage-*`, commits et PR préfixés `Sage: …`.

## Périmètre
Sage n'a pas d'équivalent Agorapulse direct ; elle reprend deux modules orphelins :
- **Advocacy** (code « ambassador ») : campagnes d'advocacy, advocates, diffusion lists, advocate
  space, stats. Référence : `references/modules/advocacy.md`.
- **Playbooks d'Archie** (voix de marque, audience et objectifs, identité) : ils fusionnent avec le
  Playbook partagé de Protopulse (Agents › Shared rules), dont **tu deviens propriétaire** (voir
  `_common.md`, Propriété). Référence : partie Playbooks de `references/modules/archie.md`.
- Ce que Sage fait déjà (piliers, cadence, campagnes, temps forts), avec ses trous.

Lis aussi `references/domain-model.md`, **section Name collisions** : chez Agorapulse, « campaign »
désigne une campagne d'advocacy. Dans Protopulse, l'unité s'appelle **« Advocacy campaign »** (libellé
du composer Agorapulse) et peut se rattacher à une campagne de Sage (ex. un kit de partage pour Trail
Week) ou partir seule d'un post d'Atlas.

Test visé : un SMM habitué à Advocacy lance une campagne d'ambassadeurs, choisit une liste, lit qui
a partagé et ce que ça a rapporté, et voit que Sage prépare tout, relance et fait le bilan ; un
utilisateur d'Archie retrouve sa voix de marque, son audience et ses objectifs dans le Playbook.

Dossiers : `src/features/strategy/` (Page, slice, agent.tsx), `src/data/strategy.ts`, le Playbook
(`src/features/playbook/`, `src/data/playbook.ts`, `src/features/agents/SharedRules.tsx`, `rules.ts`),
un nouveau dossier `src/features/advocacy/` si utile, bloc Sage de `src/data/agents.ts`.

## Forme proposée d'Advocacy (à pitcher en premier, comme cadre)
- **Qui** : ~25 advocates internes (atelier du programme de réparation, guides, support, l'équipe
  d'Annecy) et ~15 externes (clients dont Nova a remercié la photo, créateurs contactés par Echo,
  clients du programme de réparation). À semer.
- **Où** : un onglet **Advocates** sous Strategy (Advocates · Diffusion lists · Leaderboard) ; les
  Advocacy campaigns vivent dans l'onglet Campaigns ; le bloc « needs you » ajoute « to send » et
  « to invite ».
- **Relais** : Echo propose des externes → Sage compose et cible → Atlas écrit les copies suggérées →
  envoi après 10 min d'Undo → Nova répond aux questions des advocates → Iris mesure l'entonnoir →
  Sage relance et fait le bilan.
- **Nouvelles actions** : Run an advocacy campaign (risky, Draft) · Remind advocates who haven't
  shared (safe, Act) · Invite new advocates (risky, Suggest) · Keep diffusion lists up to date (safe,
  Act). **Garde-fous** : 1 campagne + 1 relance par advocate et par semaine ; jamais de paiement à un
  advocate externe (règle `r-creator`).
- **Pas d'app advocate jouable** (comme Claire) : seulement l'aperçu « what your advocates see ».

## À corriger d'abord (sans pitch)
1. **Fait faux sur Trail Week** : `data/playbook.ts:54` (`f-trailweek`) dit « 1 to 7 December, 10%
   off bags, code TRAIL10 » ; la campagne dit 24 nov – 7 déc, objectif d'inscriptions, sans remise
   (`data/strategy.ts:56-58`). Nova cite ce fait et `checkMessage` met TRAIL10 en liste blanche
   (`data/playbook.ts:116`).
2. **`sage-reassign` en Act sans effet** (`data/agents.ts:143`) : aucun code ne réaffecte seul.
3. **« Finish your Playbook »** (`onboarding/day1.ts:286-290`) envoie vers des champs qui n'existent
   pas dans Shared rules et passe « done » à la simple visite. Le fichier est à Admin : crée la
   demande, et fais exister les champs de ton côté (section Brand ci-dessous).
4. **Refuser une carte « Campaign plan » au Desk supprime la campagne sans journal ni Undo**
   (`slice.ts:488`, `app/reducer.ts:175`), alors que Discard depuis la page journalise (`slice.ts:349-353`).
5. Ligne 12 de `agent-depth/sage-backlog.md` (« UTM later ») est périmée : Atlas pose `utm_campaign`,
   Iris a un ROI par campagne.

## Checklist de parité
État au 30/11/2026, à revérifier. **Done** = à confirmer puis `done` sans pitch. Les autres lignes
se pitchent. Taille entre parenthèses.

### Déjà là (à confirmer)
Labels partagés Inbox / Publishing · temps forts (calendar notes) · UTM par campagne (Atlas, Iris) ·
brief → plan, Approve / Request changes / Discard · objectif, KPI, trajectoire · piliers et cadence ·
bilan de campagne · onboarding « Let's understand your brand » · concurrents (via Echo) · Try a
message et `checkMessage`.

### Advocacy campaigns
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Campaigns list** (Active / Draft / Archived, tri, Topic) | Missing | Sous Strategy › Campaigns, en tête ce qui est à envoyer (M) |
| **New campaign** (General information · Shared content · Audience · Preview) | Missing | Sage prépare tout ; une carte « Advocacy campaign ready » approuvée en bloc (Draft), pas de wizard (M) |
| Shared content **Link + Suggested copies** | Missing | Atlas rédige 2–3 copies par réseau dans la voix du Playbook (S) |
| Shared content **Post** (« Share with advocates » sur un post) | Missing | Sur un post d'Atlas ; la campagne passe Active quand le post sort → demande à Atlas (M) |
| **Auto UTMs** | Partial : `utm_campaign` (`publishing/links.ts:21`) | `utm_medium=advocacy` + source de l'advocate ; Iris attribue (S) |
| **Audience** : diffusion lists, advocates, emails en bulk | Missing | Sage choisit la liste selon le pilier ; Sam retouche (S) |
| **Campaign preview** (email + vue advocate) | Missing | Dans la carte d'approbation (S) |
| **Start campaign** (irréversible : emails) | Missing | Draft = carte ; Act = Sage envoie après 10 min d'Undo annoncées (S) |
| Statuts **Draft / Active / Archived**, archivage à la date de fin | Missing | Réutiliser `closeCampaigns` (`slice.ts:272`) (S) |
| **Stop & archive**, **Delete draft**, **Edit** | Missing / Partial | Mêmes chemins que les plans (journal, Undo, note → v2) (S) |
| **Send reminders** | Missing | Sage relance à J+2 ceux qui n'ont pas partagé (Act, une fois) (S) |
| **Topics** | Missing | Les piliers servent de topics (S) |
| **Internal notes, cover** | Partial : label seulement | Note écrite par Sage (« why this campaign »), cover = média de Juno (S) |
| **Save audience as a new distribution list** | Missing | Sage le propose (Suggest) (S) |

### Stats d'une Advocacy campaign
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Overview** : Contacted · Opened · Clicks · Shares · Visits | Missing | Iris calcule, Sage affiche → demande à Iris (M) |
| **Performance** : funnel, best advocate, par réseau | Missing | Entonnoir et meilleur advocate (M) |
| **Audience** par advocate (opened, clicked, shared…), remove, tri par engagement | Missing | Table ; Sage marque les inactifs (S) |
| Bilan de fin avec partages et visites | Partial (bilan Sage Done) | La leçon devient une proposition (S) |

### Advocates, diffusion lists, advocate space
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Advocates table** (email, locale, type, last contacted, participation, visits, shares) | Missing | Table dense, pattern volume §6.0 (M) |
| **Create advocate / in bulk** | Missing | Sage propose des candidats (équipe, clients remerciés par Nova, créateurs d'Echo) (Suggest) ; Sam colle des emails (M) |
| **Internal / External** | Missing | Posé par Sage selon l'origine (S) |
| Invitation **Pending / Confirmed, Resend** | Missing | Sage relance après 3 jours (Act) (S) |
| **Edit, bulk edit, delete, transfer, add to list** | Missing | Actions de Sam en lot, Undo (S) |
| **Diffusion lists** (CRUD) | Missing | Listes tenues par Sage (Workshop team, Trail guides…), ajouts en Act journalisés (M) |
| **Locale** | Missing | Atlas écrit dans la langue de l'advocate (règle `r-german`) (S) |
| **Advocate space** : nom, Welcome message, Leaderboard on/off | Missing | Sage rédige le message ; Sam bascule (S) |
| **Preview what your advocates can see** | Missing | Aperçu en lecture seule (S) |
| **Leaderboard** | Missing | Sous Advocates ; Sage cite le top dans son bilan (S) |

### Playbook (Archie Playbooks ↔ Shared rules)
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Audience and goals** (business summary, audience, objective, content action, CTA URLs) | Partial : saisis au signup, gardés dans `setup.pb.brief` (`onboarding/day1.ts:210`), invisibles ensuite | Section « Brand » dans Shared rules ; Atlas lit les CTA URLs (M) |
| **Voice and style** + profil de voix et sa source | Partial : curseurs Voice et Words (`SharedRules.tsx:286`) | Afficher le profil et sa source ; corrections → règles proposées (S) |
| **Re-analyse** depuis un site, des posts, un document, un texte collé | Partial : Jour 1 seulement (`onboarding/model.ts:167-171`) | « Re-read the website » : les écarts arrivent en règles proposées (Suggest) (S) |
| **Visual identity** (couleurs, polices, logo, images de référence) | Partial : Brand kit vidéo de Juno (`video/BrandKit.tsx:60`) | Le brand kit de Juno (qui le possède) devient l'identité de toute la marque ; Sage l'affiche dans le Playbook → demande à Juno (S) |
| **Language** de marque | Partial : règle `r-german` | Champ langue dans Brand (S) |
| **Quality scores** des contenus générés | Partial : Try a message | Score « Playbook check » sur chaque brouillon d'Atlas → contrat à exposer (S) |
| Galerie de **plusieurs Playbooks** | Partial : un seul | Variante pour Fernway Repair : À CONFIRMER, sinon `out` (S) |
| **Knowledge sources** (Notion, Confluence…) | Partial : faits avec origine (`data/playbook.ts:37-56`) | À CONFIRMER côté Agorapulse (S) |

### Stratégie (trous existants)
| Capacité | État | Version agentique |
|---|---|---|
| Réallocation des tâches en Act | Missing (bug 2, backlog #4) | Sage réaffecte quand un agent est en pause (Act, journal) (M) |
| **Revue mensuelle** du 1er | Missing (backlog #9), annoncée (`data/agents.ts:136`) | Livrée le 1er, déclenchable au modérateur (M) |
| **Budget** de campagne (dépensé, engagé, rythme) | Missing (backlog #10) | Boosts d'Iris imputés à la campagne (M) |

## Hors sujet (`out`)
Add-on, slots et bannières de limite (pas de facturation) · permissions Advocacy et éditeur de rôles
(Admin) · Refresh data · app côté advocate (magic link, My feed, pages publiques) · chats, sessions,
Sources / Ideas d'Archie (Atlas et les agents les remplacent) · crédits IA et plan Archie standalone ·
validation par Claire (dropped avant, backlog #6).

## Relais
- Atlas : copies suggérées, « Share with advocates » sur un post, lecture des CTA URLs et du score
  Playbook check.
- Iris : stats d'Advocacy (entonnoir, best advocate), attribution `utm_medium=advocacy`.
- Echo : candidats externes. Nova : réponses aux advocates, clients remerciés.
- Juno : brand kit partagé.
- Admin : tâche « Finish your Playbook » du Jour 1, page Settings › Advocate space si elle va dans
  Settings.
