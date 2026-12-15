# Supreme Snowboarding — portage web

Portage en three.js du jeu de snowboard 3D Supreme Snowboarding (Housemarque, 1999, abandonné), réalisé à partir des données du jeu d'origine. Le but à terme est un moteur de snowboard semi « open world » réutilisable.

Dépôt privé : il contient des données dérivées des fichiers du jeu. L'exécutable et les DLL d'origine n'y sont pas.

## Jouer

```
cd web
python3 -m http.server 8767
```

Puis ouvrir `http://localhost:8767/`. Le jeu s'ouvre aussi en double-clic sur `web/index.html` : en `file://` le navigateur interdit `fetch`, donc le jeu lit alors `levels/<id>/level.js` (le même niveau, PNG en base64), généré par `tools/pack_levels_js.py`.

Options d'adresse : `?touch=1` (interface tactile, activée d'office sur mobile), `?sub=1|2|4` (finesse du maillage du terrain, 2 par défaut), `?micro=0|2` (micro-relief du terrain), `?decor=0|2` (densité du décor).

### Commandes
- Clavier : flèches ou Q/D pour tourner, haut/Z pour pousser (à l'arrêt : impulsion de départ à 30 km/h), bas/S pour se tasser, Maj pour freiner (bas + direction = dérapage freinant progressif), Espace pour sauter (maintenir puis relâcher).
- En l'air : gauche/droite = vrille, haut/bas = salto, grabs et figures selon la table d'origine (8 directions, 16 avec Alt).
- R recommencer, T démo auto, C caméra, N niveau suivant, V personnage, K planche, 1-4 ambiance (jour, nuageux, coucher de soleil, nuit), L neige qui tombe, M son, P ligne IA, B barrières invisibles, H aide, J réglage de la manette.
- Manette standard Xbox/PlayStation (cartographie réglable pour les autres, Firefox compris). Mobile : joystick virtuel et boutons SAUT / GRAB / FREIN / SWITCH.

## Ce qui est fait

- **Niveaux** : Alpine, Village et Forest (facile, moyen, difficile, half-pipe, rampe), Practice, Special, plus le niveau « Test 1 » généré à partir de heightmaps de l'auteur (`tools/build_test1.py`). Terrain, objets (62 classes aux maillages d'origine), carte de matériaux, ombres précuites, lumières de nuit, checkpoints, rivaux fantômes qui rejouent les trajectoires de l'IA d'origine.
- **Personnages et planches** : 6 personnages et 13 planches, texturés, animés avec les animations d'origine (virages, sauts, tricks, réceptions) ; chutes en ragdoll.
- **Rendu** : ciels d'origine dans quatre ambiances (HD pour Alpine Day et Forest Day en 8K, Village Day en 2K), brouillard, neige qui tombe, particules de neige émises par les bords de la planche (teintées selon l'ambiance), terrain en interpolation bicubique avec micro-relief et maillage subdivisé.
- **Physique** : reconstruite à partir des paramètres de `plrgencnf.txt` (les lois de commande du jeu d'origine ne sont pas accessibles sans désassemblage). Virages avec tassement, frein progressif, départ à l'arrêt, décollages tenant compte de la trajectoire, sauts en corps rigide (vrille + salto composés, préparation de réception), switch avec rotation de la planche.
- **Collisions** : calculées au chargement à partir de la géométrie réelle des objets (coupe entre 0,35 et 2 m au-dessus du terrain), ce qui a supprimé les collisions fantômes.
- **Entrées** : clavier, manette, écran tactile.

Le détail de ce qui a été fait, version par version, est dans `docs/HISTORIQUE.md`.

## Organisation du dépôt

- `web/` : le jeu. `index.html` (moteur, physique, rendu), `rider.js` (personnage et planche), `lib/three.min.js`, `lib/sbio.js` (lecture/écriture des niveaux), `models/` (props, personnages, textures, animations, ciels) et `levels/<id>/` (un dossier par niveau : `level.json` + PNG, plus `level.js` pour le double-clic). Environ 53 Mo, le gros étant les ciels HD.
- `tools/` : scripts qui produisent `web/models/` et `web/levels/` à partir des fichiers d'origine (Python, plus `export_fbx.mjs`). `hxlib.py` lit les maillages `.hx`, `sklib.py` les squelettes et animations, `matmap.py` les cartes de matériaux.
- `tests/` : scripts Playwright de mise au point (physique, particules, collisions, sauts, ciel, captures). Ils attendent le jeu sur `http://localhost:8767`.
- `docs/` : notes techniques.

## Régénérer les données

Les archives du jeu d'origine ne sont pas dans le dépôt (elles restent dans le projet Claude « Supreme Snowboarding »). Avec elles, les scripts de `tools/` refont `web/models/` et `web/levels/` : `build_models.py`, `build_textures.py`, `build_levels.py` puis `levels_to_folders.py`, `build_ground.py`, `build_sky_pack.py` (ciels haute définition à partir des faces fournies), `build_lights.py`, `build_anims.py`, etc. Exemple pour le niveau de l'auteur : `AMP=1.0 DET=45 python3 tools/build_test1.py <image> web/levels/alpine_test1.js 1700`.

## Notes techniques

- `docs/analyse_initiale.md`, `analyse_data.md`, `analyse_dlls_moteur.md` : contenu des données et architecture du moteur d'origine.
- `docs/analyse_hx.md` : formats `.hx`, `.skn`, `.skl`.
- `docs/proto_notes.md`, `proto_notes_v7.md` : formats de niveau, carte de matériaux, textures, contrôles.
- `docs/analyse_lumieres_checkpoints.md` : lumières de nuit, checkpoints, bannières.
- `docs/anim_mapping.md` : état du mapping des 109 animations.
- `docs/HISTORIQUE.md` : journal des changements récents (physique, particules, collisions, terrain, ciels…).

Repères utiles : l'axe vertical du jeu d'origine est inversé (proto Y = −y du jeu) ; les maillages sont en cm avec Z vertical et se convertissent en `(x, z, y) × 0,01` ; une heightmap est `int32 w, int32 h, w×h float32` avec 4 m par cellule.

## Suite envisagée

1. ~~Niveaux en JSON + PNG~~ (fait) ; découpage en tuiles à venir.
2. Carte de densité par famille d'objets (sapins, rochers) pour peupler un terrain.
3. Mode éditeur en vue FPS, ordinateur seulement : déplacer, tourner, supprimer des objets, sculpter la heightmap, peindre les matériaux ; export/import en zip et sauvegarde automatique régulière dans le navigateur.
4. Heightmaps beaucoup plus grandes (tuiles, niveaux de détail, recentrage du monde) pour l'open world.
5. Sons d'origine, désassemblage de la loi de commande, menu.
