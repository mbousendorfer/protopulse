# Admin — backlog de parité

Vérifié sur `main` le 30/11/2026 (après #203). Colonnes : `# · Zone · Capacité Agorapulse (EN) · État (fichier:ligne) ·
Version agentique · Valeur (1–3) · Taille · Statut`. Bugs d'abord, puis tri par valeur pour le test
(« un admin invite, règle un rôle, connecte / retire un profil, gère labels et notifications, et voit ce que ça change
pour les agents »).

## À corriger d'abord (sans pitch)
| # | Zone | Bug | État vérifié | Correction | Statut |
|---|---|---|---|---|---|
| B1 | Notifications | 6 interrupteurs sans effet | `settings/Page.tsx:93-108` useState local ; cloche `Shell.tsx:216` = `s.log.slice(0,12)` | Préférences dans l'état, la cloche les applique | todo |
| B2 | Profils | Comptes incohérents | `Page.tsx:58` état local ; X « Disconnected » `Page.tsx:20` alors qu'Atlas publie sur X ; liste figée `Page.tsx:14-24` | Comptes dans l'état ; X en ordre ; profils connectés à l'onboarding visibles | todo |
| B3 | Équipe | Invitations sans suite | `Connect.tsx:192`, `Steps.tsx:104` → `setup.invites` / `setup.validator`, lus nulle part ailleurs ; Claire active au Jour 1 sans invitation | Les invitations restent visibles (Settings) ; Claire « pending » tant qu'elle n'est pas invitée au Jour 1 | todo |
| B4 | Shell | Contrôles morts | Nom / fuseau `Page.tsx:123-142` locaux, nom figé `Shell.tsx:130-131` ; avatar inerte `Shell.tsx:129-132` ; ⌘K Go to sans Video ni Chats `CommandBar.tsx:23-27` | Nom et fuseau dans l'état, propagés ; avatar → Settings › Profile ; Go to complet | todo |
| B5 | Spec | PROMPT désynchronisé | §6.12 « Claire comme valideuse », `Escalation.tsx:25` « Settings › Approver » ; §6.13 tiroir ; §6.7 « 5 cartes » ; §14 « thème clair » | Réaligner à la clôture (commentaire `Escalation.tsx:25` tout de suite) | todo |

## Déjà là (vérifié → done)
| # | Zone | Capacité | État | Statut |
|---|---|---|---|---|
| D1 | Shell | Left rail (Desk, Chats, 6 départements avec badge, Agents) | `Shell.tsx:100-140` | done |
| D2 | Shell | Landing sur le Desk | route `/` | done |
| D3 | Shell | Rail replié | `Shell.tsx:47,135` | done |
| D4 | Shell | Fil d'Ariane | `Shell.tsx:148-161` | done |
| D5 | Assistant | Assistant IA pleine page (Chats, @mention) | `features/chats/` | done |
| D6 | Assistant | ⌘K | `command/CommandBar.tsx` | done |
| D7 | Onboarding | Sign up (email, Google, Apple), about-you, bootstrap | `onboarding/Account.tsx`, `model.ts:299` | done |
| D8 | Onboarding | Connexion de réseaux, sélection de profils, statut des tokens, Skip connect | `onboarding/Connect.tsx` | done |
| D9 | Onboarding | Welcome + Getting started | `onboarding/day1.ts` | done |
| D10 | Équipe | Approbation et escalade (Agents › Escalation, statut de Claire) | `agents/Escalation.tsx`, `Shell.tsx:193` | done |
| D11 | Settings | AI Context | Playbook (Sage) | done (Sage) |

## Features (pitch requis)
| # | Zone | Capacité Agorapulse | État | Version agentique | Valeur | Taille | Statut |
|---|---|---|---|---|---|---|---|
| F1 | Équipe | Team members (role, Pending / Expired, accès, last active) | Missing : `agents/Agents.tsx:46-57` agents seulement ; Léo, Yanis = assignés Inbox (`data/inbox.ts`) | Une liste Team : humains + agents, rôle, accès, dernière activité | 3 | M | pitch |
| F2 | Équipe | Invite new members + Resend / cancel invitation | Partial : onboarding seulement (`Connect.tsx:184`, `Steps.tsx:104`) | Email + rôle + profils ; Nova peut le suggérer (« Yanis handles every wholesale lead ») | 3 | M | pitch |
| F3 | Profils | Remove social profile | Missing | Dit ce que chaque agent perd (« Nova stops replying on X »), Undo | 3 | S | pitch |
| F4 | Profils | Social profiles & tokens (search, Renew, Try renewing all, Connect) | Partial (B2) | Chaque compte dit quel agent l'utilise ; Connect = grille de l'onboarding | 3 | M | pitch |
| F5 | Notifications | Notifications popover (non-lus, Mark all as read, View more) | Partial : `Shell.tsx:212-237` | Ce que les agents signalent hors Desk, non-lus, View more → Activity | 3 | M | pitch |
| F6 | Notifications | Token expiry alerting | Missing (Settings seulement) | Carte Desk « LinkedIn access expires in 5 days · Reconnect » | 3 | S | pitch |
| F7 | Équipe | Organization roles + Rank rule | Missing | Owner / Approver / Member + rôle Agent ; Claire valide sans changer l'autonomie | 2 | M | pitch |
| F8 | Équipe | Social profile roles | Missing | Humain : publie / répond / lit par profil ; agent : « Which profiles can Nova act on » | 2 | M | pitch |
| F9 | Labels | Labels du workspace (un jeu, scope Inbox / Publishing) | Partial : `inbox/LabelsSheet.tsx`, `publishing/labels.ts` | Un jeu partagé, contrat lu par Nova et Atlas | 3 | M | pitch |
| F10 | Notifications | My notifications par type | Partial (B1) | « What an agent can interrupt you for », par agent | 2 | S | pitch |
| F11 | Shell | User menu (+ état de l'essai) | Missing | Profil, Team & access, Notifications, « Trial · 15 days left » | 2 | S | pitch |
| F12 | Shell | Browser tab title avec compteur | Missing | « (4) Desk · Protopulse » = needs you | 1 | S | pitch |
| F13 | Shell | Add social profile / Invite hors onboarding | Missing | ⌘K et menu avatar | 2 | S | pitch (avec F2/F4) |
| F14 | Équipe | Delete team member | Missing | Montre ce qui lui est assigné et à qui ça repart, Undo | 2 | S | pitch |
| F15 | Activité | Activity logs (membre, action, scope, date) | Partial : `activity/Activity.tsx:54` agents seulement | Journal humains + agents, filtre Who | 2 | S | pitch |
| F16 | Notifications | Invitation acceptée en notification | Missing | « Claire accepted your invitation » | 2 | S | pitch (avec F5) |
| F17 | Org | Organization / workspace information | Missing : nom d'onboarding non repris | Nom, site ; changer le site propose de relire le Playbook (Sage) | 2 | S | pitch |
| F18 | Personnel | Account details (nom, fuseau, heures) | Partial (B4) | « What agents know about you » : signature, fuseau du brief, heures de dérangement | 2 | S | pitch |
| F19 | Assistant | Discuss depuis un objet (contexte) | Dropped-avant (#165, #169) ; `chats/slice.ts:22` garde `context` | Changé de nature : un fil Chats avec le contexte, pas de tiroir | 2 | M | pitch |
| F20 | Commande | Search settings | Missing | ⌘K « Go to Settings › … » | 1 | S | pitch |
| F21 | Équipe | Custom roles | Partial : presets `agents/autonomy.tsx` | Presets = rôles par défaut, Custom = rôle perso | 1 | S | pitch |
| F22 | Équipe | Permission manquante → caché | Missing | Même filtre humains / agents (dépend F7) | 1 | S | pitch |
| F23 | Équipe | No permissions on social profiles (splash) | Missing | Desk vide expliqué (dépend F7) | 1 | S | pitch |
| F24 | Onboarding | Invitation signup | Missing | Parcours invité court ; vue de Claire exclue (§14) | 1 | M | pitch |
| F25 | IA | AI advanced settings | Partial : Pause + crans | Cran « Off » par action | 1 | S | pitch |
| F26 | Profils | Permissions missing dans Settings | Partial : onboarding (`model.ts` `issue: 'permissions'`) | @fernway.repair « Grant again » dans Settings | 2 | S | pitch (avec F4) |
| F27 | Intégrations | Integrations | Partial : Shopify « for Nova » `Page.tsx:23` | Une intégration = une source qu'un agent lit | 1 | S | pitch |
| F28 | Intégrations | Connectors (agents externes) | Missing | Un agent externe rejoint l'équipe avec son cran | 1 | M | pitch |
| F29 | Profils | Ad accounts | Dropped-avant ; boosts revenus (#196) | « Connect ad account » = permission à Iris | 1 | S | pitch |
| F30 | Shell | Give feedback | Missing | Écrit dans le tester log du modérateur | 1 | S | pitch |
| F31 | Shell | Rail filtré par rôle | Missing | Dépend F7 | 1 | S | pitch |
| F32 | Profils | Menu / groups (groupes de profils) — ajouté depuis `settings.md` | Missing | Groupes « by client » = agence (§14) ; « by network / region » sans valeur pour une marque | 1 | M | out — agence multi-clients (§14), Fernway est une seule marque |

## Relais (contrats Admin)
| # | Pour | Contrat | Statut |
|---|---|---|---|
| R1 | Toutes | Notification : champ optionnel `notify?: …` sur `LogEntry` (lu par la cloche) | todo, PR partagée tôt |
| R2 | Iris | Fuseau horaire de Sam lu dans l'état (B4) | todo |
| R3 | Nova, Atlas | Roster d'équipe (Léo, Yanis) lu depuis Team (F1) | après F1 |
| R4 | Nova, Atlas | Jeu de labels unique (F9) | après F9 |

## Hors sujet (`out`)
Agence multi-clients (organisations, workspaces multiples, groupes by client, menu groups), notifications hors app
(Slack, Teams, email, push), vrai backend (login, SSO, 2FA, OAuth, API keys, Security & SSO), vue jouable de Claire,
agent Paid — §14. Par nature : abonnement, facturation, sièges, add-ons, feature locks et upsell (§3.8), freemium,
X Lite / Plus, Profile connector, Archie user, transfer ownership, delete my account, help center, What's new,
platform status.
