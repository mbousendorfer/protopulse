# Nova — backlog de parité (Inbox)

Source : `design-plans/parity/nova.md` (checklist), skill `agorapulse-product` › `modules/inbox.md`, code de `main`
au 30/11/2026. Valeur = poids pour le test (3 = un SMM d'Agorapulse le cherche dans les 45 min). Statut :
`todo` (à pitcher), `done`, `later`, `dropped — raison`, `out — raison`.

## Bugs (sans pitch, en tête)

| # | Zone | Capacité | État | Correction | Statut |
|---|---|---|---|---|---|
| B1 | Modération | Unhide / Unban gardent le statut | Bug : `slice.ts` unhide/unban → `draft` vide ou faux `auto` | `prevStatus` posé au masquage (`hideFrom`), restauré par `unhidden` ; repli lu dans le fil pour les vieux états | done |
| B2 | Modération | Ban / Hide / Spam jamais sur un avis | Bug : `moderate('ban')` et bulk hide sans `canModerate` | Garde dans `moderate`, `bulk`, `inbox/hide`, `runRules` ; boutons du dock désactivés avec la raison | done |
| B3 | Filtres | `?label=` avec un autre filtre d'URL | Bug : `fromSearch` ne lit pas `label` | `label` lu ; test aller-retour | done |
| B4 | Doc | PROMPT.md §6.2 (barre latérale, « Nova's drafts ») | Obsolète | Réaligné à la clôture | todo (clôture) |

## Checklist

| # | Zone | Capacité Agorapulse (EN) | État (fichier:ligne) | Version agentique | Valeur | Taille | Statut |
|---|---|---|---|---|---|---|---|
| 1 | Base | Unified Inbox (comments, PMs, mentions, reviews) | Done `data/inbox.ts` | — | 3 | — | done |
| 2 | Vues | Presets To review, Assigned to me, All items | Done `Page.tsx:38-53` | — | 3 | — | done |
| 3 | Vues | Create filter preset | Done (« Save as view », `inbox/viewAdd`) | — | 3 | — | done |
| 4 | Vues | Search, Sort | Done `Page.tsx` (5 tris) | — | 3 | — | done |
| 5 | Filtres | Review status, Assignment, Label, Network, Profile, Sentiment | Done `filters.ts` | — | 3 | — | done |
| 6 | Fil | Thread / conversation, Reply, Saved replies + CRUD `{name}`, Internal note, Reply in private, Translate | Done | — | 3 | — | done |
| 7 | Modération | Review / Unreview / Review all, Like, Hide, Delete, Report as spam, Ban, Assign, Labels CRUD, Sentiment, bulk | Done (+ B1, B2) | — | 3 | — | done |
| 8 | Rules | Liste, on/off, CRUD, mots/type/réseau, assign/label/sentiment/hide/review, compteur, Undo | Done `rules.ts` | — | 3 | — | done |
| 9 | SLA | Cibles par type, carte Desk avant dépassement, `responseStats` | Done `slice.ts:714-798` | — | 3 | — | done |
| 10 | Conversation | **Show history** de l'item | Missing (journal global seul) | Onglet History : Nova, règle, Echo, Sam, coéquipier ; carte Desk ouverte ; Undo des lignes encore annulables | 3 | S | done |
| 11 | Filtres | **Hidden by / Removed by / Marked as spam** | Missing (`note` texte) | Filtre « Hidden by Nova / an Inbox rule / you », « Marked as spam », « Deleted » ; statut « Spam · Nova » ; ⌘K « what did Nova hide today » | 3 | S | done |
| 12 | Modération | **Assign with a note** | Missing | Nova écrit la note de passation (commande ouverte, relances, humeur, brouillon prêt, sinon ses mots) quand elle, une règle ou Sam assigne ; Sam la réécrit | 3 | S | done |
| 13 | Rules | Conditions **contains a link, contains an email, only emojis, only mentions, word count, language, post is labelled** | Missing | Conditions lien, email, emojis seuls, mentions seules (ET avec les mots, mots optionnels) ; ⇧D « scam DM » : Nova propose la règle sur le Desk (Suggest) ; ⌘K « hide DMs with links » | 3 | M | done — word count, language, post is labelled : later (pas de cas dans le seed) |
| 14 | Vues | Preset **To approve** + filtre **Approval workflow** | Partial (`Page.tsx:42` « With the team ») | Vue « Waiting on Claire », filtre du même nom ; action `nova-nudge` (Act) : Nova relance Claire 15 min avant la cible, Claire répond dans la minute ; sur Draft/Suggest, la carte de temps de réponse va à Sam | 3 | S | done |
| 15 | Rules | **Templates** (swear words, only mentions, only emojis, scam DMs) | Missing | Quatre modèles au-dessus du formulaire, chacun avec ce qu'il aurait attrapé aujourd'hui (compté par Nova) ; seed : 2 commentaires emoji, 1 tag d'amis, 1 juron | 2 | S | done |
| 16 | Rules | Actions **ban, remove** | Missing (`rules.ts:7`) | Toujours en Draft (destructif) | 2 | S | todo |
| 17 | Rules | **AND/OR, priorité, plusieurs actions** | Missing | Ordre d'application ; le journal dit quelle règle a gagné | 2 | M | todo |
| 18 | Rules | Règle ciblée sur un **profil** | Partial (réseau) | Condition `account` (Fernway Repair) | 2 | S | todo |
| 19 | Filtres | **Rating** (avis) | Missing | 1 à 5 ★ ; les ≤ 2★ déjà en Draft | 2 | S | todo |
| 20 | Filtres | **Date** plage libre | Partial (Today / 7 j / 30 j) | Plage libre | 1 | S | todo |
| 21 | Vues | **Manage filter presets** (renommer, modifier) | Partial (suppression) | Éditer ; Nova propose une vue après 3 fois le même filtre (Suggest) | 2 | S | todo |
| 22 | Vues | **Filter by post** + « only posts with items to review » | Partial (4 posts, `Page.tsx:233`) | Tous les posts, tri par attente, lien vers le post d'Atlas (demande Atlas) | 2 | M | todo |
| 23 | Types | Filtre **Item type** complet (Reel comments, Story mentions) | Partial (5/7) | Avec #24 | 2 | S | todo |
| 24 | Types | **Reel comments, Story mentions** | Missing | Story mention : Nova remercie et propose un repost (Draft) | 2 | M | todo |
| 25 | Types | **Ads comments** | Partial (type `ad`, 1 spam) | Voie Ads : modération stricte, réponse produit en Draft, budget affiché | 2 | M | todo |
| 26 | Types | **Facebook reviews** | Partial (Google, Trustpilot) | Seed ; Reply to reviews (Draft) existe | 1 | S | todo |
| 27 | Réseaux | **Threads** | Missing (`app/types.ts:7`) | Seed + filtres ; type partagé → petite PR à part | 1 | S | todo |
| 28 | Conversation | Composeur **emoji, GIF, photo, @mention** | Missing | Photo jointe ; Nova joint la photo produit (Draft) | 2 | M | todo |
| 29 | Conversation | **Edit a sent reply** | Missing | « Edit » ; Nova propose la correction quand un fait du Playbook change (Suggest) | 2 | S | todo |
| 30 | Conversation | Statuts combinables | Partial | `prevStatus` (B1), `hiddenBy`, `spam`, `removed` indépendants du statut | 2 | S | done |
| 31 | Modération | **Repost** (X) | Missing | Nova propose de reposter une mention positive (Suggest) | 1 | S | todo |
| 32 | Modération | **Accept / Reject held comments** (YouTube) | Missing | Nova accepte les sains, laisse les douteux (Act / Draft) | 1 | M | todo |
| 33 | Approbation | **Inbox approval workflows** — re-pitch changé de nature | Dropped-avant ; Ask Claire sur la réponse seule | Ask Claire étendu à Delete et Ban, item gelé pendant l'attente | 2 | M | todo |
| 34 | Approbation | Approve / Request changes **depuis l'Inbox** | Partial (Desk seulement) | Verdict et commentaire de Claire sur la conversation | 2 | S | todo |
| 35 | Approbation | **Ignore saved replies** | Missing | « Sent as approved » | 1 | S | todo |
| 36 | Saved replies | Filtre **Only my replies** | Missing | Mine / Team | 1 | S | todo |
| 37 | Export | **Export items to CSV** | Later (log 25/11) | Export de la vue ; ⌘K « export negative reviews » | 2 | S | later — l'humain, 30/11 |
| 38 | Auteur | **User view** | Partial (`Page.tsx:790`) | Clic sur l'auteur → onglet Contact : ligne de Nova (fiche, commandes, réseaux, humeur, demande précédente) + « Everything from them » tous réseaux, même sans fiche client | 2 | S | done |
| 39 | Auteur | **Author notes** | Missing (`contact.notes` lecture seule) | Notes datées ; Nova en ajoute (Act) | 2 | S | todo |
| 40 | Auteur | **CRM contact** | Later (log 25/11) | Nova crée et complète la fiche (Act), fusion (Draft) | 1 | L | todo |
| 41 | Auteur | **Follow state** | Missing | Affiché | 1 | S | todo |
| 42 | Réglages | **Inbox notifications** | Partial (Desk, SLA) | Demande à Admin | 1 | S | todo |
| 43 | Base | Review All « including assigned items » (ajout skill) | Partial (Review all sur la vue) | Option dans Review all | 1 | S | todo |

## Hors sujet

| Capacité | Statut |
|---|---|
| Custom inboxes, navigation par profil | out — une seule marque ; vues enregistrées et filtre Profile en tiennent lieu |
| Live collision detection | out — pas de multi-utilisateur temps réel |
| Reply suggestion par profil | out — remplacé par les crans Suggest · Draft · Act |
| Écrans de verrou réseau (X Plus, token invalide) | out — pas de vraie connexion réseau |
| Plans et limites de règles | out — appartient à Admin |
| Portée Publishing des labels | out — appartient à Atlas |
