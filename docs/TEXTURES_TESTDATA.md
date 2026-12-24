# Textures « testdata » : où elles sont utilisées dans les données d'origine

Le dossier `testdata/` du jeu (source uniquement, il n'existe plus dans le depot) n'était pas dans les archives : 23 textures ont été fournies à part (v149), converties en PNG et rangées (v150) selon leur rôle. Les références ci‑dessous viennent d'un `grep` sur `Data_cleared` (93 fichiers texte citent `testdata/`) et des chaînes de `Supreme_Game.dll`.

| Fichier (rangé dans) | Référencé par | Rôle dans le jeu | Réutilisable dans le port |
|---|---|---|---|
| `effects/flake.png` | `*_Config.txt` (flocons), `Level_Data.txt` (dazzle, 34 niveaux/ambiances) | sprite de flocon de neige, et sprite du « dazzle » (éblouissement) | oui : flocons de la neige qui tombe et halo secondaire du soleil |
| `effects/halo.png` | `Level_Data.txt` (soleil, `dazzle_texture_name`) | halo du soleil | oui : disque solaire / éblouissement (ambiances coucher de soleil et nuit) |
| `effects/streak_flare.png` | `Level_Data.txt` (`dazzle_centre_texture_name`) | traînée lumineuse au centre du soleil | oui : avec halo.png pour reproduire le flare |
| `effects/snow_stream_matto.png` | `SNOW_EFFECT/Particles/snow_stream_config.txt` (grille 7×7, format 4444) et `stream_shadow_mesh_config.txt` | planche de sprites du jet de neige sous la planche | oui : jet de neige animé (aujourd'hui particules génériques) |
| `effects/particle.png` | `.dll` (chaîne `particle.tga`) ; pas de référence texte | sprite de particule générique | probable : poussière / étincelles |
| `effects/shadows/volumetric_alpha.png` | `shadow_texture_name` (68 occurrences, `Level_Data.txt`) | masque des ombres volumétriques | non utile tel quel (ombres déjà précalculées par niveau) |
| `effects/shadows/colorshadow.png` | `.dll` (`testdata/shadows/colorshadow.tga`) | ombre colorée | à tester |
| `effects/shadows/boasha.png` (128×32), `ridsha.png` (16×64), `genshadow.png` | aucune référence texte ni chaîne trouvée | ombres portées (planche, surfeur, générique) | oui : ombres « blob » sous le surfeur et la planche |
| `objects/snowcat__envi.png` | `additive_texture` de `Level_Data.txt` (niveau SPECIAL), `Snowcat_2` | carte d'environnement sphérique des vitres du ratrac | déjà utilisée (v147, vitres) |
| `objects/banner__envi2.png` | `envmap_texture` des `morph.txt` des bannières (départ, arrivée, checkpoint, banner_flag, banner_wide) et `plrmshcnf.txt` de Ghost_1 | reflet sur les bannières | oui : léger reflet des bannières |
| `boards/envi_soft.png` | `envmap_texture` de 11 `board_mat.txt` (boards 1, 4, 5, 7, 11, 13…) | reflet doux sur les planches | oui : envmap additive sur les planches |
| `ground/ground_ice00.png`, `ground_powder00.png`, `ground_river00.png`, `ground_rock00.png`, `ground_snow00..03.png` | `Land_Materials.txt` des niveaux, `MATERIAL_CONFIGS/*_Material.txt`, `Level_Data.txt` | matériaux de sol (glace, poudreuse, rivière, roche, neige) | oui : versions d'origine des textures de sol (certaines existent déjà en JPG : `ground_ice`, `ground_powder`, `ground_rock`, `ground_snow`, `ground_snow01`) |
| `ground/ground_rock00bump.png` | aucune | relief de la roche | à tester (bump) |
| `objects/wood.png` | `matlist.txt` du village (maisons, clôtures, panneaux) | bois | oui : textures de bois des décors |

Rien de cela n'est chargé par le jeu pour l'instant, sauf ENVI (vitres du ratrac, intégré dans `models/override.js` pour le mode `file://`). Les fichiers sont dans `web/textures/`, donc visibles du bouton TEX (textures locales).
