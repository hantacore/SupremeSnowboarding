# Format .hx (maillages SurRender), .skn et .skl — décodage (2026-12-08)

Décodé à partir de Data_cleared.zip : 348 fichiers `.hx`/`.HX` (extension en majuscules pour la plupart des objets de niveau), 336 lisibles (les 12 illisibles sont des polices et des éléments de menu). Code : `tools/hxlib.py` (lecteur) et `tools/build_models.py` (conversion web).

## .hx
- En-tête `SurRender database file\x1a`, puis un dump d'objets avec pointeurs. À l'intérieur, **une table de blobs** : paires `(offset, taille)` uint32 contiguës (chaque offset = fin du précédent, le premier offset = fin de la table). Elle se retrouve en cherchant la position p où `u32[p] == p + 8·n` et où la chaîne de paires est contiguë.
- Chaque maillage = suite de blobs : chaîne `mesh`, **indices int32 (12 o/face = 3 par face)**, **sommets float32 xyz (12 o/sommet)**, matrice 4×4 float32 en ligne (translation dans la dernière colonne, 64 o), 2 blobs int32 par face (`fa` = index du matériau de la face, 0..n−1 dans matlist.txt ; `fb` = inconnu), **UV float32 ×2 par coin de face (24 o/face)**, 1 blob int32 par face (toujours 1), puis des chaînes `object`, nom du nœud (`xxx_lod0`, `xxx_space_object`…), `mtl`, nom de matériau, `tex`, chemin de texture 3ds max.
- Pas de normales : calcul à plat. Plusieurs LOD par fichier (`nom_lod0…lod4`) ; `tricnf.txt` donne `hx_file`, `hx_mesh_name_lod0..N` et `scale = 0.01`.
- **Unités : cm, axe vertical = Z (3ds max, droitier).** Sommet monde = matrice × sommet. Mike : 185 cm, regarde vers −Y, planche le long de X, pied gauche vers +X.
- Conversion proto : `(x, y, z) → (x, z, y) × 0.01` (réflexion, cohérente avec le monde du proto où Y = −y_jeu) + inversion de l'ordre des sommets des triangles. Le sens de rotation `rotY = 2·atan2(qy, qw)` de Object_Data s'applique tel quel (vérifié : les arches sont en travers de la piste).

## .skn (peau)
`SKIN`, uint32 nombre d'os (0x22), noms d'os (`Bip01 Spine1`, `Dummy21`…), puis `SIGN\0<nom du mesh>\0`, uint32 N d'influences, puis N enregistrements de 24 o : `int os, float x, y, z, float poids, int sommet`. (x,y,z) = position du sommet dans le repère local de l'os, poids de mélange (~2 influences par sommet).
- Pour les sommets à un seul os (poids ≈ 1), l'ajustement rigide (Procrustes) offset local → sommet monde donne la pose de repos de l'os (échelle 1,000, résidu 0,000 sur les .hx d'origine). 12 os se calent ainsi : Spine1, Head, bras/avant-bras L/R, cuisse/mollet/pied L/R. Les autres (bassin, colonne, clavicules, mains, doigts) n'ont pas assez de sommets rigides : le proto les rattache à l'os voisin (rig simplifié).
- Selon les personnages, il faut prendre `<nom>.hx + <nom>.skn` (Mike, Keith, Vincent) ou `<nom>_lod.hx + <nom>_lod.skn` (Akiko, Karl, Ulrika) pour que l'ajustement soit exact.

## .skl (animations de squelette, 182 fichiers dans Characters/Bone_Player)
`BONE`, uint32 nombre d'os (0x26 = 38), float 0,0402 (pas de temps), puis un bloc par os : `SIGN\0<nom>\0<parent>\0`, uint32 nb d'images, 1 float en-tête, puis par image 7 floats : `temps, rotX, rotY, rotZ (Euler, radians), posX, posY, posZ`. **Convention validée : R = Rx·Ry·Rz** (erreur 0,014° contre les poses de repos issues du .skn), position = offset de l'os dans le repère du parent (longueur d'os le long de X). Les animations sont exploitées depuis (voir `anim_mapping.md`).

## Résultat dans le proto v3
62 classes d'objets utilisées par les niveaux (8 037 faces au total, 154 Ko), 6 personnages (peau + 12 os, ~137 Ko avec 13 planches), collisions calculées sur l'emprise du modèle à hauteur de rider, arbres « croix » (plans texturés) remplacés par les sapins 3D.
