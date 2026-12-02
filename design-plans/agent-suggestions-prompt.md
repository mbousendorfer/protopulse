# Prompt : distinguer les suggestions des agents des actions permanentes

**Objectif.** Partout dans Protopulse, une action qui existe parce qu'un agent l'a proposée (option d'une décision, coup recommandé, réponse ou post à envoyer, règle à ajouter, correctif à appliquer, CTA sous une réponse d'agent) se lit d'un coup d'œil comme **une suggestion de l'agent**. Les actions toujours présentes, quelle que soit la proposition, restent neutres et séparées.

**Le motif.** Un bloc « {Agent} suggests » : la marque de l'agent + le libellé « Nova suggests » sur une ligne, puis les boutons proposés dessous. La suggestion recommandée garde le primaire (orange = IA / spotlight), les autres restent `.btn`. Aucune couleur, ombre, bordure latérale ou majuscule ajoutée : c'est la tête du bloc qui signe la suggestion.

**Tri : suggestion ou permanente ?**
- *Suggestion* (dans le bloc) : ce que l'agent propose de faire, ses options, son brouillon à envoyer / planifier, sa règle à ajouter, son correctif, sa demande d'autonomie.
- *Permanente* (hors du bloc, ligne `.decide-alt`) : Edit, Reject, Not yet, Snooze, Ask Claire, Take over, « I'll handle it myself », Skip, Previous, Open, Discuss, Review on Desk, Dismiss, Back, Cancel.
- Ni l'un ni l'autre : un champ qui répond à une question de l'agent (pas de bloc), les chips de prompts fixes (« Try asking », `.chat-prompts`, `ASK_SUGGEST`, `.examples`, `ASKS`) qui sont des aides produit.

**Référence (à lire avant tout).**
- Composant : `Suggests` dans `src/ui/index.tsx` → `<Suggests agent="nova">{boutons}</Suggests>`. Prop `label` pour un autre verbe (« Nova asks »).
- CSS : `.suggests`, `.suggests-head`, `.suggests-acts` dans `src/styles/base.css`, à côté de `.decide`.
- Implémentation de référence : `src/features/desk/Detail.tsx` (le plateau Desk / Focus).
- Règles UI : `~/.claude/CLAUDE.md` (encre ≥ grey-80, filets `--line`, bleu = interactif, pas de majuscules, pas d'élévation imbriquée, boutons jamais pleine largeur).

**Étape 1 — composants partagés.**
- `Detail` (Desk, Focus) : options, Approve and send / schedule, Add to Playbook, Allow / Try for a week → `Suggests` dans `.decide-main`. Edit, Reject, Not yet → `.decide-alt`. Une option marquée `self: true` (« I'll handle it myself ») sort du bloc et va dans `.decide-alt`, sa touche conservée.
- `NeedCard` (`src/ui/AgentPage.tsx`) : prop `agent` ; quand elle est fournie, `main` est rendu dans `Suggests`. Le raccourci A de `NeedsStack` vise toujours le premier bouton du bloc.
- `useHandoffTray` : toutes les options dans `main` (le bloc) ; `alt` ne garde que Reject. `CardActs` (lignes) : le bouton visible porte la marque de l'agent.
- `Ask` (`src/ui/ObjectPanel.tsx`) : quand `agents` contient un agent, `actions` est rendu dans `Suggests`.
- `Ctas` (`src/features/command/CommandBar.tsx`) : les CTA sous une réponse d'agent sont rendus dans `Suggests`.

**Étape 2 — sites par feature.** Pour chaque carte / bandeau qui porte une proposition d'agent : passer `agent` à `NeedCard` et déplacer dans `main` les boutons qui sont des alternatives proposées par l'agent (et pas des sorties permanentes) ; envelopper les boutons ad hoc dans `Suggests`. Les bandeaux qui portent déjà la marque de l'agent et son nom en tête (`.ed-flag`, `.media-check`, `.cmp-atlas-says`, `.idea-rule`, `.ib-suggest`, `.anomaly-cause`) ne prennent pas de deuxième tête : ils groupent leurs boutons dans `.suggests-acts`.
- Inbox : NeedConvCard, ConversationPanel (réponse de Nova), `.ib-suggest`.
- Insights : AnomalyCard (toutes les actions recommandées dans le bloc ; Snooze / Mark handled hors), Brief Atlas, Tell Sage.
- Listening : EventCard / `.move-list`, MentionCard, MentionsCard, CreatorCard, TrendCard, lessons « Test it », suggestions de tags.
- Publishing : Ideas (`Acts`, `RuleProposal`), PlanReview, Composer (`.cmp-ideas`, `.cmp-atlas-says`), Bulk PostPreview, DraftsList.
- Strategy : PlanNeed, KitNeed, AdjustNeed, MomentNeed, ProposalNeed, `.adjust`, NewBrief options.
- Video : NeedClip, ClipCard, Editor (`.ed-flag`, FramingNote, B-roll, hooks, Recut).
- Library, Agents (FeaturedRequest, règles proposées), Chats (`.ccard-acts`), Advocacy, Onboarding (résultats).

**Hors périmètre.** `DecisionRow` (lignes de liste, pas de place pour une tête : la marque reste inline), footers de Sheet / Modal, logique (reducers, `core/*`), libellés et ordre des actions, chips de prompts fixes.

**Vérification.**
- `npm test`, typecheck, `npm run build` verts.
- Preview : Desk (carte « Forward to Claire… » à 3 options), Focus, Inbox, Insights, Listening, Publishing, Strategy, Video, Chat, Command bar ; desktop, 375 px, dark mode.
- Checklist : chaque proposition d'agent est sous une tête « X suggests » ; aucune action permanente dans le bloc ; raccourcis A / 1-3 / E / R / S / C / J intacts ; encre ≥ grey-80, filets `--line`, pas de majuscules, pas d'ombre imbriquée, aucun bouton pleine largeur.
