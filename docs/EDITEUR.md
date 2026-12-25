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

## Sol et matériaux (v17)
Onglet « Sol » : mêmes taille et calque que le relief. Matériaux : Neige, Roche, Glace, Neige tassée, Poudreuse, Auto (pente), plus « Surcouche piste » et « Effacer piste ». Touches 1 à 8. La résolution d'édition est de 2 m par pixel ; sur un niveau sans carte de sol, une carte vide est créée (aspect inchangé) ; le niveau est alors reconstruit une fois.

## Piste (v17)
Onglet « Piste » : Tracé (clic = ajouter à la suite, Maj+clic = insérer, glisser = déplacer, Suppr), Checkpoints, Départ, Arrivée. Le tracé est conservé comme points de contrôle et lissé (spline, un point tous les 8 m environ). Le niveau est reconstruit en quittant l'onglet pour que les anneaux et la progression suivent. Les trajectoires des rivaux restent celles d'origine.
La carte de piste (piste.png, 2 m par pixel) est générée depuis le tracé (largeur réglable, option « Piste auto ») ou peinte à la main ; elle ne modifie pas la physique.

## Décor et densité (v18)
Onglet « Décor » : choisir une famille (sapins, buissons, rochers), puis peindre. « Peindre » tire la densité vers la valeur visée, « Effacer » vers 0, « Lisser » adoucit les transitions. Le calque coloré montre la densité ; le décor généré se met à jour pendant le tracé. Même carte = même décor (tirage déterministe). Un niveau sans cartes de densité peut être converti avec « Activer les cartes de densité » ; les cartes sont ensuite enregistrées dans le zip sous le nom densite_<famille>.png.

## Orientation des objets (v19)
Un objet sélectionné peut tourner autour de Y (⟲ ⟳), X et Z (boutons « Axe X », « Axe Z », pas de 15°). Par défaut les rochers suivent la pente du sol (case « Ignorer la pente » pour les garder droits) ; arbres et buissons restent verticaux (case « Suivre la pente » pour les incliner). Ces réglages sont stockés dans le champ 10 de l'objet : [inclinaison X, inclinaison Z, option de pente].
Dans l'onglet Sol, « Voir la poudreuse » affiche la carte de poudreuse en surimpression (éditeur seulement).

## Densité maximale (v23)
Dans l'onglet Décor, 100 % = deux fois la densité standard (50 % = standard). Arbres et buissons : 0,7x à 1,3x. Format : pop.v = 2 dans level.json.

## Clôtures (v143)
Onglet « Clôtures » : « + Nouvelle clôture » puis clic sur le sol pour poser les points (Maj+clic : insérer un point sur le tracé, « Terminer » pour finir ; « + Ajouter des points » pour prolonger une clôture existante). Glisser un point pour le déplacer, Suppr pour le retirer (ou « Supprimer la clôture »). Le type (liste de toutes les pièces Fence_Mesh) et le motif (indices répétés le long de la clôture) se règlent dans le panneau, ainsi que hauteur, longueur des pièces et profondeur. Le rendu et les collisions sont reconstruits immédiatement ; annuler/refaire pris en charge ; exporté dans level.json (`fences`).

## Onglet « Sons » (v160) : sons d'ambiance d'un niveau
`level.json` : `"ambiance":[{"s":"ambiance1","v":0.5,"f":0}]`. `s` = son (ambiance1..4, fichiers `web/extras/snd/amb_<nom>.js`), `v` = volume 0..1, `f` = fréquence : 0 = boucle continue, sinon intervalle moyen en secondes entre deux lectures (tirage ±50 %). Le lobby en a quatre par défaut (ambiance2 en boucle, les autres par intermittence). Modifiable dans l'éditeur (onglet Sons), exporté avec le niveau. Les pas dans la neige (step_1..3) sont dans `extras/snd/steps.js`. Régénération : `tools/build_amb.py`.


## Type de niveau, nouveau niveau, taille de la grille (v179)
- Onglet Piste > *Type de niveau* : champ `kind` (`descent` / `pipe` / `ramp`) ; *Auto* le retire (le type vient alors de l'identifiant `_pipe` / `_ramp`, comme les niveaux d'origine).
- Panneau Fichier > *Nouveau niveau…* : nom, type, largeur, longueur, pente ; cree un niveau vierge (format 3) charge aussitot. *Taille de la grille…* : cases a ajouter (+) ou retirer (−) sur chaque bord ; le niveau redimensionne remplace le courant en memoire, a exporter ensuite.
- Pipes : poser un half-pipe avec l'onglet Formes sur un niveau de type *Half-pipe* pour obtenir la notation de pipe.
