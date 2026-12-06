# Prompt : des actions groupées par priorité, les suggestions d'agent toujours signées

À coller dans une session Claude Code à la racine de Protopulse. Il fait suite à `agent-suggestions-prompt.md` (#300) et
à la règle « Actions stay visible » (matrice §1). Le premier lot (primitives + plateaux des pages départements) est livré
par la PR qui ajoute ce fichier ; le lot 2 (lignes, panneaux d'objet, en-têtes, Agents, test) suit sur la même branche. Ce qui reste est en §5.

## 1. Audit (ux-heuristics, 06/12, plateaux de décision de 8 modules + grep des lignes et des panneaux)

**Score avant : 5/10.** Les suggestions d'agent étaient bien signées dans les plateaux (bloc « Nova suggests »). Le reste
changeait d'un module à l'autre. Pour une même carte Desk, Sam n'avait pas les mêmes sorties, les mêmes mots, ni le même ordre.

| # | Constat | Heuristique | Gravité | Preuve |
|---|---|---|---|---|
| 1 | Pour une même carte Desk, les pages départements offraient moins de sorties que le Desk : Listening (pic négatif) et Publishing (post refusé) n'avaient ni Reject ni Snooze, seulement Open. | Cohérence (N4), contrôle (N3) | 3 | `useHandoffTray` : Reject seulement sans options, jamais Snooze ni Ask Claire |
| 2 | Le différé et le refus n'avaient pas de mot à eux. Pour différer : Snooze, Snooze a week, Back tomorrow. Pour refuser : Reject, Decline, Dismiss, Not this year, Mark handled. Pour aller voir : Open, Review on Desk, Review. | Cohérence (N4), langage (N2) | 3 | Strategy `Decline` ×3, Video `Back tomorrow` / `Review` |
| 3 | La ligne « Or » mélangeait trois sortes de gestes au même poids : répondre autrement, remettre à plus tard, aller ailleurs. Sur le Desk, Skip tombait seul sur une troisième ligne. | Minimalisme (N8), reconnaissance (N6) | 2 | captures Desk / Insights avant |
| 4 | L'orange (= IA) servait aussi à des gestes de Sam seul : Inbox « Take over » et « Reply » sans brouillon de Nova. | Cohérence (N4) | 2 | `NeedConvCard` |
| 5 | Quatre boutons `.suggested` n'avaient pas la marque de l'agent et se lisaient comme des boutons ordinaires. | Visibilité (N1) | 2 | QueuesTab:62, Bulk:406, Composer:331 / 511 |
| 6 | `CardActs` (lignes) range les autres options de l'agent dans More, sans marque, avec Reject et Review on Desk. | Reconnaissance (N6) | 2 | `src/ui/Decisions.tsx` · traité au lot 2 |
| 7 | Navigation de la pile : Skip est dans le plateau sur le Desk et sous la carte ailleurs (Previous · Skip). | Cohérence (N4) | 1 | `NeedsStack` · gardé, voir §4 |

| 8 | Le panneau d'objet (`Ask`) mettait **toutes** ses actions sous « Nova suggests », y compris Edit, Take over et Ask Claire. | Visibilité (N1), cohérence (N4) | 3 | Inbox, panneau de conversation · traité au lot 2 |
| 9 | Les en-têtes de page n'avaient pas d'ordre commun : Plan = Reject · Request changes · Approve ; campagne = Approve · Request changes · Discard. Les lignes d'autonomie mettaient Allow en dernier, sans marque, à l'inverse de la carte. | Cohérence (N4) | 2 | Plan.tsx, strategy/Page.tsx, AgentDecisions.tsx · traité au lot 2 |

**Score : 8/10 après le lot 1, 9/10 après le lot 2.** Reste le constat 7 (gardé exprès) et les rangées de §5. Pour 10/10 :
ces rangées, puis un test utilisateur qui confirme que la séparation « Your answer | Later » se lit sans libellé.

## 2. La règle (matrice §18 « Action groups »)

Toute zone où une décision attend Sam range ses actions en **quatre groupes, toujours dans cet ordre** :

1. **{Agent} suggests** : ce que l'agent propose, sous sa marque et son nom (`Suggests`). La recommandée en primaire
   orange et en premier : la touche A clique le premier bouton du bloc.
2. **Your answer**, précédé de « Or » : tes autres réponses. D'abord les réponses positives (I'll handle it myself, Take
   over, Edit, Mark handled, Shortlist), **le refus en dernier**.
3. **Later** : remettre à plus tard ou passer la main (Snooze, Ask Claire).
4. **Go to**, à droite : Skip, Open, Review on Desk, Discuss (ghost bleu).

Un filet `--line` vertical sépare les groupes 2 et 3. Sur téléphone, les groupes passent à la ligne et le filet tombe.
Aucun libellé de groupe affiché (pas de majuscules, pas de pastille) : les noms vivent dans les `aria-label`.

**Vocabulaire, un mot par geste :**
- Refuser une proposition : **Reject**. Écarter un signal où rien n'est proposé : **Dismiss**. Exceptions écrites :
  `Not yet` / `Keep on Act` (demande d'autonomie, touche N), `Noted` (une nouvelle), `Not this year` (un moment du
  calendrier, même libellé que l'option de la carte Desk).
- Différer : **Snooze**, avec la durée quand elle est fixe (« Snooze a week », « Snooze till tomorrow ») ; sinon un menu
  « Snooze ▾ » qui reprend les choix du Desk (`SNOOZE`).
- Aller voir : **Open** (l'objet), **Review on Desk** (la carte sur le Desk). « Review » seul ouvre un éditeur : c'est **Edit**.

**Signer une suggestion :**
- Bloc : `Suggests` (marque + « Nova suggests »).
- Bouton seul sur une ligne, dans un composer, dans une barre : `.btn.suggested` **avec** `<Mark agent=…/>` en tête et
  `title="Suggested by {Agent}"`. Un `.suggested` sans marque est interdit.
- Une rangée `.suggests-acts` sans tête n'est permise que dans un conteneur déjà signé par la marque et le nom de
  l'agent (`.ed-flag`, `.ed-drop`, « Echo's read », « Sage's adjustments »).
- Dans une ligne déjà signée (`.cmp-atlas-says`, `.ed-flag`), le bouton `.suggested` ne répète pas la marque.
- Orange = ce que l'agent a préparé. Un geste qui est à Sam seul (Reply, Take over sans brouillon) est le primaire bleu.

**Selon la place :**
- *Plateau, panneau d'objet* : les quatre groupes, de gauche à droite.
- *Ligne de liste* (`CardActs`, lignes d'autonomie) : la suggestion d'abord, en bouton marqué, puis tes autres réponses,
  le refus en dernier. Le menu More garde les groupes : en-tête « {Agent} suggests » avec les autres options, un
  séparateur, tes réponses (Reject en dernier), un séparateur, Review on Desk.
- *En-tête de page* (aligné à droite, matrice §2) : l'ordre se lit en miroir. La suggestion prend la place du primaire,
  tout à droite ; tes réponses sont à sa gauche, le refus le plus à gauche (Plan, campagne, kit).

## 3. Primitives (lire avant tout)

- `NeedCard` (`src/ui/AgentPage.tsx`) : `main` (le bloc `Suggests` quand `agent` est passé), `alt` (Your answer),
  `later` (Later), `open` (Go to).
- `ActGroups` (même fichier) : la ligne des trois groupes, réutilisable hors `NeedCard` (panneau post : `TrayAsk`).
- `Ask` (`src/ui/ObjectPanel.tsx`) : `actions` = la suggestion (sous le nom de l'agent), `alt` / `later` / `open` = les groupes.
- `CardActs` (`src/ui/Decisions.tsx`) : menu More groupé comme ci-dessus.
- Test : `src/ui/actionGroups.test.tsx` vérifie la signature et l'ordre des quatre groupes.
- `useHandoffTray` (`src/ui/Decisions.tsx`) : renvoie `main`, `alt` (options « self » puis Reject), `later` (Snooze ▾ +
  Ask Claire si un approbateur est actif), `open`. Même `core/resolve`, `core/snooze`, `core/askClaire` que le Desk.
- `SNOOZE` est passé dans `src/ui/Decisions.tsx` (réexporté par `desk/parts`).
- Desk / Focus (`src/features/desk/Detail.tsx`) : mêmes groupes, chaque bouton garde sa touche (A, 1-3, N, E, R, S, C, J).
- CSS : `.decide-group`, `.decide-group.go` dans `src/styles/base.css`.

## 4. Premier lot (livré)

| Action | Avant | Après | Preuve |
|---|---|---|---|
| Reject, sur les cartes Desk des pages départements | absent avec options | groupe Your answer, en dernier | même décision que le Desk (§18) |
| Snooze, Ask Claire, sur les cartes Desk des pages départements | absents | groupe Later (Snooze ▾ avec les choix du Desk) | idem |
| Desk / Focus : Skip | seul sur une troisième ligne | groupe Go to, avec Open et Discuss | touche J gardée |
| Insights, anomalie : Snooze a week | ligne « Or », avant Mark handled | groupe Later | — |
| Inbox, carte : Ask Claire | ligne « Or » | groupe Later | — |
| Inbox, carte : Take over / Reply sans brouillon | primaire orange | primaire bleu | orange = IA (§1) |
| Video, clip : Back tomorrow | ligne « Or » | « Snooze till tomorrow », groupe Later | vocabulaire |
| Video, clip : Review | ligne « Or » | « Edit » (ouvre l'éditeur), même place | vocabulaire |
| Strategy : Decline ×3 | ligne « Or » | « Reject », même place | vocabulaire |
| Publishing Queues « Ask Atlas to fill », Bulk « Recycle it », Composer « Use Fernway Repair » / « Use {best time} » | `.suggested` sans marque | marque d'Atlas en tête | signature |

Aucune action ne passe de visible à caché. La pile garde Previous · Skip sous la carte : c'est la navigation de la pile,
pas une décision (constat 7, gardé exprès).

## 4 bis. Lot 2 (livré)

| Action | Avant | Après | Preuve |
|---|---|---|---|
| Inbox, panneau : Edit, Take over | sous « Nova suggests » (ghost pour Take over) | groupe Your answer, secondaires | constat 8 |
| Inbox, panneau : Ask Claire | sous « Nova suggests » | groupe Later | constat 8 |
| Panneau post : Edit (post à approuver), Request changes ▾ | à côté d'Approve, sous « Atlas suggests » | groupe Your answer | constat 8 |
| Listening, panneau créateur : Shortlist | sous « Echo suggests » | groupe Your answer | constat 8 |
| Listening, règle de sentiment : Not now | ghost sous « Echo suggests » | « Reject », groupe Your answer | vocabulaire |
| Lignes Desk (`CardActs`), menu More | options, Reject et Review on Desk mêlés | « {Agent} suggests » (options marquées) · tes réponses · Review on Desk | constat 6 ; rien ne quitte la vue |
| Campagne à valider (en-tête) | Approve · Request changes · Discard | Discard · Request changes · Approve | constat 9, même ordre que Plan |
| Kit d'advocacy : Refuse | « Refuse » | « Reject » | vocabulaire |
| Agents, carte d'autonomie : Not yet | ghost, seul sous un filet | « Or » + Not yet, groupe Your answer | — |
| Agents, lignes d'autonomie | Not yet · Try for a week · Allow (sans marque) | Allow (marqué) · Try for a week · Not yet | constat 9, §18 « même ordre partout » |
| Composer : « Use Fernway Repair », « Use {best time} » | marque ajoutée au lot 1 | marque retirée : la ligne `.cmp-atlas-says` est déjà signée | règle de signature |

## 5. Suite (à faire)

- **Lignes** : mesurer à 1000 px si la deuxième option d'agent tient visible à côté de la recommandée dans `CardActs`.
- **Editor (Video)** : les rangées d'outils (Remove fillers, Keep the pauses) côtoient des suggestions de Juno ; vérifier
  l'ordre une fois l'éditeur rejoué avec un clip « ready ».
- **Ideas** : la carte d'idée (`Acts`) et `RuleProposal` n'ont pas été rejouées dans le navigateur.
- **Données** : la carte « 5 people to invite » a une option d'agent « Not now », en plus de Reject. C'est un refus : il
  devrait devenir `self` ou disparaître des options (`src/data`).

## 6. Vérification

- `npx tsc --noEmit`, `npm test`, `npm run build` verts.
- Preview : Desk (carte « Forward to Claire… »), Focus, Inbox, Insights, Listening, Publishing, Strategy, Video ; 375 /
  1440 ; clair et sombre. Pas de scroll horizontal, pas de filet orphelin à 375.
- Touches du Desk : A, 1-3, E, R, S, C, J, N.
- Checklist : chaque suggestion est signée (bloc ou marque) ; les groupes sont dans l'ordre ; le refus est le dernier
  de Your answer ; aucun orange sur un geste qui est à Sam seul ; aucun bouton pleine largeur ; encre ≥ grey-80, filets `--line`.
