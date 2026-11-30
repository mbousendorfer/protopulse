# Juno — journal de décisions (parité)

`date · capacité · choisi · écarté · pourquoi`

- 2026-11-30 · Transfert médiathèque · données, règles, écran et CSS déplacés vers `features/library` + `data/library.ts` ; `data/publishing.ts` ré-exporte `MEDIA`/`Media` · déplacer aussi l'état `uploads`/`mediaTags` et les actions `publishing/*` · ces actions planifient des posts et ferment la carte Licence d'Atlas, et changer la forme de l'état persisté pendant qu'Atlas édite `slice.ts` crée conflit et migration ; ça bougera avec la première feature Library qui en a besoin.
- 2026-11-30 · Transfert médiathèque · PR de transfert d'abord, backlog `juno-backlog.md` dans la PR suivante · backlog dans la même PR · Atlas travaille sur les fichiers voisins, le transfert devait merger vite.
- 2026-11-30 · Bug 3 (titre YouTube) · `clipPosts` met `options.title` sur le post YouTube ; la couverture n'est pas copiée dans `options` · copier la couverture en chaîne dans `options` · le post pointe déjà sur `clip:<id>`, Atlas lit `clip.cover` par là ; une copie divergerait au premier changement de couverture.
- 2026-11-30 · Pitch L1 Asset notes + alt text · **Go** (humain) · — · —
- 2026-11-30 · Pitch L2 Folders + Move · **Go** (humain) · — · —
- 2026-11-30 · Pitch L3 Video upload, conversion, erreurs, source · **Go** (humain) · — · —
- 2026-11-30 · Pitch L4 Emplacement · **Stay in Publishing** (humain) · Video › Library, les deux · comme Agorapulse ; les actions de Juno y portent sa marque.
- 2026-11-30 · L1 état · `s.library.info` ne garde que ce qui a changé ; les 30 photos seedées lisent leur description dans `DESCRIPTIONS` · tout seeder dans l'état · `library` n'est pas dans les SLICES de `mergeSaved` ; une sauvegarde `{}` aurait effacé les seeds et fait décrire 30 photos d'un coup.
- 2026-11-30 · L1 Undo · l'Undo du cran Act repasse le texte en suggestion · supprimer l'info · le battement de Juno la réécrirait aussitôt.
- 2026-11-30 · L1 remontée · bloc « needs you » en tête de Media (Draft), pas de carte Desk · carte Desk · une note de photo ne mérite pas une carte ; la ligne filtre et « Keep all N » suffit.
- 2026-11-30 · L1 événement · le tournage de Claire écrit dans `s.publishing.uploads` · une liste à part chez Juno · c'est là que vit la liste des uploads lue par Atlas ; elle bougera quand Juno reprendra l'état.
- 2026-11-30 · L2 dossiers · un niveau, nouvelle action `juno-file` (Act) séparée de `juno-describe` · sous-dossiers ; une seule action « décrire et ranger » · le pitch validé ne parlait pas de sous-dossiers (4 niveaux = limite technique, `out`) ; deux actions = deux crans réglables, comme Agorapulse sépare détails et dossiers.
- 2026-11-30 · L2 dossier choisi par Juno · le nom d'un dossier dans le titre ou sa note, puis les tags, puis le pilier du post · tags seuls · le tournage de Claire n'a pas de tags ; Juno range d'après ce qu'elle a vu (sa note), c'est ce qui la rend crédible.
- 2026-11-30 · L2 Move · depuis le panneau de la photo (Menu), avec Undo du dock (`core/do`) · déplacement en lot · le lot appartient à L6 (Bulk), à pitcher.
- 2026-11-30 · L3 vidéos · `s.library.videos` chez Juno ; `libraryOf` (lu par Atlas) reste photos seules, `assetsOf` = vidéos + photos pour Media · mêler les vidéos dans `libraryOf` · le picker du composer d'Atlas et `pickVisual` prendraient une vidéo pour une photo ; les vidéos dans le composer = L10, à pitcher.
- 2026-11-30 · L3 conversion · automatique, une ligne au journal, sans cran ni Undo · une action à trois crans · c'est une étape technique (Agorapulse convertit aussi seul) ; l'original n'est pas touché, rien à annuler.
- 2026-11-30 · L3 compression · au-dessus de 512 MB (le plus bas des plafonds des réseaux où l'on publie, X) · le plafond de chaque réseau · la vérification par réseau est P1 (specs vidéo), à pitcher.
- 2026-11-30 · L3 vidéo longue · > 90 s et « Clip new uploads » activé → source Video (`video/addUpload`, transcript d'exemple annoncé) ; le fichier GR20 de Claire réutilise la vraie source `gr20`, sans la recouper si elle existe déjà.
- 2026-11-30 · Pitch P1 Specs vidéo par réseau · **Later** (humain) · — · —
- 2026-11-30 · Pitch R1 Décrochage, complétion, recut · **Go** (humain) · — · —
- 2026-11-30 · Pitch L5 Tri, vue liste, filtres, « never used » vers Atlas · **Go** (humain) · — · —
- 2026-11-30 · Pitch L6 Bulk · **Go** (humain) · sans Delete tant que la corbeille (L7) n'a pas de Go · le pitch le disait.
- 2026-11-30 · L5 relais vers Atlas · Juno crée des idées dans la liste d'Atlas avec son `makeIdea` · une carte Desk ; une demande à Atlas · l'idée est l'objet qu'Atlas sait déjà traiter (rédaction, créneau, crans) ; pas de fichier d'Atlas touché.
- 2026-11-30 · L5 cran Act · une fois par semaine au plus (`sentAt`) · à chaque battement · sinon Juno viderait la médiathèque dans les idées.
- 2026-11-30 · L5 filtres · menus Type, Creator, Usage, Tag + tri + Grid/List sur une 2e ligne ; les tags passent de puces à un menu · garder les puces · la barre débordait ; un filtre de plus = un menu, comme Agorapulse.
- 2026-11-30 · L6 Bulk · Move (choix de Juno en tête) et Add a tag, Undo du dock · Publish et Delete · Publish en lot demande que le composer d'Atlas prenne plusieurs photos (demande `atlas-from-juno-several-media.md`) ; Delete attend la corbeille (L7, pas encore pitchée). Pas de bouton mort.
- 2026-11-30 · R1 courbe · Juno dessine la courbe qui colle aux chiffres d'Iris (moyenne = rétention), chute à la 1re phrase après l'accroche · une courbe stockée par clip · un seul chiffre source (Iris), la courbe se recalcule et reste cohérente partout (onglet Results, ⌘K).
- 2026-11-30 · R1 recut · « Recut from 0:04 » à la demande, nouvelle coupe en Ready to review ; si ce qui suit fait moins de 15 s, la coupe va jusqu'à la fin de la phrase qui passe le seuil · cran automatique · le recut auto existe déjà pour les clips sous la moyenne (`juno-recut`) ; celui-ci est un choix de Sam éclairé par Juno.
- 2026-11-30 · Pitch L10 Clips et vidéos dans le picker du composer · **Go** (humain) · — · —
- 2026-11-30 · Pitch L7 Corbeille 30 jours + proposition de Juno · **Go** (humain) · — · —
- 2026-11-30 · Pitch L8 Used by + historique · **Go** (humain) · — · —
- 2026-11-30 · Pitch R3 Règle Playbook sur la longueur des clips · **Go** (humain) · — · —
- 2026-11-30 · L8 noms partagés · deux photos seedées partagent une clé d'image (`workshop`, `snow`…) ; les posts appartiennent à la première de la médiathèque (`owns`) pour Used in posts, le compteur et « never used » · renommer les clés · `Photo` dessine la scène d'après la clé ; la renommer changerait l'image.
