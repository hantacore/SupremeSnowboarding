# Proto web — notes techniques (mis à jour v6, 2026-12-08)

Proto jouable avec three.js r128 embarqué (`web/lib/`), clavier + manette. Fichiers : `index.html`, `rider.js`, `models/props.js` + `models/chars.js` (modèles .hx convertis, UV incluses) + `models/textures.js` (personnages + sol) + `models/ptex.js` (textures des objets) + `models/sky.js` et `models/sky_<ambiance>.js` (ciel, chargé à la demande), `levels/<id>.js`. Tout en data-URI pour fonctionner en double-clic hors ligne. Générés à partir de Data_cleared.zip et des zips de textures par `tools/build_levels.py`, `build_models.py`, `build_textures.py`, `build_ground.py`, `build_sky.py` et `hxlib.py`/`matmap.py`. Format .hx/.skn/.skl : voir `analyse_hx.md`.

## Découvertes sur les données
- **Axe vertical inversé : le haut du jeu est -y.** Le proto utilise Y = -y (départ en haut, arrivée en bas). Les modèles sont convertis en (x, z, y) avec triangles retournés.
- Heightmap `.bin` : int32 w, int32 h, w×h float32, indexée (col = x/cell, ligne = z/cell) ; cell = 4 (2 pour Practice). Les Alpine Medium/Hard réutilisent la heightmap alpine_easy.bin avec d'autres objets/pistes.
- `AI_Path_N.dat` : enregistrements de 16 octets `int32 flag, float x, float z, float 0`, échantillonnés ~toutes les 0,5 s (premier pas ≈ 3,5 m/s = player_init_speed). Summary.lst = id, temps (s), nb de points. Sur Alpine Easy les IA font ~133–143 s ; la plus rapide sert de ligne de référence, jusqu'à 8 autres servent de rivaux fantômes.
- Fences : les « safety_spline = 1 » sont des barrières invisibles du jeu (touche B pour les voir).
- `Level_Data.txt` : sun_direction pointe vers le soleil (y inversé), couleurs ambiante/soleil par ambiance.
- Object_Data : `rotY = 2·atan2(qy, qw)` appliqué tel quel avec le modèle converti. **Placement au sol : toujours la hauteur du terrain** (l'altitude de Object_Data peut différer de ~60 m), sauf avion/dirigeable/hélicoptère ; on retranche le décalage positif de la base du modèle.

## Sol : Material_Map.bin (décodé v5)
Fichier de Levels/<monde>/Tracks/<niveau>/ ; `Land_Materials.txt` liste 6 matériaux (0..5 : snow00, rock00, ice00, snow01, powder00, void) et `Resource_Config.txt` donne `material_map_scale {4,4,0}` (1 cellule = 4×4 cases de la heightmap, soit 16 m).
- En-tête : int32 w, int32 h (cellules : 80×176 pour Alpine Easy), puis w×h enregistrements : `int32 k` puis
  - k=0 : cellule non peinte ; k=1 : 4 octets `[poids, idA, idB, 0]` ; k=2 : 2 octets `[idA, idB]` + 256 poids (tuile 16×16) ; k=3 : 256 poids + 256 octets d'ids (quartet fort = idA, faible = idB).
  - Chaque cellule = 16×16 pixels (1 pixel = 1 m). Mélange : `poids/255` pour idA, le reste pour idB.
- `Material_Map.bin1/2/3` = niveaux de mip, non utilisés.
- Seules ~46 % des cellules sont peintes (le corridor de piste) ; ailleurs le proto garde un mélange roche/neige selon la pente. Seul Alpine Easy a sa carte dans les fichiers fournis.
- Échelles de texture : snow 0,1 (10 m), rock 0,05 (20 m), ice 0,05, snow01 0,1, powder 0,3 ; frottements : snow 1, rock 2, ice 0,3.
- `shadow.qua.bin` (par ambiance) : int32 1, int32 640, int32 1408 puis 640×1408 octets (0 ou 255 = ombre portée précuite, 2 px par case de heightmap). Appliquée en assombrissement ×0,62 de la lumière.

## Textures fournies (zips)
- Personnages : TGA 256/24bit par perso ; UV int16/4096.
- Sol : snow00/01, rock00/02, ice00/01/02, powder00, grass00… dans GROUND_TEXTURES/hires/24bit (jpg).
- **Objets d'Alpine** (`Levels/Alpine/OBJECTS/<dir>/<hires|medres>/<24bit|256>/<fichier>.tga|jpg`) : `matlist.txt` donne, dans l'ordre des matériaux, le chemin de texture ; l'indice de matériau d'une face (`fa`) indexe cette liste. Les textures sont des atlas dépliés par UV. Certaines ont un canal alpha (alphaTest 0,5, exportées en PNG). 20 classes texturées (arbres, rochers, arches, rampes, station, avion, dirigeable…).
- **Ciel** (`Levels/<monde>/bgr/<Day|Sunset|Night|Cloudy>/` : top, bott, righ, left, front1..4, back). `cube.HX` a un agencement non conventionnel (non résolu) ; le proto reconstruit un cube simple : `back` devant (+Z), `left` à droite, `righ` à gauche, `front1` derrière, `top` au zénith, `bott` au nadir.

## Physique du proto (approximation)
Repris de plrgencnf.txt : normal_friction_coeff 0.075, player_init_speed 3.5, start_push_speed_limit 9.7, jump_max_load_time 0.85, fall_wait_time 2.5, jump_move_up 0.3. Le reste est reconstruit. La physique a été fortement retravaillée depuis (voir `HISTORIQUE.md`).

## Historique des versions anciennes
- v2 : manette, 7 niveaux, rivaux fantômes, classement, checkpoints, record local, vrilles, 3 caméras, ciel/soleil/étoiles, son WebAudio.
- v3 : 62 classes d'objets avec leurs maillages d'origine, InstancedMesh, 6 personnages + 13 planches (peau CPU, rig simplifié).
- v4 : personnages texturés, sol texturé neige/roche, sapins posés sur le terrain.
- v5 : carte de matériaux + ombres précuites d'Alpine Facile.
- v6 : textures d'origine des objets d'Alpine, ciel d'origine d'Alpine (4 ambiances).
- v7 à v14 : voir `proto_notes_v7.md` et `HISTORIQUE.md`.
