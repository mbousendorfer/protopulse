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
- 30/11/2026 · Reprise après interruption de session (message de la session parente) · état du worktree intact, #237 terminée et mergée.
- 30/11/2026 · Stats d'advocacy · résultats simulés par advocate (ouverture, clic, partage, visites qui montent sur 3 jours) à partir de son historique, en attendant Iris (`requests/iris-from-sage-advocacy-stats.md`) ; ils s'ajoutent aux totaux de l'advocate (Advocates, Leaderboard) · chiffres figés · « des données qui vivent ».
- 30/11/2026 · Relances · nouvelle action `sage-remind` (safe, Act), une fois par campagne, à J+2, à ceux qui n'ont pas partagé ; pas d'Undo (un email ne se rattrape pas), dit dans la carte et le texte de l'action ; Sam relance aussi depuis Audience (lot) · relance multiple · garde-fou « 1 relance par advocate et par semaine » du prompt.
- 30/11/2026 · Inactifs · « Inactive » = rien ouvert deux jours après l'email, sur la ligne d'Audience · une liste à part.
- 30/11/2026 · Brand (Playbook) · section « Brand » dans Shared rules : Audience and goals (summary, audiences + primaire, objective, content action, language) · Links for readers (CTA URLs, URL complète exigée comme Archie) · Competitors lus chez Echo (édités dans Listening) · un onglet Playbook à part · Shared rules est le Playbook.
- 30/11/2026 · Brand · le Jour 1, `brandOf` lit le brief de l'onboarding tant que Sam ne l'a pas édité ; ensuite c'est la fiche de Sam · copier le brief dans le Playbook à la fin de l'onboarding (fichier d'Admin).
- 30/11/2026 · Brand · pas de journal ni d'Undo sur les champs (un réglage se corrige en le rééditant, comme les curseurs de Voice) · journaliser chaque frappe.
- 30/11/2026 · Brand · contrats livrés : `playbookGaps` (Admin, Finish your Playbook) et `ctaUrls` (Atlas, demande écrite).
- 30/11/2026 · Pitch V2+V4 (Sage propose des candidats, invitation en un clic ou en lot, relance J+3) · **Go** (humain).
- 30/11/2026 · Pitch A6 (« Share with advocates » sur un post d'Atlas, départ à la publication) · **Go** (humain).
- 30/11/2026 · Pitch T2 (revue mensuelle du 1er) · **Drop** (humain, sans commentaire).
- 30/11/2026 · Pitch P2+P3 (profil de voix et sa source, « Re-read the website » → règles proposées) · **Go** (humain).
- 30/11/2026 · Recrutement · candidats lus dans l'état : mentions positives que Nova a remerciées, créateurs positifs et non signés d'Echo (`creatorsOf`), une nouvelle de l'atelier (seed, l'équipe est à Admin) ; 5 au plus par carte · liste fixe de candidats · « des données qui vivent ».
- 30/11/2026 · Recrutement · `sage-invite` verrouillée sur Suggest (« An invitation is an email from Fernway ») ; « Not now » retire ces personnes des propositions · cran Draft.
- 30/11/2026 · Recrutement · coller des emails : @fernway.co = interne (Annecy office), le reste = client externe ; doublons et advocates connus ignorés ; relance J+3 une fois (`sage-resend`, Act), pas d'Undo (un email ne se rattrape pas).
- 30/11/2026 · Voix · profil de voix et sa source affichés en tête de Voice (Day 1 : ceux du brief) ; « Re-read the website » = ce que le site dit et que le Playbook n'a pas, en propositions Add / No sur place (Suggest, rien ne change seul) ; un « No » ne revient pas · cartes Desk · Sam l'a demandé, la réponse vient là où il a cliqué.
- 30/11/2026 · Voix · `brandOf` complète un Brand sauvegardé avec les champs par défaut (les sauvegardes d'avant la PR Brand n'ont pas `voice`).
- 30/11/2026 · Share a post · `strategy/adv/fromPost` : kit autour d'un post d'Atlas (nom tiré du post sans @, liste selon son pilier, copies tirées du texte) ; post programmé = emails à sa publication, jamais avant ; le bouton du panneau de post est chez Atlas (demande) ; en attendant ⌘K / Chat « Share the … post/reel with our advocates » · un bouton dans le fichier d'Atlas.
