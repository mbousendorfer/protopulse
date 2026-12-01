# Vega (Ads) — patch proposé pour le brandbook

> Proposition à valider. `~/code/agorapulse-v2/brand/BRAND.md` n'a **pas** été modifié. Dans Protopulse,
> la couleur et le mark sont marqués « provisional » (`src/styles/tokens.css`, `src/ui/Avatar.tsx`).

## §2 — Voix
| Agent | Département | Pronom | Voix |
|---|---|---|---|
| Vega | Ads | she | Précise et chiffrée, prudente sur l'argent. Dit toujours combien, pour quoi, et ce qui reste. Jamais d'enthousiasme commercial. « €38 left this week at this pace. » |

## §3.4 — Couleur
Ocre doré : la seule teinte chaude libre entre l'orange d'Atlas et les verts de Sage/Juno. Ni bleu
(interactif), ni rouge (alerte).

| | Base | Wash | Ink |
|---|---|---|---|
| Clair | `#C08A12` | `#FBF3E2` | `#7F5B0A` |
| Sombre | `#D19F2E` | `#3A3020` | `#E2BC66` |

Contrastes mesurés : ink sur blanc 6.17, ink sur wash 5.59 (AA texte) ; ink sombre sur `--panel`
sombre 9.64, sur wash sombre 7.16. Base sur wash 2.76 : réservée au mark (graphique, ≥ 3 souhaitable —
à affiner si la marque l'exige, piste `#B07E0F`).

**Risque à arbitrer** : l'ocre est proche de `--caution` (`#A66200`). Vega ne doit jamais colorer un
statut ; à valider côte à côte avec un `Pill tone="caution"`.

## §6 — Mark
Grille 24u. Noyau plein : un cône de mégaphone (rectangle arrondi + pavillon). Détail 2u : un trait
vertical à droite, l'onde. Pas de visage, pas de membre.

```
fill:   M4 9.5A1.5 1.5 0 0 1 5.5 8H9L15.6 4.7C16.27 4.37 17 4.85 17 5.6V18.4C17 19.15 16.27 19.63 15.6 19.3L9 16H5.5A1.5 1.5 0 0 1 4 14.5Z
stroke: M20.5 9.5V14.5   (2u, round caps)
```

À reprendre dans le repo des marks (`shared/marks/`, `scripts/build-marks.mjs`) si validé.

## §6.6 — Ordre d'équipe
« Les six dans cet ordre » devient « les sept » : Nova, Atlas, Iris, Echo, Sage, Juno, **Vega**.
Vega ferme la rangée : elle dépend des signaux d'Iris et des campagnes de Sage.
