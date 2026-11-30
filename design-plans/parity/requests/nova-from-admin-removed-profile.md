# Nova ← Admin : un profil retiré dans Settings

**Besoin.** Settings › Connected accounts › ⋯ › Remove (PR Admin « Remove social profile ») dit avant de retirer :
« Nova stops replying on X, Atlas stops publishing there, and Iris drops it from your reports. » Ce garde-fou doit être appliqué.

**Contrat (sur `main` avec la PR).** `removedNets(s): Network[]` dans `src/features/settings/accounts.ts` : les réseaux
sans aucun profil connecté restant. Undo (10 min) le remet : lis-le à chaque rendu, ne le copie pas dans ton état.

**Chez toi.** Inbox : ne plus répondre ni rédiger sur un réseau retiré (conversations de ce réseau sorties de Needs you, ou marquées « profile removed »), plus de recherche Shopify si `shop` est retiré (`s.admin.accounts.shop?.removed`).

**Scénario de test.** Settings › X › Remove, puis ouvrir ton écran : plus rien n'y agit sur X ; Undo dans le dock, tout revient.

**En attendant.** Le retrait marche côté Settings (liste, journal, Undo) ; ton écran ignore encore le retrait.
