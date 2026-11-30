# Iris — journal de décisions (parité)

`date · capacité · choisi · écarté · pourquoi`

- 30/11 · B2 ER précédent par réseau · `NET_SHARE.erPrev` seedé par réseau (moyenne pondérée ≈ 2,9 = KPI 7 j) · ratio du KPI global appliqué à chaque réseau · un vrai chiffre par réseau ; TikTok en baisse, cohérent avec l'anomalie TikTok
- 30/11 · B3 ROI et liens trackés · clics des liens trackés ajoutés aux campagnes (utm_campaign = id de campagne) et à « Posts that sold » · les ajouter aussi au tableau By network · By network reste égal aux clics d'Explore ; aucun post seedé n'a de lien, donc pas de double compte
- 30/11 · B4 Suppressions · `logAndNotify` (Undo 10 min dans le dock) · Undo 30 min · même délai que les autres gestes de Sam
- 30/11 · Pitch n°1 (#13 configurer une section, #16 rename/duplicate/delete, #11 Team, #1 périodes calendaires) · Go ×4 · — · réponse de l'humain
- 30/11 · #13 Configurer une section · par phrase (« Instagram only, 30 days », « top posts on TikTok only »), portée stockée dans la recette (`scopes`) · menu de réglage par section · la phrase suffit et reste dans les modèles ; « on/for/only » requis pour qu'un réseau soit une portée
- 30/11 · #16 Rename / duplicate / delete · menu ⋯ sur le titre + phrases (« same report for LinkedIn », « rename it to … », « delete this report ») ; un rapport renommé garde son nom quand Iris le réécrit · supprimer les rapports seedés · seuls les rapports demandés par Sam (recette) se gèrent, les rapports routiniers restent l'historique
- 30/11 · #11 Team · section « Team » (texte + tableau) lue dans les posts, l'Inbox et le journal ; Sam en tête avec ses décisions · un template à part · une section s'ajoute à tout rapport et « a team report » la met en tête ; les lignes du journal causées par Sam (raison « You… ») comptent comme ses décisions, pas comme travail de l'agent
- 30/11 · #1 Périodes calendaires · Explore : menu déroulant (Yesterday, Last 7/30/90, This month, Previous month, Custom) à la place du Seg ; phrases « last month », « October », « yesterday » ; l'envoi mensuel programmé couvre le mois civil écoulé · Last 12 months / Previous year · Iris garde 90 jours (un mois coupé par la limite est raccourci, « clipped ») ; « May » et « March » exigent « in/for … » ou « … report »
- 30/11 · #15 Note · section « Note from Sam » sans `kind` : jamais réécrite (shorter, portée), déplaçable et supprimable, hors recette · titre et image · le texte suffit pour le test ; en ⌘K la note garde la casse (`ctx.raw`)
