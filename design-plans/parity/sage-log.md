# Sage — journal de décisions (parité)

`date · capacité · choisi · écarté · pourquoi`

- 30/11/2026 · B1 fait Trail Week · fait réécrit (24 nov – 7 déc, challenge gratuit, pas de code) et liste blanche TRAIL10 retirée de `checkMessage` · garder TRAIL10 comme vrai code · la campagne n'a jamais eu de remise ; l'Ideas d'Atlas l'écrit encore → demande à Atlas.
- 30/11/2026 · B2 réallocation · table de relais fixe (Atlas → Juno puis Echo, Echo → Nova puis Atlas, Nova → Echo, Iris → Sage, Juno → Atlas), une fois par campagne et agent en pause ; un Undo reste défait · choix du relais par charge · une table lisible suffit pour le test, la charge n'est pas modélisée.
- 30/11/2026 · B4 refus d'un plan · un seul chemin `discardPlan` (Desk et page), 10 min d'Undo · garder la suppression sèche au Desk · un refus doit se rattraper comme le Discard de la page.
- 30/11/2026 · Pitch A0+V1+V3+V6 (onglet Advocates, ~40 advocates, listes tenues par Sage) · **Go** (humain).
- 30/11/2026 · Pitch A1–A4+A7 (Sage prépare la campagne d'ambassadeurs, carte Desk, envoi après 10 min d'Undo) · **Go** (humain).
- 30/11/2026 · Pitch S1–S3+A9 (stats de campagne et relance J+2) · **Go** (humain).
- 30/11/2026 · Pitch P1+P5+P7 (section Brand du Playbook) · **Go** (humain).
- 30/11/2026 · Advocates · état d'Advocacy rangé dans la slice de Sage (`s.strategy.advocates`, `.lists`), réducteur à part dans `features/advocacy/` · nouvelle slice `advocacy` · une slice de plus touche `state.ts`, `store.tsx`, `reducer.ts` (partagés) pour rien ; la fusion de sauvegarde donne déjà leurs défauts aux champs neufs.
- 30/11/2026 · Advocates · Sage range un advocate confirmé dans les listes de son équipe (`teams` de la liste) ; quelqu'un que Sam retire reste dehors (`out`) ; un Undo de Sage n'est jamais refait · règle par critères libres · l'équipe d'origine suffit pour les quatre listes du seed.
- 30/11/2026 · Advocates · Leaderboard classé au % de campagnes partagées, puis partages, puis visites (comme Agorapulse, sans points) ; sans bascule on/off, qui appartient à l'Advocate space (V8, pas pitché).
- 30/11/2026 · Advocates · Create advocate / in bulk (V2) et Resend invitation (V4) hors du Go : pas construits, à pitcher.
- 30/11/2026 · Advocacy campaigns · appelées « kits » dans le code (`s.strategy.kits`) pour ne pas confondre avec les campagnes de Sage ; libellé UI « Advocacy campaign » · réutiliser `Campaign` · deux objets différents (objectif, trajectoire vs liste, copies, emails).
- 30/11/2026 · Advocacy campaigns · liste sous Strategy › Campaigns (filtres Active / Draft / Archived), à envoyer dans Needs you, page `/strategy/advocacy/:id` · onglet à part · le prompt les met dans Campaigns.
- 30/11/2026 · Advocacy campaigns · envoi 10 min après l'approbation (fenêtre d'Undo), puis irréversible ; garde-fou g3 « 1 a week » appliqué à l'envoi, invitations en attente exclues · envoi immédiat.
- 30/11/2026 · Advocacy campaigns · copies écrites par Sage depuis les messages de la campagne, passées dans `checkMessage`, en attendant Atlas (`requests/atlas-from-sage-advocacy-copies.md`) ; canaux LinkedIn, Facebook, X (ceux d'Agorapulse qu'utilise Fernway).
- 30/11/2026 · Advocacy campaigns · page : « Refuse » (= refus de la carte) mais pas Edit ni Stop & archive (A8, pas pitché) ; l'audience se retouche par listes (A4).
