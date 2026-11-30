# Parité Agorapulse — Nova (Community · Inbox)

> Lis d'abord `design-plans/parity/_common.md` (méthode, pitch, Git, propriété, garde-fous).
> Ce fichier ne donne que ton périmètre. Port **5181** (`protopulse-nova`). Branches
> `claude/parity-nova-*`, commits et PR préfixés `Nova: …`.

## Périmètre
Tout le module **Inbox** d'Agorapulse, réglages Inbox compris (Automated moderation, Saved replies,
approval workflows). Référence : skill `agorapulse-product`, `references/modules/inbox.md`, plus les
sections Inbox de `references/modules/settings.md` et `references/domain-model.md`.

Test visé : un SMM habitué à l'Inbox d'Agorapulse retrouve chaque vue, filtre, action de modération,
règle et réponse enregistrée qu'il utilise, et voit que Nova fait le tri, l'étiquetage, l'assignation
et les réponses à sa place, en ne lui laissant que ce qu'elle ne peut pas trancher.

Dossiers : `src/features/inbox/` (Page, slice, filters, rules, RulesSheet, SavedSheet, LabelsSheet,
translate, agent.tsx, script.ts), `src/data/inbox.ts`, bloc Nova de `src/data/agents.ts`.

## À corriger d'abord (sans pitch)
1. **Unhide / Unban perdent le statut.** `slice.ts:300` (unhide) et `slice.ts:888` (unban) passent
   en `draft` un message jamais répondu, sans brouillon : il atterrit dans Ready to send avec une
   réponse vide et Send ne fait rien (`hasDraft`, `slice.ts:200,217`). Le bulk unhide (`slice.ts:226`)
   le met en `auto` (« Auto-replied » alors que personne n'a répondu). Garder `prevStatus` au masquage
   et le restaurer.
2. **Bulk « Ban the authors » masque des avis.** `slice.ts:873` n'applique pas `canModerate` pour
   `ban`, `Page.tsx:272` n'a pas de garde : un avis Google ou Trustpilot passe Hidden alors que le
   panneau dit « Reviews can't be hidden ».
3. **`?label=` perdu** quand un autre filtre d'URL est présent : `fromSearch` (`filters.ts`) ne lit
   pas `label` alors que `toSearch` l'écrit (`Page.tsx:100` puis `:118`).
4. **PROMPT.md §6.2 décrit une barre latérale et une vue « Nova's drafts »** qui n'existent plus
   (`Page.tsx:31-48` : menu Views, « With the team »). À réaligner à la clôture.

## Checklist de parité
État au 30/11/2026, à revérifier. **Done** = à confirmer puis `done` sans pitch. Les autres lignes
se pitchent. Taille entre parenthèses.

### Déjà là (à confirmer)
Unified Inbox (comments, PMs, mentions, reviews) · presets To review, Assigned to me, All items ·
Create filter preset (« Save as view », nom proposé par Nova) · Search · Sort (newest, oldest,
waiting longest…) · filtres Review status, Assignment (dont not assigned), Label, Network, Profile,
Sentiment · Thread sous le post / conversation DM · Reply (brouillons de Nova) · Saved replies dans
le composeur et leur CRUD avec `{name}` · Internal note · Reply in private · Translate · Review /
Unreview / Review all · Like, Hide, Delete (confirmation), Report as spam (Nova apprend le mot), Ban
author · Assign / Unassign (Sam, Claire, Léo, Yanis) · Labels (appliquer, créer, renommer, supprimer)
· Sentiment IA + reclassement · actions groupées (Approve, Review, Assign, Label, Hide, Delete, Like,
Spam, Ban, Sentiment) · Rules : liste, on/off, CRUD, conditions mots/type/réseau, actions
assign/label/sentiment/hide/review, compteur d'usages, Undo · SLA par type et carte Desk avant
dépassement · rapports de community management (contrat Iris `responseStats`).

### Vues et filtres
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| Preset **To approve** | Partial : fondu dans « With the team » (`Page.tsx:41`) | Vue « Waiting on Claire » ; Nova relance Claire avant le SLA (Act) (S) |
| **Manage filter presets** (renommer, modifier) | Partial : suppression seule | Éditer une vue ; Nova propose une vue après trois fois le même filtre (Suggest) (S) |
| **Filter by post** + « only posts with items to review » | Partial : 4 premiers posts, texte libre sans lien Atlas (`Page.tsx:225`) | Tous les posts, triés par attente, lien vers le post d'Atlas (demande à Atlas pour l'id) (M) |
| Filtre **Item type** complet | Partial : 5 types sur 7 (`data/inbox.ts:6`) | Avec Reel comments et Story mentions ci-dessous (S) |
| Filtre **Date** (plage libre) | Partial : Today / 7 j / 30 j | Plage libre ; ⌘K « since Monday » existe déjà (S) |
| Filtre **Approval workflow** | Missing | « Waiting on Claire » (va avec To approve) (S) |
| Filtres **Hidden by / Removed by / Marked as spam** | Missing : vue Hidden mélangée, spam en note texte (`slice.ts:886`) | Flags `hiddenBy`, `spam`, `removed` ; « Hidden by Nova » pour auditer ses Act (S) |
| Filtre **Rating** (avis) | Missing : étoiles affichées, pas filtrables | 1 à 5 ★ ; les ≤ 2★ remontent déjà en Draft (S) |

### Types et réseaux
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Ads comments** | Partial : type `ad`, un seul exemple spam | Voie Ads : modération plus stricte, réponse produit en Draft, budget de l'annonce affiché (M) |
| **Reel comments, Story mentions** | Missing | Story mention : Nova remercie et propose un repost (Draft) (M) |
| **Facebook reviews** | Partial : Google et Trustpilot seulement | Ajouter au seed ; Reply to reviews (Draft) existe (S) |
| Réseau **Threads** | Missing (`app/types.ts:7`) | Seed + filtres ; touche au type partagé → petite PR à part (S) |

### Conversation
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| Composeur : **emoji, GIF, photo, @mention** | Missing | Pièce jointe photo ; Nova joint la photo produit dans ses réponses (Draft) (M) |
| **Edit a sent reply** | Missing | « Edit » sous une réponse envoyée ; Nova propose la correction quand un fait du Playbook change (Suggest) (S) |
| **Show history** de l'item | Missing : journal global seulement | Onglet History : qui (Nova, règle, Sam) a fait quoi, avec Undo (S) |
| Statuts combinables | Partial (voir bug 1) | `prevStatus`, flags indépendants (S) |

### Modération
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **Repost** (X) | Missing | Nova propose de reposter une mention positive (Suggest) (S) |
| **Accept / Reject held comments** (YouTube) | Missing | Nova accepte les commentaires retenus sains, laisse les douteux à Sam (Act / Draft) (M) |
| **Assign with a note** | Missing | Nova écrit la note de passation en assignant (« Léo: order #48390, carrier late ») (Act) (S) |

### Automated moderation (Rules)
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| Conditions **only mentions, only emojis, contains a link, contains an email, word count, language, post is labelled** | Missing (lien écarté le 25/11 faute de seed) | Conditions + seed qui les déclenche ; Nova propose « scam DMs with links » au premier cas (Suggest) (M) |
| **AND/OR, priorité, plusieurs actions par règle** | Missing : un seul `then` | Ordre d'application ; le journal dit quelle règle a gagné (M) |
| Actions **ban, remove** | Missing (`rules.ts:7`) | Restent en Draft (destructif) (S) |
| **Templates** (swear words, only mentions, only emojis, scam DMs) | Missing | Modèles préremplis proposés à la création (Suggest) (S) |
| Règle ciblée sur un **profil** | Partial : réseau seulement | Condition `account` (ex. Fernway Repair) (S) |

### Saved replies, approbation, export
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| Filtre **Only my replies** | Missing | Mine / Team (S) |
| **Inbox approval workflows** (Reply, Hide, Delete, Label → approbateurs, item gelé) | Dropped-avant (« les crans en tiennent lieu ») ; réel : Ask Claire sur la réponse seule (`slice.ts:304`) | À re-pitcher **changé de nature** : Ask Claire étendu à Delete et Ban, item gelé pendant l'attente (M) |
| Approve / Request changes **depuis l'Inbox** | Partial : verdict de Claire sur le Desk seulement | Visible sur la conversation, avec le commentaire de Claire (S) |
| **Ignore saved replies** (pas d'approbation pour une saved reply telle quelle) | Missing | « Sent as approved » (S) |
| **Export items to CSV** | Later (log 25/11) | Export de la vue courante ; ⌘K « export negative reviews » (S) |

### Auteur, CRM, réglages
| Capacité Agorapulse | État | Version agentique |
|---|---|---|
| **User view** : tous les items d'un auteur | Partial : « Other conversations » si contact connu (`Page.tsx:790`) | Clic sur l'auteur = ses items tous réseaux (S) |
| **Author notes** | Missing : `contact.notes` en lecture seule | Notes datées ; Nova en ajoute (« asked for an exchange twice ») (Act) (S) |
| **CRM contact** | Later (log 25/11) | Nova crée et complète la fiche depuis la commande (Act), fusion de doublons (Draft) (L) |
| **Follow state** de l'auteur | Missing | Affiché seulement (S) |
| **Inbox notifications** (Settings › Notifications) | Partial : cartes Desk et alerte SLA | Réglage « prévenir pour » — **demande à Admin**, qui possède Settings (S) |

## Hors sujet (`out`, raison à recopier au backlog)
Custom inboxes et navigation par profil (une seule marque ; vues enregistrées et filtre Profile en
tiennent lieu) · Live collision detection (pas de multi-utilisateur temps réel) · réglage Reply
suggestion par profil (remplacé par les crans) · écrans de verrou réseau (X Plus, token invalide) ·
plans et limites de règles (Admin) · portée Publishing des labels (Atlas).

## Relais
- Atlas : id du post parent pour Filter by post.
- Admin : rôles (un `moderator` ne peut pas supprimer ?), réglage de notifications Inbox.
- Iris lit `responseStats` ; Echo pousse ses mentions (`inbox/ingest`) : ne casse pas ces contrats.
