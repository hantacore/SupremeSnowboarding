# SupremeSnowboarding

Portage web (three.js) du jeu de snowboard 3D Supreme Snowboarding (Housemarque, 1999), puis base d'un moteur de snowboard semi « open world ».

## Contenu du dépôt

- `web/` : le jeu (`index.html`, `rider.js`, `lib/three.min.js`) et le niveau « Test 1 » (`levels/alpine_test1.js`, généré à partir des heightmaps de l'auteur). Une page unique, sans serveur : elle charge ses données depuis `levels/` et `models/`.
- `tools/` : scripts Python/Node qui produisent les données du jeu (modèles, textures, niveaux, ciels, lumières, animations) à partir des fichiers d'origine.
- `tests/` : scripts Playwright de mise au point (physique, particules, collisions, sauts, ciel). Ils attendent la page servie sur `http://localhost:8767`.
- `docs/` : notes techniques (`HISTORIQUE.md` = journal des changements, `anim_mapping.md` = correspondance des animations).

## Fichiers volontairement absents

Les fichiers du jeu d'origine (`Supreme.exe`, DLL, archives de données) et les données qui en sont dérivées (`web/models/`, les autres niveaux de `web/levels/`, textures, ciels) ne sont pas versionnés : ils sont protégés et lourds (plus de 50 Mo). Ils se régénèrent avec les scripts de `tools/` à partir des archives d'origine conservées dans le projet Claude « Supreme Snowboarding ».

## Lancer

```
cd web
python3 -m http.server 8767
```

puis ouvrir `http://localhost:8767/` (les dossiers `web/models/` et `web/levels/` doivent d'abord avoir été régénérés). Options d'adresse : `?touch=1` (interface tactile), `?sub=1|2|4` (finesse du maillage du terrain), `?micro=0` (sans micro-relief), `?decor=0|2` (densité du décor).

Commandes principales : flèches ou QD tourner, haut pousser, bas se tasser, Maj freiner, Espace sauter (maintenir puis relâcher), R recommencer, C caméra, 1-4 ambiance, L neige qui tombe, J réglage de la manette.

## Suites prévues

Extraction des niveaux et des objets en JSON, découpage du terrain en tuiles avec niveaux de détail, carte de densité pour peupler les pistes, mode éditeur en vue FPS. Voir `docs/HISTORIQUE.md`.
