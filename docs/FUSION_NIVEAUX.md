# Fusion des niveaux Facile / Moyen / Difficile

## Alpine (analyse reelle des 3 niveaux)
- Meme relief (relief.png strictement identique, md5 egal), meme depart, meme arrivee, memes metadonnees. `alpine_medium` et `alpine_hard` n'ont meme pas de textures de sol propres : ils reutilisent celles d'`alpine_easy` (sol_materiaux, friction, ombres, poudreuse).
- Ce qui change = 3 trajets differents dans le meme massif :
  - chemins : ecart median 112 m (facile/moyen), 447 m (facile/difficile), 264 m (moyen/difficile) ; seulement 11 a 28 % des points a moins de 30 m d'un autre trace.
  - barrieres : 50 / 34 / 42 polylignes, presque toutes propres a leur trace (4 communes facile/moyen, 24 facile/difficile) ; elles bordent le couloir de chaque piste.
  - points de passage (8 chacun), 8 rivaux enregistres, temps IA, 76 a 87 cameras : propres a chaque piste.
  - decor : 577 objets distincts au total ; 429 communs aux 3, 36 a 2 pistes, 112 propres a une seule (arbres/rochers qui guident le couloir, panneaux Slope_Easy / Slope_Medium / Slope_Hard, fleches). 
  - lampes : 473 / 482 / 505 (quasi les memes). Lumiere : identique, sauf la direction du coucher de soleil (0,2 contre 0,1 en z).

## Autres niveaux
- Foret : `forest_medium` et `forest_hard` ont un relief identique ; `forest_easy` a la meme forme (correlation 1,0) avec un decalage de 86 m et de petites retouches (ecart-type 35 m, max 63 m).
- Village : trois cartes de tailles differentes (224x768, 352x704, 160x544) : ce sont trois lieux, pas trois variantes. A garder separes (ou trois quartiers du village).

## Proposition de fusion
Un seul "lieu" (relief + textures + materiaux + friction + ombres + lampes + decor commun) avec une liste de "pistes" : trace, barrieres, points de passage, rivaux, temps IA, cameras, et les objets propres a la piste (etiquette). Dans un monde ouvert, les 3 pistes coexistent comme dans une vraie station (balisage vert/bleu/rouge) ; en course, seules les barrieres et le decor de la piste choisie sont actives. Gain : un relief et un jeu de textures au lieu de 3 (alpine : 3,3 Mo -> 2,1 Mo + 3 petits fichiers de piste), et surtout une seule source de verite pour l'editeur.
