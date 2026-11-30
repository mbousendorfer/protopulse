# Bulk actions et retours d'action : prompt de sous-agent

Prompt pour unifier la sélection multiple et le retour après une action sur toutes les surfaces. Un seul dock flottant, en bas de la colonne principale, porte la barre de sélection puis l'undo.
À coller dans une nouvelle session Claude Code ou dans un appel Agent. La preview tourne sur le serveur « protopulse » (`.claude/launch.json`).

```
Tu travailles dans le repo Protopulse (Vite + React + TS, tokens CSS écrits à la main dans src/styles/tokens.css).
Charge les skills `agorapulse-product` et `design-guidelines` avant d'écrire la moindre UI.

Lis d'abord ces fichiers. Réutilise ce qu'ils contiennent, n'en réécris rien :
- src/ui/Selection.tsx : useSelection, SelectBox, SelectAll, BulkBar
- src/ui/Feedback.tsx : UndoBar, Notice, InlineConfirm, Reopen
- src/app/core.ts : pushLog(..., undoMinutes), notify(), NOTICE_MS
- src/app/reducer.ts : core/undo, core/redo, core/dropNotice, core/bulk
- src/app/types.ts (Notice, NoticeScope), src/app/state.ts, src/app/time.ts (left())
- src/app/Shell.tsx : la cloche « Recent activity »
- src/styles/base.css : .bulk-bar vers L433, .undo-bar vers L457
- design-plans/consistency-matrix.md : §7 « Feedback after an action » et §14 « Lists »

## But

Sam sélectionne 89 conversations, envoie, assigne ou labellise, puis veut pouvoir annuler. Trois choses coincent aujourd'hui :

- La barre de sélection n'est jamais au même endroit. En Inbox, elle est dans l'en-tête de la carte. Sur le Desk, elle est collée en bas. Ailleurs, elle est collée en haut. Quand la place manque, elle défile à l'horizontale et « Label » ou « More » sortent de l'écran.
- Le retour (« Assigned Pierre Vasseur to Léo · Undo · 6 s left ») s'affiche en haut de la liste. Il est souvent hors de l'écran, et quand on le voit, il se perd dans le contenu.
- Il existe quatre mécanismes d'undo, avec des durées de 10 s, de 10 min ou sans limite. L'undo de l'Inbox n'apparaît pas dans Activity.

Cible : **un dock, un seul endroit, deux états.**

- Dès que des lignes sont sélectionnées, le dock flotte en bas au centre de la colonne principale et porte la barre d'actions.
- Après une action annulable, groupée ou non, le même dock affiche la notification d'undo, puis se retire.

La règle « No toast anywhere » de Feedback.tsx et de la matrice §7 est **remplacée**. Le retour ne s'affiche plus « là où l'action a eu lieu », mais « toujours au même endroit ». Mets à jour la matrice et le commentaire d'en-tête de Feedback.tsx.

## À construire, dans cet ordre

Chaque lot passe `npm test` et `npm run build` avant que tu attaques le suivant.

### Lot 1 : le dock (primitives partagées)

1. ActionDock, dans src/ui/Feedback.tsx.
   - Il est monté une seule fois, dans Shell.tsx.
   - Il est fixé en bas de la colonne principale et centré sur elle, pas sur la fenêtre : la sidebar ne doit pas le décaler.
   - Largeur min(720px, 100% - 2 × var(--s4)), marge basse var(--s4).
   - Fond --lift, bordure --line, une seule ombre --float. Le dock n'est jamais posé dans une carte.
   - Animation : réutilise float-in, et respecte prefers-reduced-motion.
   - Tant que le dock est visible, la zone de défilement du main reçoit un padding-bottom égal à sa hauteur. Le dernier élément d'une liste ne doit jamais passer dessous.

2. Mode sélection. BulkBar garde son API (count, noun, actions, onClear, children) mais s'affiche dans le dock, via un portail.
   - À gauche, « 89 selected » : mis en avant par la graisse, pas par la couleur.
   - Ensuite, une seule action primaire, puis au plus 3 actions visibles.
   - Le reste va dans un menu « More ▾ » : le Menu de l'app, jamais un <select> natif.
   - À droite, une icône × avec aria-label="Clear selection". Esc vide déjà la sélection (c'est géré par useSelection).
   - Jamais de défilement horizontal : supprime overflow-x: auto et nowrap. Sous 480 px, seuls la primaire et More restent visibles.
   - La .bulk-note (la raison pour laquelle des éléments sont exclus) s'affiche en ligne fine sous les actions, dans le dock.
   - role="toolbar", avec un aria-label qui contient le compte.

3. Mode retour. Il n'y a plus qu'un s.notice, global.
   - Supprime scope de Notice, de NoticeScope et de notify(). notify(s, text, {undo, link}) reste la seule porte d'entrée.
   - Le dock affiche, dans l'ordre :
     - une icône check ;
     - la phrase ;
     - un lien optionnel en ghost ;
     - Undo ;
     - « 8 s left » (avec left()) ;
     - ×.
   - La notice reste visible NOTICE_MS (10 s). Le minuteur se met en pause au survol et au focus.
   - Une nouvelle notice remplace la précédente : on n'empile jamais.
   - ⌘Z / Ctrl+Z annule la notice affichée, sauf quand le focus est dans un champ de saisie.
   - role="status" et aria-live="polite". Le dock ne prend jamais le focus.
   - Une action groupée vide la sélection. Le dock passe alors directement de la barre à la notice, sans disparaître entre les deux.

4. L'undo passe par le journal, partout.
   - Toute notice qui propose Undo pointe vers une entrée pushLog avec undoMinutes: 10.
   - Une fois la notice partie, l'entrée reste annulable pendant 10 min depuis la cloche (Shell.tsx) et depuis Activity.

### Lot 2 : migrer chaque surface

Sur chaque surface, la sélection passe par BulkBar, donc par le dock, et le retour passe par notify. Supprime les <Notice scope> et les UndoBar posés dans le flux.

5. Inbox (inbox/Page.tsx, inbox/slice.ts)
   - Remplace la barre faite à la main (.ib-list-head.ib-selecting) par BulkBar.
     - Primaire : « Send N » ou « Send N of M », avec l'infobulle actuelle.
     - Actions visibles : Mark reviewed, Assign ▾, Label ▾.
     - Dans More : Sentiment, Hide, Like, Report as spam, Ban, Delete…
   - Pendant la sélection, l'en-tête de liste retrouve son état normal, avec SelectAll.
   - Le snapshot InboxUndo devient une entrée du journal. C'est le onUndo du module qui le restaure.
   - Supprime :
     - le setTimeout en double, vers L154 ;
     - l'UndoBar, vers L337 ;
     - les classes .ib-selecting et .ib-sel-count.
   - Delete garde son InlineConfirm : c'est une confirmation, pas un retour.

6. Publishing (Bulk.tsx PostsBulk, Ideas.tsx, publishing/slice.ts)
   - Bulk du calendrier et des drafts :
     - Primaire : Approve.
     - Actions visibles : Reschedule, Label, Ask Claire.
     - Dans More : Duplicate, et Delete en danger.
   - Ideas › Needs you : un seul bouton, Approve.
   - PubUndo passe par le journal, comme l'Inbox.
   - « Open the calendar » devient le link de la notice.

7. Desk (Desk.tsx, today.css)
   - La barre collée en bas de « Your day » passe dans le dock. Supprime les overrides de today.css:77-79.
   - BatchDetail (Batch.tsx) garde son en-tête SelectAll et sa primaire « Send N… » : c'est un panneau de décision, pas une liste. Son retour (core/bulk → notify) arrive, lui, dans le dock.
   - DoneView et le tampon .detail-stamp restent à leur place : ils décrivent l'objet, pas l'action.

8. Listening (Mentions, Needs), Video (Clips), Insights (Closed anomalies)
   - Ces surfaces utilisent déjà BulkBar. Retire leurs overrides CSS :
     - .listening .bulk-bar
     - .sl-list > .bulk-bar
     - .vc-page > .bulk-bar
     - .vq-list > .bulk-bar
   - Dans Listening Needs, l'undo local {text, run} passe par notify et le journal.

9. Les undos locaux, aujourd'hui sans minuteur :
   - Agents : preset, guardrail, escalation, shared rules, decisions ;
   - Chats supprimés ;
   - Inbox : Rules, Saved, vue supprimée ;
   - Listening : recherche supprimée.

   Ils passent tous par notify et pushLog, avec la restauration dans onUndo. Si l'un d'eux ne peut vraiment pas passer par le journal, signale-le dans ton rapport au lieu de le bricoler.

### Lot 3 : nettoyage, docs, tests

10. Supprime ce qui ne sert plus :
    - UndoBar dans le flux, s'il n'a plus d'appelant ;
    - NoticeScope ;
    - le CSS .undo-bar dans le flux ;
    - le lien undo fait à la main dans listening/Page.tsx, vers L106.

    À la fin, grep doit trouver zéro « <Notice scope » et zéro UndoBar en dehors du dock.

11. Mets à jour les docs :
    - design-plans/consistency-matrix.md, §7 et §14 : un seul dock, une seule primaire, 3 actions visibles plus More, pas de défilement horizontal, notice visible 10 s, undo possible pendant 10 min ;
    - l'en-tête de Feedback.tsx ;
    - la ligne du README sur « one Undo ».

12. Tests (npm test) :
    - Reducer : un bulk Inbox crée une entrée de journal annulable, et core/undo remet les conversations dans leur état d'avant.
    - Même chose pour un bulk Publishing.
    - Un nouvel appel à notify remplace la notice précédente.

## Hors périmètre

- InlineConfirm (suppression définitive) : il reste à côté de l'action.
- Reopen (« Dismissed · Undo ») sur les lignes écartées.
- L'undo d'une auto-reply dans un fil Inbox.
- Les états statiques : « ✓ Saved », « Copied », « Now: … » des lignes d'autonomie.
- Les boutons « tout faire » qui agissent sans sélection (Review all, Send all ready…). Ils restent dans l'en-tête de liste et s'effacent quand des lignes sont sélectionnées. Leur retour passe quand même par le dock.

## Règles (non négociables)

- Tokens uniquement, aucune valeur inventée.
- Texte en --ink ou --ink-2, jamais plus clair. Bordures et séparateurs en --line.
- Le bleu électrique est réservé aux liens et aux contrôles. Jamais pour teinter le dock, le compte ou la phrase.
- Couleur de la primaire :
  - orange pour une action IA ou mise en avant (Send de Nova, Approve) ;
  - bleu pour un CTA courant de liste.
- Pas de labels en majuscules, pas de bordure latérale colorée, pas d'ombre à l'intérieur d'une carte. Un bouton ne prend jamais toute la largeur.
- Chaque nombre est nommé : « 89 selected », « 8 s left ». Jamais un chiffre seul.
- Textes d'UI courts, en anglais, avec les libellés Agorapulse : « Ask Claire », « Undo », « Not now ».

## Vérifie

- Lance npm test, puis npm run build.
- Ouvre la preview sur le serveur « protopulse ».
- Inbox :
  - Sélectionne 89 conversations, puis Send 10 of 89. La notice apparaît à la place de la barre. Clique sur Undo.
  - Assign → Léo. Survole la notice : son minuteur se met en pause. Laisse-la partir après 10 s : l'Undo est toujours dans la cloche.
- Refais une action groupée suivie d'un Undo sur chaque autre surface :
  - Desk › Your day et Desk › batch ;
  - Publishing, calendrier et drafts ;
  - Ideas ;
  - Listening, Mentions et Needs ;
  - Video, Clips ;
  - Insights.
- Clavier : Esc vide la sélection, ⌘Z annule, Tab atteint le dock.
- Vérifie le thème sombre.
- À 375 px :
  - pas de défilement horizontal ;
  - seuls la primaire et More restent visibles ;
  - la dernière ligne de la liste n'est pas cachée par le dock.
- Dans ton rapport : une capture par surface et la liste des écarts qui restent.

Ne commit pas.
```
