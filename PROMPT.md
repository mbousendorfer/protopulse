# Protopulse — spec de génération

> Prompt autonome : il contient tout ce qu'il faut pour construire le prototype de zéro avec un agent de code.
> Sources : benchmark « outils IA et agentiques de gestion des réseaux sociaux » (24/11/2026), Pinpoint, Velocity, Blaze, Ocoya, Vista Social, et une interview produit de 21 questions (24/11/2026).
> Les textes d'interface sont en anglais. La spec est en français.

---

## 0. Ta mission

Tu es product designer et ingénieur front senior. Tu construis **Protopulse** : un prototype cliquable, entièrement mocké, d'une plateforme de gestion des réseaux sociaux **agentique et proactive**. Il sert à des **tests utilisateurs en manipulation libre** : chaque écran doit tenir debout seul, chaque bouton visible doit faire quelque chose, chaque état (vide, chargement, erreur, succès) doit exister. Un testeur qui clique au hasard ne doit jamais tomber sur un cul-de-sac ou un « coming soon ».

Pas de POC. La barre : un social media manager doit croire, pendant 45 minutes, qu'il utilise un vrai produit.

---

## 1. Ce que le test doit valider

1. **Confiance.** Un SMM accepte que des agents agissent seuls sur des actions publiques, à condition de voir pourquoi, de pouvoir annuler, et de régler l'autonomie lui-même.
2. **Le Desk remplace la routine.** Le matin, il traite ce qui demande un humain en quelques minutes au lieu de parcourir chaque module.
3. **L'autonomie qui se gagne.** Il accepte qu'un agent demande plus d'autonomie preuves à l'appui, et il comprend pourquoi un agent redescend d'un cran.
4. **Valider un plan plutôt que des items.** Il préfère approuver une semaine ou une campagne entière, avec la possibilité de retirer des éléments.
5. **Atlas propose avant qu'on demande.** Sam comprend en 5 secondes pourquoi Atlas propose une idée (preuve chiffrée et sourcée), la réoriente sans réécrire, et fait assez confiance au brouillon pour le programmer tel quel.

**Tâches du scénario de test (Ideas)** : « Find out why Atlas suggests this » · « Make this post about repair » · « Schedule the two ready ideas » · « Turn this series into a campaign ».

6. **Juno prépare, Sam décide.** Sam accepte qu'un agent découpe ses vidéos en clips, comprend pourquoi un moment a été choisi, retouche le clip sans quitter l'éditeur et l'envoie à Atlas.

**Tâches du scénario de test (Video)** : « Find out why Juno picked this moment » · « Remove the ums and start on the strap » · « Make the French version » · « Send the 3 ready clips to Atlas » · « Make a LinkedIn version of this clip » · « Why is this clip not going out? » · « Which clip did best last week? » · « Pick a better cover » · « Trial two hooks before this clip goes out » · « Recut the clip that did worse than usual ».

7. **Echo apporte la conclusion, pas le flux.** Un SMM qui suit sa marque et ses concurrents dans Agorapulse retrouve ses recherches, ses chiffres et ses alertes, et voit qu'Echo lui dit ce qui se passe et quoi faire.

**Tâches du scénario de test (Listening)** : « Track what people say about the Storm Jacket seams » · « Why is negative volume up? » · « How do we compare with Trailkind on TikTok? » · « Who are the creators talking about Peakline? ».

Hypothèses de marché (issues du benchmark) que le proto incarne : un réglage d'autonomie lisible par l'utilisateur métier, la validation d'un plan, un journal de ce que l'agent a fait avec annulation, un brief livré avant la journée, une mémoire de marque visible. Anti-patterns à éviter : autopilote sans revue sur le contenu public, promesse « autopilot » opaque, crédits IA opaques, fonctions annoncées non livrées.

---

## 2. Personas et contexte

- **Sam Rivera**, Social Media Lead chez **Fernway**. C'est l'utilisateur, le testeur joue Sam. Il gère seul les réseaux de la marque avec ses agents. Il ouvre Protopulse vers 8 h avec son café, a 10 minutes avant son premier call, puis revient quand une alerte tombe.
- **Claire Dubois**, Head of Brand. Elle valide ce que Sam lui escalade (budget, presse, sujets sensibles, déclarations). Elle n'est **pas jouable** : c'est un personnage simulé (voir §9.3).
- **Fernway** : marque DTC d'équipement outdoor, basée à Annecy, vend en ligne en Europe. Produits : sac **Ridge 28L** (€140), gourde **Summit Bottle** (€35, garantie à vie), veste imperméable **Storm Jacket** (€220), polaire **Ember Fleece** (€95). Coloris : Moss, Ember, Slate, Glacier. Politique : retours 30 jours, échange gratuit, garantie à vie sur les gourdes, programme de réparation des sacs.
- **Comptes connectés** : Instagram (48k), TikTok (31k), LinkedIn (9k), Facebook (22k), YouTube (6k), X (4k), Google Reviews, Trustpilot.
- **Concurrents suivis** : Peakline (le plus gros, agressif sur les prix), Norrø (premium scandinave, très durable), Trailkind (challenger TikTok-native), Basecamp Co. (grande distribution).
- **Moment du test** : mardi 25 novembre, 08:12. L'espace tourne depuis 30 jours, les agents ont un historique. Une session peut aussi commencer par le signup (§6.11) : même jour, même heure, et l'espace démarre au Jour 1.

---

## 3. Principes produit (à respecter partout)

1. **Par exception.** Les agents gèrent seuls ce qui est dans leurs règles et ne remontent que ce qui demande un humain, toujours avec la raison.
2. **Tout s'explique.** Chaque action d'agent et chaque remontée affiche : quel agent, pourquoi, quelle règle du Playbook a été appliquée, un niveau de confiance, et les sources quand il y en a.
3. **Tout s'annule** tant que c'est réversible (fenêtre affichée : « Undo · 9 min left »). Ce qui ne s'annule pas le dit avant.
4. **L'autonomie est un réglage visible**, par action, avec trois crans : **Suggest** (l'agent propose, tu fais), **Draft** (l'agent prépare, tu valides), **Act** (l'agent exécute dans ses garde-fous, tu peux annuler). Certaines actions sont **verrouillées** (jamais en Act).
5. **Les agents se passent le relais** et ça se voit : « Spotted by Echo → drafted by Atlas → needs you ».
6. **Valider des ensembles.** Plans, campagnes, lots : approbation globale, partielle, ou avec modification.
7. **Le Playbook est la source de vérité** de la marque. Une correction dans un fil peut devenir une règle.
8. **Aucun faux-semblant.** Pas de bouton mort, pas de « coming soon ». Si une fonction n'est pas dans le proto, elle n'est pas dans l'UI.
9. **Décisions d'abord** (demande de Matt, 25–26/11). La page d'arrivée de chaque département (Inbox, Publishing, Listening, Strategy, Video, Insights, Agents) et le premier onglet de chaque profil d'agent s'ouvrent sur ce qui attend Sam : en tête, un résumé nommé (« 4 need you · 2 plans to approve »), puis les décisions groupées par geste, chacune avec sa décision rapide sur place, sans ouvrir d'autre écran ; ensuite seulement le reste du module (suivi, historique, réglages). Rien n'attend → une ligne « Nothing needs you here » et ce que l'agent surveille. Le badge du rail compte exactement ce bloc.

---

## 4. Les agents

Six agents préconfigurés, chacun responsable d'un département. Un agent a : un nom, une couleur et un avatar illustré (§10), un département, une ligne de rôle, un statut (`On shift` / `Paused` / `Off shift`), un planning, une activité en cours, des **actions** avec leur cran d'autonomie, des **garde-fous**, et un **track record** (géré seul, remonté, taux d'approbation sans modification, annulations).

### Nova — Community (Inbox)
Planning : 24/7. Activité type : « Watching 8 inboxes ». Travaille avec une équipe de quatre : Sam, Claire (approuve), Léo Marchand (service client) et Yanis Haddad (wholesale), qui répondent seuls à ce qui leur est assigné.

| Action | Risque | Cran par défaut | Verrou |
|---|---|---|---|
| Answer product and shipping questions | safe | Act | |
| Hide spam and bots | safe | Act | |
| Apply Inbox rules (label, assign, hide, review) | safe | Act | |
| Answer complaints | risky | Draft | |
| Send an exchange or a replacement (≤ €150) | risky | Draft | |
| Refund shipping costs (≤ €15) | risky | Act | |
| Send a discount code (≤ 15 %) | risky | Draft | |
| Reply to reviews (Google, Trustpilot) | risky | Draft | |
| Reply to press, legal, safety, injuries | destructive | Suggest | 🔒 |

Ce que fait chaque cran : **Act** = Nova répond, applique ses règles ou signale le spam seule, une ligne au journal avec un Undo qui restaure la conversation ; une carte prise par Act passe la conversation en « Nova · auto » (Handled by Nova). **Draft** = brouillon dans Needs you (et carte Desk), règles proposées groupées (« Apply all »), spam regroupé en une carte. **Suggest** = Nova signale et propose (règle suggérée sur la conversation).

**Escalades appliquées** : chaque message qui arrive est vérifié contre les règles d'escalade du Playbook actives pour Nova (blessure, presse, juridique, créateur > 50k, remboursement > €150, budget, prix) ; une règle qui matche passe avant le cran : Your call (ou Waiting on Claire), réponse d'attente, règle citée.

**Règles d'Inbox** (Automated moderation) : mots + réseau + type → label, assigner, masquer, marquer revu, sentiment ; compteur d'usages, Undo ; créées depuis le panneau Rules, ⌘K/Chat (« make Nova label refund requests as Refund ») ou proposées par Nova après trois étiquetages identiques à la main.

**Temps de réponse** : cible par type (messages 1 h, commentaires et mentions 4 h, avis 24 h, réglables) ; Nova prévient 15 minutes avant qu'une cible soit manquée (carte Desk) ; « who is waiting longest? » en ⌘K.

Garde-fous affichés : max 200 réponses publiques par jour · aucune réponse LinkedIn entre 23:00 et 07:00 · remboursements cumulés ≤ €300 par jour. (Leur application a été écartée au pitch du 25/11 : ils restent déclaratifs.)

### Atlas — Publishing
Planning : lun.–ven., prépare la semaine suivante le jeudi. Activité type : « Reworking Friday's reel caption ». Registre : `src/features/publishing/agent.tsx` et `script.ts`.

| Action | Risque | Cran | Verrou | Ce que fait Act |
|---|---|---|---|---|
| Build next week's plan | risky | Draft | | approuve le plan, programme la semaine ; Undo retire les posts |
| Move a post to a better slot (same day) | safe | Act | | déplace dans la journée vers le meilleur créneau (heure d'Iris) ; aussi les posts d'un jour calme |
| Recycle a top post (rewritten) | risky | Draft | | via Ideas |
| Publish trend posts | risky | Suggest | | via Ideas |
| Fill a slot left empty | risky | Draft | | remplit les créneaux et les files, pose un visuel de Media, échange un visuel dont la licence finit |
| Retry a failed post with a safe fix | safe | Draft | | republie avec le lien simple après un refus de X |
| Publish anything mentioning a competitor | destructive | Suggest | 🔒 | — |

Suggest : la carte attend dans Worth a look ; Draft : carte dans Needs you (les cartes post se groupent en lot) ; Act : Atlas fait, une ligne au journal, Undo 30 min qui restaure l'état (instantané par carte `byCard`).

Garde-fous **appliqués** : max 3 posts par profil et par jour partout (composer, plan, Desk, glisser-déposer, report groupé) · piliers et cadence lus chez Sage (`targetsOf`) · jamais de photo de banque d'images ni de licence échue · pendant une alerte critique d'Echo ou d'Iris, les posts des 24 h suivantes passent **Paused** (carte, reprise seule à la fin) · un jour noté « quiet day » reste vide · avec l'escalade « Price changes and promo codes », tout post d'Atlas qui cite un prix va à Claire.

Relais : lit le meilleur créneau chez Iris (`bestTime`), les piliers et temps forts chez Sage (`targetsOf`, `themesOf`), les concurrents chez Echo (`listening.watch`), les versions de clip chez Juno (`versionOf`). Expose `receivePosts`/`withdrawPosts` (Sage), `holdToday`/`releaseToday` (Echo), publie à l'heure (`publishDue`) pour Juno et Iris, et `ACCOUNTS` (profils).

**Idées (Publishing › Ideas).** Atlas cherche en continu quoi publier à partir de ce qui a marché (Iris), de ce qui monte (Echo), de la marque (Playbook, Strategy) et des trous du calendrier. Une idée est toujours en Suggest ; la rédaction suit le cran de l'action concernée (`atlas-trend`, `atlas-recycle`, `atlas-fill`) ; sur Act, Atlas programme lui-même et le journal garde un Undo réel. Jamais plus de 8 idées ouvertes : une idée plus forte ou urgente remplace la plus faible non rédigée, les idées à fenêtre expirent seules (« Expired: the #GR20 conversation dropped 40% »). Rien qui nomme un concurrent, jamais le Ridge 40L, jamais de stock (brief visuel à la place).

### Iris — Insights (Analytics)
Source unique des chiffres de performance (`src/features/insights/metrics.ts` : `kpis`, `rangeKpis`, `bestTime`, `bestSlotOf`, `heat`, `formats`, `tiktokViews`, `postPerf`, `clipPerf`, `clicksOf`, `fernwayRow`) : Explore, les rapports, le brief, le Chat et ⌘K citent les mêmes valeurs, lues dans l'état. Planning : brief au premier battement après 07:00 d'un nouveau jour, rapport hebdo le lundi, rapports programmés à 08:00 (lundi ou le 1er), règles d'alerte évaluées à chaque battement.

| Action | Risque | Cran | Verrou | Ce que fait chaque cran |
|---|---|---|---|---|
| Write and share the morning brief | safe | Act | | Suggest : chiffres seuls (journal) · Draft : carte « brief ready » · Act : brief écrit |
| Write and share the weekly report with Claire | risky | Draft | | Suggest : écrit, Sam l'envoie · Draft : carte « ready to send » · Act : envoyé dans la file de Claire, Undo qui le reprend ; vaut aussi pour les rapports programmés |
| Raise anomalies | safe | Act | | Suggest : listée dans Insights · Draft : carte Worth a look avec l'option d'Iris · Act : Iris fait l'option recommandée (ex. demande un post à Atlas), Undo réel ; une règle « → Desk and Claire » va dans la file de Claire |
| Recommend content from the audience | safe | Draft | | Suggest : visible dans Audience · Draft : carte « brief Atlas? » · Act : Iris briefe Atlas (brouillon chez Atlas), Undo |
| Recommend a paid boost | destructive | Suggest | 🔒 | Iris propose, Sam décide ; jamais recommandé par Act |

Garde-fous **appliqués** : partage uniquement à Sam et Claire · budget boost mensuel = dernier montant du garde-fou (€1,500), utilisé calculé depuis les boosts du mois (Desk, Insights, Chat passent tous par `recordBoost`), un boost au-delà est refusé avec la raison, l'Undo rend le budget · une règle d'alerte en pause ne se déclenche jamais.

Relais : lit les posts et liens d'Atlas, les clips de Juno, les campagnes de Sage (`s.strategy.campaigns`), les concurrents et la part de voix d'Echo (`competitorsOf`, `shareOfVoice`). Fournit `bestTime`/`bestSlotOf` à Atlas, `clipPerf`/`postPerf` à Juno, `writeCampaignReport` à Sage (bilan en fin de campagne), les faits Playbook « revenu par euro de boost » à Sage, les briefs d'audience à Atlas.

### Echo — Listening
Planning : 24/7. Activité type : « Watching Peakline's launch comments ». Echo écoute, trie, chiffre et alerte ; elle
transforme ce qu'elle entend en objets pour les autres (réponse ou DM chez Nova, post chez Atlas, brief chez Sage) et
apporte la conclusion plutôt que le flux. Tous ses chiffres (écran, ⌘K, Chat, Desk) se lisent dans `listening/model.ts`.

| Action | Risque | Cran | Ce que change le cran |
|---|---|---|---|
| Tag and file mentions | safe | Act | Suggest : « + tag » proposés sur chaque mention · Draft : carte « Tag N new mentions? » · Act : Echo tague, journal + Undo. Ce qu'elle classe seule compte comme vu |
| Raise competitor events | safe | Act | Suggest : ligne de digest · Draft/Act : carte Desk (concurrents ajoutés compris) |
| Hand a trend to Atlas | safe | Draft | |
| Propose a counter-move to a competitor | risky | Suggest | Verrouillé côté Atlas : tout ce qui répond à un concurrent, Sam le publie |
| Handle a negative spike | risky | Draft | Suggest : ligne de digest · Draft : carte Urgent à trois coups · Act : Echo met Atlas en pause et demande une déclaration à Claire, Undo 30 min |
| Tell the sales team (email digest) | risky | Draft | Suggest : ce qu'il faudrait dire, rien n'est envoyé · Draft : l'email en carte (« can't be unsent ») · Act : envoi direct |
| Shortlist creators for a collab | safe | Draft | Suggest : note · Draft : carte (DM, shortlist, pas un fit) · Act : shortlist + Undo. Le DM de Nova reste toujours une carte |

Garde-fous appliqués : seuil de pic = « 3× » lu dans le garde-fou (modifiable) sur une moyenne de 8 négatifs/h ·
concurrents suivis « 4 of 6 » et recherches actives « 11 of 15 » : le compte suit l'état, le plafond après « of » est
appliqué à l'ajout, à la création et à la reprise (refus inline avec lien vers le garde-fou). Règles d'alerte (onglet
Alerts) évaluées chaque minute sur le flux, une fois par heure (ou par jour) au plus.

### Sage — Strategy
Planning : à la demande pour les campagnes ; suit les campagnes live au fil des jours, lève les temps forts 3 semaines avant. Source unique des piliers, de la cadence et des campagnes (`targetsOf(s)`, `mixOf(s)`, `lastWeekOf(s)`, `themesOf(s)`), lus par Atlas et Iris.

| Action | Risque | Cran | Verrou |
|---|---|---|---|
| Turn a brief into a campaign plan | risky | Draft | |
| Adjust cadence when a network underperforms | risky | Draft | |
| Reallocate tasks between agents during a campaign | safe | Act | |
| Change the editorial pillars | destructive | Suggest | 🔒 |
| Plan for calendar moments | safe | Suggest | |

- **Plans** : Suggest = carte d'info, on lance depuis Strategy ; Draft = carte « Campaign plan ready » ; Act = Sage lance seul (Undo 30 min). Une campagne lancée met tous ses posts à venir au calendrier d'Atlas (`campaignId`, pilier, label) et demande à Nova, par une règle d'Inbox à elle, d'étiqueter ses conversations ; l'Undo retire posts et règle.
- **Cadence et trajectoire** (`sage-cadence`) : propositions de cibles, carte « Community pillar under target », et réajustement quand une campagne live sort de 85–120 % de sa trajectoire (déplacer des posts, relever ou baisser l'objectif) ; en Act, appliqués seuls avec Undo.
- **Piliers** : verrouillés ; Sam repondère et décrit, Sage vérifie la somme et chiffre l'impact ; « Put more Community in the mix » devient une proposition.
- **Temps forts** (`sage-moments`) : carte au Desk 3 semaines avant ; ajouté = idées pour Atlas par son `arriveIdeas`.
- **Chat et ⌘K** : « How is Trail Week doing? », « Is Community behind? », « Put more Community in the mix », brief de campagne ; chiffres lus dans l'état.

Garde-fous appliqués : un objectif chiffré par campagne · **Active campaigns: 2 max** (lu dans la valeur du garde-fou ; Approve désactivé avec la raison, carte renvoyée au Desk).

### Juno — Video
Planning : 24/7, vérifie la chaîne YouTube toutes les 15 min. Activité type : « Captioning the Repair Friday live ». Couleur : emerald ADS `#12A87A`, avatar avec un clap.

| Action | Risque | Cran | Verrou |
|---|---|---|---|
| Draft clips from new videos | risky | Draft | |
| Fix captions (product names, Playbook words) | safe | Act | |
| Reframe and apply the brand kit | safe | Act | |
| Translate and dub clips | risky | Draft | |
| Send her best clips (80+) to Atlas's calendar | risky | Draft | |
| Trial hooks before sending | risky | Draft | |
| Recut clips that did worse than usual | risky | Draft | |
| Change words in someone's voice | destructive | Suggest | 🔒 |

Garde-fous : 15–60 s (90 s sur LinkedIn) · sous-titres toujours · brand kit sur chaque clip · 5 clips max par vidéo et par semaine · invités et clients à l'écran seulement avec autorisation signée.

Ce que chaque cran fait vraiment (code : `src/features/video/`, registre `agent.tsx`) :
- **Draft clips** : Suggest, Juno demande avant de découper (carte « New video ») ; Draft, carte « N clips … are ready » ; Act, elle découpe seule (journal).
- **Fix captions** : le speech-to-text se trompe sur des noms produits (« Ridge 28 », « PFOS-free », « Amber »). Act, Juno corrige (journal, Undo) ; Draft, une carte Desk dont l'approbation corrige ; Suggest, les mots restent soulignés dans l'éditeur avec « Fix it ».
- **Reframe and brand kit** (à la découpe) : cadrage, une version par réseau, couverture et habillage. Act, appliqués ; Draft, appliqués et « Framing to check » ; Suggest, clip brut et proposition « Apply ».
- **Translate and dub** : Act, Juno fait les langues du brand kit et les envoie avec le clip ; Draft, elles arrivent « to review » et seules les approuvées partent ; Suggest, elle les signale. Chaque langue envoyée devient ses propres posts.
- **Send 80+ to Atlas** : Act, Juno envoie seule ses clips à 80+ (journal, Undo 10 min).
- Les garde-fous s'appliquent à tout envoi (Sam, Desk, Act) : un clip qui montre Hugo (client, GR20) sans autorisation reste « Held » ; au-delà de 5 clips par vidéo sur 7 jours, Juno garde les meilleurs et dit pourquoi ; un réseau dont la durée sort de la spec ne reçoit pas de post.
- Elle suit ses clips : publié à l'heure du premier post, chiffres d'Iris (`clipPerf`), Good news réelle au-delà de 1,5× la moyenne du réseau ; le score intègre ensuite ce « Track record ».
- **Trial hooks** (vague 2) : deux hooks d'un clip opposés sur Instagram Reels, non-abonnés d'abord, 24 h (le hook du clip contre celui qui diffère sur le nombre). Suggest, Juno dit quoi tester, Sam lance et choisit ; Draft, Sam lance, et à la fin une carte « … won the hook trial » (Approve = hook gagnant + envoi à Atlas) ; Act, Juno teste seule ses nouveaux clips 80+ et pose le gagnant (journal, Undo), l'envoi suit « Send 80+ ». Après 3 victoires d'un hook avec un nombre, une seule carte propose la règle « Open clip hooks on a number » ; ajoutée, elle compte dans le « Track record » (+3). Chiffre par hook : estimation de Juno en attendant celui d'Iris.
- **Recut** (vague 2) : un clip publié sous la moitié des vues moyennes de son réseau (moyenne d'Iris) a « fait moins bien que d'habitude ». Juno le re-coupe : même moment, plan produit en ouverture 2 s, hook qui nomme le produit, raison citant la leçon d'Echo « Show the product in the first 2 seconds ». Suggest, une ligne de journal et « Recut, product first » sur le clip ; Draft, la re-coupe attend et une carte « Post a new cut of … ? » demande l'envoi ; Act, re-coupe et envoi (Undo retire tout). Une seule re-coupe par clip. Cas seed : « Fabric goes last » (8.4k vues sur TikTok).
- En ⌘K et Chat : « Clip the best 3 moments about the strap », « Why is the rain clip not going out? », « Which clip did best last week? », « Make a LinkedIn version of the bottle clip », « Trial the hooks of twenty minutes zero euros », « Which hook won? », « Recut the fabric clip ».

---

## 5. Shell et navigation

- **Barre latérale** (repliable) : logo Protopulse + espace « Fernway » ; **Desk** ; groupe **Departments** : Inbox (Nova), Publishing (Atlas), Insights (Iris), Listening (Echo), Strategy (Sage), Video (Juno), chacun avec l'avatar de l'agent, un point d'état et le nombre de remontées en attente ; groupe **Team** : Agents (onglets Team · Shared rules · Escalation), Activity ; en bas : Settings (comptes connectés, notifications in-app) et l'avatar de Sam.
- **Barre supérieure** : fil d'Ariane, **barre de commande** (« Ask or brief an agent… » · ⌘K), état de Claire (« Claire · usually replies in ~1 min »), centre de notifications.
- **Raccourcis globaux** : ⌘K commande · G puis D/I/P/N/L/S/V/A/Y pour naviguer, G puis B pour Agents › Shared rules · F mode Focus · ? aide des raccourcis · ⇧D panneau modérateur (non listé dans l'aide).
- **Toasts** seulement pour les urgences et pour confirmer tes propres actions (avec Undo). Le travail des agents en arrière-plan arrive en silence dans la liste et le fil Live.

---

## 6. Écrans

### 6.0 Travail en volume (toutes les listes)

- **Sélection multiple partout** où l'on traite des éléments : Your day, lignes des lots, Inbox, calendrier (semaine, mois, liste), brouillons, mentions, anomalies. Case visible au survol, shift-clic pour une plage, « Select all » avec état partiel, Échap pour vider.
- **Barre d'actions groupées** flottante en bas de la liste : « 3 selected » puis les actions valables pour toute la sélection. Une action partielle le dit (« Approve 6 of 7 · decisions and missing info need you one by one »).
- Chaque action groupée écrit **une** ligne au journal et se défait d'**un** Undo (bandeau 10 s ou toast).
- **Tout se prévisualise au clic** : une ligne de lot s'ouvre sur le post rendu comme sur le réseau et sa carte de décision ; un post du calendrier ouvre un panneau d'aperçu (rendu réseau, stats, auteur, pilier, historique, actions).
- **Réseaux** : affichés par leur icône officielle seule (nom en infobulle), jamais « IG Instagram ».
- **Exports réels** : CSV des posts (Explore) et des mentions, rapport en Markdown.

### 6.1 Desk (accueil)

L'écran où Sam passe ses 10 minutes du matin. Disposition **liste + détail** : on voit toute la journée à gauche, on traite une chose à la fois à droite.

**Brief du matin** = l'en-tête de la page (un seul `h1`, toujours là) : « Good morning, Sam. » avec une illustration du moment (montagne et lac, aube / jour / soir), « Since 18:40 yesterday » et « **Latest actions · Undo** », qui ouvre le panneau de la nuit : l'équipe (la ligne de chaque agent), le **Shift board** (24 h d'activité, une ligne colorée par agent) et les dernières actions avec Undo. **Focus** (F) est l'action de l'en-tête, à droite. Sous l'en-tête, **la bande des chiffres** (une carte) : Need you · Urgent · Handled alone · Reach · 7 days · Share of voice, en grand et nommés ; Need you et Urgent filtrent la liste, les autres ouvrent leur module. Dessous, « **For you** » : chaque agent avec son nombre de Need you (Nova 9, Atlas 5…), un clic filtre la liste sur lui, un second revient à tous. Jour 1 : même en-tête, « Welcome aboard, Sam. », Team started · First morning brief tomorrow · What they did, puis la checklist (une ligne compacte par étape, seule la suivante ouverte, repliable).

**Liste « Your day »** : une carte liste + détail, avec **un en-tête de liste sur toute sa largeur** : les états en `Filters` avec leur compteur (Needs you · Worth a look · Good news toujours visibles quand ils ont quelque chose, puis Waiting on Claire · Later · Done), à droite le filtre agent (`Select`, le compte de chacun ou « Paused »), « Urgent only » (avec son compte) et « Clear », puis la progression (« 2 of 34 handled · oldest 4h » avec sa jauge). Changer d'état ouvre son premier élément :
- **Needs you** : les décisions, triées par urgence ; la première est ouverte dans le panneau à l'arrivée (jamais de seconde carte de décision au-dessus de la liste). Les remontées semblables sont regroupées en **lots** (voir plus bas).
- **Worth a look** : signaux à lire sans décision obligatoire (anomalies, concurrents, tendances).
- **Good news** : ce qui a marché, avec une action utile (« Add to the weekly report », « Make a similar post »).
- **Waiting on Claire**, **Later** (reportés, « Back at 14:00 ») et **Done** (coche + ce qui a été fait, cliquable pour revoir ou annuler : « Reply sent · Undo », comme une ligne écartée).
- Chaque ligne : icône teintée du type (couleur de l'agent), titre, ligne de contexte, pastille d'urgence. Filtre par agent dans un menu compact.

**Colonnes à la hauteur de leur contenu** : liste de 400 px (titres sur deux lignes) plafonnée à la hauteur d'écran avec son propre défilement, panneau collé en haut ; Desk limité à 1320 px de large. **Panneau de détail** (une remontée à la fois, « 3 of 12 », avec en bas une seule ligne discrète « Next : <titre> → » vers la suivante du même onglet) :
- Phrase de routage : avatar(s) + « **Nova** needs you · Complaint · 07:41 » (relais = avatars empilés « Echo → Atlas »).
- Titre, contexte, aperçu selon le type (message + brouillon dans la couleur de l'agent, post avec aperçu réseau, mini-graphe, options numérotées avec une **Recommended**, champ à compléter, preuves pour une demande d'autonomie).
- **Sources** citées sous le brouillon (« Order #48213 · Shopify », « Exchange limit €150 · Playbook »). Sur les infos manquantes : « Atlas won’t guess. Tell it once and it goes into the Playbook facts » — la réponse devient un fait du Playbook.
- « Why you’re seeing this », règles du Playbook appliquées, confiance.
- Pied (le plateau de décision, comme partout) : ce que l'agent suggère sous son nom (l'action principale, la recommandée d'abord), puis, toujours visibles en boutons avec leur touche affichée : Edit (E), Reject (R), Snooze (S), Ask Claire (C), Skip (J) ; **Open** et **Discuss** (avec le nombre de messages) en liens à droite. Aucune décision n'est rangée dans un menu (règle « Actions stay visible »). Les touches s'affichent sur les boutons au Desk et en Focus, pas sur téléphone. Dans un lot, la carte d'une ligne ouverte décide en secondaire : la principale reste celle du lot.
- Raccourcis : ↑/↓ ou J/K pour naviguer, **A** approuver (ou l'option recommandée), **E** éditer (⌘↵ valide l'édition), **R** puis 1-4 rejeter avec une raison, **S** puis 1-4 reporter, **C** demander à Claire, 1-9 choisir une option. Chaque décision passe automatiquement à l'élément suivant.

**Lots** (valider un ensemble plutôt que des items), dès 2 éléments semblables :
- **Inbox · Nova** : voies Leads / Ready / To decide (+ Spam masqué par Nova), « Send N ready » envoie seulement les brouillons sûrs (confiance ≥ 80, aucun passage incertain).
- **Posts to approve · Atlas** : « Schedule N ready ».
- **Playbook rules** proposées par les agents : « Add N rules ».
- « Review one by one » ouvre un tiroir avec chaque élément. Une validation en lot écrit **une** ligne au journal et se défait d'un seul Undo.

**All clear** : quand plus rien n'est dans Needs you, une illustration (tente sous un ciel calme), « Nothing needs you right now. Your agents will tap you when something does. » et trois chiffres : traités par toi, ton temps passé, traités seuls par les agents. Worth a look et Good news restent accessibles.

**Live et Team** : dans le panneau « Latest actions · Undo » de l'en-tête, le fil des actions autonomes (Undo · temps restant) et l'état de l'équipe. Ils restent secondaires par rapport à ce qui demande Sam.

**Mode Focus** (F) : plein écran, uniquement les Needs you, une à la fois, mêmes raccourcis, J/K et Z (annuler la dernière décision). En-tête de page : ← Desk (Esc), « Focus », la progression, Undo. Fin de file = l'écran All clear.

**Fil de discussion d'une remontée** (panneau latéral) : l'agent explique son raisonnement, Sam écrit (« why… », « make it shorter / warmer / more formal », « don’t… », « use … instead », « ask Claire »). Un « don’t… » devient une règle proposée « Add to Playbook », appliquée au brouillon.

### 6.2 Inbox — Nova

- **Disposition** : **une seule barre de filtres** (celle de toutes les listes) : recherche · états (All, With the team, Waiting on Claire, To review, Handled by Nova, Hidden) à gauche ; **Views** (Team avec « N over », vues enregistrées, By post, Labels), **Filters** (popover : réseau, type, sentiment, date, assigné, intention d'achat ; *More filters* : profil, statut de revue, masqué par, spam, supprimés) et le tri à droite. Les filtres actifs, le post et le label deviennent des chips sous la barre, avec Clear, *Save as view* et Delete this view. Puis une **liste pleine largeur**, **une seule ligne** pour toutes les vues (case · avatar social · auteur · type · sentiment négatif / extrait / réponse de Nova ou de l'équipe · statut · intention · revu · **attente** · heure ; actions au survol), groupée par jour, triable (Waiting longest, récent, ancien, urgence, intention d'achat). En-tête : un seul menu **Settings** (Saved replies, Rules, Labels).
- **Vue Needs you = ce que Nova attend de Sam**, en **pile** (une conversation à la fois) : la carte complète (message d'origine, langue notée, pourquoi Nova s'arrête, sa réponse, **« Waiting 2 h 58 · over 1 h »**, les décisions), deux cartes qui dépassent derrière, « 3 of 12 » et une barre de progression, Undo et « Send all N ready » au-dessus, Previous · Skip dessous. Ordre : l'escalade la plus en retard d'abord, puis Your call, You're replying, One passage to check, Ready to send. Décider retire la carte ; Skip (ou J) la remet sous la pile ; **pas de glisser ni de swipe**, chaque geste est un bouton nommé. Raccourcis A (envoyer), E (éditer), K (précédente), Z (annuler). Waiting on Claire et With your team restent hors de la pile (état With the team).
- **Panneau de conversation** (~620 px, ↑/↓ ou J/K, ‹ › dans l'en-tête) : en-tête d'objet (avatar, auteur, statut, type · heure ; ‹ › et ✕). Dessous, **une bande d'actions toujours visibles** (les plus utilisées) : **Mark reviewed**, **Assign** (équipe de 4, nom affiché), **sentiment** (un clic, comme partout où il s'affiche), **labels** (chips + Label ▾), **Like**, **Hide / Unhide** ; sur un spam ou un message négatif, **Report as spam** ou **Ban** viennent devant et Like s'efface. ⋯ garde le rare ou l'irréversible : Ban, note pour l'équipe, Unlike, Reply in private, Delete… (confirmation inline ; les avis ne se modèrent pas). Puis **le brouillon de Nova en carte de décision** (Your call / Check one passage / Ready to send, pourquoi ; Send, Edit, Take over, Ask Claire en boutons) et ses suggestions de règle (Apply / Dismiss). Onglets **Conversation** (fil avec traductions, notes internes, pièces e-commerce ; composeur Reply / Note avec **Saved replies** et ⌘↵ ; « Save as reply » sous chaque réponse envoyée ; lien du post → tous ses commentaires), **Contact** (la personne : tags, chiffres, commandes Shopify) et **History** (journal avec Undo).
- **Panneaux** : *Rules* (règles de Nova, on/off, usages, ajout, cibles de réponse), *Saved replies* (8 réponses d'équipe, `{name}`), *Labels* (renommer partout, supprimer avec Undo).
- **Actions groupées** : Approve, Mark reviewed (et *Review all* dans To review), Assign, Label, Sentiment, Hide / Unhide, Like, Report as spam, Ban, Delete. Une ligne de journal, une barre d'Undo.
- **⌘K / Chat** : « reply to Léa (with the exchange saved reply) », « make Nova label … as … », « assign … to Yanis », « who is waiting longest? », « show me negative Instagram DMs this week » (ouvre l'Inbox filtrée ou enregistre la vue).
- **URL** : `?view=`, `?label=`, `?sort=waiting`, `?rules=1`, `?saved=1`, `?labels=1`, et les filtres (`network`, `type`, `sentiment`, `date`, `who`, `review`, `post`, `account`).
- **⇧D** : wrong colour, injury (escalade), German warranty, money-back question (règle), 1-star Google review, bots (spam), learned rule, response targets, buying intent, plus les événements toujours en carte (stove, collab, promotions, règle emoji).

### 6.3 Publishing — Atlas

Onglets : **Ideas** · **Calendar** · **Media**. Plan review s'ouvre depuis la ligne Needs you ; Drafts est un filtre d'Ideas (Ideas · Drafts) ; Queues est un volet sur le calendrier (bouton de sa barre). Bouton « New post » partout ; l'en-tête montre aussi **Reuse top posts ▾** (7 ou 30 jours, par reach, ER ou clics) et **Pause all** / Resume.

Une liste de posts (Drafts, Queues, Plan review, Topics) est une seule forme de ligne (`PostRow`, liste `.sl-list`) ; une cellule du calendrier est un `PostChip`. Les deux nomment le statut avec la même carte de tons.

- **Ideas** (premier onglet et page d'arrivée de Publishing : `/publishing` ; le calendrier est à `/publishing/calendar`) : une phrase d'Atlas qui résume (« 7 ideas this week, 2 ready to schedule. Community is behind target, so 3 of them are Community. »), puis **Ready to review** (brouillons complets), **New ideas** (l'angle et la preuve), **Series** (3 à 5 posts : teaser, preuve, voix client, appel).
  - trois niveaux pour rester lisible : **la liste** (une ligne par idée : titre, la preuve la plus forte avec son chiffre, réseaux, créneau, délai s'il y en a un, confiance), **le volet** (pourquoi et toutes les sources, l'aperçu, un seul champ pour réorienter), **à la demande** (modifier la légende, changer le créneau, variantes, historique) ;
  - actions sur la ligne : principale (**Schedule** / **Draft it** / **Add to next week's plan** pour le lot du jeudi / **Send to Sage** pour une série) et **Not now ▾** (revenir demain, ou écarter avec la raison en un clic : Off-brand, Not timely, Already covered, Wrong pillar ; « Dismissed · Undo »). Quand une idée est ouverte, la liste ne sert plus qu'à naviguer (motif Inbox) ; les actions sont dans le volet ;
  - sélection et action groupée « Schedule N ready », avec Undo 10 s qui remet les idées dans Ideas ;
  - volet latéral (comme l'Inbox), en trois zones qui ne se ressemblent pas :
    1. **Why Atlas suggests this** (sur la couleur d'Atlas) : son raisonnement en deux phrases, puis chaque preuve en chiffre lisible avec la mesure nommée et un lien vers l'écran d'origine (« 6.4% · engagement rate on the Storm Jacket carousel · Insights ↗ ») ;
    2. **The post** : l'aperçu fidèle du réseau en taille réelle, légende entière, puis quand / visuel / Playbook ; « Edit caption » ; le diff surligné de la dernière réorientation et les 3 variantes (garder l'une, ou l'accroche de l'une sur le corps d'une autre) s'affichent ici ;
    3. **Ask Atlas for changes**, ancré en bas comme une barre de chat : la dernière réponse d'Atlas en bulle (y compris un refus franc : « I can't mention the Ridge 40L: it isn't announced »), le champ libre sur une seule ligne avec, à côté, un menu **Quick changes** (les angles et « 3 variants ») : au repos la barre tient en une ligne pour que le post reste visible ; la règle Playbook proposée après deux réorientations identiques apparaît là ; historique replié.
  - les idées « trou du calendrier » ne proposent jamais deux fois le même post et leur pourquoi est chiffré (posts prévus ce jour-là, retard sur la cadence de la semaine, pilier sous la cible, meilleur créneau).
  - le badge de l'onglet compte les idées prêtes à relire, pas le total.
  - la carte d'idée : la preuve en tête de sa ligne Meta (réseaux, pilier, créneau, fraîcheur), puis l'action suggérée d'Atlas et **Not now ▾** ; la règle Playbook proposée reste visible sur la carte, et dans le volet.
  - **Topics** (Rising with Echo) ferme la page Ideas, en liste : Use it (passe à Atlas) · Ignore · Restore, filtrée par état ; `?show=topics` y descend.
- Les cases vides recommandées du calendrier montrent l'idée « gap » d'Atlas (« Idea from Atlas · Review the idea »), ou « Ask Atlas for an idea » qui en crée une.

- **Calendar** : semaine (par défaut), mois, liste. Statuts : `Scheduled` · `Published` · `Draft` · `Needs you` · `To approve` · `Paused` · `Failed`. Barre : ‹ Today › et le titre de la période, la vue (Week · Month · List), puis le réseau (menu visible), un popover **Filters** (statut, label, campagne, pilier, auteur, profil, assigné ; le bouton compte les filtres actifs) et **Queues** (un volet). Les bandes de Sage n'apparaissent qu'en semaine. Notes de jour (« Trail Week starts » ; « quiet day » = Atlas n'y programme rien et déplace ce qui y est) et temps forts de Sage. Glisser-déposer vers un autre jour (Atlas commente le créneau, refuse un 4e post du profil). Badge needs-you = posts en échec.
- **Aperçu d'un post** (panneau) : aperçu fidèle (profil, format, premier commentaire, lien), statut, puis les propriétés utiles (publication, profil, format, pilier, campagne, file, assigné, lien, premier commentaire, labels éditables) ; auteur, approbation et suivi UTM sous « More info ». **Results** d'un post publié face à la médiane du réseau  avec « Recycle it » et « See in Insights » visibles ; Reschedule, Publish now et Duplicate visibles dans les outils du panneau ; Delete seul dans ⋯ (il s'annule depuis le dock, sans confirmation). **Comments** (Atlas, Claire, vous), historique. Bloc **Failed** avec **Retry now** / Publish without the link / Skip ; bloc **Paused** avec Resume.
- **Plan review** : en-tête et cadence vs Sage, ce que l'approbation change juste sous la décision, puis la semaine jour par jour (l'en-tête du jour compte les posts gardés), une case par post avec sa raison, **Approve plan (12 of 14)** · **Request changes** (v2 avec diff) · **Reject** puis « Ask Atlas for a new plan » (un vrai v2 : posts d'Atlas remplacés, Trail Week gardé).
- **Éditeur de post** : profils (dont **Instagram · Fernway Repair**) et **groupes** ; Atlas suggère Fernway Repair pour le pilier Repair & care ; texte commun puis variantes ; **Link** (UTM et lien court par Atlas, lien simple sur X, premier commentaire sur Instagram) ; **Per network** : format et premier commentaire pré-remplis ; visuel depuis Media (uploads compris) ; meilleur créneau d'Iris ; plafond de 3 signalé avec un jour proposé ; copilote (3 variantes construites depuis le texte, le pilier et le Playbook ; Shorten ; Adapt for LinkedIn) ; Playbook check live ; Schedule · Add to plan · Save draft · Ask Claire.
- **Drafts** : brouillons d'Atlas et de Sam, filtrables ; cartes en attente sur le Desk.
- **Queues** : « Tuesday tips » (LinkedIn, mar. 08:30) et « Sunday repair » (Fernway Repair, dim. 11:00) ; au repos les créneaux sont une phrase (« Every Tue 08:30 ») qui ouvre leur édition ; deux semaines à venir ; Atlas les remplit (Draft : à approuver ; Act : programmés).
- **Media** : médiathèque (30 photos + uploads) ; une barre : recherche, les filtres Type, Creator, Usage, Tag (visibles), tri, Grid · List, New folder, **Upload** ; une ligne de Juno par chose remarquée, chacune avec son action ; « licence ends » avec un remplaçant. Le volet d'un média : une seule demande groupée, note et alt text qui disent « Saved », dossier, tags retirables ; les faits du fichier sous « File details » ; posts qui l'utilisent ; activité.
- ⌘K / Chat : « Write a TikTok post about… », « Send Friday's post to Claire for approval », « Add a first comment with the size guide link », « Fill next week's Tips slots ».
- ⇧D : recycle, empty slot, better slot, queues, X rejected a post, ideas, rule proposal.

### 6.4 Insights — Iris

En tête : brief d'Iris, puis la pile **Needs you** (anomalies ouvertes, puis ses cartes du Desk, dont le rapport à approuver), avec le lien **Closed anomalies** en fin de pile ; « Alert rules » à droite du titre. Onglets : **Reports** · **Explore** · **Audience** · **ROI**.

- **Reports** : en tête, le champ **Ask Iris** (« A monthly report for Claire on Instagram and TikTok ») et les modèles sauvegardés, puis les **planifications** en lignes (« Scheduled » : fréquence, destinataire, prochaine date ; ce que fera Iris au cran actuel dans un popover ; « Paused » seulement quand c'est le cas ; Pause/Resume et More : fréquence, destinataire, format, suppression). Liste en cartes avec leur graphe (le rapport à approuver en premier, avec son statut) : briefs du jour (un nouveau à chaque jour), rapports hebdo (le lundi), bilans de campagne, rapports demandés. Un rapport se lit comme un texte, chiffres **sourcés** (survol = donnée et période). Rapport demandé (**Report Studio agentique**) : chaque section monte, descend, se raccourcit ou s'allonge, se retire ; « Add a section » (Results, Top 3 posts, What didn't work, Best times, By pillar, Community, Campaign vs goal, Labelled posts, Website results, Audience, Benchmark) ; champ « Tell Iris what to change » (« make it shorter and add the top 3 posts ») ; chaque changement a son Undo. Une campagne de Sage nommée dans la demande impose sa fenêtre, ses réseaux et la section objectif vs réel ; « labelled X » lit les posts d'Atlas portant ce label. Un rapport ouvert est une page objet (« ← Reports », titre, statut, meta : type, auteur et date, sections, « Sourced », partage) : **Share with Claire** (l'action de la page ; carte dans la file de Claire, sa réponse s'affiche en tête du rapport), tout visible dans l'en-tête : **Download ▾** (PDF = impression du rapport seul, .md, données .csv), **Schedule ▾** (chaque lundi ou chaque mois, à Claire ou à soi), **Save as template**, **Copy link** (lecture seule `?view=read`, sans outils) ; un ⋯ garde Rename, Duplicate, Duplicate for one network et Delete (Undo dans le dock). Les outils de section (monter, descendre, Shorter/Longer, retirer) restent visibles, au tactile aussi. Sous le texte : « Tell Iris what to change », puis **Ask Iris a follow-up** (mêmes chiffres qu'Explore ; quatre suggestions toujours visibles).
- **Explore** : filtre réseau puis période (Yesterday, 7 / 30 / 90 jours, ce mois, le mois précédent ou **Custom**, deux dates dans les 90 jours) ; quatre KPI nommés avec comparaison à la période précédente, les autres dans « More metrics » ; portée quotidienne ; **best time** par réseau (heatmap jour × créneau de 2 h, la note suit le filtre) ; perf par pilier contre la cible de Sage ; tableau des posts triable (réseau, date, pilier, auteur, reach, ER, clics), export CSV, une ligne ouvre le panneau du post (chiffres contre la moyenne du réseau, lecture d'Iris).
- **Audience** : abonnés (120 000, comme Listening), nouveaux abonnés, part des moins de 25 ans, pays et villes, âge et genre, par réseau ou tous ; la recommandation d'Iris quand l'audience ne colle pas au contenu (TikTok à 62 % de moins de 25 ans) avec « Brief Atlas ».
- **ROI** (GA4 mocké) : sessions, commandes, revenu, revenu par clic, par réseau (depuis les clics d'Explore), par campagne (revenu par euro de boost, boosts du mois compris), posts qui ont vendu ; « Tell Sage » en fait un fait Playbook (Undo).
- **Anomalies** : les ouvertes dans la pile (Mark handled, Snooze a week), les fermées dans un panneau (`?show=closed`, sélection multiple, Reopen), graphe, cause probable, confiance, **règle qui l'a levée** (lien pour l'éditer), actions (Atlas, Sage, boost avec confirmation et budget restant). Les règles d'alerte se règlent sur la fiche d'Iris (onglet Alerts) et sont évaluées à chaque battement : une règle créée par Sam peut lever une anomalie dans la seconde.
- **⌘K et Chat** : « Iris, a monthly report for Claire… », « Make the report shorter and add the top 3 posts », « Send it to Claire every Monday », « How did TikTok do last week? », « When should I post on TikTok? », « Reels vs carousels », « How are we doing? », « Which network brings sales? », « Who follows us on TikTok? » : mêmes chiffres qu'à l'écran.
- **⇧D** : « LinkedIn follower spike » (passe par les règles et le cran), « TikTok audience doesn't match the content » ; Skip to tomorrow écrit le brief du jour (et le lundi le rapport hebdo et les rapports programmés).

### 6.5 Listening — Echo

En tête : `PageHead` Listening, le brief d'Echo (sa phrase + mentions 7 jours, sentiment, part de voix), puis **Needs you**
(la pile), puis les onglets **Mentions** · **Competitors** · **Watching** · **Done**. Le badge du rail compte les cartes de
la pile (les mentions à répondre comptent pour une carte-lot).

- **Needs you** (pile, une carte à la fois) : le pic négatif urgent, les mouvements de concurrents (riposte recommandée
  en primaire, les autres en boutons visibles à côté, Dismiss avec Undo, Open), les mentions à répondre en **une seule
  carte-lot** (« 36 mentions waiting for a reply », « Ask Nova to reply to 36 » ou « Read them »), les créateurs à fit,
  les tendances à fort fit, et les décisions qui étaient sur les onglets : l'offre « Read “X” as Y from now on? » (Add to
  Playbook), les concurrents suggérés par Echo (Start watching, plafond respecté, Dismiss avec Undo) et ses leçons
  (Test it, Dismiss avec Undo, Proof). Un lot n'agit jamais sur des lignes cachées sous « Show more ».
- **Mentions** : une barre — filtres d'état avec compteurs (All, sentiments, At risk, Hidden) à gauche ; à droite la
  recherche (`Select` : chaque recherche avec son volume, « Manage searches… »), « N moving » ou « About this search »
  (mots-clés, volume, part négative, lecture d'Echo), « Talked about » (sujets de la recherche), produit ou tag, et
  « Export search » visible quand une recherche est choisie, More (Manage tags…, Echo's alert rules). Le fil vient juste
  dessous : en tête « Mark N as seen » et « Export CSV » visibles ; non vues en gras (ouvrir = vu), sentiment en pastille
  avec icône, « At risk » en statut, **Reply** (Nova) visible sur la ligne, ou **Hand to Atlas** quand Nova ne peut pas
  répondre ; Open / l'autre réponse / Hide / Like / Repost dans le More de la ligne ; sélection multiple (Nova reply, Hide, Hand to Atlas,
  Tag, sentiment) ; panneau de détail (Ask, sentiment corrigeable, tags).
- **Searches** et **Mention tags** : deux panneaux de réglages (`Sheet`) ouverts depuis Mentions. Recherches : slots
  « N of 15 », New search → formulaire en ligne en haut de la liste, interrupteur pause, Edit visible, Delete (Undo)
  dans More ; une nouvelle recherche collecte ~10 min puis affiche son volume. Tags : ajout en ligne, règle (produit,
  presse, créateur, concurrent, mots) appliquée à tout le flux avec Undo, suppression avec Undo.
- **Competitors** : filtre réseau (`?net=`), « Manage competitors », More › Echo's lessons (l'historique des leçons,
  Reopen). « All networks » : une carte par concurrent (dernier mouvement, part de voix et tendance, sentiment), puis
  « Side by side » replié (« Compare in a table ») et « Their top posts » replié. Par réseau : la lecture d'Echo
  (« Atlas tests their format »), le classement par taux d'engagement, le meilleur post de chacun.
- **Manage competitors** (`?manage=1`, l'ancienne route `/competitors/manage` y mène) : panneau de réglages ; site,
  comptes, date de suivi, événements ; Add a competitor → formulaire en ligne (plafond du garde-fou), interrupteur
  pause, Profile et Edit visibles, Remove (Undo, sans confirmation) dans More. Un concurrent ajouté est « lu » en 10 min.
- **Page d'événement** (`/competitors/:id`) et **fiche concurrent** (`/competitors/profile/:id`) : pages objet, sans
  onglets ; `PageHead` avec retour « Competitors », avatar, méta et statut (impact, « Needs a move »). Événement : la
  preuve, l'impact et la lecture d'Echo dans une carte (le même contenu que son « Why? » dans la pile), les ripostes en
  `Choice` (Suggest verrouillé expliqué par « Why Suggest »). Fiche : « Answer their … » en primaire, positionnement en
  popover, Against you (4 chiffres nommés, eux / vous), part de voix 6 semaines, sentiment, événements, top posts repliés.
- **Watching** / **Done** : créateurs et tendances qu'Echo suit sans demander ; ce qui a été décidé (Reopen).
- **Pic négatif** (⇧D) : 27 vraies mentions entrent dans le flux ; le garde-fou lève la carte Urgent avec trois coups
  qui agissent (pause d'Atlas + déclaration chez Claire, une carte de réponses Nova pour les 27, surveiller 2 h puis
  rendre compte). Pas de Crisis room.
- ⌘K / Chat : « negative mentions », « Who are the creators talking about Peakline? », « How do we compare with
  Trailkind on TikTok? », « What is Peakline up to? » répondent avec les chiffres de l'écran.

### 6.6 Strategy — Sage

Onglets : **Campaigns** · **Advocates** · **Pillars and cadence** (masqués sur une campagne, un kit ou un nouveau brief).

- **Campaigns** : en tête, **Moments ahead** (Black Friday sans remise, première neige, dernière date de commande, première rando de l'année : raison chiffrée, piliers, idées pour Atlas, *Add to the calendar* / *Not this year*), puis les campagnes avec statut (`Plan to review` · `Live` · `Done`), objectif, progression, dates. Données : **Trail Week** live (24 nov – 7 déc, ralentit après un départ à 128 %), **Repair Friday** terminée avec bilan d'Iris, **Gift guide that lasts** à valider.
- **New campaign brief** : champ libre + *More details (optional)* (produit, date de lancement, objectif et unité, budget, audience, réseaux cochés depuis la cadence). Sage réfléchit (« Reading your last 3 launches · Checking pillars and cadence · Splitting the work between agents ») et, si l'objectif chiffré ou la date manquent, pose la question (trois réponses en un clic, saisie libre, *Let Sage decide*). Un brief venu d'un autre agent ne pose pas de question : la campagne affiche « Sage assumed ».
  - **Plan** : gabarit selon l'objectif (pré-commandes, commandes, revenu, inscriptions, demandes, abonnés), angles du produit, accroche de la saison, réseaux tirés de la cadence, un pilier par post ; objectif et KPI, messages, audience, frise des phases, posts par phase, *Who does what*, risques, budget.
  - **Approve campaign** (désactivé avec la raison au-delà de 2 campagnes live) · **Request changes** (v2 qui applique chaque demande de la note et la liste au diff) · **Discard**.
- **Page d'une campagne** (objet, matrice §2/§16) : `PageHead` avec « ← Campaigns », nom, statut, période · posts · version, le brief en citation ; pas d'onglets du module. En revue, un bloc *Ask* sous l'en-tête porte la décision et ses raisons : objectif, budget, réseaux, blocage éventuel, diff de la version, *Approve campaign* sous « Sage suggests », puis *Request changes* et *Discard* (tertiaire, Undo du dock, 10 min), visibles ensemble. Puis trois onglets : **Plan** (progression, ajustements, recap, posts par phase ; le Campaign label à côté) · **Who does what** (une colonne par agent qui a des tâches, glisser ou *Move ▾* vers n'importe quel agent) · **Brief** (objectif, KPI, budget, audience, messages, risques).
- **Campagne live** : progression et « % of trajectory » (une seule règle pour la carte et la page : hors 85–120 % = caution), courbe plan vs réel qui avance avec les jours, ajustements de Sage (Apply sous « Sage suggests » / Decline, Undo au journal), **Campaign label** (posts d'Atlas, conversations de Nova), lien vers le calendrier. À la fin, **Recap by Sage, with Iris’s numbers** (premier paragraphe visible, le reste en *More info*, lien vers le rapport) et une leçon en proposition.
- **Onglet Campaigns, en plus** : *New campaign brief* (bouton bleu, onglets Campaigns et Pillars) ; les moments au-delà de 3 semaines sont listés sous « Coming up N » avec les mêmes verbes que dans Needs you (*Add to the calendar* / *Not this year*).
- **Pillars and cadence** : parts réelles sur 30 jours calculées depuis les posts d'Atlas, cible, écart ; description d'un pilier au clic sur son nom ; *Edit pillars* (parts et descriptions, contrôle de Sage) ; cadence par semaine (7 derniers jours calculés, cibles à steppers journalisées) ; propositions de Sage décidées listées sous « Sage’s proposals you decided N » (Apply / Decline dans Needs you, Undo).

### 6.7 Agents

Une seule entrée du rail, trois onglets : **Team** (`/agents`), **Shared rules** (`/agents/rules`, §6.9) et **Escalation** (`/agents/escalation`). Le seul compteur d'onglet est celui de Shared rules : les règles proposées par les agents, qui attendent Sam. Les anciennes adresses `/playbook…` redirigent (`?tab=words|facts|voice` vers la section de Shared rules, `?tab=escalation` vers Escalation, `?tab=pillars` vers Strategy › Pillars).

- **Équipe** (onglet Team) : 5 cartes. Monogramme, nom, département, statut, activité en cours, planning, **jauge d'autonomie** (combien d'actions en Act / Draft / Suggest), track record sur 30 jours (handled alone, escalated, approved unchanged %, undone), bouton Pause/Resume.
- **Fiche agent** (`/agents/:id`) : un en-tête de page (retour « Team », signature de l'agent, département, rôle, « On shift » et son planning, statut Active / Paused, menu Pause ou Resume), puis deux onglets, **How it works** et **Track record**.
  - **How it works**, dans cet ordre : les demandes de l'agent (promotion, rétrogradation) quand il y en a ; la carte **Autonomy** ; **Guardrails** et **Escalation** côte à côte ; la carte **Playbook**.
  - **Autonomy** (pattern *autonomy-dial*) : un réglage global (**Cautious** / **Balanced** / **Autonomous**, **Custom** dès qu'une action est réglée à la main) qui déplace les actions non verrouillées selon leur risque, avec Undo ; une phrase explique le preset et une seule ligne donne le volume (« 275 of 303 messages a week run on their own »). En dessous, une liste dense, une ligne par action, groupée par risque (**Low risk** · **Medium risk** · **Always you**) : icône teintée à la couleur de l'agent, nom, et un contrôle segmenté **Suggest · Draft · Act** dont le cran choisi prend la couleur de l'agent. Le détail est à la demande (chevron) : l'exemple Fernway, ce que produit chacun des trois crans (le cran actuel teinté), le volume et le taux d'approbation sans modification. Après un changement, une ligne sous l'action dit ce qui se passe désormais. Les actions 🔒 sont dans **Always you**, sans contrôle, avec la raison. L'historique (demandes passées, acceptées ou refusées, rétrogradations) se déplie au pied de la carte.
  - Effet immédiat et visible : passer une action en Act fait quitter le Desk aux remontées concernées, qui deviennent des entrées du journal (« Handled on its own after you switched to Act »).
  - **Guardrails** : éditables (plafonds, horaires, sujets toujours remontés) ; « Add a guardrail » ouvre le formulaire.
  - **Escalation** : en lecture, les règles que l'agent surveille, avec « Edit in Escalation » (liste filtrée sur l'agent).
  - **Playbook** : une ligne compte ses règles et faits, rappelle la voix et les mots partagés et les règles proposées, avec « Open in Shared rules ».
  - **Track record** : « Day by day · last 30 days » (barres et légende chiffrée), puis les 10 dernières actions et « Full journal ».
- **Alerts** (Iris et Echo) : règles éditables (métrique ou recherche, condition, seuil, vers le Desk ou Claire, actif ou non).
- **Garde-fous** ajoutables, modifiables, supprimables. **Escalation** : règles structurées à partir de conditions prêtes à l'emploi (blessure ou sécurité, presse, menace juridique, créateur au-delà de N abonnés, remboursement au-delà de N €, plus de N mentions négatives par heure, mention d'un concurrent, dépense au-delà de N €, métrique en baisse de plus de N %), envoyées à Sam ou à Claire, activables et supprimables ; elles s'éditent à un seul endroit, l'onglet **Escalation** d'Agents : une liste filtrable par agent, où l'on choisit qui décide (You ou Claire), ajoute, active et supprime (Undo). La fiche agent et Settings › Approver la montrent en lecture avec un lien.
- **Demandes de promotion** (pattern *permission-request*) : un agent qui le mérite remonte une carte **Promotion request** sur le Desk : « Nova wants to answer complaints on her own. You approved 46 of her last 50 complaint replies without changes. » Preuves dépliables (les 50 réponses, les 4 modifiées avec le diff). Choix : **Allow** · **Try for a week** (revient automatiquement en Draft après 7 jours, avec un bilan) · **Not yet**.
- **Rétrogradation** : après 2 annulations sur la même action en 24 h, l'agent propose lui-même : « You undid 2 of my shipping refunds today. I'll go back to drafting them until you say otherwise. » Choix : OK · Keep me on Act.

### 6.8 Activity

Journal complet des agents (pattern *agent-ledger*) : horodatage, agent, action, objet (lien), raison, règle appliquée, statut (`Done` · `Approved by you` · `Edited by you` · `Rejected` · `Undone` · `Redone`), Undo/Redo tant que c'est réversible, avec le temps restant (« Undo · 9 min », bouton tertiaire), Open sur la ligne au survol. Filtres : agent, statut, réversible seulement, période. Groupement par jour (titre, compte, qui a travaillé). Une ligne s'ouvre sur le détail (raison, règle, avant/après) ; on n'y dit la réversibilité que quand elle n'existe plus. Données : ~120 entrées sur 3 jours.

### 6.9 Playbook (Agents › Shared rules)

La mémoire de marque, visible et éditable (pattern *memory-panel*). « Playbook » reste le nom de l'ensemble des règles (« Add to Playbook », « Playbook check ») ; l'écran qui les montre est l'onglet **Shared rules** d'Agents. Ce qui vaut pour un seul agent se lit aussi dans l'onglet Rules de sa fiche (§6.7).

- Sections (contrôle segmenté, `?section=`) : **Rules** (do / don't, avec en texte les agents qui les appliquent et leur nombre d'utilisations sur 30 jours, filtre par agent) · **Facts** (produits, prix, politiques de retour et garantie, horaires du support : ce que Nova cite) · **Words** (interdits et préférés) · **Voice** (curseurs : warm ↔ neutral, playful ↔ serious, short ↔ detailed, avec un exemple de phrase qui change en direct). L'escalade a son propre onglet (§6.7) ; les piliers ne vivent que dans Strategy.
- Chaque règle : texte, origine (« Added by you » · « Learned from your edit on Nov 18 » · « Onboarding »), agents concernés, utilisations, **Pause** et **Delete** avec Undo.
- **Règles proposées** par les agents, repérées dans les corrections de Sam : « You removed emojis from 9 of my last 10 LinkedIn drafts. Make it a rule? » → Add · Dismiss.
- Une seule barre : les sections à gauche ; à droite la recherche, le filtre par agent, « Add a rule » ou « Add a fact » et un menu **More** (« Check a message », « What's the Playbook? »).
- Les règles proposées passent en tête, sous « Proposed rules need you » (Add to Playbook · Dismiss, « Add all » s'il y en a plusieurs).
- **Brand** : résumé, audiences, objectif, liens pour les lecteurs et langue, chaque retrait avec Undo ; les concurrents tiennent en une ligne qui renvoie à Listening.
- Test en direct : « Check a message » (menu More), où Sam colle un texte et voit quelles règles il enfreint.

### 6.10 Barre de commande (⌘K)

- Navigation (« Go to Inbox »), actions (« New post », « New campaign brief », « Pause Atlas ») et **brief à un agent**. Le destinataire est détecté par nom ou par intention (pattern *agent-router*, réattribuable).
- Intentions scriptées (au moins 12) avec réponses crédibles et résultat concret :
  1. « Atlas, a post about the weekend sale on Friday » → brouillon dans Publishing + remontée.
  2. « Write a LinkedIn post about our repair programme » → idem, routé vers Atlas.
  3. « How did TikTok do last week? » → carte de réponse d'Iris avec graphe.
  4. « Best time to post on Instagram? » → réponse d'Iris avec heatmap.
  5. « What is Peakline up to? » → résumé d'Echo avec liens vers les événements.
  6. « Pause Atlas until Monday » → confirmation et changement d'état.
  7. « Nova, never offer codes on complaints » → règle proposée pour le Playbook.
  8. « Brief: launch the Storm Jacket in March, 300 pre-orders » → ouvre Strategy avec le brief pré-rempli et lance Sage.
  9. « What needs me today? » → résumé de la file du Desk.
  10. « What did Nova do overnight? » → résumé filtré du journal.
  11. « Reply to Léa » → ouvre la conversation dans l'Inbox.
  12. « Show me negative mentions this week » → Listening filtré.
- Au repos, la barre liste la navigation et les actions ; pauses et fiches d'agent n'apparaissent qu'en tapant (« pause atlas », « nova »).
- Repli pour le reste : « I'm not sure what you mean. I can draft posts, answer questions about performance, check competitors or change how agents work. » avec 3 suggestions cliquables. Jamais de réponse inventée sur des données.
- Réponses « streamées » mot à mot (simulé), avec une phase de réflexion courte.

### 6.11 Première expérience (signup → Desk Jour 1)

Objectif : un nouveau trial self-serve passe par les vraies briques d'Agorapulse et d'Archie, simplifiées. On n'automatise que ce que le vrai produit automatise, et ce qui prend des heures est annoncé avec son délai. Le détail écran par écran, avec la brique réelle et ses sources, est dans `design-plans/onboarding-reality.md`.

**Le cadre.** Plein écran, sans barre latérale. En haut : le logo, une progression en 5 étapes (Account · Profiles · Playbook · Team · First results), et « Finish later » à partir de Connect (l'équipe démarre avec ce qui est réglé ; sans Playbook, elle part du site, comme le repli d'Archie). En bas : « Running a test session? Skip to the 30-day workspace ». Pied collant : Back à gauche, la décision à droite. Chaque écran a sa route (`#/onboarding/signup`, `about`, `team-org`, `connect`, `playbook`, `team`, `results`), et le sous-écran de la Playbook est dans l'état persisté (`setup.pb.sub`). La logique est dans des modules purs (`model.ts`, `day1.ts`), testés.

1. **Signup.** L'écran réel : « Welcome aboard 👋 », « Try us for free. No credit card needed. », « Sign up with Google » / « Sign up with Apple » (sélecteur mocké : Sam Rivera), ou « Business email » + « Confirm email » + « Password ». Les messages d'erreur sont ceux du produit (emails jetables refusés). Le prénom vient du compte, ou de l'adresse.
2. **About-you en 2 écrans.**
   - « Let's get to know you » : prénom, nom (pré-remplis), téléphone avec indicatif (obligatoire).
   - « Your team and organization » : nom (pré-rempli depuis le domaine), « How many people are handling social media in your company? » (1-2 / 3-5 / 6+), outil actuel (7 options réelles), « Where did you first hear about us? » avec sa relance, « Are you based in the USA? ». CTA « Start my trial », avec « 16-day trial · Advanced plan ».
   - Les listes passent par le menu du repo, jamais un `<select>` natif. « Start my trial » lance la lecture du site en arrière-plan (`analysisAt`).
3. **Connect, passable.**
   - « Almost there! It's time to add your first profile » : la grille réelle de 10 réseaux, X marqué « Trial: 1 X Lite + 1 X Plus ».
   - Un réseau ouvre une fenêtre OAuth mockée (« Continue to Facebook », permissions listées), puis « Select profiles to connect » avec les pages du compte. `@fernway.repair` est en « Permissions missing » : « Fix permissions » repasse par le fournisseur.
   - Réassurance visible (lit / ne publie rien sans toi / ne voit jamais le mot de passe). « Invite up to 3 people » pour qui ne gère pas les comptes. Sur mobile : « Connect from your computer », « Email me the link ».
   - « Skip for now » ouvre l'enquête d'Archie : 5 raisons, la réassurance de chacune, l'invitation optionnelle.
4. **Playbook (brique d'Archie).**
   - « Let's understand your brand. » : URL pré-remplie avec le site deviné, ou « I don't have a website », qui lance l'interview courte (4 questions, passables après la première).
   - « How should we learn your voice? » : profil connecté (recommandé, « Reads its last 200 posts »), document, texte collé, ou site (« Less accurate than your posts »). Sans compte, le profil est indisponible.
   - Chargement en 3 étapes avec la vraie copy : ~3,6 s si le site est lu depuis « Start my trial », ~10 s sinon.
   - Récap éditable avec les champs d'Archie. « Save and continue » est bloqué par les champs requis de `computeBriefMissingFields`, avec ses libellés (`missingFields`). Les concurrents trouvés servent à Echo.
   - Seulement avec un compte : « What Nova learned from your public replies », en mots simples, chaque ligne à garder, corriger ou retirer.
5. **Équipe et autonomie.** Les 6 agents, chacun avec ce qu'il fera et quand. Sans compte, Nova et Echo affichent « Needs an account ». Un réglage global Cautious (par défaut) / Balanced / Autonomous, ses compteurs nommés, et « Adjust per agent ». Si l'équipe compte 3 personnes ou plus : inviter Claire comme valideuse. CTA orange « Start my team ».
6. **Premiers résultats, honnêtes.**
   - Ready now : Atlas a écrit 3 brouillons depuis le site et la Playbook. Avec un compte, « Schedule for … », avec Undo. Sans compte, c'est un aperçu, et « Connect to schedule » (le blocage `noPublishingAccount`) ouvre la même grille.
   - Nova a préparé les réponses aux messages importés (« Send N replies »), seulement avec un compte.
   - What takes longer : Echo « In about 2 hours, after the backfill », Iris « Later today, once your history is imported » (avec Sage et ses piliers), le brief « Tomorrow at 07:00 ». Chaque ligne passe à « Ready » quand c'est livré.
   - L'écran reste accessible depuis le Desk (checklist « Review drafts »).

**Desk Jour 1.** État `phase: 'day1'`, construit par `buildDay1` à partir du seed Jour 30. Seul l'historique des réseaux connectés est importé : sans compte, pas d'Inbox, pas de posts, pas de veille. Ce que les agents ont fait en 30 jours disparaît. Ce qui prend des heures attend dans `setup.pending` et `deliverDue` le livre quand l'horloge y arrive.

Une connexion tardive (checklist, résultats) importe l'historique de ce réseau et annonce Nova (~10 min, le temps de l'import Inbox), Echo et Iris, jamais deux fois.

Sur le Desk, jusqu'au premier brief : la carte « Welcome aboard, Sam. », où chaque agent dit ce qu'il a fait ou à quelle heure il livre. À côté, la checklist **Getting started**, qui suit les 4 jalons d'activation réels : « Connect a profile », « Schedule your first post », « Reply to your first Inbox message », « Look at your first report ». S'y ajoute « Finish your Playbook » si la Playbook est mince. Le moteur d'événements saute ceux qui supposent un historique.

### 6.12 Settings

Comptes connectés (état, dernière synchro ; « Reconnect » visible seulement si le compte a un problème, « Resync now » et « Remove » dans le menu ⋯, le retrait avec Undo et son impact écrit) · invitations en attente, chacune annulable avec Undo · thème · notifications in-app (quels types déclenchent un toast) · profil de Sam · Claire comme valideuse : résumé en lecture des sujets qui lui vont, lien « Edit in Escalation » (§6.7). Rien de plus.

---

### 6.13 Chats — parler à l'équipe

Pattern standard du marché (Hootsuite Wisdom, Sprout Trellis, Ask Vista, Emplifi Fuel AI), ici en version « équipe ».

- **Où** : une entrée **Chats** dans la barre latérale (liste des conversations, non lus, « New chat ») et un **tiroir** ouvrable depuis n'importe quelle page (bouton « Chat » dans la barre du haut). Le tiroir démarre la conversation avec le **contexte** de la page (« the Inbox · Broken strap on a 3-week-old Ridge 28L »). ⌘K reste pour les commandes rapides.
- **À qui** : à l'équipe. Protopulse route vers le bon agent ; une **@mention** (« @Atlas ») choisit. Plusieurs agents peuvent répondre dans le même fil (Echo repère Peakline, Atlas propose un contre-post).
- **Réponses en cartes riches**, toujours avec les sources : graphe d'Iris, brouillon de post avec réseau et créneau, réponse client avec l'avatar de l'auteur, liste d'éléments cliquables, règle proposée, brief de campagne.
- **Le fil** : en-tête de page « Chats » avec « New chat » (bleu, action de liste), la conversation sous son titre avec « More ▾ » (Delete chat, défait depuis le dock). Le champ : « @ » à gauche (menu des agents), le nom de qui répondra à droite dès qu'on écrit. Les bulles et la carte de règle sont les mêmes que dans le fil d'une carte du Desk. Dans une bulle, l'action proposée porte la marque de l'agent dans le bouton (la bulle le nomme déjà).
- **Agir avec validation** : rien ne part sans un clic dans le fil. Schedule (le post rejoint le calendrier), Send (la réponse part, la carte du Desk se règle), Add to Playbook, Build the campaign plan (ouvre Sage), Boost. Edit et Shorter sur les brouillons.
- **Suivis proactifs** : un agent revient dans la conversation plus tard (« Early read on the post Atlas scheduled… boost it with €100 ? »), sans toast : la conversation passe en non lu.
- Deux conversations existent au départ (« Why is TikTok down? », « Weekend sale post »). Un état vide propose des exemples de demandes.

### 6.14 Video — Juno

Inspirations : Opus Clip (score de viralité, ClipAnything, auto-reframe, templates de sous-titres, B-roll, brand kit), ElevenLabs (doublage dans la même voix, Voice Isolator, overdub), Remotion (un clip est une composition : tout ce qui est à l'écran au temps t se calcule à partir du clip), Descript (on édite la vidéo en éditant le texte).

- **Médias réels** : 3 vidéos MP4 (footage libre de droits + voix off générée), transcript horodaté au mot, pistes `clean` (studio sound) et doublages FR/DE/ES/IT dans la même voix, posters et bandes de vignettes. Régénérés par `scripts/media/build.mjs`. Le live « Repair Friday » est affiché 52 min avec chapitres ; le fichier ne contient que les chapitres retenus.
- **Onglets** `/video` (Clips) · `/video/sources` ; **Settings** ouvre un panneau `/video/settings` (chaîne surveillée, Brand kit avec aperçu ; `/video/brand` y redirige). « Add a video » (bleu) ouvre un popover (lien ou fichier) ; `?add` l'ouvre depuis ailleurs. Phrase de Juno en tête.
- **Clips** : Ready to review, une carte par clip (couverture, durée et badge « Virality 87 » posé sur l'image, hook, preuve chiffrée, une ligne de méta : réseaux, langues, Edited, « N to check » qui détaille caption / cadrage / versions ; « Held: Hugo… » en pastille). Actions visibles : Review, Back tomorrow, Dismiss ▾ (raison) ; s'il y a plusieurs clips prêts, le principal est « Send N to Atlas » (avec Undo) et « Send this one » en second. Being made (phase et progression), On trial, Later, Sent to Atlas (créneau, lien calendrier), Published (vues, engagement, rétention ; « Did worse than usual… » et « Recut, product first » ou le lien vers la nouvelle coupe). Barre de filtres standard avec le filtre « Video ▾ ».
- **Sources** : grille des vidéos (méta et jauge), vide → « Add a video ». Ajout : Video link (validation, un lien privé échoue avec la raison et Retry ; le prototype ne peut pas ouvrir de lien : un échantillon est utilisé et l'écran le dit) ou Upload a file (fichier réel lu pour la session, transcript échantillon). Fiche vidéo `/video/sources/:id` : en-tête standard (retour Videos, statut, méta « Sent this week: n of 5 », « Sample transcript »), **People on screen** sous le lecteur (Hugo, autorisation signée ou non, « Release is signed », pastille « 1 unsigned »), Make clips / Retry en actions d'en-tête, lecteur, transcript avec les moments choisis, bande de clips (« Held » si retenu), chapitres, **Find clips about…** (sujet, longueur, nombre → nouveaux clips avec leurs preuves).
- **Éditeur pleine page** `/video/clips/:id` : en-tête standard (retour Clips, titre éditable en place, un statut, méta « From … », « Virality N » qui ouvre le détail du score et son track record, chiffres ; actions Back tomorrow, Dismiss ▾, Send to Atlas, Recut pour un flop, Open the calendar une fois envoyé). Un clip retenu affiche sous l'en-tête une bande « Not going out: … » avec « Hugo’s release is signed ». Transcript à gauche (mots cliquables, Delete / Restore, Fix spelling pour les sous-titres seulement, Change the words saisi puis confirmé par Sam (Re-voice), Remove fillers, Remove pauses, Start earlier / End later avec la phrase, Start one sentence later / End one sentence sooner), lecteur au centre avec le **sélecteur de version** (All · TikTok · Reels · Shorts · LinkedIn feed · Facebook), format 9:16 / 4:5 / 1:1 / 16:9, zones de sécurité, Undo/Redo ⌘Z ⇧⌘Z, et sous le lecteur la note de la version choisie avec « Back to Juno’s version », inspecteur à droite en 5 onglets (+ Results une fois publié : vues, temps moyen, complétion, « All the numbers », où les gens partent, « Recut from ») : **Captions** (mots mal entendus avec « Fix it » en tête, 5 templates, police, position, mots par ligne, couleur, langue, taille, emoji, capitales, export `.srt` réel) · **Layout** (note de cadrage, Framing : Auto-track, Fill, Fit, Split, position du sujet, plans suivis ; Brand : logo, barre de progression, carte de fin, B-roll suggéré sur les mots) · **Hook** (hooks, le sien, carte hook, **Hook trial** : ce que Juno testerait et pourquoi, « Trial 2 hooks first », Stop, « Use the winning hook » ; **Cover** : 3 cadres, texte, titre YouTube) · **Audio** (studio sound avec « Hear the original », musique et ducking, doublages Listen / Approve, mots re-voisés) · **Post** (réseaux et version hors spec, légende par réseau avec la vérification Playbook, créneaux d'Atlas, détails : Virality et raisons, « Why this moment? » sourcé et clip comparable, label, campagne de Sage). Timeline en bas (vidéo, sous-titres, B-roll déplaçable ou proposé sur la piste vide, musique, poignées de trim calées sur les mots, zoom). **Ask Juno** ancré : champ, Send et les demandes toutes prêtes visibles sous le champ (Shorter, Start with…, Remove the ums, Punchier captions, Pick a better cover, French version) ; refus franc pour changer les mots de quelqu'un.
- **Desk** : carte « N clips from … are ready » (Juno → Atlas) dont l'approbation envoie les clips au calendrier ; carte « Fix … in N captions » en Draft ; Good news réelle quand un clip publié dépasse 1,5× la moyenne de son réseau ; « … won the hook trial » (Draft) ; « Add “Open clip hooks on a number” to the Playbook? » (Worth a look, une fois) ; « Post a new cut of … ? » (Draft). Undo d'une décision du Desk retire aussi les posts, les corrections, le hook gagnant ou la règle.

## 7. Proactivité simulée

Le prototype vit sans qu'on touche à rien.

- **Moteur d'événements** : toutes les 25 à 40 s (cadence réglable), un agent produit un événement scripté. Si l'action correspondante est en Act, il devient une entrée du journal avec toast et Undo. Sinon, il devient une remontée qui arrive en haut de la bonne file avec une animation.
- **Script** (au moins 20 événements, joués dans l'ordre puis en boucle avec des variantes) couvrant : nouvelle plainte, question produit, DM presse, avis 1 étoile, créateur qui mentionne la marque, pic de mentions négatives, baisse de prix chez Peakline, post viral chez Trailkind, anomalie de reach, post qui surperforme (boost ?), visuel manquant, code promo manquant, **demande de promotion** de Nova, **rétrogradation** proposée par Nova, ajustement de cadence par Sage, campagne Trail Week qui dépasse sa trajectoire, Claire qui répond, règle proposée pour le Playbook.
- **Agents en pause** : leurs événements ne se produisent pas, et la pilule Running now l'indique.
- **Vidéos** (événements `video` du script) : un nouvel upload YouTube passe par Transcribing · Finding moments · Reframing · Writing captions (~40 s), puis les clips arrivent. Suggest : Juno demande avant de découper ; Draft : carte Desk ; Act : clips faits seuls. Si l'envoi est en Act, Juno envoie elle-même les clips à 80+ (Undo au journal). Événement « Juno · product names misheard in captions » : relecture des sous-titres des clips à revoir, selon le cran de Fix captions. Un clip envoyé passe Published à l'heure de son premier post (« Skip to tomorrow 08:00 » pour le provoquer).
- **Idées proactives** (événements `idea` du script, dans le même moteur) : **flux continu** (un post d'Iris qui repart, une tendance d'Echo, une mention client : l'idée arrive en haut d'Ideas, datée et sourcée) ; **lot du jeudi** (« Ideas for next week », jusqu'à 6 idées qui peuvent rejoindre Plan review) ; **urgent → Desk** (fenêtre courte, ex. première neige : carte Needs you qui ouvre l'idée ; traitée d'un côté, elle disparaît de l'autre) ; **trou du calendrier** (jour à moins de 2 posts ou pilier sous la cible). Le battement de cœur fait expirer les idées à fenêtre et revenir les « Not now ».
- **Le temps avance** : l'horloge de l'app part de 08:12 et avance avec le temps réel. « Skip to tomorrow 08:00 » (panneau modérateur) génère un nouveau brief et une nouvelle file.

### 7.1 Claire simulée

« Ask Claire » envoie la remontée dans **Waiting on Claire**. Après 30 à 60 s, Claire répond : approuve (« Go. Keep it short. »), demande une modification (« Remove the price, legal hasn't confirmed it. ») qui renvoie la carte à Sam avec le commentaire, ou refuse (« Not now, we'll address it in Thursday's newsletter. »). La réponse dépend du type de remontée (table de réponses scriptées). Toast « Claire replied ».

---

## 8. Panneau modérateur (⇧D)

Caché, pour l'animateur du test.

- **Day 30 workspace** (reset, état initial Jour 30) · **Start onboarding** (ouvre le signup) · **Day 1 Desk** (saute le signup avec tous les défauts) · une ligne dit l'état courant. Tous gardent le tester log.
- **Skip 2 hours** (dans Time) : avance l'horloge de 2 h et livre ce que le Jour 1 annonce avec un délai (sujets d'Echo, rapport d'Iris, piliers de Sage).
- Proactive feed : on/off, cadence (10 s / 30 s / 60 s), **Trigger now** avec un menu de tous les événements scriptés.
- Les quatre arrivées d'idées sont déclenchables une à une (marquées « idea » / « idea + Desk ») : knots carousel (flux), first snow (urgent), empty day (gap), Thursday batch (hebdo).
- L'arrivée d'une vidéo est marquée « video » : new YouTube upload (Storm Jacket on the GR20).
- Time : Skip to tomorrow 08:00.
- Scenario presets : « Calm morning » (4 remontées), « Busy morning » (12), « Competitor day » (Peakline + Trailkind), « Trust test » (2 demandes de promotion + 1 rétrogradation).
- **Tester log** : enregistre chaque action du testeur avec horodatage (navigation, approve/edit/reject/snooze/undo, changements d'autonomie, commandes tapées, temps passé par carte). Ideas : idée ouverte, réorientée (mode), décision `ideas/decision` (acceptée telle quelle / modifiée / rejetée avec la raison / envoyée à Sage) avec le temps jusqu'à la décision ; compteurs dédiés. Compteur « Onboarding screens » (écrans du parcours atteints). Compteurs en direct. **Export JSON** et **Clear**. Stocké en localStorage.

---

## 9. Données mockées

Un module de données par domaine, typé. Toutes les dates sont relatives au « maintenant » de l'app. Volumes minimum :
- 18 remontées initiales sur le Desk couvrant les 5 agents et tous les types, dont 3 « Good news » ;
- 55 conversations Inbox (8 réseaux, dont 3 sur Fernway Repair, 4 Trail Week, 4 en langue étrangère) + 15 contacts avec commandes, 8 règles d'Inbox, 8 réponses sauvegardées, 7 labels, une équipe de 4 ;
- Publishing : 34 posts (semaines passée et courante, dont 3 sur Fernway Repair, 3 brouillons), 14 items de plan + 14 d'un plan v2, 30 médias (1 licence de créateur qui finit en décembre), 2 files (8 textes), 1 note de calendrier, 7 profils dont Fernway Repair ;
- Insights : 4 rapports hebdo, 1 brief, 1 bilan de campagne (+ un brief par jour simulé, un hebdo le lundi), 6 anomalies (3 ouvertes) et 9 signaux mesurés pour les règles d'alerte, 4 règles d'alerte, 18 posts suivis, 90 jours de portée quotidienne, 7 profils de best time, audience de 6 réseaux (120 000 abonnés), entonnoir GA4 par réseau et 2 campagnes, 2 boosts du mois (€580 de €1,500) ;
- 4 concurrents (chiffres par réseau), 15 événements concurrents, 20 top posts concurrents, 8 leçons, 50 mentions (+ 27 du pic), 5 tags à règle, 5 fiches créateurs, 8 tendances, 12 recherches, 3 règles d'alerte ;
- 3 campagnes (1 live, 1 terminée, 1 à valider), 4 piliers, 6 cibles de cadence, 3 propositions, 4 temps forts ;
- 25 règles de Playbook, 3 règles proposées, 20 faits ;
- 120 entrées de journal ;
- 3 vidéos (2 traitées au départ, 1 qui arrive), 9 clips dont 6 à relire, 1 programmé, 2 publiés (dont « Fabric goes last », sous la moitié de la moyenne TikTok) ; 2 essais de hooks passés (un nombre a gagné les deux) ; 5 mots mal entendus par le speech-to-text ; 1 client à l'écran sans autorisation (Hugo, GR20) ; une version par réseau, une couverture et un « Track record » par clip.

Tous les textes sont crédibles, spécifiques et variés : pas de lorem ipsum, pas deux brouillons identiques, des noms et des handles réalistes, des chiffres cohérents entre les écrans (le reach du brief = celui d'Explore).

Visuels : scènes et photos produit **générées en SVG** dans le code (montagne, lac, sac, gourde, veste, atelier…), aucune image téléchargée. Clients : initiales ; agents : avatars illustrés (§10).

---

## 10. Direction visuelle — brandbook Agorapulse v2

Source qui fait foi : le brandbook `mbousendorfer/deskmates` (`brand/BRAND.md`, page `brandbook/product.html`). Dans le produit, **ADS possède l'interface ; la marque ajoute qui a fait quoi** (marques d'agents, couleurs base/wash/ink, voix). Une surface calme, six couleurs pour l'équipe, un seul orange pour la personne qui décide. Clair par défaut, un thème sombre au choix (bouton soleil/lune dans la barre du haut et dans Settings, choix mémorisé).

- **Palette Agorapulse** (valeurs `--ref-color-*` d'ADS, lues sur `agorapulse/design`) : canevas `grey-bg #F9F9FA`, cartes blanches **bordées en `grey-20 #D6DAE0`**, sans ombre (pas d'élévation imbriquée) ; fonds secondaires `grey-05` / `grey-10`. Sombre (ADS n'en a pas, dérivé) : nuit bleu marine construite depuis `grey-150` (`#121a28`).
- **Encre** : `grey-100 #344563` et `grey-80 #5D6A82`, jamais plus clair (`grey-60` = désactivé). Hiérarchie par taille et graisse. Tous les filets en `grey-20`.
- **Orange `#FF6726`** (`orange-100`, survol `orange-150`) pour l'action principale. **Bleu électrique `#178DFE`** pour tout ce qui est interactif : liens, actions tertiaires (`#0E72D6`), focus, sélection, contrôles, survol des cartes (bordure bleue). Jamais de bleu pour teinter une donnée : les graphes utilisent `data-navy #4A6ACC`. Statuts : `red`, `tag-orange`, `green` d'ADS.
- **Une couleur par agent**, utilisée partout où l'agent apparaît (marque, tuiles d'icônes, libellé « Nova’s reply » en encre, lignes du Shift board, graphes qu'il signe) et **nulle part ailleurs** : jamais un bouton, un lien, un statut, une sélection, une bande ou une barre latérale. Valeurs exactes du brandbook §3.4 — Nova peony `#CC2878`, Atlas tangerine `#DC6A30`, Iris `#8A62CC`, Echo cyan `#12AABA`, Sage lime `#42B85A`, Juno emerald `#12A87A` — avec lavis (tuile), encre (texte AA) et un jeu sur fond sombre (base relevée, lavis sombre, encre claire). Réseaux aux couleurs `--ref-color-<réseau>` d'ADS.
- **Marques d'agents** (brandbook §6) : symboles géométriques sans visage ni membres, posés sur leur tuile lavis (rayon 25 %) — Nova bulle, Atlas trajectoire, Iris lentille, Echo ondes, Sage feuille, Juno cadre et lecture ; Claire (humaine) = anneau et coche en trait gris, jamais dans la rangée de l'équipe. `AgentAvatar` / `Mark` (`src/ui`), tailles 22 / 28 / 44 / 96 ; `mono` à 16 px en encre à côté du nom. La marque ne boucle jamais pour dire « occupé » : l'état s'écrit.
- **Icônes teintées** : chaque type de remontée a son icône dans une tuile aux couleurs de l'agent (message, calendrier, graphe, radar, flamme, bouclier, livre…). Les réseaux sont des pastilles à leur couleur.
- **Schemes** (brandbook §8) à la place des illustrations : diagrammes abstraits sur une scène plate (`--void`), lignes 2 px dans la couleur de l'agent qui agit, squelettes de cartes en `grey-10`. Brief (le travail de l'équipe converge vers une carte), All clear (anneau d'approbation fermé), états vides (gris, aucun agent), inscription (les six reportent à toi), fiche agent (sa tuile sur son lavis). Pas de paysage, pas de personnage, pas d'étincelles pour l'IA.
- **Typographie** : Geist (divergence assumée du brandbook, qui dit Averta : plus étroite, elle garde la densité d'information ; Matt, 01/12), corps 14, échelle 12 · 13 · 14 · 16 · 19 · 24 · 32. Mono seulement pour les horodatages et les raccourcis, jamais pour les phrases.
- **Formes** : rayons serrés, plus que le marketing (Matt, 01/12) : 4 (chips), 6 (contrôles), 8 (cartes), 12 (panneaux), via `--r-*`. Chips et pilules entièrement arrondies. Espacements généreux (cartes en 20 px).
- **Ce qui se clique se voit** — trois apparences seulement :
  - **Action** : bouton principal (orange plein, une seule par zone), secondaire (blanc, bordure `grey-20`), tertiaire (sans fond, texte et icône bleus, souligné au survol). Les boutons icône seule (fermer, supprimer) restent gris.
  - **Choix** (options d'une décision, ripostes) : ligne blanche avec bordure, touche numérique et flèche à droite ; survol = bordure bleue et fond `electric-blue-05` ; « Recommended » en texte bleu avec une étoile, sans pastille.
  - **Information** : jamais de fond ni de bordure — texte avec icône ou séparateur « · » (sources, règles appliquées, métadonnées). Les statuts restent de petites pastilles teintées, sans bordure ni ombre, plus petites que les boutons.
  - Texte d'action `electric-blue-150` ≥ 4,5:1 sur blanc. Le libellé blanc sur `orange-100` suit ADS (≈ 2,9:1, choix assumé du DS).
- **Le texte se mérite** (demande de Matt, 26/11 : « l'interface est fortement textuelle »). Trois niveaux : **visible** = ce qui fait comprendre et décider en un regard (titre, une ligne de raison au plus, le chiffre clé nommé, l'action) ; **popover** au clic ou au survol = définition, source, détail d'un chiffre ; **panneau « More info » / « Why? »** = raisonnement complet, preuves, règle citée, historique, alternatives. Rien d'utile n'est supprimé, il change de niveau ; « tout s'explique » (§3.2) reste vrai à un clic. Ne descend jamais : une alerte, un blocage, ce qui est irréversible, ce qu'il faut pour décider (§3.9).
- **Des files pour traiter, des objets à leur forme** (Matt, 27/11). Toute **file** de choses à traiter (Inbox, approbations, clips à envoyer, « Needs you » d'un module) suit le même motif : filtres par état avec compteurs, second critère dans un menu, une carte de lignes, un statut seulement s'il diffère du filtre, « Why? », une décision visible, la barre d'actions groupées (matrice §14). Seule exception : Inbox › Needs you, en pile, une conversation à la fois (matrice §14). Les **objets** qu'on parcourt ou qu'on suit gardent leur forme : idées en cartes avec visuel, campagnes avec progression, concurrents avec leur signal, rapports avec un graphique, agents avec avatar et état ; chaque module ouvre sur un aperçu court (chiffres nommés ou graphique, phrase de l'agent) et met en avant l'élément le plus important (matrice §15). Une règle qui n'existe que pour un cas du scénario devient un statut sur la ligne, jamais un bandeau ou un groupe.
- **Règles conservées** : pas de labels en majuscules, pas de barre d'accent latérale sur un élément actif, boutons jamais pleine largeur, une métrique est toujours nommée en texte, couleurs de statut (urgent, attention, ok) réservées au statut.
- **Identité** : wordmark live-text « agora » orange + « pulse » encre, pastille v2, en haut du rail ; favicon = le « a » orange. Jamais une marque d'agent comme logo.
- **Mouvement** : < 250 ms (`--fast/--base/--slow`), `--ease`, `--spring` pour un pop, `--beat` 400 ms pour une carte qui entre, signature de marque ≤ `--mark` jouée une fois quand un agent remet quelque chose ; transform et opacity seulement ; le détail monte en cascade (30 ms), les éléments traités sont tamponnés puis glissent, les nouveaux arrivent par le haut. `prefers-reduced-motion` respecté.
- **Responsive** : pensé pour 1280-1600 px, utilisable à 375 px (barre latérale en tiroir, liste puis détail empilés, barre du haut compacte).
- **Accessibilité** : contrastes AA dans les deux thèmes, focus visibles, vrais boutons et liens, navigation clavier complète, `aria-live` pour les arrivées.

## 11. Composants de référence (affectDS)

`~/code/affectds` contient des recréations HTML/CSS/JS de patterns agentiques (AffectUI, MIT). **Reprendre leur comportement, leurs raccourcis et leurs états, pas leur style** (ils sont sur les tokens Agorapulse) : les porter en composants React stylés avec les tokens ci-dessus. Lire le `.js` de chacun avant de l'implémenter (contrat documenté en tête de fichier).

| Besoin Protopulse | Composant affectDS |
|---|---|
| Mode Focus | `review-center` |
| Carte de remontée, approbation | `approval-card`, `approval-gates` |
| Décision avec options et Recommended | `decision-card`, `decision-inbox` |
| Brief du matin | `away-summary` |
| Pilule Running now | `running-now` |
| Réglage d'autonomie | `autonomy-dial` |
| Demande de promotion | `permission-request` |
| Journal avec Undo/Redo | `agent-ledger` |
| Shift board | `agent-lanes`, `agent-timing` |
| Relais entre agents | `agent-handoff` |
| Fil d'une remontée | `comment-thread` |
| Correction appliquée à un brouillon | `inline-diff` |
| Suggestion avec confiance et alternatives | `smart-recommendation` |
| Réponses d'Iris sourcées | `cited-answer`, `ai-answer` |
| Phase de réflexion | `thinking-loader` |
| Barre de commande et routage | `command-menu`, `agent-router` |
| Playbook (Agents › Shared rules) | `memory-panel` |
| Répartition des tâches de campagne | `delegate-board`, `agent-plan` |
| Suivi de campagne | `plan-vs-actual`, `kpi-chart` |
| KPI et graphes | `stat-card`, `trend-chart`, `change-summary`, `breakdown-chart` |
| Variantes de post | `experiment-card` |
| Onboarding | `setup-guide`, `stepper-form`, `integration-picker` |
| Toasts, raccourcis | `toaster`, `kbd` |

---

## 12. Contraintes techniques

- **Vite + React 18 + TypeScript strict**, CSS natif avec custom properties (un fichier de tokens, des CSS par domaine). Pas de framework CSS.
- Primitives accessibles quand le natif ne suffit pas (menus, popovers, dialogues, combobox) : Radix UI. `cmdk` pour la barre de commande. `lucide-react` pour les icônes. Graphes en SVG maison (sparklines, courbes, barres, heatmap) : pas de librairie de charts.
- **HashRouter** (GitHub Pages sans config 404). Chaque écran et chaque objet a une URL (`#/inbox/c12`, `#/strategy/campaigns/trail-week`).
- État global : `useReducer` + contexte, découpé par domaine. Persistance en `localStorage` (l'état survit au rechargement, le Reset du panneau le vide). Pas de backend, aucun appel réseau à part les assets.
- Polices auto-hébergées (`@fontsource-variable/geist`, `@fontsource-variable/geist-mono`).
- Déploiement : GitHub Actions → GitHub Pages à chaque push sur `main` (`base: '/protopulse/'`).
- `npm run build` passe sans erreur ni warning TypeScript. Un test minimal (`node --test` ou Vitest) couvre le reducer : transitions d'autonomie, Undo, moteur d'événements, réponses de Claire.

---

## 13. Définition de « terminé »

- Les 12 écrans et sous-vues de §6 existent, sont reliés, avec états vide, chargement et erreur là où ça a du sens.
- Aucun bouton visible sans effet. Aucun « coming soon ».
- Le Desk se traite entièrement au clavier en mode Focus.
- Passer une action en Act modifie le Desk et le journal immédiatement. Une demande de promotion et une rétrogradation se produisent pendant le scénario « Trust test ».
- Un brief tapé dans ⌘K produit un plan de campagne validable, dont les posts apparaissent ensuite dans le calendrier.
- Une riposte concurrentielle confiée à Atlas apparaît comme brouillon dans Publishing et comme remontée sur le Desk.
- Claire répond aux escalades.
- Le panneau modérateur exporte un journal JSON exploitable.
- Une vidéo déclenchée au modérateur produit des clips éditables (sous-titres, coupes, format, doublage audible) qui, envoyés à Atlas, apparaissent dans le calendrier et s'annulent d'un Undo.
- Le site est en ligne sur GitHub Pages et fonctionne à 1440 px et 375 px.

## 14. Hors périmètre

Agence multi-clients · agents Creative (images), Paid, Creators · rendu vidéo réel (l'export d'un clip est simulé) · Crisis room dédiée · vrai LLM ou backend · vue jouable côté Claire · constructeur de rapports · notifications hors de l'app (Slack, email, push) · thème clair.
