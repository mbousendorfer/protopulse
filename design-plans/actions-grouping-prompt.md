# Prompt : des actions groupées par priorité, les suggestions d'agent toujours signées

À coller dans une session Claude Code à la racine de Protopulse. Il fait suite à `agent-suggestions-prompt.md` (#300) et
à la règle « Actions stay visible » (matrice §1). Le premier lot (primitives + plateaux des pages départements) est livré
par la PR qui ajoute ce fichier ; la suite (§5) reste à faire.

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
| 6 | `CardActs` (lignes) range les autres options de l'agent dans More, sans marque, avec Reject et Review on Desk. | Reconnaissance (N6) | 2 | `src/ui/Decisions.tsx` · **non traité ici, voir §5** |
| 7 | Navigation de la pile : Skip est dans le plateau sur le Desk et sous la carte ailleurs (Previous · Skip). | Cohérence (N4) | 1 | `NeedsStack` · gardé, voir §4 |

**Score après le premier lot : 8/10.** Restent les constats 6 et 7 et la passe hors plateaux (§5). Pour 10/10 : les
groupes partout où une suggestion d'agent rencontre des actions permanentes (lignes, panneaux d'objet, Composer, Editor),
plus un test qui vérifie l'ordre des groupes.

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
- Orange = ce que l'agent a préparé. Un geste qui est à Sam seul (Reply, Take over sans brouillon) est le primaire bleu.

## 3. Primitives (lire avant tout)

- `NeedCard` (`src/ui/AgentPage.tsx`) : `main` (le bloc `Suggests` quand `agent` est passé), `alt` (Your answer),
  `later` (Later), `open` (Go to).
- `ActGroups` (même fichier) : la ligne des trois groupes, réutilisable hors `NeedCard` (panneau post : `TrayAsk`).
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

## 5. Suite (à faire)

Pour chaque zone ci-dessous, appliquer §2 avec les primitives de §3. Toucher les fichiers des features seulement là où
un bouton est mal rangé.
- **Lignes** : `CardActs` montre l'option recommandée (bouton marqué), puis les autres options dans More sous un
  `{ heading: '{Agent} suggests' }`, un `'sep'`, Reject, un `'sep'`, Review on Desk. Ou mieux, si la ligne a la place :
  la deuxième option visible (à mesurer à 1000 px).
- **Panneaux d'objet** (`Ask` dans `ObjectPanel`) : `actions` → `ActGroups` quand le panneau porte des sorties permanentes.
- **Composer, Editor, Ideas, Plan** : chaque rangée où une suggestion côtoie des actions permanentes suit l'ordre des groupes.
- **Agents** (`AgentDecisions`, `FeaturedRequest`) : Allow primaire en premier, Not yet dans Your answer.
- Un test (`src/ui/decisions.test.tsx`) qui rend `NeedCard` et vérifie l'ordre `suggests → answer → later → go`.

## 6. Vérification

- `npx tsc --noEmit`, `npm test`, `npm run build` verts.
- Preview : Desk (carte « Forward to Claire… »), Focus, Inbox, Insights, Listening, Publishing, Strategy, Video ; 375 /
  1440 ; clair et sombre. Pas de scroll horizontal, pas de filet orphelin à 375.
- Touches du Desk : A, 1-3, E, R, S, C, J, N.
- Checklist : chaque suggestion est signée (bloc ou marque) ; les groupes sont dans l'ordre ; le refus est le dernier
  de Your answer ; aucun orange sur un geste qui est à Sam seul ; aucun bouton pleine largeur ; encre ≥ grey-80, filets `--line`.
