# Iris — backlog de parité Agorapulse (Analytics)

> Écrit le 30/11/2026 sur `origin/main` 2a70b33, depuis `design-plans/parity/iris.md` et le module Analytics du
> skill `agorapulse-product`. Colonnes : `# · Zone · Capacité (EN) · État · Version agentique · Valeur · Taille · Statut`.
> Statuts : `todo`, `pitched`, `done (PR)`, `later`, `dropped — raison`, `out — raison`.

## À corriger d'abord (sans pitch)

| # | Zone | Capacité | État | Correction | V | T | Statut |
|---|---|---|---|---|---|---|---|
| B1 | Rapports | Undo du rapport hebdo envoyé en Act | `reports.ts:83-85` sans `undoMinutes` ni `unshare` | Journal avec Undo 30 min qui le reprend à Claire ; test | 3 | S | done (PR bugs) |
| B2 | Explore | Chiffres sourcés | Courbe Previous × 0,93 (`Page.tsx:444`), ER précédent par réseau × 0,93 (`metrics.ts:61`) | Courbe = vraie fenêtre précédente ; `NET_SHARE.erPrev` seedé par réseau (TikTok baisse, cohérent avec l'anomalie) | 3 | S | done (PR bugs) |
| B3 | ROI | Liens trackés d'Atlas | ROI ignorait `p.link.utm` (`roi.ts:20-22`) ; `clicksOf`/`campaignClicks` lus par les tests seuls | `roiCampaigns` ajoute les clics des liens trackés de la campagne (utm_campaign) ; « Posts that sold » inclut les posts sortis pendant la session ; demande à Atlas pour `bestSlotOf` | 3 | S | done (PR bugs) |
| B4 | Studio, alertes, planif | Suppressions annulables | `scheduleDelete`, `alertDelete`, `templateDelete` sans journal | `logAndNotify` + `revive` : Undo dans le dock remet l'objet ; test | 2 | S | done (PR bugs) |
| B5 | Studio | Aide complète | 6 sections citées sur 11 (`StudioPanels.tsx:74`, `agent.tsx:118,129`) | `EDIT_HELP` généré depuis `SECTION_LABEL` | 1 | S | done (PR bugs) |

## Déjà là (vérifié dans le code)

| # | Zone | Capacité | Où | Statut |
|---|---|---|---|---|
| D1 | Reports | Page qui s'ouvre sur les décisions | `Page.tsx:53` (onglet Reports, compteur `insightsNeeds`) | done |
| D2 | Profil | Audience tab | `AudienceTab.tsx` | done |
| D3 | Profil | Content tab (table triable, CSV) | Explore, `Page.tsx:516` | done |
| D4 | Profil | Top content | Section `top` du Studio, table Explore | done |
| D5 | Studio | Rapport d'un réseau, template par réseau | `parseRecipe` (`studio.ts`) | done |
| D6 | Studio | Create report (Ask Iris, ⌘K, Chat), journal + Undo 30 min | `writeReport` (`slice.ts:130`), intent `report` | done |
| D7 | Studio | Save as template | `SaveTemplate` | done |
| D8 | Studio | Ajouter / déplacer / retirer une section | `SectionTools`, `parseEdits` | done |
| D9 | Studio | AI summary sourcé | `Cited` dans chaque section | done |
| D10 | Studio | Rapport de campagne | `writeCampaignReport`, appelé par Sage | done |
| D11 | Export | Export PDF (impression) | `ReportOut` | done |
| D12 | Export | Scheduled reports weekly / monthly selon le cran | `tickSchedules` | done |
| D13 | Export | Destinataire externe borné « Sam and Claire only » | garde-fou g1 | done |
| D14 | Export | Lien en lecture seule | `ReportOut` | done |
| D15 | Indicators | Alertes automatiques, liste (handled, snooze, reopen) | `alerts.tsx`, `insights/anomalies` | done |
| D16 | ROI | Funnel by campaign, by post | `RoiTab.tsx` | done |
| D17 | Rapports | Brief du matin, rapport hebdo | `reports.ts` | done |
| D18 | Chat/⌘K | Intents performance, best time, TikTok, compare, audience, ROI | `agent.tsx` | done |

## Features (pitch avant construction)

| # | Zone | Capacité Agorapulse | État | Version agentique | V | T | Statut |
|---|---|---|---|---|---|---|---|
| 1 | Socle | Period picker calendaire (Yesterday, This month, Previous month, Last 12 months…) | 7/30/90 + Custom ≤ 90 j ; « monthly » = 30 j glissants (`studio.ts:46-53`) | Iris comprend « last month », « October » ; Explore gagne les presets dans la limite des 90 j | 3 | M | done (PR periods) |
| 2 | Socle | Comparison period au choix | Période précédente seule (`metrics.ts:75-83`) | « Compare with the same week last year » : Iris réécrit les deltas | 2 | S | later — décision de l’humain (pitch n°3, 30/11) |
| 3 | Socle | Report selector par profil (Fernway Repair) | Réseau seulement (#14 later) | Filtre Profile dans Explore et la recette ; Iris signale un profil qui s'écarte | 2 | S | todo |
| 4 | Socle | Chiffres vivants | Dropped (#1) | Changé de nature : seuls les posts publiés pendant la session s'ajoutent, le passé reste seedé | 2 | L | todo |
| 5 | Profil | Post insights dans le panneau d'un post publié | Reach et ER (`publishing/Bulk.tsx`) | Clics et revenu du lien tracké lus chez Iris → demande à Atlas | 2 | S | todo |
| 6 | Profil | Format performance | `formats()` en ⌘K/Chat seulement | Section « By format » au Studio et bloc dans Explore | 2 | S | later — décision de l’humain (pitch n°3, 30/11) |
| 7 | Profil | Stories performance | Aucun objet story | Dépend d'Atlas ; sinon `out` | 1 | M | todo |
| 8 | Profil | Community management tab | 3 KPI statiques ; #5 later | Lu dans `s.inbox` : temps de réponse, volumes, part traitée par Nova seule | 2 | M | done (PR community) |
| 9 | Studio | Template aggregated by profile | Missing | « Compare Fernway and Fernway Repair » : une colonne par profil | 1 | S | todo |
| 10 | Studio | Template by label, plusieurs labels, all / any | Un label (`studio.ts:28`) | « labelled Sale or Repair » ; Iris dit la logique | 2 | S | todo |
| 11 | Studio | Team performance | Colonne Author seulement | Section « Team » : Sam et chaque agent, lue dans le journal | 3 | M | done (PR team) |
| 12 | Studio | Meta organic vs paid | Dropped (#10) | Changé de nature : section « Paid vs organic » qui lit les boosts d'Iris | 2 | S | todo |
| 13 | Studio | Configurer une section (source, période, réseau) | Shorter / longer seulement | « Instagram only, 30 days » change une section ou tout le rapport | 3 | S | done (PR section scope) |
| 14 | Studio | Widgets Listening | Part de voix, sentiment cité | Section « Listening » lue chez Echo | 2 | S | todo |
| 15 | Studio | Widgets Miscellaneous (text, title) | Missing | « Add a note: … » inséré tel quel, signé Sam | 2 | S | done (PR note) |
| 16 | Studio | Rename / duplicate / delete un rapport | Undo 30 min seulement | Renommer, supprimer (Undo), « same report for LinkedIn » duplique | 3 | S | done (PR report manage) |
| 17 | Studio | Éditer le rapport hebdo | Outils seulement si `r.recipe` | Le rapport hebdo reçoit une recette | 2 | S | later — décision de l’humain (pitch n°3, 30/11) |
| 18 | Export | Export PowerPoint | Missing | .pptx simulé ; utilité à trancher | 1 | M | todo |
| 19 | Export | Export CSV d'un rapport | Missing | « Download data (.csv) » des chiffres cités | 2 | S | done (PR export) |
| 20 | Export | Format de l'envoi programmé (PDF, CSV, PPTX) | Missing | « as a PDF every Monday » | 1 | S | done (PR export, PDF/CSV ; PPTX suit #18) |
| 21 | Export | Gérer les envois programmés (éditer) | Pause et suppression | « Make it monthly », « send it to me instead », Undo | 2 | S | done (PR export) |
| 22 | Export | CSV Builder | Dropped (#11) | Changé de nature : « a CSV of every Instagram post since September with reach and clicks » → colonnes, aperçu, export sauvegardé | 2 | M | todo |
| 23 | Indicators | Règle d'alerte par réseau / profil | Une règle couvre tout (`slice.ts:68-73`) | Champ réseau ; Iris propose une règle quand Sam traite deux fois le même cas | 2 | S | done (PR alerts per network) |
| 24 | ROI | Goals / événements GA4 | Missing | Iris propose quels événements comptent comme conversion (Suggest), Sam valide | 1 | S | todo |
| 25 | ROI | KPI goal completions, goal value, unique visitors, deltas | Partiel (`RoiTab.tsx:32-36`) | KPI manquants et deltas ; Iris dit ce qui a bougé | 2 | S | todo |
| 26 | ROI | Funnel by profile | Par réseau | Lié au filtre Profile (#3) | 1 | S | todo |
| 27 | ROI | Funnels by content type / goal / landing page / team member / source | Missing | Iris ajoute la vue qui explique le mieux le revenu et dit pourquoi | 2 | M | todo |
| 28 | ROI | ROI export | Partiel | CSV de l'onglet ROI | 1 | S | todo |
| 29 | Réglages | Custom branding des PDF | Dropped (#13) | Changé de nature : Iris applique logo et couleur Fernway | 1 | S | todo |
| 30 | Réglages | Report timezones | Dropped (#13) ; contrôle mort chez Admin | Le fuseau d'Admin pilote l'heure du brief et des envois | 1 | S | todo |
| 31 | Chat | Questions de suivi élargies | 6 sujets (`slice.ts:224-250`) | `answer()` couvre audience, ROI, labels | 2 | S | todo |
| 32 | Ads | Ads reports (Meta, LinkedIn) | Dropped (#12) | `out` sauf re-pitch changé de nature | 1 | L | todo |

## Hors sujet (`out`)

| Capacité | Raison |
|---|---|
| Rôles, plans, feature locks, essai Report Studio, historique 6–24 mois, quotas ROI | Admin / pas de facturation dans le prototype |
| Power Reports legacy | En migration chez Agorapulse vers Report Studio |
| Grille 12 colonnes, glisser-déposer de widgets | Remplacés par les sections qu'Iris écrit |
| Open API, MCP, galerie Export & Connect | Pas de backend ; les exports vivent sur le rapport |
| OAuth Google Analytics, réseau Threads | GA4 supposé connecté ; profils connectés tenus par Admin |
| Business hours | Plan Custom, sans valeur pour le test |
| Route de preview PDF | Rendu technique |
