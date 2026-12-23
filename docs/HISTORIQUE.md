# Historique des travaux (proto web v14)

Dernier état publié : artefact « Supreme Snowboarding - proto web v14 ». Les versions v3 à v13 sont décrites dans `README_proto_v6.txt` et dans les notes du projet Claude.

## Entrées et interface
- Manette : cartographie configurable pour les manettes non standard (Firefox), assistant ouvert par la touche J.
- Version mobile : barre du haut (afficher/masquer les panneaux, recommencer, caméra), joystick virtuel en bas à gauche, boutons SAUT / GRAB / FREIN / SWITCH en bas à droite. Active sur écran tactile ou `?touch=1`.

## Niveau « Test 1 » (`tools/build_test1.py`)
- Généré depuis des heightmaps fournies par l'auteur : grille 256×608 à 4 m, pente d'environ 33°, piste étroite (9 ± 3 m), chaos sur le tracé, décor dense aléatoire sans bloquer le passage, qualités de neige variables (glace, poudreuse), rivaux, checkpoints et lumière copiés d'Alpine Facile.
- Commande type : `AMP=1.0 DET=45 python3 build_test1.py <image> levels/alpine_test1.js 1700`.

## Rendu
- Neige qui tombe en volume (touche L : arrêt, légère, normale, forte), teintée par l'ambiance.
- Ciels HD pour Alpine Day (faces 2048 px, nouvelle prise de vue du 15/12 ; la précédente, en 4096 px, est conservée hors dépôt), Forest Day (4096 px) et Village Day (2048 px, JPEG qualité 92, netteté et grain légers).
- Éclairage de Village de jour corrigé (plus de saturation).
- Particules de la planche : système à ombrage personnalisé, taille croissante et opacité décroissante avec l'âge, formes irrégulières, bords très flous, étirement selon la vitesse, teinte suivant l'ambiance (table `PMOOD`). Émises depuis le bord de la planche avec une vitesse liée à la vitesse du joueur et à la force du virage. Quantité fonction de la vitesse et de la neige (peu sur glace, maximum en poudreuse).
- Trace dans la poudreuse : largeur divisée par 4.
- Terrain : interpolation bicubique (Catmull-Rom) de la hauteur, maillage découpé ×2, normales lissées, micro-relief de quelques centimètres (`?sub=`, `?micro=`).

## Physique et jeu
- Caméra sans inertie, qui suit la direction de la vitesse.
- Virage « bas + direction » avec dérapage, freinage progressif tant qu'on maintient les deux (jusqu'à l'arrêt).
- Contact avec le sol : le décollage involontaire tient compte de la trajectoire des 0,12 s suivantes (seuil `TKM` = 0,5 m) ; il ne déclenche plus de grab ni de figure. Les restes de grabs d'un saut précédent sont vidés.
- Sauts : orientation en vol traitée comme un corps rigide (vrille autour de la normale du décollage + salto autour de l'axe latéral, composés en une seule rotation), préparation de réception sous 2,8 m (amortissement et redressement).
- Départ à l'arrêt : « haut » donne une impulsion de +30 km/h (constante `PUSH_KICK`), répétable toutes les 0,8 s.
- Switch : la planche pivote avec le surfeur (sens de rotation inversé par rapport à la première version).

## Collisions
- Anciennement : cercles précalculés dans le repère du modèle, décalés de 1 à 2 m sur les rochers inclinés (collisions dans le vide, passage à travers la roche).
- Maintenant : au chargement, coupe de la géométrie réelle posée dans le monde entre 0,35 m et 2 m au-dessus du terrain, regroupée en cellules de 0,8 m (fonction `sliceColliders`). Objets de moins de 0,9 m (à l'échelle) non solides. Arbres : cercle de tronc réduit à 85 %.
- Outil de débogage : `__sb.showCol(true)` dessine les zones de contact.

## Idées étudiées, non réalisées
- Mode éditeur en vue FPS : déplacer, tourner, supprimer des objets, sculpter la heightmap, peindre les matériaux. Prérequis : niveaux en fichiers JSON, heightmap en PNG 16 bits, sauvegarde par export/import (une page publiée ne peut pas écrire dans les fichiers).
- Carte de densité par famille d'objets (sapins, rochers, souches) pour peupler automatiquement une piste.
- Monde ouvert : tuiles de terrain (par exemple 512×512 cellules) avec niveaux de détail, recentrage du monde sur le joueur au-delà de 10 à 20 km, objets chargés par tuile.

## Niveaux en dossiers (étape 1 de l'éditeur et du monde ouvert)
- Un niveau n'est plus un `.js` avec des données en base64 mais un dossier `web/levels/<id>/` : `level.json` (méta, objets, barrières, checkpoints, départ, trajectoire, rivaux, lumières, ambiances), `height.png` (gris 16 bits : hauteur = hmin + v × (hmax − hmin) / 65535, sans perte), `splat/mask/pw/sh/shc.png` (carte de matériaux et ombres précuites) et, pour Test 1, `ice.png` / `snowpw.png` (qualité de neige, gris 8 bits). Les 18 niveaux sont convertis, pour 5 Mo au lieu de 12 Mo. Vérifié : hauteurs, objets, neige et textures strictement identiques aux anciens `.js`.
- `web/extras/lib/sbio.js` (`SB.io`) : lecture et écriture PNG 8/16 bits, zip minimal, `loadFolder(id)`, `exportZip(niveau)` et `importZip(octets)`. Il utilise `DecompressionStream`/`CompressionStream` (Chrome 80+, Firefox 113+, Safari 16.4+) et lit les dossiers par `fetch` en http. En `file://` (double-clic), `fetch` est refusé : il se replie sur `levels/<id>/level.js` (JSON + PNG en base64) généré par `tools/pack_levels_js.py` ; les dossiers restent la source de vérité, à régénérer après toute modification.
- `tools/levels_to_folders.py <dossier_js> <dossier_sortie>` convertit les `.js` produits par les anciens générateurs (`build_levels.py`, `build_test1.py`) vers ce format.
- Tests : `tests/t61.py` (chargement + physique sur plusieurs niveaux), `t63.py`, `t64.py` (aller-retour PNG, zip, export/import).

## Cartes de densité (étape 2)
- Les niveaux peuvent déclarer `pop` dans `level.json` : des couches d'objets (sapins, buissons, rochers…) pilotées par des PNG gris que l'on peint dans n'importe quel logiciel d'image. Voir `docs/CARTES_DENSITE.md`.
- `web/extras/lib/sbpop.js` : génération déterministe (grille jitterée, règles de pente, distance à la piste, distance minimale entre objets), cartes de départ calculées à partir des règles automatiques existantes.
- Nouveau niveau d'exemple « Test 2 (cartes de densité) ». Vérifié : génération identique d'un appel à l'autre, zone mise à zéro sans aucun sapin, fonctionnement en serveur et en double-clic.

## Éditeur (livraison 1) — voir aussi CHANGELOG.md
Caméra libre, sélection/déplacement/rotation/échelle/ajout/suppression d'objets, annulation, brouillon automatique, export/import zip (avec level.js). Voir docs/EDITEUR.md. Le moteur expose les instances modifiables à l'exécution (EDOBJ) et l'API __sb.ed.

## Versions
La version affichée sur la page (titre et bandeau) vient de la première entrée de CHANGELOG.md. Pour publier une version : ajouter « ## vN (jj/mm/aaaa) » en tête du CHANGELOG puis commiter ; le hook tools/hooks/pre-commit régénère web/lib/version.js. Après un clone : `git config core.hooksPath tools/hooks` (une fois), ou `node tools/stamp_version.mjs`.

