# Parité Agorapulse — Iris (Insights)

> Lis d'abord `design-plans/parity/_common.md` (méthode, pitch, Git, propriété, garde-fous).
> Ce fichier ne donne que ton périmètre. Port **5183** (`protopulse-iris`). Branches
> `claude/parity-iris-*`, commits et PR préfixés `Iris: …`.

## Périmètre
Tout le module **Analytics** d'Agorapulse : rapports de profil, Report Studio (version agentique :
on demande un rapport à Iris et on l'édite section par section, jamais un builder glisser-déposer),
partage et planification (Export & Connect), CSV Builder, Indicators (alertes), Social Media ROI,
réglages Analytics. **Sauf** Competitors (à Echo) et les rapports vidéo par vidéo (écran à Juno ;
Iris reste la source des chiffres, `clipPerf`, `tiktokViews`). Référence : skill
`agorapulse-product`, `references/modules/analytics.md`, `references/domain-model.md`.

Test visé : un SMM habitué aux Reports d'Agorapulse obtient chaque rapport qu'il fait d'habitude
(par profil, réseau, label, équipe, période calendaire, avec comparaison), l'exporte, le planifie et
lit son ROI, sans jamais assembler un widget : Iris l'écrit, il corrige en une phrase.

Dossiers : `src/features/insights/` (Page, metrics, reports, studio, StudioPanels, roi, RoiTab,
AudienceTab, audience, alerts, engine, benchmark, slice, agent.tsx), `src/data/insights.ts`, bloc Iris
de `src/data/agents.ts`. PROMPT.md §6.4 décrit cinq onglets dont Anomalies ; le code en a quatre
(`Page.tsx:52-65`) : à réaligner à la clôture.

## À corriger d'abord (sans pitch)
1. **Pas d'Undo sur le rapport hebdo envoyé en Act** (`reports.ts:83-85`) : la ligne de journal n'a
   ni `undoMinutes` ni `unshare`, alors que PROMPT §4 le promet et que les envois programmés l'ont
   (`reports.ts:125`).
2. **Des chiffres sans source** : la courbe « Previous » d'Explore = vraie fenêtre × 0,93
   (`Page.tsx:444`), l'ER précédent par réseau = `er*0.93` (`metrics.ts:61`). Lire la vraie période
   précédente, comme les « vs » des KPI (`metrics.ts:80-82`).
3. **Contrats que personne ne lit** : `bestSlotOf`, `clicksOf`, `campaignClicks` (`metrics.ts:135-157`)
   ne servent qu'aux tests ; le ROI ignore les liens UTM d'Atlas (`roi.ts:20-22`). Brancher le ROI sur
   les liens trackés ; signaler `bestSlotOf` à Atlas par une demande.
4. **Suppressions sans Undo** : planification (`slice.ts:329-330`), règle d'alerte
   (`slice.ts:289-290`), modèle (`StudioPanels.tsx:33`).
5. **Aide incomplète** : les textes du Studio ne citent que 6 des 11 sections
   (`StudioPanels.tsx:74`, `agent.tsx:118,129`).

## Checklist de parité
État au 30/11/2026, à revérifier. **Done** = à confirmer puis `done` sans pitch. Les autres lignes
se pitchent. Taille entre parenthèses.

### Déjà là (à confirmer)
Page Reports qui s'ouvre sur les décisions · Audience tab · Content tab (table triable, CSV) · Top
content · rapport d'un réseau · Create report par Ask Iris, ⌘K et Chat (journal, Undo 30 min) ·
template par réseau · Save as template · ajouter / déplacer / retirer une section · AI summary
sourcé · rapport de campagne (`writeCampaignReport`) · Export PDF (impression) · Scheduled reports
weekly / monthly selon le cran · destinataires bornés « Sam and Claire only » · lien en lecture
seule · alertes automatiques et liste des alertes (handled, snooze, reopen) · ROI : funnel by
campaign, funnel by post · brief du matin et rapport hebdo · intents ⌘K et Chat.

### Socle des rapports
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Report selector par profil** (Fernway Repair) | Partial : réseau seulement (#14 later) | Filtre Profile dans Explore et la recette ; Iris signale un profil qui s'écarte (Suggest) (S) |
| **Period picker** calendaire (Yesterday, This month, Previous month, Last 12 months, Previous year, Custom) | Partial : 7/30/90 et Custom ≤ 90 j ; série de 90 j (`data/insights.ts:147`) ; « monthly » = 30 j glissants (`studio.ts:46-53`) | Iris comprend « last month », « October », « this quarter » ; Explore gagne les presets (M) |
| **Comparison period** au choix | Partial : période précédente seule (`metrics.ts:75-83`) | « Compare with the same week last year » : Iris réécrit les deltas (S) |
| **Chiffres vivants** (ce qu'Atlas publie entre dans les chiffres) | Dropped-avant (#1) : KPI constants, `PERF_POSTS` seedés | À re-pitcher changé de nature : seuls les posts publiés pendant la session s'ajoutent, le passé reste seedé (L) |

### Contenu du rapport de profil
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Post insights** dans le panneau d'un post publié (Reports & ROI) | Partial : reach et ER (`publishing/Bulk.tsx:354-359`) | Clics et revenu du lien tracké, lus chez Iris → demande à Atlas pour l'affichage (S) |
| **Format performance** (reels, carrousels…) | Partial : `formats()` lu en ⌘K et Chat seulement | Section « By format » au Studio et bloc dans Explore (S) |
| **Stories performance** | Missing : aucun objet story | Dépend d'Atlas (stories publiées ?) ; sinon `out` (M) |
| **Community management tab** | Partial : 3 KPI statiques (`data/insights.ts:113-115`) ; #5 later | Lu dans `s.inbox` : temps de réponse, volumes par type et réseau, part traitée par Nova seule (M) |

### Report Studio
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| Template **aggregated by profile** | Missing | « Compare Fernway and Fernway Repair » : une colonne par profil (S) |
| Template **by label**, plusieurs labels, all / any | Partial : un label (`studio.ts:28,120-130`) | « labelled Sale or Repair » ; Iris dit la logique appliquée (S) |
| Template **Team performance** | Missing : colonne Author seulement (`Page.tsx:520`) | Section « Team » : Sam et chaque agent (posts, réponses, reach), lue dans le journal (M) |
| Template **Meta organic vs paid** | Dropped-avant (#10) | Re-pitchable changé de nature : section « Paid vs organic » qui lit les boosts d'Iris (S) |
| **Configurer une section** (source, période, réseau) | Partial : shorter / longer seulement (`studio.ts:195-216`) | « Tell Iris: Instagram only, 30 days » change une section ou tout le rapport (S) |
| Widgets **Listening** (volume, sentiment, trends) | Partial : part de voix, sentiment cité | Section « Listening » lue chez Echo (S) |
| Widgets **Miscellaneous** (text, title, image) | Missing | « Add a note: … » inséré tel quel, signé Sam (S) |
| **Rename / duplicate / delete** un rapport | Missing : Undo 30 min seulement | Renommer, supprimer (Undo), « same report for LinkedIn » duplique (S) |
| Éditer un **rapport routinier** (hebdo) | Partial : outils seulement si `r.recipe` (`Page.tsx:326,338`) | Le rapport hebdo reçoit une recette (S) |

### Partage, export, planification
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Export PowerPoint** | Missing | Download .pptx simulé (fichier généré côté client) ; utilité à trancher au pitch (M) |
| **Export CSV** d'un rapport | Missing | « Download data (.csv) » des chiffres cités (S) |
| **Format de l'envoi programmé** (PDF, CSV, PPTX) | Missing | Dans la phrase : « as a PDF every Monday » (S) |
| **Gérer les envois programmés** (éditer) | Partial : pause et suppression | « Make it monthly », « send it to me instead », Undo partout (S) |
| **CSV Builder** (profils → données → colonnes → nom, sauvegardé, planifiable) | Dropped-avant (#11) | Re-pitchable changé de nature : « Iris, a CSV of every Instagram post since September with reach and clicks » → colonnes et aperçu, Sam télécharge, export sauvegardé (M) |
| Destinataire **externe** | Done mais borné par g1 | Reste borné (garde-fou) |

### Indicators, ROI, réglages
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| Règle d'alerte **par réseau / profil** | Partial : une règle couvre tout (`slice.ts:68-73`) | Champ réseau / profil ; Iris propose une règle quand Sam traite deux fois le même cas (Suggest) (S) |
| **Goals / événements GA4** | Missing (GA4 supposé connecté) | Iris propose quels événements comptent comme conversion (Suggest), Sam valide (S) |
| KPI **goal completions, goal value**, deltas | Partial (`RoiTab.tsx:32-36`) | KPI manquants et deltas ; Iris dit ce qui a bougé (S) |
| Funnel **by profile** | Partial : par réseau | Lié au filtre Profile (S) |
| Funnels **by content type / goal / landing page / team member** | Missing | Iris ajoute la vue qui explique le mieux le revenu et dit pourquoi (M) |
| **ROI export** | Partial | CSV de l'onglet ROI (S) |
| **Custom branding** des PDF | Dropped-avant (#13) | Re-pitchable : Iris applique logo et couleur Fernway (S) |
| **Report timezones** | Dropped-avant (#13) ; contrôle Time zone mort dans Settings (`settings/Page.tsx:127-138`) | Le fuseau (réglage tenu par **Admin**) pilote l'heure du brief et des envois → Iris le lit (S) |
| Questions de suivi (Analytics dans Archie) | Partial : 6 sujets (`slice.ts:224-250`) | Élargir `answer()` à l'audience, au ROI, aux labels (S) |
| **Ads reports** (Meta, LinkedIn) | Dropped-avant (#12, Paid = boost) | `out` sauf re-pitch changé de nature (L) |

## Hors sujet (`out`)
Rôles, plans, feature locks, essai Report Studio, historique 6 à 24 mois, quotas de dashboards ROI
(Admin / pas de facturation) · Power Reports legacy (en migration chez Agorapulse) · grille 12
colonnes et glisser-déposer de widgets (remplacés par les sections) · Open API, MCP, galerie de
cartes Export & Connect · OAuth Google Analytics · Business hours (plan Custom) · route de preview PDF.

## Relais
- Echo : section Listening, CSV du benchmark.
- Juno : écran des rapports vidéo ; Iris garde `clipPerf` et `tiktokViews` comme source.
- Atlas : `bestSlotOf` à lire, post insights dans son panneau.
- Nova : `s.inbox` pour le rapport de community management.
- Admin : fuseau horaire réel, membres pour la section Team.
