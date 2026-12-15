# Éditeur de niveaux (livraison 1 : caméra libre + objets)

Tout se passe dans le navigateur, sans Python ni serveur : double-clic sur index.html, puis bouton EDIT (ou touche Tab). Ordinateur uniquement.

Commandes
- Clic droit maintenu : regarder. ZQSD / WASD / flèches : voler. Espace ou E : monter. C : descendre. Maj : vitesse x4. Molette (sans sélection) : vitesse de vol.
- Clic gauche : sélectionner un objet (contour orange).
- G : déplacer (l'objet suit le terrain sous le viseur ; clic pour poser, Échap pour annuler).
- R / F (ou PgUp / PgDn) : monter / descendre l'objet de 25 cm (Maj : 2 m), aussi pendant un déplacement ; bouton « Au sol » pour revenir au terrain. L'altitude est le décalage vertical (champ dy) par rapport au sol.
- Molette : tourner l'objet sélectionné (Maj : changer sa taille). Entrée : dupliquer. Suppr : supprimer.
- Ctrl+Z / Ctrl+Y : annuler / refaire. Ctrl+S : exporter. Tab : quitter l'éditeur.
- Panneau de droite : ajouter un objet du catalogue (Maj+clic sur Poser = pose en série), exporter/importer, jouer ici.

Décor généré : les arbres, buissons et rochers produits par les cartes de densité (ou les règles automatiques) sont masqués dans l'éditeur et non sélectionnables ; leur placement reste entièrement délégué au système de cartes (ils réapparaissent en jeu, régénérés à partir des cartes). Seuls les objets posés à la main sont éditables.

Sauvegarde
- Brouillon automatique dans le navigateur (localStorage, clé sbdraft_<id>) toutes les ~8 s quand il y a des modifications ; proposé à la restauration en rouvrant l'éditeur ; avertissement avant de fermer la page si rien n'a été exporté.
- Export : zip du dossier de niveau (level.json, PNG, et level.js pour le mode double-clic). Import : même zip.

À venir : pinceaux de relief, peinture des matériaux, pinceau de densité, puis tuiles/LOD (monde ouvert).

## Relief (v16)
Onglet « Relief » du panneau. Un seul pinceau : rond, bords estompés (plein au centre, nul au bord), dont la zone s'affiche en surimpression sur le sol.
- Outils : Lever, Baisser, Lisser. Touches : + lever, − baisser, L lisser.
- Taille (2 à 120 m) et Force (m/s au centre) par sliders ; molette = taille, Maj + molette = force.
- Clic gauche maintenu : peindre. Ctrl+Z / Ctrl+Y : annuler / refaire par trait.
- Le relief modifié est conservé dans le brouillon automatique et dans l'export. La résolution d'édition est celle de la heightmap du niveau (cellule de 4 m sur la plupart des niveaux), le micro-relief et les murs de bord sont recalculés au chargement.
- En quittant l'éditeur, le niveau est reconstruit pour que la piste, les anneaux et le décor généré suivent le nouveau relief.
