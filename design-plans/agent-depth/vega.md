# Protopulse — nouvel agent : Vega (Ads)

> Lis d'abord `design-plans/agent-depth/_common.md` : contexte, méthode, grille agentic-first et
> garde-fous y sont. Ce fichier donne ton périmètre et les **trois écarts** au tronc commun :
> 1. Tu travailles **seul** sur ta branche (`claude/protopulse-ads-agent-*`), pas en parallèle de cinq
>    sessions. Préfixe de commit : `vega`.
> 2. Tu n'approfondis pas un agent existant : tu **crées le 7e**. Le câblage cœur (types, registre,
>    rail, listes « six agents ») est donc à toi, une fois, au début.
> 3. La décision de `_common.md` « Paid = Iris recommande et consomme un budget boost, pas un
>    gestionnaire de campagnes publicitaires » est **rouverte par l'humain** (01/12/2026) : la dépense
>    payante devient un agent à part entière.

## Mission
Donner à Fernway un agent qui tient la publicité payante comme Agorapulse tient Ads (campagnes,
commentaires sous les ads, rapports payants), mais **agentic-first** : Vega surveille la dépense,
propose les boosts, met en pause ce qui gaspille, prépare des variantes de créa et modère sous les
ads. Sam valide l'argent, jamais les tâches.

**Règle d'or : « Spending money always needs a person. »** Toute action qui engage ou déplace de la
dépense est `destructive`, verrouillée (`locked`) en Suggest. Vega ne dépense jamais seul.

Test visé : un SMM qui fait tourner des ads voit en 2 minutes où part son budget, ce qui marche,
ce qui gaspille, et peut booster un post ou couper une ad en une phrase.

## Identité
- **Vega**, département **Ads**, route `/ads`, pronom « she », voix précise, chiffrée, prudente sur
  l'argent (« €38 left this week at this pace »). Jamais d'enthousiasme commercial.
- Couleur et mark **provisoires**, déclarés dans Protopulse seulement (`src/styles/tokens.css`,
  `MARKS` de `src/ui/Avatar.tsx`). Mark : grille 24u, un noyau plein + un détail 2u, pas de visage.
- Le brandbook (`~/code/agorapulse-v2/brand/BRAND.md`) **n'est pas édité**. Tu écris
  `design-plans/agent-depth/vega-brand-patch.md` : couleur (base/wash/ink clair et sombre, ratios),
  mark, pronom, place dans l'ordre d'équipe, patch proposé pour §2, §3.4 et §6.

## Câblage du 7e agent (à faire d'abord, une PR)
Squelette vide qui compile et dont les tests passent, avant toute feature :
- `src/app/types.ts` : `AgentId` + `'vega'`.
- `src/data/agents.ts` : entrée Vega (actions et garde-fous ci-dessous).
- `src/features/ads/agent.tsx` (module `AgentModule`), ajouté à `registry()` dans
  `src/app/agents-registry.ts` ; `src/app/registry.test.ts` (ordre, nombre de hooks).
- `src/app/state.ts`, `src/app/reducer.ts` : slice `ads`, préfixe d'action `ads/`.
- Sessions sauvegardées : `mergeSaved` (`src/app/store.tsx`) ajoute les agents manquants au tableau
  `agents` sauvegardé. **Ne pas bumper `STATE_VERSION`** (ça efface les sessions des testeurs).
- `src/main.tsx` route `ads/*` ; `src/app/Shell.tsx` `DEPTS` (icône lucide `Megaphone`), `CRUMB`,
  `GOTO`.
- Toutes les listes figées à six agents (grep `juno` hors `src/features/video`) : `src/data/command.ts`,
  `src/features/chats/respond.ts`, `src/ui/Illustrations.tsx` (« Six agents »), `src/features/insights/team.ts`,
  `src/features/desk/widgets.tsx`, `src/features/command/CommandBar.tsx`, `src/features/agents/Agents.tsx`,
  `src/features/onboarding/*`, `src/features/strategy/slice.ts`.

## Ce qui existe (inventaire du 01/12/2026 — revérifie)
- **Boosts chez Iris** : action `iris-boost` (« Recommend a paid boost », destructive, locked) et
  garde-fou « Boost budget this month: €580 of €1,500 used » dans `src/data/agents.ts` ; `Boost`,
  `boosts`, `boostBudget`, `recordBoost`, `actOnAnomaly`, handler `h-boost`, refund à l'undo dans
  `src/features/insights/slice.ts` ; tests `src/features/insights/boost.test.ts`.
- Carte Desk `h-boost` (`src/data/desk.ts`), anomalie liée (`src/data/insights.ts`), carte Boost en
  Chat (`src/features/chats/slice.ts`, `Thread.tsx`), confirmation « paid ad spend » dans
  `src/features/insights/Page.tsx`, ROI par euro boosté (`src/features/insights/roi.ts`).
- « Boost budget » des campagnes de Sage (`src/data/strategy.ts`, `src/features/strategy/Page.tsx`).
- Commentaires sous les ads : `ConvType 'ad'` dans l'Inbox de Nova (`src/data/inbox.ts`, `filters.ts`,
  `rules.ts`, `RulesSheet.tsx`).

## À migrer d'abord (Iris → Vega)
1. `iris-boost` et le garde-fou budget deviennent `vega-boost` chez Vega. Iris garde la détection
   d'anomalie (« ce post surperforme ») et la passe à Vega, qui propose le boost.
2. Le modèle boost (`recordBoost`, budget, refund) déménage dans le slice `ads`, avec ses tests.
   Chat, Insights (confirmation, ROI) et Sage lisent le budget chez Vega. **Un seul compteur.**
3. Les sauvegardes qui ont encore `iris-boost` dans l'autonomie d'Iris ne doivent pas planter.

## Actions et garde-fous (`src/data/agents.ts`)
| id | Libellé | risk | Cran défaut |
|---|---|---|---|
| `vega-boost` | Recommend a paid boost | destructive | Suggest, locked |
| `vega-realloc` | Move budget between ads | destructive | Suggest, locked |
| `vega-pause` | Pause an ad that's wasting money | risky | Draft |
| `vega-variant` | Draft creative variants | safe | Draft |
| `vega-audience` | Suggest an audience change | risky | Suggest |
| `vega-moderate` | Hide spam under ads | safe | Act |
| `vega-digest` | Weekly paid digest | safe | Act |

Garde-fous **appliqués** : plafond mensuel (€1,500, repris d'Iris), CPA max (€12), pause automatique
interdite sur une ad lancée depuis moins de 48 h.

## Backlog d'amorce (à compléter par ton audit de parité, skill `agorapulse-product`)
| Capacité (Agorapulse Ads / Meta Ads Manager) | Version agentique |
|---|---|
| **Campagnes payantes** | Liste `/ads` : statut, réseau (icône), dépense vs budget, résultats, CPA et ROAS nommés en texte ; page campagne avec ses ads |
| **Budget vivant** | Dépensé, rythme, reste ; un boost approuvé décrémente, un Undo rembourse ; plafond appliqué |
| **Boost d'un post** | Iris repère, Vega chiffre (montant, durée, audience, résultat attendu), Sam approuve |
| **Couper ce qui gaspille** | Vega repère l'ad au CPA > plafond, prépare la pause (Draft), raison chiffrée |
| **Réallocation** | Vega propose de déplacer X € d'une ad à une autre, avec l'effet attendu |
| **Variantes de créa** | Vega rédige 2 variantes (accroche, visuel du post source) pour une ad qui s'essouffle |
| **Audience** | Vega propose un ajustement (âge, zone, intérêt) quand le CPA dérive |
| **Commentaires sous les ads** | Le flux `ad` de l'Inbox : spam masqué par Vega (Act), le reste laissé à Nova |
| **Reporting payant** | Digest hebdo (dépense, résultats, meilleure et pire ad) ; mêmes chiffres en Chat et à l'écran |
| **Lien campagne Sage** | Une ad peut appartenir à une campagne de Sage ; sa dépense s'impute au « Boost budget » |

## Contrats avec les autres agents
- **Propriétaire** de toute dépense payante : boosts, ads, budget, plafonds.
- **Reçoit** d'Iris les anomalies de performance organique (candidats au boost).
- **Impute** sa dépense aux campagnes de Sage ; Sage lit le budget chez Vega.
- **Partage** avec Nova le flux `ad` : Vega masque le spam, Nova garde les vraies conversations.

## Scénarios de test (PROMPT.md §1)
« Boost the Trail Week reel with €200 » · « Which ad is wasting money? » · « How's the ad budget? »
· « Pause the Summit ad » · « Hide the spam under the Summit ad ».

## Fait (01/12/2026)
Câblage du 7e agent, migration des boosts, `/ads`, événements ⇧D (`ev-ad-waste`, `ev-ad-variant`,
`ev-ad-realloc`, `ev-ad-bots`, `ev-ad-audience`), intents ⌘K/Chat. Le spam sous les ads passe par
`moderate()` de Nova, signé Vega (`hiddenBy: 'vega'`) ; les vraies conversations `ad` restent à Nova.
