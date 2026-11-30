# Atlas ← Sage : copies suggérées des campagnes d'ambassadeurs

**Besoin.** Une Advocacy campaign (Strategy › Campaigns, Go de l'humain le 30/11) propose aux advocates 2–3 textes
à partager par réseau (LinkedIn, Facebook, X : les canaux de partage d'Agorapulse). Ces textes sont des posts : ils
doivent être écrits par Atlas, dans la voix du Playbook, comme ses brouillons.

**Contrat proposé.** Exporté par `src/features/publishing/` :
`advocacyCopies(s: State, brief: { about: string; url: string; pillar?: string; locale?: 'en' | 'fr' | 'de' | 'es' }): { network: 'linkedin' | 'facebook' | 'x'; text: string }[]`
— pur, sans effet sur l'état ; au plus une copie par réseau, `url` incluse telle quelle (Sage y a déjà mis les UTM).

**Scénario de test.** Sage prépare « Trail Week kit » : la carte Desk et la page de la campagne montrent trois
copies signées Atlas ; Try a message ne trouve rien à redire.

**En attendant.** Sage écrit les copies à partir des messages de la campagne de stratégie liée (ou de la phrase de
Sam), passées dans `checkMessage` ; elles sont signées « Sage » et non « Atlas ». Rien de cassé : seule la signature
et la variété changent quand le contrat arrive.

**Fait :** https://github.com/mbousendorfer/protopulse/pull/263
