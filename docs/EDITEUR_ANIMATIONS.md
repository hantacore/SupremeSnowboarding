# Éditeur d'animations (v144)

Page indépendante `anim_editor.html` (bouton ANIM du jeu), sans serveur ni Python : elle charge les mêmes fichiers que le jeu (squelette de 34 os, maillages, animations d'origine).

- **Personnage** : tous les modèles du jeu (liste déroulante) ; le squelette `Bone_Player_1` ou `_2` est choisi automatiquement.
- **Animations** : la liste contient toutes les animations d'origine (lecture seule, lecture en boucle, vitesse ×0,25 à ×2) et vos animations personnalisées.
- **Éditer une copie** : échantillonne l'animation d'origine en clés (une toutes les N images, 1 = toutes). **Nouvelle animation** part de la pose de repos.
- **Édition** : clic sur un point du squelette (ou liste d'os) ; rotation locale X/Y/Z de l'os ; position des os racine (os ayant une piste de position). Toute modification crée une clé à l'image courante. Interpolation : quaternions (slerp) linéaire ou lissée ; durée en images (25 i/s) ; boucle.
- **Timeline** : clic/glisser = image ; K = clé, Suppr = effacer la clé, « Dupliquer la clé précédente ici », Espace = lecture, ← → = image.
- **Sauvegarde** : automatique dans le navigateur ; export/import « Projet (.json) ».
- **Export pour le jeu** : `anims_custom.js` (à placer dans `models/`) : clips au format exact des clips d'origine (`f`, `q` Int16/32767, `p` Int16/32 cm pour les os `vb`), générés pour les deux jeux d'os. Au chargement, `rider.js` fusionne ces clips dans la table des clips (un clip du même nom remplace l'original). Les utiliser dans le jeu demande ensuite de les référencer (nom de clip) dans la logique d'animation.

## Classement des clips « non mappés » (v160, corrigé)
Les références des configs d'origine se font par **nom de fichier .skl** (`data/characters/bone_player_N/<clip>.skl`), pas par handle. Re-vérifié dans tous les .txt : les poses `menu_b1_pose1/2` (Ulrika, Akiko) et `menu_b2_pose1..4` (Vincent, Keith, Karl, Mike) sont référencées par `menu_character_cnf.txt` de chaque personnage ; elles servent désormais d'idle dans le lobby (`extras/models/anims_menu.js`). Les autres clips de la liste ne sont référencés nulle part (anciens virages, virages grande vitesse, chutes remplacées par le ragdoll, variantes diverses).
