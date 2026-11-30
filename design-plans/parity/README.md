# Parité Agorapulse — mode d'emploi

Sept prompts pour que Protopulse couvre **tout le feature-set d'Agorapulse**, mocké, en version
agentic-first, avec **la même profondeur pour chaque agent** : chaque prompt porte la checklist
exhaustive de son périmètre, et une session n'est finie que quand chaque ligne est tranchée.

Les vagues précédentes (`design-plans/agent-depth/`) ont porté une première parité et des idées
marché. Celle-ci ferme les trous restants, module par module, et ramène les modules orphelins
(Advocacy, Archie, Report Studio, Library, Settings) chez un propriétaire.

| Fichier | Session | Périmètre Agorapulse | Port |
|---|---|---|---|
| [`_common.md`](_common.md) | Tronc commun, lu par les sept | | |
| [`nova.md`](nova.md) | Nova | Inbox (+ réglages Inbox : saved replies, moderation rules, custom inboxes) | 5181 |
| [`atlas.md`](atlas.md) | Atlas | Publishing (sauf médiathèque) + Archie (chats, topic feed, drafts) | 5182 |
| [`iris.md`](iris.md) | Iris | Analytics (sauf Competitors et rapports vidéo) : reports, Report Studio, ROI, Export, Indicators | 5183 |
| [`echo.md`](echo.md) | Echo | Listening + Analytics › Competitors | 5184 |
| [`sage.md`](sage.md) | Sage | Advocacy + Playbooks d'Archie + stratégie existante | 5185 |
| [`juno.md`](juno.md) | Juno | Library (médias) + spécificités vidéo de Publishing + rapports vidéo | 5186 |
| [`admin.md`](admin.md) | Admin (sans agent) | Settings, équipe, rôles, plans, onboarding, shell, notifications | 5188 |

## Lancement
Sept sessions neuves en parallèle, une par fichier, chacune dans son worktree, avec :
> Lis `design-plans/parity/_common.md` puis `design-plans/parity/<session>.md` et exécute-les
> jusqu'au bout.

## Ce qu'on te demande pendant le run
Chaque session corrige seule ses bugs listés, puis **te pitche chaque feature** de sa checklist
(jusqu'à quatre pitchs par question, un par feature) : **Go · Go, plus simple · Later · Drop**, ou ta
version en texte libre. Rien n'est construit sans ton Go.

## Ce que tu relis après coup
- `design-plans/parity/<session>-backlog.md` : la checklist, ligne par ligne, avec son statut.
- `design-plans/parity/<session>-log.md` : tes réponses aux pitchs et les choix pris seuls.
- `design-plans/parity/requests/` : ce que les sessions se sont demandé entre elles.
- `docs/parity/<session>.html` : rapport final, couverture avant / après.
