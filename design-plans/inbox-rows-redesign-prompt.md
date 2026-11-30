# Inbox rows redesign: sub-agent prompt

Prompt pour faire la review de la liste Inbox (vue flat : To review, Handled by Nova, Hidden, All, labels) puis implémenter une refonte de la ligne : même information, une seule chose où regarder, actions au survol.
À coller dans une nouvelle session Claude Code. Routes en HashRouter : `/protopulse/#/inbox`.

```
Tu travailles dans le repo Protopulse (Vite + React + TS, tokens CSS écrits à la main dans src/styles/tokens.css
qui reprennent la palette ADS). Lis README.md, PROMPT.md §0-2, design-plans/consistency-matrix.md §14-15,
design-plans/ui-refactor/inbox.md et design-plans/shape-inbox.md (décisions à ne pas défaire), puis :
- src/features/inbox/Page.tsx:363-394 (la ligne, rendue inline dans .ib-rows), :68-84 (STATUS, statusOf),
  :72-75 (AssigneeFace)
- src/features/inbox/parts.tsx:20-28 (Kind, Mood), :63-74 (WaitTag, ReplyLine)
- src/features/inbox/inbox.css:225-253 (grille .ib-row), :147-157 (.ib-meta-line, .ib-said), :119-122 (.ib-wait),
  :12-14 (.ib-label)
- src/styles/base.css:158-162 (tons de Pill), :435-437 (SelectBox au survol)
- src/data/inbox.ts:5-67 (Conversation), src/features/inbox/slice.ts:727-750 (waitingOn, waitOf)
Charge les skills agorapulse-product (module Inbox) et design-guidelines avant d'écrire.

But : dans la liste Inbox, l'utilisateur doit savoir en un coup d'œil où regarder et quoi faire, sans perdre
d'information. C'est un fil chronologique : chaque ligne a le même poids de base, c'est le statut qui dit ce qui est
attendu. Tu RÉORGANISES (hiérarchie, alignement, colonnes, couleur, poids) : aucune donnée ne disparaît (type,
sentiment, intention d'achat, réponse Nova, statut, attente, labels, assigné, heure, compte si ≠ principal).

1. Review (sur la surface rendue, pas sur le code seul)
   - preview_start protopulse, Inbox › All, captures 1440×900 et 375×812, plus 980 px (colonnes labels/assigné
     masquées) et 560 px (statut sous le message).
   - Mesure en JS et note les chiffres : x de la pill de statut et de l'heure sur chaque ligne (alignées ou non),
     hauteurs de ligne (min/max), nombre de teintes distinctes par ligne, largeur de vide entre message et statut.
   - Passe /anthropic-skills:ux-heuristics (Nielsen 10, sévérité 0-4) et la checklist ui-ux-pro-max en relecture.
   - Écris le diagnostic dans design-plans/inbox-rows-redesign.md : tableau heuristique | preuve | fix.
   Points déjà repérés, à confirmer ou réfuter avec preuve :
   a. Colonne statut en `minmax(150px,auto)` sur une grille par ligne → pills et « Waiting N min » ne s'alignent pas.
   b. Trop de couleurs concurrentes : le sentiment coloré (vert/rouge) et la bulle Nova rose crient plus fort que le
      message client ; on ne sait pas quoi lire en premier.
   c. « Waiting on Claire » en bleu action (tone signal) = bleu sur une donnée statique : interdit.
   d. Hauteurs de ligne irrégulières (1 à 3 lignes) → le rythme casse.
   e. Grand vide entre message et statut ; colonnes labels et assigné vides la plupart du temps.
   f. Un Hidden (spam) a le même poids visuel qu'un Escalated.

2. Redesign — règles
   - Ordre de lecture d'une ligne : qui → ce qu'il dit → ce qui est attendu de moi (statut + attente) → quand.
     Le reste (type, sentiment, intention, compte, labels, assigné) est du contexte, en encre secondaire.
   - Une seule couleur forte par ligne : celle du statut, et seulement quand une action ou un risque l'exige
     (Escalated, Draft ready, attente dépassée). Sentiment : icône + mot en encre neutre, rouge seulement si
     négatif ET pas encore traité (sinon c'est du bruit). Statuts terminés (Auto-replied, Hidden, You replied) :
     neutres.
   - Colonnes fixes partagées par toutes les lignes (largeurs en px ou subgrid) : statut, labels, assigné, heure
     tombent toujours au même x. Les labels vides ne réservent pas une colonne morte : rapproche-les du texte ou
     regroupe labels + assigné dans une seule colonne de contexte.
   - Réponse Nova : garde l'info, baisse le volume (ligne de citation en encre secondaire avec la marque Nova,
     pas une bulle remplie) ; une ligne max, tronquée.
   - Hauteur de ligne stable : 2 lignes de texte de base, la 3e (réponse) seulement quand elle existe, mêmes
     paddings partout.
   - Actions au survol (et au focus clavier, :focus-within) : 1-2 actions rapides selon le statut, qui prennent la
     place de l'heure/assigné au hover, sans faire bouger la ligne. Réutilise les actions qui existent déjà dans
     slice.ts / le panneau (envoyer le draft, assigner, marquer comme revu, réafficher) : n'en invente aucune.
     Le clic sur la ligne ouvre toujours la conversation.
   - Responsive : garde les points de rupture 980 / 560, redessinés avec la même hiérarchie.

3. Garde-fous Agorapulse (non négociables)
   - Encre de texte grey-80 minimum : hiérarchise par graisse et taille, pas par gris plus clair. Vérifie la valeur
     réelle de --ink-2/--ink-3 dans tokens.css avant de les utiliser pour du texte.
   - Bordures et séparateurs : --line (grey-20). Pas de grey-40 en trait.
   - Bleu électrique = interactif uniquement (liens, contrôles, ligne courante). Jamais pour un statut ou un label.
   - Pas de barre d'accent latérale sur la ligne active, pas de label en majuscules, pas d'ombre dans la carte.
   - Boutons d'action auto-width. Pas de chip en bulle. Une métrique (attente) est nommée en texte.
   - Composants du repo d'abord (src/ui/index.tsx : Pill, Btn, Menu…, SelectBox, SocialAvatar). Pas de nouveau
     composant si un existant suffit. Ne touche pas au pile « Needs you » (Stack.tsx) ni à NeedRow.

4. Livrer
   - Mesures avant/après dans design-plans/inbox-rows-redesign.md (mêmes chiffres qu'en §1) + captures.
   - npm run build (et lint/typecheck s'ils existent) au vert.
   - Branche claude/inbox-rows-redesign, une PR « Inbox: calmer list rows, one place to look » avec le tableau
     avant/après et les captures 1440 et 375.
```

