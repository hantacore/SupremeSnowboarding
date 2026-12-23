# Cartes de densité : peupler un terrain avec des images

Un niveau peut déclarer des couches de peuplement dans `level.json`, sous la clé `pop`. Chaque couche est une famille d'objets (sapins, buissons, rochers…) pilotée par une image en niveaux de gris : plus un pixel est clair, plus il y a d'objets à cet endroit. Aucun script ni installation : on peint le PNG dans n'importe quel logiciel d'image (Paint, GIMP, Photoshop…), on remplace le fichier, et le jeu régénère le décor au chargement.

## Principe
- L'image est plaquée sur toute la carte : un pixel = une case de la heightmap (4 m en général). Elle doit garder les dimensions d'origine (par exemple 256×608 pour Test 2). Noir = aucun objet, blanc = densité maximale. Le haut de l'image est le départ de la piste.
- Le jeu tire des candidats sur une grille jitterée (pas `cell`) et en retient chacun avec la probabilité `p × valeur du pixel`. Il refuse ensuite les candidats trop proches d'un objet existant (`minDist`), trop pentus (`minNy`, composante verticale de la normale : 1 = plat, 0,5 ≈ 60°), trop près de la piste (`clear`, par défaut la largeur du couloir libre du monde), ou au bord de la carte.
- Les couches sont traitées dans l'ordre : une couche évite les objets des précédentes (et ceux déjà listés dans `objects`).
- Résultat déterministe : même `seed`, mêmes cartes → même décor. Changer `seed` donne une autre forêt.
- `?decor=0` coupe tout le peuplement, `?decor=2` double les densités.

## Format
```
"pop": {"seed": 123, "layers": [
  {"name": "Sapins", "map": "densite_sapins.png", "cell": 9, "p": 0.3, "minDist": 3.5, "minNy": 0.55, "clear": null,
   "models": [["Tree", 1, 0.9, 1.5], ["Tree_Old", 0.12, 0.9, 1.4]]}
]}
```
`models` : liste `[nom du modèle, poids relatif, échelle min, échelle max]`. Sans `map`, la densité est uniforme.

## Niveau d'exemple
`Test 2 (cartes de densité)` : terrain de Test 1 sans décor précuit, avec trois cartes de départ (`densite_sapins.png`, `pop_buissons.png`, `pop_rochers.png`) qui traduisent les règles automatiques du jeu (pente, altitude, distance à la piste). Pour tester : ouvrir une des images, effacer une zone en noir, rouvrir le jeu.

## Code
- `web/extras/lib/sbpop.js` : `SB.pop.generate(niveau, env)` (génération), `SB.pop.autoMaps(niveau, env)` (cartes de départ).
- `web/extras/lib/sbio.js` : lecture et écriture des cartes avec le niveau (zip d'export compris).
- `web/index.html` : `scatterDecor` utilise `L.pop` quand il existe ; sinon, règles automatiques d'origine.
- L'éditeur à venir proposera un pinceau de densité qui modifie ces images directement.
