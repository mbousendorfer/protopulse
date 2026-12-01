# Prompt : délimiter les actions des cards et les demandes aux agents

**Objectif.** Partout dans Protopulse où une card porte des actions, et partout où l'on peut demander quelque chose à un agent, ces actions vivent dans un plateau délimité, comme sur Desk. Aucun bouton ne flotte directement sous le contenu d'une card.

**Référence (à lire avant tout).**
- Markup : `src/features/desk/Detail.tsx` (lignes ~71-142) : `<section className="decide">` → `.decide-main` (la décision) + `.decide-alt` (« Not now? » Snooze / Ask Claire, puis `.spacer`, puis outils Open / Discuss en ghost).
- CSS : `src/features/desk/today.css:29-32` (`.decide`, `.decide-alt`, `.decide-or`). Options : `.options` / `.choice` / `.choice.rec` dans `src/features/desk/desk.css:27-30` et `src/styles/base.css:482-489`.
- Règles UI : `~/.claude/CLAUDE.md` (bordures grey-20 via `--line`, bleu = interactif, pas d'élévation imbriquée, boutons jamais pleine largeur, pas de barre d'accent latérale, pas de majuscules).

**Étape 1 — rendre le plateau partagé.** Déplacer `.decide`, `.decide-main`, `.decide-alt`, `.decide-or` de `today.css` vers `src/styles/base.css` (à côté de `.choice`), sans changer le rendu de Desk. Pas de nouveau composant React : les classes suffisent. Ajouter une variante `.decide.compact` (padding `--s3`, margin-top `--s3`) pour les cards plus petites, seulement si une surface en a besoin.

**Étape 2 — inventaire.** Lister toutes les zones d'action de cards : `grep -rnE 'className="[a-z0-9-]*-(acts|actions|cta|moves)\b' src` + `CardActs` (`src/ui/Decisions.tsx`) + `obj-ask` (`src/ui/ObjectPanel.tsx`, CSS `base.css:291`). Point de départ connu : `ib-feature-acts`, `ib-need-acts`, `ib-row-acts` (inbox), `ls-item-acts` (listening), `idea-acts` (publishing), `vc-acts`, `vc-feature-acts` (video), `fb-acts`, `req-acts`, `dq-acts`, `ig-acts`, `li-acts`, `ed-acts`, `x-acts`, `pb-actions`, `obj-ask-acts`. Classer chaque zone : (A) card avec un corps → plateau ; (B) ligne de liste / tableau (`dec-row`, lignes inbox) → actions restent inline à droite, pas de plateau ; (C) footer de Sheet / Modal / onboarding → déjà délimité, ne pas toucher.

**Étape 3 — appliquer aux zones A.** Pour chacune :
- Envelopper les actions dans `<section className="decide" aria-label="…">`. La réponse / le brouillon de l'agent reste **au-dessus**, dans le corps de la card, jamais dans le plateau.
- `.decide-main` : l'action primaire (orange si action IA / spotlight, bleu si CTA routinier) + Edit en secondaire. Si l'agent propose plusieurs issues, les rendre en `.options` / `.choice` numérotées comme Desk, avec `.rec` sur la recommandée.
- `.decide-alt` : les actions de report ou de délégation (« Not now? » Snooze, Ask Claire, Take over) à gauche, `.spacer`, puis les outils (Open, Discuss) en ghost à droite.
- Exemple cible, card Inbox (`src/features/inbox/parts.tsx:198-205`) : main = Send holding reply + Edit ; alt = Take over + Ask Claire, Open à droite.
- Si la card est elle-même posée sur `--sunk`, le plateau prend `--panel` + bordure `--line` à la place (jamais d'ombre).
- Supprimer le CSS devenu mort de l'ancienne zone (`*-acts`).

**Étape 4 — demandes aux agents.** Tout ce qu'on peut demander à un agent (bloc `obj-ask`, suggestions « Ask Nova… », prompts proposés dans les panneaux agent : `src/features/*/agent.tsx`, `Needs.tsx`, `ObjectPanel.tsx`) suit la même règle : un plateau `.decide`, les demandes en lignes `.choice` (libellé + flèche), jamais des liens ou chips flottants dans le texte. Le champ libre « Ask {agent} » éventuel va dans `.decide-alt`.

**Hors périmètre.** Ne pas réécrire la logique (reducers, actions `core/resolve`, `inbox/*`) ; ne changer ni les libellés ni l'ordre de priorité des actions, seulement leur contenant. Ne pas toucher aux footers de Sheet/Modal.

**Livraison.** Une branche `claude/card-actions-delimit`, un commit par feature (desk-css-shared, inbox, publishing, listening, video, insights, advocacy, agents, object-panel…), une PR.

**Vérification.**
- Lancer les scripts de typecheck / test / build de `package.json` ; tous verts.
- `preview_start` (`.claude/launch.json`), puis pour chaque surface modifiée : capture desktop, capture 375 px, et dark mode. Vérifier que Desk est identique à avant (comparer avec une capture prise avant l'étape 1).
- Checklist par surface : plateau visible et séparé du contenu ; réponse de l'agent hors plateau ; aucun bouton pleine largeur ; filets en `--line` ; pas d'ombre dans une card ombrée ; navigation clavier et focus visibles intacts.
- Joindre à la PR un tableau avant/après par surface.

