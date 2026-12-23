# Format normalisé (format 3) — niveaux convertis

Objectif : un algorithme unique et simple pour afficher n'importe quel niveau, sans réglage par niveau ni conversion d'échelle ou de hauteur.
Les niveaux d'origine (dossier `web/levels/`) restent tels quels et servent à comparer notre lecture au jeu d'origine ; les niveaux convertis
(`web/extras/levels_n/n_<id>/`, seconde montagne du menu) sont produits par `tools/convert_norm.py`.

## Règles
- **Une grille pour tout** : relief, matériaux, masque de matériaux, friction, ombres, poudreuse, urbain ont exactement la même largeur et hauteur. 1 texel = 1 m (0,5 m pour les deux half-pipes Forest/Village dont les cases natives font 0,5 m). `meta.cell` donne la taille du texel.
- **Relief = texture** : `relief.png`, gris 16 bits ; hauteur (m, vers le haut) = `v / 16 − 2048`. Constante fixe, plus de `hmin/hmax` par niveau (`meta.hmin = -2048`, `meta.hmax = 2047.9375` pour que le décodage générique donne exactement ce pas).
- **Lecture d'origine cuite dans la texture** : le jeu d'origine lit ses cartes (.bin ou TGA + delta) par une B-spline cubique avec un décalage d'une case (Supreme_Game.dll FUN_100c8e30). Le convertisseur évalue cette B-spline à chaque texel : le moteur n'a plus qu'à lire la texture (interpolation simple).
- **Objets** : `[classe, x, y, z, échelle, yaw, offset_y, quat|0, melt, extra]`. Le `y` du fichier d'origine n'est pas conservé (0) : le jeu pose l'origine du modèle à `relief(x,z) + offset_y` (FUN_100d38c0), avec la rotation du fichier. Seules les classes aériennes (Airplane, Zeppelin, Helicopter) gardent leur `y`.
- **Pas d'artifices** : pas de murs de bord (`meta.edge_walls=false`), pas de décor généré (`noGen`), pas de drapeau d'échantillonneur.
- **Éditeur** : mêmes champs, l'export garde `format: 3`.

## Contenu d'un dossier
`level.json` (+ `level.js` pour l'ouverture par double-clic), `relief.png`, `sol_materiaux.png`, `sol_zone_materiaux.png`, `sol_friction.png`, `sol_poudreuse.png`, `ombres_*.png`, éventuellement `sol_urbain.png`.
Les ids sont préfixés `n_` ; le moteur lit alors `levels_n/` (liste dans `lib/levels_n.js`, générée).

## Conversion
`python3 -I tools/convert_norm.py alpine_easy …` lit `web/levels/<id>/` (relief déjà « brut + delta » vérifié, ou formule Forest) et écrit `web/extras/levels_n/n_<id>/`. Outil de conversion seulement : le joueur n'a jamais besoin de Python.

## Contrôle
Hauteurs du moteur sur les niveaux d'origine et convertis (3000 points intérieurs) : écart moyen < 0,03 m ; p99 < 3 m sauf Village Easy (5,5 m, relief raide : l'ancien moteur approximait la B-spline par un lissage puis Catmull-Rom). Half-pipes : 0,03 m.

## Écarts connus avec le jeu d'origine
Fences `safety_spline` ajoutées par le proto (50 sur Alpine Easy) et clôtures visibles non importées ; un seul départ au lieu de 12 ; couches non converties (`snow`, `pop`, `piste` éditeur) ; Special non converti (textures TGA absentes).
