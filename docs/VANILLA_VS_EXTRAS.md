# Vanilla (jeu d'origine) vs Extras (ajouts)

Principe : tout ce qui vient **strictement** du jeu Housemarque d'origine (données extraites, physique portée de la DLL)
reste a la racine de `web/`. Tout ce qui est un ajout est sous `web/extras/`, ou balise dans le code mixte.

## Vanilla (racine de web/)
- `levels/<id>/` : niveaux d'origine, non modifies par les extras (les ids `alpine_test1/2` sont des essais internes).
- `models/*.js` : modeles, textures, skins, animations, ciel extraits du jeu (`anims.js`, `chars.js`, `props.js`...).
- `textures/`, `skyboxes/` : textures extraites.
- `physique.js` : port de la physique de `Supreme_Game.dll`.
- `lib/cameras.js` : cameras de suivi d'origine (`ingamecamera*.txt`, `observer_config`).
- `lib/three.min.js` (bibliotheque tierce), `lib/version.js` (genere).
- `index.html`, `rider.js` : moteur de jeu. Code **mixte** : voir les regions ci-dessous.

## Extras (web/extras/)
- `levels_n/` : 2e montagne, copies `n_<id>` des niveaux d'origine, modifiables (checkpoints, clotures ajoutees, correctifs).
- `lib/levels_n.js`, `lib/class_defaults.js` : liste et valeurs par defaut des niveaux `n_*`.
- `lib/sblobby.js` + niveau `levels_n/n_lobby/` (tools/build_lobby.py) : lobby et carte des pistes (remplacent les ecrans montagne / massif, supprimes en v149).
- `lib/sbtexlocal.js` : textures locales sans serveur (bouton TEX).
- `lib/sbedit.js`, `sbio.js`, `sbshapes.js`, `sbpop.js` : editeur de niveaux (import/export zip, brouillon localStorage).
- `lib/sbhome.js` : ecran d'accueil (personnage, board, stance).
- `anim_editor.html`, `models/anims_custom.js`, `models/anims_unmapped.js` : editeur d'animations, ses clips exportes et les clips d'origine non mappes (consultation).
- `models/fxtex.js` : textures d'effets (soleil, flocons, ombres, reflets).
- `models/skimap.js` : classe de decor `Ski_Map` (panneau des pistes du lobby).

## Dans le code mixte (index.html / rider.js)
Les ajouts sont des fonctions identifiables : checkpoints (niveaux non vanilla uniquement, ensemble `VANILLA`), fantomes/replays
(`GH`), rivaux, traces de neige (`mkTrail`/`npcTrail`), jet de decollage (`takeoffSpray`), tessellation de rendu (`TESSOK`/`rgeo`,
`SB.tessGeo`/`SB.smoothGeo`), marche/dechaussage (puppet de `rider.js`), cloture reconstruites (`buildFences`).

## Regle
Un niveau vanilla ne doit pas voir son comportement modifie par un extra : les checkpoints et ajouts sont inactifs
dessus. Les niveaux a modifier sont clones dans `extras/levels_n/`.

- v152 : extras/models/billboard.js, gondola.js, heli.js, extras/lib/sbvit.js ; tools/build_new_props.py, tools/props_export/export.html (extras, aucun niveau vanilla modifie hors ajout du Billboard dans n_lobby).

- v153 : extras/lib/sbi18n.js, extras/lib/i18n_en.js (traduction ; aucun comportement de jeu modifie).

- v155 : extras/models/billboard_curved.js, billboard_wide.js ; tools/build_billboards2.py (extras ; seul n_lobby gagne 2 objets).

- v156 : tools/rebuild_unmodded.py ; les 9 niveaux de piste vanilla sont regeneres depuis LevelsUnmodded (objets, clotures, cameras, lumieres, rivaux). Correction de physique de la prise de carre (physique.js : carreInstant, angleCarre, carveAngle).

## Rendu (v190)
- Bump des personnages (`textures/bump/`, `models/bump.js`) et lissage des arbres (`SB.treeAngle`, `SB.treeSub`) : rendu seulement, aucune incidence sur la physique, les collisions ou le comportement des niveaux. `?cbump=0` et `?tsmooth=55&tsub=0` redonnent l'ancien aspect.
- Queue de cheval d'Akiko (v191) : `web/extras/lib/sbhair.js`, objet separe accroche a la tete, aucune modification du maillage ni des animations ; `?queue=0` redonne le rendu d'origine.
- Habillage « Akiko (queue haute) » (v192) : `web/extras/models/skin_akiko_queue.js` (texture de tete recoloree embarquee) ; aucun habillage d'origine modifie.
- Habillage « Ulrika (carré) » (v198) : `web/extras/models/skin_ulrika_carre.js`, `web/extras/lib/sbbob.js` (coupe au carré animée ; ajout dans rider.js limité aux skins déclarant `bob`).
- Habillage « Ulrika (tresses) » (v199) : défini dans `web/extras/models/skin_ulrika_carre.js` (utilise sbhair.js, options additionnelles à fallback inchangé).
- Bouton plein écran (v204) : `web/extras/lib/sbfs.js` (aucun changement de comportement du jeu).
- Correction des textures Mike/Vincent (v206) : données de base (chars.js, textures) corrigées, pas un extra ; voir CHANGELOG.
- Haut-parleur (v208) : `web/extras/models/speaker.js` (classe `Speaker_Mid`, outil `tools/build_speaker.py`) ; `sbsnd.js` : `O.speakersFn` (sans haut-parleur dans le niveau, sortie de voix inchangée).
- Masques de ski (v209) : `web/extras/models/goggles.js`, `web/extras/lib/sbgog.js` ; `rider.js` : 4e argument optionnel `opts.goggles` (sans lui : rider inchangé) ; ligne « Masque » de `sbhome.js`.
- Masques de ski v214 : sans elastique, origine du modele = encoche du nez ; placement sur le nez dans `sbgog.js` (aucun changement pour les riders sans masque).

- v222 : extras/models/cams3d.js, extras/lib/sbcams3d.js, extras/textures/cam__Palette.png ; tools/build_cams3d.py (cameras 3D de bord de piste, visuelles, debrayables : touche Y / ?cams3d=0 ; aucun niveau modifie, ajout d'objets d'affichage seulement).

- v228 : extras/lib/sbmusic.js, extras/music/ (genere par tools/build_music.py depuis music_src/), extras/models/speaker.js corrige ; sbvit.js : source des ecrans du lobby (joueurs en ligne / replays des meilleurs scores). Aucun niveau modifie.
- Habillage « Ulrika (HD) » (v230) : `web/extras/models/skin_ulrika_hd.js` (textures embarquees, aucune texture d'origine modifiee).
- Spectateurs plus lisses (v230) : dans `web/index.html` (makeClass), classes `Audience*` uniquement : angle de lissage 88 deg + double subdivision ; `?aud0` rétablit le rendu d'origine. Donnees des niveaux inchangees.
- Interpolation des replays de la vitrine (v230) : `vitGhost` (spline, calques interpoles) ; ghosts du jeu (`ghostsTick`) inchanges.
- Sons 3D (v230) : `web/extras/lib/sbsnd.js` (bus `out3d`), `sbmusic.js`, `sbcams3d.js` ; sons du jeu d'origine (hors 3D) inchanges.
- Diffusion des parties en cours vers le lobby (v230) : `web/extras/lib/sblive.js` (vitrine uniquement), `sbvit.js`, `sbonline.js` (`SB.online.lives`), `sbversus.js` / `sbconcours.js` (`liveRoom`), serveur `cloud/src/index.js` (presence `live`, spectateurs de salle).
- Habillage « Ulrika (sans chapeau) » (v234, refait v235) : `web/extras/models/skin_ulrika_nohat.js` (maillage reconstruit en copie, personnage de base intact) ; points d'accroche generiques dans `web/rider.js` (`skin.patch`, `skin.gog`, tableaux deja decodes) sans effet pour les personnages d'origine.
- v237 : « Ulrika (carré) » avec chapeau retire ; la coupe au carre animee (`sbbob.js`) est portee par « Ulrika (sans chapeau) ».
- Sons de freestyle (v238) : `O.fx` / `O.crowd` dans `web/extras/lib/sbsnd.js`, fichiers `web/extras/snd/amb_fs_*.js` et `amb_cheers.js`, crochets dans `sbconcours.js`, `sbversus.js` et quelques lignes d'`index.html` (modes freestyle/course) ; sons du jeu d'origine inchanges.
- Textures HD (v239) : `web/extras/models/tex_hd.js` surcharge pavés (`ground_concrete00`), souche (`tree_stump_1/tree_stump`) et panneau des pistes ; fichiers d'origine inchanges dans `models/` et `textures/`.
- Projecteur (v240) : `web/extras/models/projecteur.js` (classe composite), crochets dans `index.html` (`LCLS`/`LT` 7, `instY`, `meltOf`, `speakersFn`) et `sbedit.js` (option haut-parleur) ; niveaux d'origine inchanges, conversion dans `extras/levels_n/n_*` seulement.
- Texture des gares de remontées (v241) : `lift/station` dans `web/extras/models/tex_hd.js` (surcharge ; l'ancienne reste dans `models/lift.js`).
- Boutique de looks (v242) : `web/extras/models/boutique.js`, `SB.applyLook` dans `index.html`, mode `shop` de `sbhome.js`, `shopTick` dans `sblobby.js` ; options de niveau `rings:false` / `trace:false` (`cpCompute`, `ringsApply`, uniform `uPiste` dans `index.html`, repli = comportement d'origine) ; radio des niveaux avec haut-parleurs (`sbmusic.js`).
- Sons de freestyle (v243) : `amb_fs_cheer1-3`, `amb_fs_end`, `amb_fs_gasp` (`tools/build_fs_snd.py`), crochets dans `O.fx` (`sbsnd.js`), `sbann.js` (pas de nom en multijoueur), `sbconcours.js` (ecran pour tous, relais `fx`), `index.html` (figure notee, `crash`).
- Mode procedural (v245) : `web/extras/lib/sbproc.js`, niveau `n_procedural` ; crochets `PROCON` dans `index.html` (height0, normalA, buildWorld, loadLevel, boucle principale), sans effet hors niveau procedural. Voir docs/PROCEDURAL.md.
