# Nova — journal de décisions (parité)

`date · capacité · choisi · écarté · pourquoi`

- 2026-11-30 · B1 unhide/unban · `prevStatus` posé par `hideFrom` (main, règle, spam, ban), repli lu dans le fil (brouillon → Draft, réponse de l'équipe → You replied, de Nova → Auto-replied, sinon New) · garder `draft` par défaut · un message jamais répondu n'est ni un brouillon vide ni une réponse automatique.
- 2026-11-30 · B2 avis · garde `canModerate` dans `moderate` (ban), `bulk` (hide), `inbox/hide`, `runRules` (auteur banni) ; boutons du dock désactivés avec « Reviews can't be hidden, reported or deleted » · garde dans la page seule · tous les chemins passent par le slice.
- 2026-11-30 · B3 `?label=` · `fromSearch` lit `label` · —  · `toSearch` l'écrivait déjà.
- 2026-11-30 · Pitch #10 Show history · Go (version complète) · — · réponse de l'humain.
- 2026-11-30 · Pitch #11 Hidden by / spam / removed · Go (version complète) · — · réponse de l'humain.
- 2026-11-30 · Pitch #12 Assign with a note · Go (version complète) · — · réponse de l'humain.
- 2026-11-30 · Pitch #13 Conditions lien, email, emojis, mentions + proposition « scam DMs with links » · Go (version complète) · — · réponse de l'humain.
- 2026-11-30 · #10 History · lu dans le journal (`historyOf`), acteur dit par `inboxBy` quand le texte ne suffit pas (règle, coéquipier, Echo), + la carte Desk encore ouverte · un historique stocké par conversation · une seule source, même Undo qu'Activity.
- 2026-11-30 · #11 Hidden by · `hiddenBy` (nova, rule, sam) + `spam` posés par `hideFrom`, repli lu dans la note pour les états sauvegardés ; « Removed by » = filtre Deleted combiné à Hidden by · un filtre Removed by séparé · seuls Nova et Sam suppriment, la combinaison suffit.
- 2026-11-30 · #12 Assign with a note · Nova écrit la note à chaque assignation vers un coéquipier (règle ou main de Sam), pas vers Sam lui-même ; note vide = retirée ; lecture par `assignNoteOf` (seed : note de Nova calculée) · une note seulement sur les assignations des règles · la passation sert dans les deux cas.
- 2026-11-30 · Demande Admin no-approver · garde `claireOn` dans le slice (claire, assign, runRules) + menus masqués · masquer seulement dans l'UI · le slice est la route commune (⌘K, règles).
- 2026-11-30 · #13 Conditions de règle · `when` (link, email, emojis, mentions) en ET avec les mots, mots facultatifs si une condition est posée ; proposition « scam DMs with links » toujours en carte Desk (Suggest), même si les règles sont sur Act · word count, language, post is labelled · pas de message du seed pour les déclencher, gardés en later.
- 2026-11-30 · Pitch #14 Waiting on Claire + relance · Go (version complète) · — · réponse de l'humain.
- 2026-11-30 · Pitch #15 Templates de règles avec compte de Nova · Go (version complète) · — · réponse de l'humain.
- 2026-11-30 · Pitch #37 Export CSV · Later · — · réponse de l'humain.
- 2026-11-30 · Pitch #38 User view + résumé de Nova · Go (version complète) · — · réponse de l'humain.
- 2026-11-30 · #14 Waiting on Claire · nouvelle action `nova-nudge` (safe, Act) ; la relance rapproche la réponse simulée de Claire (20 s) ; un relancé passe dans `warned` pour qu'un Undo ne relance pas au battement suivant · relancer sans effet · une relance doit changer quelque chose.
- 2026-11-30 · #15 Templates · le modèle préremplit le formulaire (Sam valide), compte « catches N today » sur les conversations du jour ; 4 conversations seed ajoutées pour que les comptes ne soient pas à zéro · ajouter une règle directement au clic · Sam garde la main sur la règle.
- 2026-11-30 · #38 User view · dans l'onglet Contact (compte d'items sur l'onglet), le nom de l'auteur l'ouvre ; même personne = fiche, un de ses handles ou même nom ; seed : un DM plus ancien de Léa · un panneau séparé · Agorapulse le met dans le panneau utilisateur, l'onglet Contact en tient lieu.
