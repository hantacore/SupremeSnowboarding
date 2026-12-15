# Supreme Snowboarding — analyse initiale (2026-12-08)

## Origine
Jeu Housemarque, binaires compilés fin 1999 (PE32 x86, MSVC 6). Moteur maison : HMG_3DE (3D), HMG_Grandma, HMG_Tenor (réseau), HMG_Sound, HMG_HTL (config/templates). `Supreme.exe` = lanceur, `Supreme_Game.dll` = logique de jeu (objets, caméra, HUD, ombres, joueur), `Supreme_Server.dll` = communication réseau. Les DLL HMG_* ne sont PAS fournies (pas de rendu/son/IO natif à étudier directement) ; il faudra les assets visuels (meshes, textures) pour un rendu fidèle.

## Fichiers texte (format de config Housemarque : `cle = valeur;`, blocs `Nom { ... };`, vecteurs `{x,y,z}`, quaternions `{w,{x,y,z}}`)
- `plrgencnf.txt` : ~70 paramètres de physique du rider (frictions, saut, chute, tremblements, atterrissage…).
- `morph_cnf.txt` : vitesses de morphing/transition entre animations (blend d'états d'anim).
- `Material_Configs/*.txt` : par matériau (Snow00/01, Ice00/01, Powder00, Rock00-02, Grass00, River00, Concrete, Asphalt, Void…) : friction_factor, fluid_friction_factor, direction_friction_factor, profondeur de neige, sons, texture.

## Niveau « Alpine / Easy »
- `alpine_easy.bin` : heightmap — int32 largeur=320, int32 hauteur=704, puis 320×704 float32 (hauteurs de -862 à +1105). Vérifié : rendu cohérent (piste visible). `height_map_pixel_size = 4` (donc ~1280 × 2816 unités monde).
- `height_delta.bin` : même format (deltas de hauteur, vide dans ce fichier).
- `Material_Map.bin` : int32 80, int32 176, puis données (~121,6 o/cellule : format décodé depuis, voir `proto_notes.md`). `.bin1/2/3` : versions réduites (40×88, 20×44, 10×22) avec un entier supplémentaire = mipmaps/niveaux.
- `Illegal_Map.tga`, `Map.tga` (minimap 256×256 RGBA), `Menu_Texture_*.tga`.
- `day|night|sunset|cloudy/Level_Data.txt` : éclairage (ambiante, soleil, ombre, brouillard 333→666), cubemap, flares, neige.
- `day/shadow.qua.bin` : ombres précalculées (int 1, 640, 1408, puis données).
- `Object_Data.txt` : placement des objets (loc, quat, scale). Compte : 472 Light_Flare, 217 Tree, 97+41+30 Rock, 79 Camera, 56 Fence, 12 Player_Start_Location, checkpoints, Start/Finish, Slope_* (panneaux)…
- `AI_PATHS/AI_Path_N.dat` : trajectoires IA (enregistrements de 16 o : int + 3 float, ~269 points). `Summary.lst` : id, temps, score.
- `replays/*.dat` : replays (entrées/état par frame, ~1,3–1,5 Mo, contiennent des noms de joueurs en clair) — très précieux pour valider un portage de la physique.

## Pistes (au moment de l'analyse)
1. Viewer web du terrain (three.js) à partir de la heightmap + objets en placeholder.
2. Réimplémenter la physique à partir de plrgencnf.txt + matériaux, valider contre les replays.
3. Reverse engineering ciblé de Supreme_Game.dll (formats mesh/anim, logique du rider).
