# Iris ← Sage : chiffres des campagnes d'ambassadeurs

**Besoin.** Les stats d'une Advocacy campaign (Go de l'humain le 30/11) : Contacted · Opened · Clicks · Shares ·
Visits, l'entonnoir, le meilleur advocate et les partages par réseau. Les chiffres de performance sont à Iris
(contrat « Chiffres de performance, rapports, ROI »), et les liens portent `utm_medium=advocacy&utm_source=<advocate>`.

**Contrat proposé.** Exporté par `src/features/insights/` :
`advocacyVisits(s: State, campaignId: string): Record<advocateId, number>` — les visites attribuées à chaque
advocate (lues dans tes sessions par `utm_source`), et l'apparition de `utm_medium=advocacy` comme canal dans le ROI.

**Scénario de test.** Un testeur ouvre la campagne : le nombre de visites est le même sur la page, dans le bilan de
Sage, en ⌘K (« How did the Trail Week kit do? ») et dans Insights › ROI.

**En attendant.** Sage simule ouvertures, clics, partages et visites par advocate à partir de son historique de
participation (`src/features/advocacy/`), une seule source lue par tous les écrans de Sage. Quand ton contrat
arrive, les visites viennent de toi et le reste reste chez Sage.
