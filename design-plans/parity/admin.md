# Parité Agorapulse — Admin (shell, Settings, équipe, accès)

> Lis d'abord `design-plans/parity/_common.md` (méthode, pitch, Git, propriété, garde-fous).
> Ce fichier ne donne que ton périmètre. Port **5188** (`protopulse-admin`). Branches
> `claude/parity-admin-*`, commits et PR préfixés `Admin: …`.

## Périmètre
Aucun agent n'en est propriétaire : c'est le socle. Settings d'Agorapulse (Personal, Organization,
Workspace : team management, roles & permissions, social profiles, labels, notifications, AI
configuration), Onboarding & access (sign-up, invitation, about-you, connexion de profils, états
sans permission), Home & shell (rail, landing, notifications, assistant IA), règles de rôles et de
plans. **Pas** les réglages propres à un module (Saved replies, Analytics, Listening…) : ils sont aux
agents. Référence : skill `agorapulse-product`, `references/modules/settings.md`,
`onboarding-and-access.md`, `home-and-shell.md`, `references/roles-and-plans.md`,
`references/domain-model.md`.

**Agentic-first ici veut dire** : les agents sont des membres de l'équipe, au même titre que Sam,
Claire, Léo et Yanis. Le rôle d'un agent, c'est son cran par action et les profils sur lesquels il
agit ; le rôle d'un humain, c'est ce qu'il voit, ce qu'il publie et ce qu'il valide. Une seule liste,
une seule logique de permission pour les deux.

Test visé : un admin habitué à Agorapulse invite un coéquipier, règle son rôle et ses accès,
connecte ou retire un profil, gère les labels et ses notifications, et voit à chaque fois ce que ça
change pour les agents (« Nova stops replying on X »).

Dossiers (à toi, voir `_common.md`) : `src/app/Shell.tsx`, `src/features/settings/`,
`src/features/onboarding/`, `src/features/agents/` (sauf le Playbook, à Sage),
`src/features/activity/`, `src/features/command/`, `src/features/chats/`. Tu reçois les demandes des
autres sessions sur ces fichiers : **traite-les avant ton propre backlog**, ce sont souvent elles qui
débloquent les autres (pièce jointe dans Chats pour Atlas, notifications Inbox pour Nova, tâche
« Finish your Playbook » pour Sage…).

## À corriger d'abord (sans pitch)
1. **Notifications sans effet** : les 6 interrupteurs de Settings sont un `useState` local
   (`settings/Page.tsx:93-108`) ; la cloche affiche `s.log.slice(0, 12)` sans condition
   (`Shell.tsx:216`).
2. **Comptes connectés incohérents** : état local (`Page.tsx:58`), un Reconnect est perdu à la
   navigation ; X affiche « Disconnected » (`Page.tsx:20`) alors qu'Atlas y publie
   (`publishing/script.ts:52-57`) ; un profil connecté à l'onboarding (Threads, Pinterest, Bluesky,
   @fernway.repair) disparaît de Settings (liste figée, `Page.tsx:14-24`).
3. **Invitations sans suite** : celles de l'onboarding (`Connect.tsx:192`, `Steps.tsx:104`) ne
   réapparaissent nulle part ; Claire est active au Jour 1 même si aucun valideur n'a été invité.
4. **Contrôles morts** : Time zone et nom de Settings › Profile ne se propagent pas
   (`Page.tsx:123-142`, nom figé `Shell.tsx:130-131`) — Iris a besoin du fuseau ; l'avatar de Sam
   n'est pas cliquable (`Shell.tsx:129-132`) ; ⌘K « Go to » n'a ni Video ni Chats
   (`CommandBar.tsx:23-27`).
5. **Spec désynchronisée** : PROMPT §6.12 et `agents/Escalation.tsx:25` citent « Settings › Approver »
   (retiré en #165) ; §6.13 décrit le tiroir Chat contextuel (retiré en #165/#169) ; §6.7 parle de
   « 5 cartes » pour 6 agents ; §14 met le « thème clair » hors périmètre alors qu'il est le thème
   par défaut. Réaligne à la clôture.

## Checklist de parité
État au 30/11/2026, à revérifier. **Done** = à confirmer puis `done` sans pitch. Les autres lignes
se pitchent. Taille entre parenthèses.

### Déjà là (à confirmer)
Rail (Desk, Chats, 6 départements avec badge, Agents) · landing sur le Desk · rail replié · fil
d'Ariane · assistant IA pleine page (Chats, @mention) · ⌘K · sign up (email, Google, Apple) ·
about-you · bootstrap vers l'onboarding · connexion de réseaux et sélection de profils · statut des
tokens à l'onboarding · Skip connect · Welcome + Getting started · approbation et escalade (Agents ›
Escalation, statut de Claire) · AI context (Playbook, à Sage).

### Shell et navigation
| Capacité Agorapulse | État | Version agentic-first |
|---|---|---|
| **User menu** (personal settings, organization, état de l'essai) | Missing : avatar inerte | Profil, Équipe et accès, Notifications, « Trial · 15 days left » ; pas de Log out (S) |
| **Browser tab title** avec compteur | Missing | « (4) Desk · Protopulse », compte les needs you (S) |
| **Add social profile / Invite a team member** hors onboarding | Missing | Dans ⌘K et le menu avatar (S) |
| **Give feedback** | Missing | Écrit dans le tester log du modérateur (utile aux tests) (S) |
| **Rail filtré par rôle** | Missing | Le rail et le Desk se filtrent selon l'humain connecté (dépend des rôles) (S) |

### Notifications
| Capacité Agorapulse | État | Version agentic-first |
|---|---|---|
| **Notifications popover** (non-lus, Mark all as read, View more) | Partial : 12 dernières lignes du journal | Ce que les agents signalent hors Desk (Claire a répondu, accès qui expire, invitation acceptée), non-lus, View more → Activity (M) |
| **My notifications** par type | Partial (bug 1) | « Ce pour quoi un agent peut t'interrompre », branché sur la cloche (S) |
| **Token expiry alerting** | Missing : seulement dans Settings | Carte Desk « LinkedIn access expires in 5 days · Reconnect » (S) |
| Invitations / demandes en notification | Missing | « Claire accepted your invitation » (S) |

### Assistant et commande
| Capacité Agorapulse | État | Version agentic-first |
|---|---|---|
| **Assistant ouvrable depuis n'importe quel objet** avec contexte | Dropped-avant (#165, #169) ; `context` reste dans `chats/slice.ts:49` | Re-pitchable changé de nature : « Discuss » sur un objet ouvre un fil Chats avec son contexte, pas de tiroir (M) |
| **Search settings** | Missing | ⌘K « Go to Settings › … » (S) |
| Demandes des autres sessions sur Chats (pièce jointe, cartes de brouillon Save as draft / Assign / Edit in composer) | Missing | À traiter dès réception (M) |

### Équipe, rôles, accès
| Capacité Agorapulse | État | Version agentic-first |
|---|---|---|
| **Team members** (rôle, Pending / Expired, accès, last active) | Missing pour les humains : Agents › Team ne liste que les agents (`agents/Agents.tsx:46-57`) ; Léo et Yanis n'existent qu'en assignés Inbox | Une seule liste Team : humains et agents, rôle, accès, dernière activité (M) |
| **Invite new members** (emails → rôle et accès) | Partial : onboarding seulement | Email + rôle + ce qu'il valide ; un agent peut le proposer (« Yanis handles every wholesale lead, invite him as Member? ») (Suggest) (M) |
| **Resend / cancel invitation** | Partial | Dans Team (S) |
| **Delete team member** | Missing | Montre ce qui lui est assigné et à qui ça repart (agent ou Sam), Undo (S) |
| **Organization roles** (Owner, Co-owner, Manager, Advanced Member, Member) | Missing | 3 rôles humains (Owner, Approver, Member) + rôle Agent ; mapping à trancher au pitch (M) |
| **Rank rule** | Missing | Sam (Owner) règle tout ; Claire valide mais ne change pas l'autonomie (S) |
| **Social profile roles** (admin, editor, moderator, guest) | Missing | Humain : publie / répond / lit, par profil ; agent : « Which profiles can Nova act on » dans son profil (M) |
| **Custom roles** | Partial côté agents : crans + presets (`agents/autonomy.tsx`) | Presets = rôles par défaut, Custom = rôle perso, pas d'éditeur séparé (S) |
| **Permission manquante → caché** | Missing | Même filtre pour humains et agents (S) |
| **No permissions on social profiles** (splash) | Missing | Desk vide expliqué pour un Member sans accès (seulement si les rôles sont construits) (S) |
| **Invitation signup** (accepter une invitation) | Missing | Parcours invité court (about-you → Desk filtré) ; vue de Claire exclue (§14), Léo / Yanis à trancher (M) |
| **Activity logs** (membre, action, scope, date) | Partial : agents + Sam (`activity/Activity.tsx`) | Journal unique humains + agents, filtre « Who » (S) |
| **AI advanced settings** (désactiver une fonction IA) | Partial : Pause par agent + crans | Un cran « Off » par action, à trancher (S) |

### Organisation, workspace, profils
| Capacité Agorapulse | État | Version agentic-first |
|---|---|---|
| **Organization / workspace information** (nom, site, logo) | Missing : le nom saisi à l'onboarding n'est pas repris | Changer le site propose de relancer la lecture du Playbook (relais Sage) (S) |
| **Account details** personnels (nom, fuseau, heures) | Partial (bug 4) | « Ce que les agents savent de toi » : signature, fuseau du brief, heures où te déranger (S) |
| **Social profiles & tokens** (search, Renew, Try renewing all, Connect) | Partial (bug 2) | Chaque compte dit quel agent l'utilise ; Connect réutilise la grille de l'onboarding (M) |
| **Remove social profile** | Missing | Dit ce que chaque agent perd (« Nova stops replying on X »), Undo (S) |
| **Permissions missing** dans Settings | Partial : seulement à l'onboarding | (S) |
| **Labels** du workspace (un jeu, scope Inbox / Publishing, CRUD) | Partial : deux silos (`inbox/LabelsSheet.tsx`, `publishing/labels.ts`) | Un seul jeu partagé que les agents appliquent → contrat lu par Nova et Atlas (M) |
| **Integrations** | Partial : Shopify listé « for Nova » | Une intégration = une source qu'un agent lit, en nommant l'agent (S) |
| **Connectors** (agents externes qui agissent sur le compte) | Missing | Un agent externe rejoint l'équipe avec son cran ; à confirmer (pas de backend) (M) |
| **Ad accounts** dans Connect | Dropped-avant ; les boosts sont revenus (#196) | « Connect ad account » = permission donnée à Iris ; à trancher au pitch (S) |
| État de l'**essai** | Missing | Dans le menu avatar, sans funnel d'achat (S) |

## Hors sujet (`out`)
Exclu par §14 : agence multi-clients (organisations, workspaces multiples, groupes « by client »),
notifications hors app (Slack, Teams, email, push), vrai backend (login, SSO, 2FA, OAuth, API keys),
vue jouable de Claire, agent Paid. Par nature : abonnement, facturation, sièges, add-ons, feature
locks et upsell (§3.8 interdit les écrans factices), freemium, X Lite / Plus, Profile connector,
Archie user, transfer ownership, delete my account, help center, What's new, platform status.

## Relais
- Sage : Playbook, tâche « Finish your Playbook » du Jour 1, relecture du site.
- Iris : fuseau horaire réel, membres pour la section Team.
- Nova, Atlas : jeu de labels unique, roster d'équipe (Léo, Yanis) lu depuis Team.
- Toutes : la cloche lit ce que leurs registres signalent ; propose un contrat de notification
  (champ optionnel sur `pushLog` ou `notify`) dans une petite PR partagée, tôt.
