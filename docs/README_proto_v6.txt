SUPREME SNOWBOARDING - PROTO WEB v6 (textures)
======================================================
Lancer : ouvrir index.html dans Chrome / Edge / Firefox (double-clic, fonctionne hors ligne).
Si une manette n'est pas detectee, appuyer sur un de ses boutons.

CLAVIER : fleches ou QD = tourner | haut/Z = pousser | bas/S = se tasser | Maj = freiner
          Espace = saut (maintenir puis relacher) | R recommencer | T demo auto | C camera
          N niveau suivant | V personnage | K planche | 1-4 ambiance | M son | P ligne IA
          B barrieres invisibles | H aide
MANETTE (standard Xbox/PlayStation) : stick gauche ou croix = tourner | RT = pousser
          LT ou B = freiner | X = se tasser | A = saut | Menu = recommencer | Vue = niveau suivant
          LB/RB = ambiance | Y = camera | L3/R3 = personnage/planche. Vibrations chute/reception.

NOUVEAUTES v6 : textures d'origine des objets d'Alpine (arbres, rochers, arches, rampes, station, avion, dirigeable...) et ciel d'Alpine
(panoramas des 4 ambiances ; le cube d'origine est reconstruit simplement, son agencement exact n'est pas decode).

v5 : sol d'Alpine Facile peint avec la vraie carte de materiaux du jeu (Material_Map.bin : neige, roche, glace,
neige01, poudre, aux echelles des fichiers *_Material.txt) et ombres portees precuites (shadow.qua.bin, 4 ambiances).
Les autres pistes gardent le melange neige/roche par la pente (leurs Material_Map ne sont pas fournis).

v4 : correction des objets (sapins...) qui flottaient : ils reposent maintenant sur le terrain.
Textures fournies appliquees : 6 personnages (visage, veste, pantalon, bottes, gants) et sol (neige + roche selon la pente,
repartition heuristique car la Material_Map d'origine n'est pas decodee). Le decor reste en couleurs unies.

v3 : les maillages .hx d'origine sont decodes et affiches (62 types d'objets : sapins,
rochers, hotels, chalets, camions, chenillettes, dirigeable...), ainsi que les 6 personnages
(Mike, Akiko, Karl, Keith, Ulrika, Vincent) et 13 planches. Les personnages sont animes par un
squelette simplifie (accroupi, penche, bras, torsion en virage, saut, chute). Les collisions
utilisent l'emprise reelle des modeles.
NON INCLUS : textures du decor et des planches (couleurs deduites des noms de materiaux), sons d'origine, animations .skl d'origine.

models/*.js, levels/*.js : donnees converties depuis Data_cleared.zip.
tools/ : build_levels.py, build_models.py, hxlib.py (conversion, Python 3 + numpy).
