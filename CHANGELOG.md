# Journal des versions

Le numéro de version est dans `web/lib/version.js` (affiché dans le titre de l'onglet et dans le bandeau du jeu). Il est incrémenté à chaque livraison ; chaque version est taguée dans git (v15, v16, …) et l'archive zip porte le même numéro.

## v262 (2027-01-01)
- Lobby : nouvelle disposition intégrée (`n_lobby6` fournie : 4 plans des pistes, 4 projecteurs, haut-parleurs, lampes, véhicules, décor de ville ; nouveau point de départ). Remplace `web/extras/levels_n/n_lobby/`.
- Boutique : nouvelles textures `boutique/trim` et `boutique/wall` fournies (« ALPINE GEAR »), intégrées au modèle (double-clic) et aux fichiers remplaçables (`extras/textures/`).
- Boutique : vitrine 50 % plus transparente (opacité de la teinte du verre 0,8 → 0,4, nouveau champ `glassOp` du modèle ; les autres vitres gardent 0,8).

## v261 (2027-01-01)
- Musique / haut-parleurs : volume nettement plus fort. Morceaux normalisés (le morceau fourni était à environ -16 dBFS, soit très discret), courbe du curseur plus généreuse (maximum 1,1 → 1,8), limiteur doux pour éviter la saturation, atténuation avec la distance moins raide (distance de référence 7 → 14 m, 0,9 → 0,6 ; projecteur-haut-parleur : 25 m). Le haut-parleur d'un Projecteur est maintenant au bloc de lampes.
- Plans des pistes (Ski_Map) : chaque objet posé est désormais actif (choix des pistes, modes, écran de replays du haut). Avant, seul le premier était géré. Le plan actif est le plus proche du surfeur ; un plan ajouté ou déplacé dans l'éditeur est pris en compte en moins d'une seconde.
- Projecteur (objet complet) : la lumière et son halo partaient de l'axe du mât, derrière le bloc de lampes ; ils sont maintenant 3,4 m (x échelle) devant le bloc, selon l'orientation de l'objet.

## v260 (2027-01-01)
- Menu ♪ : ligne de diagnostic (état de l'audio, nombre de haut-parleurs détectés, état de la piste, musique ou son coupé) pour cerner le silence signalé sur les haut-parleurs. Constat : le lobby d'origine ne contient aucun objet haut-parleur (la radio y est donc non spatialisée) ; avec un haut-parleur posé, le signal arrive bien à la sortie en test automatique.

## v259 (2027-01-01)
- Plan des pistes : la nouvelle texture n'apparaissait pas, car `models/tex_hd.js` (charge apres `skimap.js`) ecrasait la texture par l'ancienne version HD. Corrige dans `tex_hd.js` ; attention : `tools/build_tex_hd.py` regenerera l'ancienne si relance.

## v258 (2027-01-01)
- Boutique : textures generiques remplacables. `web/extras/textures/boutique__trim.png` (RGBA, carrelage, sols, vert, pancarte) et `boutique__wall.png` (murs, soubassement) sont maintenant exportees et declarees dans `manifest.json` (comme les autres textures) ; meme depliage que le gabarit `docs/uv_templates/boutique_*_uv.png`. La pancarte ronde affiche un texte generique « LOOKS » au lieu de l'ancien logo de la boutique d'origine. Attention : relancer `tools/build_shop.py` ecraserait ces textures avec celles du FBX.

## v257 (2027-01-01)
- Textures par UV : camera (tripodes broadcast et video), drone et boutique. Camera et drone n'avaient qu'une palette de couleurs (UV ecrasees) : ils sont maintenant vraiment deplies (ilots plans, un atlas 1024x1024 par objet) avec les couleurs actuelles cuites dedans (aucun changement visible). Textures remplacables : `web/extras/textures/cam__broadcast.png`, `cam__video.png`, `cam__drone.png`. Gabarits d'UV (lignes blanches sur fond gris, ilots colores) dans `docs/uv_templates/` : camera_broadcast_uv, camera_video_uv, drone_uv, boutique_trim_uv, boutique_wall_uv, boutique_verre_uv. Outil : `tools/build_uv_templates.py` (a lancer une seule fois).
- Plan des pistes (`Ski_Map`) : nouvelle texture `skimap__rk_infopanel_d.png` integree (meme depliage que l'ancienne), y compris dans `models/skimap.js` pour l'ouverture en double-clic.
- Replays (ghosts, ecrans du lobby, hall of fame) : causes des animations saccadees corrigees. (1) A l'enregistrement, un echantillon etait pris sur la premiere image apres chaque periode de 20 Hz puis rejoue a pas fixe : decalage temporel de 0 a 1 image (jusqu'a 16 ms), donc micro-saccades de position et de pose ; l'etat est maintenant interpole aux instants exacts (ghMix). (2) A la lecture, un calque d'animation present dans un seul des deux echantillons apparaissait ou disparaissait d'un coup a mi-chemin : il s'estompe maintenant ; une boucle qui reboucle entre deux echantillons continuait sur place (temps fige) : elle avance a la vitesse observee ; rotation interne interpolee par le plus court chemin. Les anciens enregistrements beneficient des corrections de lecture (pas de celle d'enregistrement).
- Mode procedural : objets enterres corriges. Les troncs couches (Log, Kaatunut_Puu) et les barrieres a avalanche etaient poses sur leur point le plus bas : sur 50 deg ils s'enfoncaient de 1 a 5 m, invisibles mais avec collision. Ils sont maintenant poses a plat sur la pente (lacet le long des courbes de niveau, inclinaison suivant le gradient). Les demi-arches utilisent enfin le decalage vertical prevu (champ dy).
- Mode procedural : plus de variete. Trois zones qui se succedent le long de la descente : goulets (parois qui se resserrent et montent), barres rocheuses (ressauts de ~3,6 m en travers de la pente tous les ~86 m) et intensite des rouleaux (de doux a houleux).
- Mode procedural : foule d'ambiance (sons de public) comme en freestyle.

## v256 (2027-01-01)
- Mode procedural : liste d'objets revue. Utilises : Arch_Rock, Arch_Snow (aussi en demi-arches), Avalanche_Barrier (rangees de 2 a 4 en travers de la pente, avec un panneau Sign_Avalanche), Kaatunut_Puu et Log (troncs couches, Log avec collisions), Research_Station (tres rare, sur replat), Rock_1/2/3, Rock_Wall_1/2 (pitons, rares, echelle reduite 0,7-1,6, avec melt), Tree_Stump_1. Retires : Arch_Rock_2, Boulder_1, Rock_4, Tree_Stump_2.
- Helicoptere : en mode procedural, il arrive de l'aval (70 % des passages) et escorte le surfeur 30 a 60 s (suivi de la position et de la vitesse), puis repart. Crochet `HEL.follow` dans index.html, inerte hors procedural.
- Oiseaux : 3 groupes en mode procedural (au lieu de 2).

## v255 (2027-01-01)
- Mode procedural : zone d'exclusion des objets supprimee au centre (elle suivait l'ancienne ligne de piste) ; seuls les 150 premiers metres du depart restent degages. Arbres, rochers, troncs et demi-arches peuvent maintenant etre sur la trajectoire.
- Mode procedural : sommets (buttes rocheuses de 28 a 73 m de haut, 65 a 130 m de rayon, jusqu'a 2 par maille de 170 m) poses sur la pente, a contourner ou a survoler.
- Mode procedural : plus de pitons rocheux ni de gros blocs (Boulder_1) ; rochers plafonnes a x1,5.
- Mode procedural : distance de generation des objets 300 -> 440 m, brouillard plus proche (debut 0,2 R, fin 0,8 R) : les objets apparaissent dans la brume au lieu de surgir, 2 cellules ajoutees par image.

## v254 (2027-01-01)
- Mode procedural : piste moins monotone. Pente qui varie davantage (de ~23 a ~58 deg selon les tronçons, deux echelles de variation : paliers plus plats puis ressauts), rouleaux plus marques (amplitude 13/5 m), et tremplins naturels : levres a montee douce et chute nette (~2,6 m), sur des lignes qui traversent la pente, par zones apres 150 m.
- Mode procedural : la chute de neige passe en "forte" (6000 flocons) pour la sensation de vitesse ; le reglage de l'utilisateur (touche L) est conserve et retabli en quittant le niveau.

## v253 (2027-01-01)
- Mode procedural : pente de la v251 retablie (SLOPE0 0,78, mediane ~48 deg), en gardant vallee, parois et crevasses de la v252.
- Mode procedural : plus de rochers enormes. Pitons rocheux ramenes a 10-22 m de haut (echelle 0,8-1,7 pour Rock_Wall_2, 1,1-2,1 pour Rock_Wall_1, au lieu de 2,2-4,8), rochers et blocs plafonnes a x2 (au lieu de x4).
- Mode procedural : demi-arches (Arch_Rock_2 / Arch_Snow enfoncees de 40 a 50 % dans les parois, echelle 0,45-1), en plus des arches posees sur la piste.

## v252 (2026-01-01)
- Mode procedural : ressenti des pistes Alpine (mesures sur alpine_easy/medium/hard : pente mediane 13 deg sur la trajectoire, p95 25-31 deg, ~620 m de denivele sur 2,8 km, vallees larges aux parois raides). Vallee sinueuse de pente moderee (mediane ~24 deg, de 8 a 40 deg), parois montagneuses de part et d'autre (50-60 deg), rouleaux lisses, et des crevasses (tranchees douces de ~10 m de large, 1,5-4 m de profondeur) a traverser ou a sauter, par zones et apres 120 m de depart.
- Reglages en tete de sbproc.js : `SLOPE0` (pente de base), `MAMP`/`VW0`/`VW1` (parois, largeur de la vallee), `CW`/`CD` (largeur/profondeur des crevasses).

## v251 (2026-12-31)
- Mode procedural : plus de piste dessinee. Terrain en pente naturelle vallonnee (eperons arrondis et vallons orientes dans le sens de la descente, 100-300 m de relief), a peine un thalweg le long de la ligne centrale pour ne pas se retrouver bloque. Surface lissee : plus de bosses ni de moguls ; les variations sont des rouleaux de 25 a 100 m d'amplitude 1 a 7 m, a l'echelle du surfeur. Pente mediane ~48 deg.

## v250 (2026-12-31)
- Mode procedural : plus de plaques de roche dans le couloir ni a proximite (la roche texturee n'apparait qu'a partir de ~22 m du centre, pleine force vers 70 m).
- Mode procedural : les gros pitons rocheux (Rock_Wall_1/2) utilisent le "melt" d'origine (pied du maillage ecrase sur le relief), ils sont donc ancres dans la pente. Crochet inerte dans index.html : `o._mg` autorise le melt pour un objet genere (`_g`) ; niveaux d'origine inchanges.

## v249 (2026-12-31)
- Mode procedural : relief refait d'apres le profil de "Test 2". Montagnes erodees (bruit a cretes amorti par le gradient, vallees ramifiees, aretes, couloirs radiaux orientes dans le sens de la descente), parois de 100 a 300 m de relief autour du couloir, pentes hors couloir 50-80 deg, fond du couloir lisse et legerement bombe (pente mediane ~45 deg). Arbres et troncs non generes sur les pentes trop raides.

## v248 (2026-12-31)
- Procédural : plus de relief dans le couloir (bosses, petits ravins, massifs plus marqués) ; plaques de roche au sol (aspect et physique) en plus de la roche des pentes raides ; ciel Alpine en arrière-plan.
- Décor plus chaotique : bosquets denses, clairières, grands vides et arbres isolés (trois échelles de bruit), champs de blocs séparés par de grands vides, pitons plus fréquents dans les champs de blocs.
- Troncs : zones de tempête avec troncs morts debout, souches et troncs couchés en travers de la pente (avec collisions le long du tronc), y compris des sapins entiers tombés.

## v247 (2026-12-31)
- Procédural : relief de montagne. Grands massifs (450 et 220 m), ravins en V allongés dans le sens de la pente, crêtes et barres rocheuses, zones de bosses en alternance avec des zones lisses ; le couloir central garde un fond plus doux mais avec bosses et petits ravins. Pente locale : médiane 48-49°, 95 % des points sous 53° dans le couloir et sous 62° hors couloir.

## v246 (2026-12-31)
- Procédural : pente deux fois plus raide (moyenne 45°, de 37° à 51°), éclairage adapté à la pente.
- Qualité de neige en alternance prévisible tous les 1500 m : normale, poudreuse légère, poudreuse profonde, normale, poudreuse moyenne, neige dure, glace. Elle agit sur la physique (glisse, poudreuse) et sur l'aspect du sol (texture glace / poudreuse, teinte).
- Décor généré par cellules de 32 m et chargé/déchargé autour du joueur : arbres (sapins, arbres enneigés, arbre mort, souche) en forêts irrégulières autour du couloir, rochers et blocs, pitons rocheux (grands pans de roche) hors couloir, et arches de roche posées sur le couloir, ouvertes dans le sens de la descente. Les arches n'ont pas de collision (comme dans les niveaux d'origine).

## v245 (2026-12-31)
- Mode procédural, étape 1 : niveau « Procedural - descente infinie » (`n_procedural`). Relief généré par une fonction de la graine (`?seed=1234`, sinon la dernière graine, sinon aléatoire), forte pente variable, relief chaotique adouci autour d'un couloir sinueux ; sol découpé en tuiles de 64 m chargées devant le joueur et libérées derrière (3 niveaux de détail, sans fractures). Compteur de distance, record et graine affichés en haut. Pas encore d'arbres, de rochers ni de poudreuse (étapes suivantes). Voir docs/PROCEDURAL.md.

## v244 (2026-12-31)
- « Slam gasp » remplacé par la nouvelle version fournie (3,1 s).

## v243 (2026-12-31)
- Boutique : la petite enseigne ronde en drapeau est conservée, seules les lettres en relief de la devanture restent supprimées.
- Freestyle multijoueur : plus d'annonce d'introduction d'origine (« welcome to… », « next up ») ni de nom de personnage dans les commentaires. Le surfeur qui passe entend les annonces sortir de l'écran, comme les spectateurs.
- Nouveaux sons : acclamation selon le score de la figure (petit < 250 pts, moyen < 400, gros au-delà), « ending cheer » en même temps que « we got a winner », « slam gasp » sur une chute violente (vitesse > 16 m/s, atterrissage trop dur, roche). Les spectateurs entendent aussi les acclamations et le gasp du surfeur qui passe. Une acclamation en remplace une autre en fondu.

## v242 (2026-12-31)
- Boutique de looks : nouvelle classe `Boutique_Look` (modèle de magasin fourni, 3,4 k faces, vitrine en verre, logo en relief retiré de la devanture). Placable dans l'éditeur, elle garde sa fonction où qu'elle soit : devant la vitrine, « Saut » ouvre le même écran que l'accueil (personnage, skin, lunettes, board, stance) avec Valider / Annuler. Posée dans le lobby.
- Nouvelles options de niveau (onglet Piste de l'éditeur) : « Checkpoints » et « Tracé de la piste » peuvent être masqués (`rings:false`, `trace:false`, exportés dans le zip). Activé dans le lobby.
- Haut-parleurs et zip : un niveau créé ou importé n'avait aucun moyen d'être « lobby », donc la radio ne jouait jamais. Case « Niveau lobby » ajoutée dans l'éditeur, et tout niveau contenant un haut-parleur (Speaker_Mid ou projecteur haut-parleur) diffuse désormais la radio.

## v241 (2026-12-30)
- Nouvelle texture des gares de remontées mécaniques (`Lift_Station`) : même dépliage UV que l'ancienne (vérifié en superposant les UV du modèle), réduite de 1254 à 1024 px, en PNG (le moteur rend ce matériau double face). Surcharge dans `web/extras/models/tex_hd.js` (`lift/station`) ; les pylônes, sièges et cabines ne changent pas. Outil : `tools/build_tex_hd.py` (4e argument).

## v240 (2026-12-30)
- Nouvel objet d'éditeur « Projecteur » : dalle de béton (Slab) + mât en treillis (Valo_Tolppa) + bloc de lampes (Valo_Tolppa_Big) en un seul objet (`web/extras/models/projecteur.js`, assemblé au chargement ; les 3 modèles d'origine restent intacts). La dalle est centrée sous le mât, le mât repose sur la face supérieure de la dalle (base du mât à 1,72 m de son origine, dalle de 0,99 m : c'est ce décalage qui laissait les dalles absentes ou flottantes), les lampes gardent l'origine du mât. Dalle posée sur la moyenne du relief de son emprise, le dessous épouse le sol. Une lumière (celle du bloc de lampes) par projecteur.
- Option « Haut-parleur (bloc de lampes) » dans le panneau de l'objet : les voix de l'annonceur sortent aussi de ce projecteur (comme `Speaker_Mid`).
- Copies éditables `n_*` : les têtes de lampes et les mâts isolés sont convertis en projecteurs (430 au total), les dalles à moins de 3,5 m sont absorbées, les anciennes lumières libres correspondantes retirées. Les données d'origine ne placent jamais mât, tête et dalle au même endroit (têtes à 5-40 m des mâts) : le regroupement par proximité ne trouvait aucune paire, d'où une tête = un projecteur et un mât seul = un projecteur. Niveaux d'origine non modifiés. Outil : `tools/merge_projecteurs.py` (rejouable sur un niveau n_ neuf).

## v239 (2026-12-30)
- Textures HD : pavés du sol du village (`ground_concrete00`, 512 -> 1024), souche d'arbre (`tree_stump_1`, 256 -> 1024) et panneau des pistes du lobby (nouveau visuel avec logo), fournis par le joueur. Surcharge dans `web/extras/models/tex_hd.js` (data URI, marche en double-clic comme en http) ; textures d'origine conservees dans `models/`. Outil : `tools/build_tex_hd.py`.

## v238 (2026-12-30)
- Sonorisation du freestyle : foule d'ambiance en boucle pendant les runs (freestyle, competition, figure imposee, concours en ligne) ; intro « freestyle competition » au debut d'un concours de 3 runs (pour tous les joueurs ; le 1er depart est repousse pour l'entendre) ; « your turn to shine » / « show us what you got » (au hasard) quand le tour du joueur commence, l'annonce « next up » suit ; « winner » quand le score final est revele (freestyle local, concours en ligne) et, en course classique, quand le premier coureur arrive (joueur, rival, adversaire en ligne).
- Ecran des spectateurs du concours nettement plus fort (x4) et audible de plus loin.
- Sons embarques en lazy-load (`web/extras/snd/amb_fs_*.js`, `amb_cheers.js`, ~1,7 Mo, charges a la premiere utilisation) ; outil `tools/build_fs_snd.py`. Aucun Python pour le joueur.

## v237 (2026-12-30)
- « Ulrika (sans chapeau) » : les bords de la calotte de cheveux sont resserres (plus de volets sur les joues, epaisseur reduite au bord) et la **coupe au carre animee** (gravite, inertie, collision tete/dos) y est appliquee, au niveau du menton, collee au crane (nouveaux reglages `cx`, `cz`, `rh`, `prf` dans `extras/lib/sbbob.js`, sans effet sur les autres usages).
- L'habillage « Ulrika (carré) » avec chapeau est retire (rendu peu convaincant) ; « Ulrika (tresses) » est conserve. Un ancien choix enregistre retombe sur le personnage par defaut.

## v236 (2026-12-30)
- « Ulrika (sans chapeau) » : le haut du crane est remonte (crane plus haut et un peu plus profond, proportions realistes : yeux a mi-hauteur de la tete), la frange est ajustee en consequence et le masque de ski recale sur les yeux.

## v235 (2026-12-30)
- « Ulrika (sans chapeau) » refait : la tete spherique de la v234 etait laide. On garde maintenant le **visage d'origine d'Ulrika** (maillage et texture), on retire le chapeau, son dessous noir et les meches pendantes, et on ajoute une coupe au carre doree (frange, oreilles, nuque) liee a l'os de la tete. Reglage du masque de ski ajuste.

## v234 (2026-12-30)
- Nouvel habillage **Ulrika (sans chapeau)** (extra, `web/extras/models/skin_ulrika_nohat.js`) : meme corps, squelette, animations et textures qu'Ulrika, mais sans chapeau ni meches ; tete ronde et classique (ellipsoide en oeuf lisse, nez en relief) avec le visage d'origine peint par projection, et une calotte de cheveux dores (frange, nuque). Il apparait apres « Ulrika » dans le choix du personnage.
- Le maillage est reconstruit en copie a partir d'Ulrika (hook `patch` d'un habillage dans `rider.js`, tableaux deja decodes acceptes) : Ulrika d'origine et ses autres habillages restent strictement inchanges. Les sommets sont lies a l'os de la tete (animations, chutes, tricks suivent).
- Masque de ski : reglage par habillage (`skin.gog` -> sbgog.js) pour que les lunettes tombent bien sur cette tete.

## v233 (2026-12-29)
- **Sketchy : angle vertical** : en plus de l'ecart horizontal (planche / direction de glisse > 45 deg), une reception est sketchy quand la planche est inclinee de plus de 25 deg par rapport a la pente au contact (nez ou talon qui plante, planche de cote : angle entre le haut de la planche et la normale de la pente). La vitesse verticale n'entre pas en jeu (vitesse et axe de la planche restent projetes dans le plan de la pente pour l'angle horizontal). Seuil : `TILT_COS` dans `lib/judge.js`.

## v232 (2026-12-29)
- **Particules aussi dans la diffusion en direct** des parties en cours sur les ecrans du lobby (pour le surfeur suivi par la camera).

## v231 (2026-12-29)
- **Particules dans les replays des ecrans** (vrais replays du hall of fame) : nuage de poudreuse, gerbes de virage et jet au decollage sont de nouveau emis, deduits de la trajectoire rejouee (vitesse, rotation du lacet, nature de la neige, passage sol -> air) avec les memes formules que le jeu. Les demos automatiques les avaient deja (physique active) ; la retransmission en direct n'en a pas encore.

## v230 (2026-12-29)
- **Ulrika (HD)** : nouvel habillage (extra) avec les nouvelles textures peau / veste / pantalon (1024 px au lieu de 256 ; bottes d'origine) ; meme maillage, memes UV et animations. A choisir a cote d'Ulrika dans le selecteur de personnage pour comparer. Source : `tools/data/ulrika_hd/`, generateur `tools/build_ulrika_hd.py` -> `extras/models/skin_ulrika_hd.js`.
- **Public** : les spectateurs 3D (Audience, Audience_2..4, deja tres peu de facettes : 68 a 123) sont maintenant lisses (normales jusqu'a 88 deg au lieu de 55, double subdivision) pour supprimer l'aspect anguleux ; `?aud0` = rendu precedent. Les "Plane_Audience" sont des cartes a 2 faces texturees : rien a lisser.
- **Replays des ecrans moins saccades** : trajectoire en spline (Catmull-Rom) au lieu de segments, calques d'animation (temps, poids) et torse interpoles entre les echantillons a 20 Hz, image renvoyee a l'ecran toutes les ~30 ms (au lieu de 60) pour les vrais replays.
- **Sons 3D plus forts et plus coherents** : bus commun (gain x2,2 = +7 dB, limiteur doux) pour helicoptere, drones, remontees, haut-parleurs (musique et commentateur) ; attenuation avec la distance moins raide (rolloff 0,7-0,9 au lieu de 1,1-1,3). Reglage "Sons 3D" dans le menu du bouton note (100 % = defaut, memorise) ; `?vol3d=1` = ancien niveau.
- **Musique du lobby** : positions de haut-parleurs invalides ecartees (un panneur 3D lancait une exception qui laissait la radio muette), repli sur la sortie globale, surveillance qui relance la radio apres 12 s sans morceau. (Le cas "zip importe avec haut-parleurs" fonctionne dans mes tests ; cause probable corrigee, a reverifier.)
- **Parties en cours diffusees dans le lobby (EN DIRECT)** : la presence annonce la salle de la course / du concours en cours ; un ecran du lobby s'y connecte en **spectateur** (lecture seule, `?spec=1`), affiche les surfeurs interpoles et la camera de piste suit le plus avance. Priorite 0 dans la vitrine ; sinon replays / demo comme avant. **Necessite le serveur a jour (`cloud/`, redeploye automatiquement par le push via `cloud.yml` si les secrets Cloudflare sont configures)** : Presence publie `live`, Salle accepte les spectateurs (8 max, non comptes parmi les joueurs). Sans serveur a jour, le lobby retombe sur le comportement v228.

## v229 (2026-12-29)
- Commentateur : en concours, il annonce le surfeur qui passe (et non le personnage de chaque spectateur) ; la replique "She's got to do better next time" est reservee aux surfeuses.

## v228 (2026-12-29)
- **Radios du lobby** (extras/lib/sbmusic.js) : un dossier de `music_src/` = une radio de 2-3 morceaux d'un meme style ; `python3 tools/build_music.py` genere `web/extras/music/` (donnees embarquees, marche en double-clic). Dans le lobby la radio tourne en boucle (morceaux enchaines) et sort des **haut-parleurs du decor** (Speaker_Mid, sources 3D) ; sans haut-parleur : musique d'ambiance. Premier morceau : Progressive Powder (radio "Progressive"). Bouton **♪** (barre du haut) : musique oui / non, volume, choix de la radio, morceau suivant ; memorise ; la touche M coupe aussi la musique.
- **Haut-parleur** : textures du mauvais cote des faces corrigees (les faces etaient toutes retournees : on voyait l'interieur du modele a travers). Bobinage d'origine rétabli, modele tourne de 180 deg pour garder la face avant (haut-parleurs) du meme cote. Modele regenere (tools/build_speaker.py).
- **Ecrans du lobby** : priorite 1 aux pistes ou d'autres joueurs jouent en ce moment (presence en ligne), 2 aux **vrais replays** des meilleurs scores des pipes et tremplins (hall of fame : ghost rejoue par la vitrine, etiquette "REPLAY ... pseudo score pts"), 3 sinon demo automatique comme avant. Hors ligne : comportement inchange.
- Limite connue : le jeu ne diffuse pas en direct les positions d'une course / d'un concours hors des participants ; "parties en cours" = pistes ou des joueurs sont connectes (demo ou meilleur replay de la piste), pas une retransmission en direct.

## v227 (2026-12-29)
- Concours freestyle : commentaires beaucoup plus forts depuis l'ecran (volume propre, plein volume jusqu'a 18 m).

## v226 (2026-12-29)
- **Correctif gel** : `SB.snd.emit is not a function` (ancien sbsnd.js encore en cache du navigateur avec le nouvel index.html) plantait la boucle de rendu a chaque image. Les sons 3D de l'helicoptere et des drones sont maintenant proteges (verification de la fonction + try/catch) : au pire ils sont muets, jamais de gel. Un rechargement force (Ctrl+F5) charge le bon sbsnd.js.

## v225 (2026-12-29)
- Cameras et drones 3D : palette noir / gris fonce (regenere par tools/build_cams3d.py ; la texture reste remplacable : extras/textures/cam__Palette.png).
- **Sons 3D en boucle** (extras, fichiers fournis rebouclés sans raccord, mono 64 kb/s, extras/snd/amb_helico.js, amb_drone.js, amb_remontee.js ; outil tools/build_sfx3d.py) : helicoptere (source mobile qui suit l'appareil, coupee quand il disparait) ; drones des cameras (les 4 plus proches a moins de 140 m, source attachee a chaque drone) ; stations de remontee mecanique (aux deux gares, volume `mv` du niveau, coupe si `motor:false`). Le son synthetique "moteur" reste disponible dans la liste des sons d'ambiance. Nouvelle API `SB.snd.emit(nom,{r,ro})` pour sources 3D mobiles ; reglages `sndN`, `sndRange`, `sndVol` dans extras/lib/sbcams3d.js. Les sons suivent la touche M et la touche Y (cameras).

## v224 (2026-12-29)
- Concours freestyle : les spectateurs entendent le commentateur depuis l'ecran ; saut devant l'ecran pour le regarder en grand ; classement incruste entre deux passages et, a la fin, sur le replay du meilleur run du vainqueur.
- Cameras de piste : remontees au-dessus du relief (beaucoup etaient placees dessous) et fondu entre cameras sans traverser le sol.

## v223 (2026-12-29)
- Cameras 3D : une camera situee a moins de 14 m de l'axe de la piste (rampe, tremplin...) devient un drone au lieu d'un trepied ; un drone reste au moins 9 m au-dessus du sol. Reglages `trackDist` et `droneMin` dans extras/lib/sbcams3d.js.

## v222 (2026-12-29)
- **Cameras 3D de bord de piste** (extra, purement visuel, aucun niveau modifie) : a chaque camera de piste (type 1 et 2) du niveau, un objet est pose. Camera proche du sol (moins de 6 m) -> camera sur trepied (modeles broadcast / video alternes) ; camera en l'air -> drone en vol stationnaire (rotors animes). La tete du trepied et le drone visent le joueur de facon fluide (en dessous de 160 m), objets masques au-dela de 320 m et quand on regarde par leur objectif.
- Debrayable : touche **Y** (memorise), `?cams3d=0` / `?cams3d=1`, ou `SB.cams3dCfg.enabled=false` dans extras/lib/sbcams3d.js (reglages : seuil sol/air, portees, echelles, modele de trepied).
- Texture : `extras/textures/cam__Palette.png` (cle `cam/Palette`), remplacable comme les autres textures d'objets ; regenerer les modeles : `python3 tools/build_cams3d.py` (source tools/data/cams3d_src.glb).
- Backlog : retours de test des chutes et corrections des masques notes dans docs/BACKLOG_FIDELITE.md.

## v221 (2026-12-29)
- **Chutes fideles a l'original** (remplace le ragdoll, qui reste dispo via `?ragdoll=1`). Nouveau `web/lib/fallbody.js` : corps rigide (4 points planche + tete, inertie, restitution, frottements) et controleur d'animation de chute decode de Supreme_Game.dll : 3 modes (roulade, au sol, en chute), fondus 0,065/pas, face/dos selon le sens de rotation, mode rouler selon la hauteur (1 a 3 m).
- Plus de correction de trajectoire : la vitesse n'est plus multipliee par 0,55 ; seule la collision frontale donne un choc.
- Fin de chute comme l'original : le chrono demarre quand la vitesse passe sous 8 m/s, respawn a 2,5 s ensuite. Tumble : phase de depart 0,25, +0,013/pas.
- A calibrer : signe face/dos (FSG), amplitude du choc de collision. Analyse dans docs/ANALYSE_CHUTES.md.

## v220 (2026-12-29)
- Concours freestyle : l'ecran provisoire est place devant la cloture d'arrivee, cote piste.

## v219 (2026-12-28)
- Mobile : blancs "brules". Les hautes lumieres (neige au soleil) saturaient a 255 ; une compression douce (genou a 0,72, asymptote 1) est appliquee par defaut sur mobile. `?soft=1` la force sur PC, `?soft=0` la desactive. Aucun changement sur PC par defaut.

## v218 (2026-12-28)
- **Ombres de nuages et brume en carrés sur mobile** : le bruit utilisait un hasard à base de `sin()` sur de grands arguments, dont la précision est insuffisante sur les GPU de téléphone (cellules du bruit visibles, sans lissage). Remplacé par un hasard sans `sin` (ombres de nuages au sol et brume volumétrique). Le rendu PC garde le même aspect lissé, avec un motif de nuages différent.

## v217 (2026-12-28)
- **Éditeur : suppression d'objet** — un objet supprimé (ou annulé puis refait) restait visible jusqu'à l'export/rechargement quand il était déformé par le terrain (« melt » : arbres, rochers, etc.) : son maillage propre n'était pas retiré de la scène. Corrigé (`EDOBJ.remove`).

## v216 (2026-12-28)
- Concours freestyle : l'ecran provisoire est place derriere la cloture situee apres la ligne d'arrivee, parallele a elle.
- Retransmission plus fluide : jusqu'a 30 images/s (au lieu de 12), avec un rendu allege (sol simplifie sans bosses et trois fois moins finement maille, decors non subdivises, sans particules, definition 444 x 300).

## v215 (2026-12-28)
- **Masques de ski** : échelle réduite (la largeur du masque dépasse à peine le bord du visage ; ≈ −17 %, Ulrika ajustée séparément) et normales lissées (pondérées par l'angle puis moyennées avec les voisins) pour un aspect plus arrondi malgré les ≈300 triangles.

## v214 (2026-12-28)
- **Masques de ski : élastique supprimé et repositionnement.** La sangle autour de la tête n'existe plus (les têtes n'ont pas la même taille) : il ne reste que la monture et la lentille (≈300 triangles, 21 Ko). Le masque est maintenant centré sur le nez (le sommet de l'encoche suit la pointe du nez détectée sur le maillage de chaque personnage, la face arrière s'appuie sur les joues), largeur ajustée aux joues. Le masque à verre rouge (n°2) était à l'envers : corrigé. Réglages par personnage/modèle dans `sbgog.js` (Ulrika : chapeau large).

## v213 (2026-12-28)
- Concours freestyle : l'ecran provisoire est le Billboard Wide du jeu ; sur une carte ayant plusieurs ecrans, un Billboard Wide est prefere.

## v212 (2026-12-28)
- Concours freestyle : l'ecran provisoire n'est pose que si la carte n'en a pas ; sinon les spectateurs sont places devant un ecran de la carte. Automatique sur toute rampe ou tout pipe.

## v211(2026-12-28)
- **Masques de ski allégés** : de ≈9 000 à ≈300 triangles par masque (les personnages en font ≈1 100), soit environ 76 Ko au lieu de 650 Ko. Les formes sont plus anguleuses mais restent lisibles à distance de jeu. Mêmes réglages et même choix à l'accueil.

## v210 (2026-12-28)
- Concours freestyle : un ecran provisoire est pose a cote de la ligne d'arrivee et les spectateurs attendent devant ; il retransmet le run depuis les cameras de piste et disparait a la fin du concours.

## v209 (2026-12-28)
- **Masques de ski** : 5 modèles fournis (`ski-goggles.zip`) simplifiés (≈9 000 triangles chacun, textures cuites en couleurs de sommet) et accrochés à la tête de tous les personnages, sur les yeux. Nouvelle ligne « Masque » sur l'écran d'accueil (◀ ▶ : Aucun, Masque 1 à 5), indépendante du personnage et de l'habillage ; le choix est gardé (`sb_goggles`) et s'applique au rider du joueur (accueil et jeu). Le masque suit la tête (animations, chutes) ; largeur ajustée à la tête, hauteur des yeux réglée par personnage (Keith plus bas). Pas de masque par défaut ; `?masque=0` désactive la fonction. Les autres joueurs (en ligne) et les rivaux n'en portent pas pour l'instant.
- Outil : `tools/build_goggles.py` (génération seulement).

## v208 (2026-12-28)
- **Haut-parleur** (nouvel objet de décor, classe `Speaker_Mid`, modèle « bocina medios » fourni) : posable depuis l'éditeur comme les autres objets (catalogue des objets, rotation/échelle). Quand un niveau contient au moins un haut-parleur, la voix du commentateur sort uniquement de ces points, en son 3D (tous les haut-parleurs présents émettent, volume réparti) ; sans haut-parleur, comportement inchangé (sortie globale). Aucun niveau d'origine modifié. Le modèle « hautes fréquences » n'était pas dans le zip. La musique n'existant pas encore dans la version web, seule la voix est concernée pour l'instant.

## v207 (2026-12-28)

- **Concours freestyle en ligne** (big air et half-pipe) : invitation au depart, chacun son tour sur 3 runs, meilleur run retenu, chute = 0, spectateurs a pied pres d'une camera de piste, tableau des scores, retransmission sur les ecrans (Billboard) de la carte.

## v206 (2026-12-28)
- Mapping des textures de Mike et Vincent corrigé. Cause : leur géométrie/rig vient du maillage « complet » (mike.hx, vincent.hx) dont les UV visaient d'anciennes textures (m_bind, m_gloves…), alors que le jeu utilise <perso>_lod.hx : m_jacket1 (qui contient aussi les bottes) + ka_body (gants et bottes). Résultat visible : un bras de Mike portait la texture de bottes. On garde géométrie et skinning, on reprend UV et matériaux du maillage lod du jeu (appariement par os + décalage local, puis projection sur la face la plus proche). Le rôle « gants » disparaît pour eux : gants et bottes viennent de l'atlas « corps » (ka_body), comme chez Karl/Akiko/Ulrika. Vincent : visage v_face1 (comme dans plrmshcnf).
- Keith inchangé (son maillage lod diffère trop pour un transfert propre ; ses textures ke_bind/ke_gloves sont cohérentes avec son maillage complet). Outil : `tools/fix_char_uv.py`.

## v205 (2026-12-28)

- **Course en ligne** : un surfeur distant qui avait dechausse restait tourne d'un quart de tour apres avoir rechausse. Les sequences de (de)chaussage sont aussi montrees.

## v204 (2026-12-28)
- Bouton « Plein écran » / « Écran réduit » (⛶ / ⤡) : dans la barre du haut en jeu (à droite de EDIT/ANIM) et sur l'écran d'accueil à côté du bouton de langue. Passe le navigateur en plein écran (Échap pour revenir). Absent si le navigateur ne le permet pas (iPhone). `web/extras/lib/sbfs.js`.

## v203 (2026-12-27)
- Sketchy : correction du calcul d'alignement. Le cosinus planche/vitesse était fait avec la vitesse 3D complète : en réception d'une chute raide (forte vitesse verticale), une planche parfaitement alignée sur sa glisse paraissait désalignée → « Sketchy » à tort, et l'inverse à plat. Planche et vitesse sont maintenant projetées dans le plan de la pente avant de comparer ; seuil 45° (v202) inchangé.

## v202 (2026-12-27)
- « Sketchy » : seuil porté de 20° à 45° d'écart entre l'axe longitudinal de la planche et la direction de glisse à la réception, dans les deux sens (avant ou fakie : on compare |cos|). Test du juge adapté.

## v201 (2026-12-27)
- Planches moins facettées : normales lissées par angle (75°, `?bang=`) + une subdivision PN-triangles (tranche et bouts arrondis), ombrage lisse. Rendu seulement, pas de collision touchée. `?bsmooth=0` rend la planche d'origine.

## v200 (2026-12-27)
- Ulrika (tresses) : tresses raccourcies de moitié environ.

## v199 (2026-12-27)
- Ulrika (carré) : départ des mèches abaissé sous le bord du chapeau (ne dépasse plus au-dessus).
- Nouvel habillage « Ulrika (tresses) » : deux grosses tresses animées derrière la tête, à l'emplacement des couettes, jusqu'aux omoplates (bandes claires/sombres, attache rouge au bout). sbhair.js gagne les options `n`, `side`, `zin`, `thick`, `band`, `tieEnd` et les habillages peuvent déclarer plusieurs chaînes (`hairs`).

## v198 (2026-12-27)
- Nouvel habillage « Ulrika (carré) » : coupe au carré blonde qui dépasse sous le bord du chapeau, animée (gravité, inertie, rappel, collision tête/dos) — `web/extras/lib/sbbob.js`, `web/extras/models/skin_ulrika_carre.js`. Ulrika d'origine inchangée ; `?queue=0` la désactive aussi.

## v197 (2026-12-27)
- Queue de cheval uniquement sur les habillages qui en déclarent une (`hair`). Akiko d'origine et ses Bulk classiques n'ont plus de queue. Nouvel habillage « Akiko (queue basse) » (textures d'origine). Ordre : Original, queue basse, queue haute, puis Bulk 1-5.

## v196 (2026-12-27)
- Écran d'accueil adapté au téléphone : aperçu réduit (1/3 de la hauteur), titre et lignes compactes, tout tient sans défilement ; le haut de l'aperçu n'est plus coupé (mode portrait et paysage).

## v195 (2026-12-27)
- Sélection du personnage : deux niveaux. « Personnage » (6 persos, ◀▶ / flèches gauche-droite) puis « Habillage » (Original + ses skins, flèches haut-bas ou boutons ◀▶). `SB.riderGroups` / `SB.RIDERS` rangés par personnage (la touche V en jeu suit le même ordre). Ids sauvegardés inchangés.

## v194 (2026-12-27)

- **Course en ligne** : au depart d'une course, les autres joueurs connectes sont invites pendant 10 s ; ceux qui rejoignent sont places sur la ligne de depart, decompte commun, surfeurs animes et classement en direct. Sans autre joueur, course contre l'IA comme avant.

## v193 (2026-12-27)

- **Selection du personnage** : « Akiko (queue haute) » est maintenant rangee juste apres Akiko (champ `after` d'un habillage ; l'ordre d'origine reste utilise pour les rivaux, `SB.RIDERS_CORE`), et la queue de cheval est animee dans l'ecran de selection (`hairStep()` a chaque image).
- Queue de cheval : plus de reinitialisation de la chaine sur une image lente (elle restait rigide, en pointe, sur les machines lentes) ; le pas de temps est simplement borne.

## v192 (2026-12-27)

- **Nouvel habillage « Akiko (queue haute) »** : meme maillage et memes animations qu'Akiko, bonnet recolore (bandes vert/jaune -> brun-noir / brun chocolat, relief du tricot conserve) et queue de cheval haute attachee a l'arriere du bonnet (rappel plus raide, un peu plus longue, elastique rouge sombre). Reglages par habillage : `SB.skins.<id>.hair` (`y` hauteur d'ancrage, `dir` direction de repos, `stiff`, `len`, `color`, `tie`). Extra : `web/extras/models/skin_akiko_queue.js` + `tools/build_akiko_queue.py`.

## v191 (2026-12-27)

- **Queue de cheval animee pour Akiko** (et ses habillages) : chaine de 8 particules accrochee a l'arriere de la tete, sous le bonnet, avec gravite, inertie des mouvements, trainee de l'air (la queue part vers l'arriere a pleine vitesse, flotte dans les figures) et collision avec la tete et le haut du dos ; rendue en tube avec un petit elastique vert. Module `web/extras/lib/sbhair.js` (extra : maillage et animations d'origine inchanges) ; `?queue=0` la desactive. Valable aussi pour les rivaux Akiko.

## v190 (2026-12-27)

- **Bump mapping des personnages** : une carte de relief par texture de personnage (27 fichiers `textures/bump/<perso>_<piece>.jpg`, declares dans `textures/manifest.json`, groupe `bump`), generees a partir du detail des textures ; relief de tissu sur vestes/pantalons/bottes, tres discret sur la peau. Les fichiers sont remplacables a la main (bouton TEX ou serveur) ; les habillages utilisent la carte du personnage de base. Version embarquee dans `models/bump.js` pour le double-clic. Reglage `?cbump=0.03` (0 = desactive). Outil : `tools/build_bump.py`.
- **Sapins et arbres moins facettes** : normales lissees sans limite d'angle (`?tsmooth=180`, 55 = ancien rendu) et subdivision PN 1->4 (deux fois pour les modeles de moins de 160 faces ; `?tsub=0|1|2`), silhouettes arrondies ; desactive sur mobile et par `?notess=1`.

## v189 (2026-12-26)

- **Diagnostic du lobby** dans le panneau 👥 : etat de la salle, messages recus, surfeurs affiches, version.

## v188 (2026-12-26)

- **Steam Deck** : choix de la bonne manette quand plusieurs peripheriques coexistent (manette virtuelle Steam, manette brute, clavier/souris virtuels) ; **profil Deck brut** (boutons 3-6, croix 16-19, gachettes axes 8/9, stick droit axes 2/3) applique automatiquement ; indicateur `[profil Deck]` / `[non standard]`.
- **Menus a la manette** : accueil et carte du lobby navigables (croix/stick, A = valider, B = retour).
- Guide `docs/STEAMDECK.md` : disposition Steam "Manette" en mode Jeu, acces Flatpak (/run/udev), Chrome plutot que Firefox en mode Jeu.

## v187 (2026-12-26)

- **Serveur indisponible** (panne, quota depasse, pas de reponse) : distingue de l'absence de reseau dans les messages ; la verification interroge aussi le stockage ; le formulaire de connexion est masque tant que le serveur ne repond pas.

## v186 (2026-12-26)

- **Nouveau mode « Figure imposée »** (half-pipe, rampe et descentes) : comme la compétition (temps limité, la première chute termine l'épreuve), mais une figure obligatoire doit avoir été réussie (reçue sans chute) au moins une fois, sinon le **score tombe à 0** (message dedie sur l'ecran de resultats). Par défaut : half-pipe = 720°, rampe = 1 salto, descente = 360°.
- Contrainte personnalisable par niveau (`level.json` : `"imposed": {"spin":720, "flip":1, "grab":true|"nom", "alley":true, "switch":true, "exact":true, "noSketchy":true}`) ; champ absent = valeur par defaut ci-dessus, aucun changement pour les modes existants.
- HUD : ligne « Imposee : 720° ✓/✗ », notification a la reussite ; record separe (`sb_imp_<id>`) ; pas de ghost ni de classement en ligne pour ce mode. `J.meets(t,spec)` dans judge.js.

## v185 (2026-12-26)

- **Controle du reseau** : le jeu detecte s'il est hors ligne ou si le serveur est injoignable ; les fonctions en ligne sont alors mises en pause (bouton 👥 grise, pas de demande de pseudo en fin de course) et reprennent toutes seules au retour du reseau.

## v184 (2026-12-26)

- **Rivaux animes** (mode Course). Les trajectoires d'origine n'ont que (x, z) toutes les ~0,46 s : le cap est maintenant lisse (cap de chaque segment place a son milieu, interpole entre les milieux) et la vitesse de rotation donne la direction du virage, avec la loi de l'animation du joueur (`canting_down0` jusqu'a `canting_squat` en ligne droite rapide, penche de la carre selon le virage). Le rival suit la pente du terrain (planche alignee sur la normale) au lieu de rester vertical, et 1 rival sur 4 est goofy (personnage en miroir). Pose non recalculee au-dela de 260 m de la camera ; avant le depart et apres l'arrivee, pose neutre. Pas de sauts ni de figures : les trajectoires n'ont pas de hauteur.

## v183 (2026-12-26)

- **Lobby a plusieurs (preuve de concept)** : les autres joueurs connectes au lobby sont visibles (marche, course, pseudo au-dessus).

## v182 (2026-12-26)

- **Comptes** : confirmation du mot de passe a la creation.
- **Traductions** : panneau des joueurs en ligne et messages du hall of fame en anglais.

## v181 (2026-12-25)

- **Comptes et joueurs en ligne** : bouton en haut a gauche ; creation de compte (pseudo reserve, mot de passe), liste des joueurs connectes avec leur piste.

## v180 (2026-12-25)

- **Hall of fame en ligne (envoi)** : a la fin d'une epreuve, le resultat et le ghost sont envoyes au serveur (`cloud/`). Pseudo demande une fois (`?pseudo=` pour le changer). L'affichage dans le lobby reste a faire.

## v179 (2026-12-25)

- **Type de niveau** (`kind` du level.json : `descent`, `pipe`, `ramp`) reglable dans l'onglet Piste de l'editeur (Auto / Descente / Half-pipe / Big air). Absent = comportement d'origine (deduit de l'identifiant `_pipe` / `_ramp`). Un niveau « pipe » ou « ramp » n'offre que freestyle et competition, avec notation de pipe / big air et commentateur. Pour un half-pipe pose avec l'outil Formes, l'axe du pipe est celui de la forme : le cote du mur (alley-oop) est detecte comme sur les pipes d'origine (teste : 2 / 1 de part et d'autre de l'axe, 0 hors du tube). Une piste classique propose deja freestyle et competition (score de figures) : le type n'est pas necessaire pour ca.
- **Nouveau niveau** (Fichier > « Nouveau niveau… ») : niveau vierge en format normalise (grille de 1 m, relief en pente reguliere reglable, materiaux automatiques, aucun objet, depart en haut et arrivee en bas, tracé droit a ajuster), 64 a 4096 m par cote. `SB.io.blankLevel` (sbio.js).
- **Taille de la grille** (Fichier > « Taille de la grille… ») : ajoute ou retire des cases a gauche, a droite, en haut (debut) et en bas (fin) ; relief et cartes prolonges par le bord, objets / trace / checkpoints / clotures / telesieges / formes / lumieres / cameras decales pour rester en place. Non pris en charge pour les niveaux a cartes de neige ou de densite. `SB.io.resizeLevel`. Le niveau redimensionne reste en memoire : l'exporter ensuite (le brouillon automatique est reinitialise).

## v178 (2026-12-25)

- **Editeur, onglet Piste > Depart : orientation du depart.** Nouveau champ `startYaw` (radians) du level.json : direction du joueur au depart, independante du premier segment du trace (absent = comportement d'origine, suit le trace, donc les niveaux existants ne changent pas). Curseur 0-359 degres, bouton « Auto (suivre le trace) », Maj+clic = orienter vers le point clique, fleche verte dans la vue 3D, annuler/refaire pris en charge, exporte dans le zip (`sbio.js`). Les reapparitions apres chute restent sur le trace.

## v177 (2026-12-25)

- **Helicoptere : nouvelle livree** bleu nuit et jaune, avec un bison rouge (dessin original, de profil) sur le bas de cabine, « SUPREME » et « SB » sur la poutre de queue. `tools/build_heli_texture.py` (couleurs NAVY / GOLD / BRED en tete de fichier), texture `web/extras/textures/heli__Livery.jpg`.

## v176 (2026-12-25)

- **Editeur : selection des objets en vue 3D** : les objets « melt » (deformes pour epouser le relief : rochers, maisons, etc.) n'avaient plus d'instance cliquable (echelle 0) ; la selection teste maintenant leur maillage deforme, et le cadre de selection l'entoure aussi.
- **Editeur : pose au niveau du sol** : un objet insere n'herite plus du decalage / enfoncement par defaut de sa classe (Hotel -4 m, Skyscraper -15 m, Workshop -7 m...) : il est pose sur le relief ; pour les classes a hauteur absolue (Airplane, Zeppelin, Helicopter...) la hauteur est celle du relief sous le curseur et suit pendant la pose. Duplication en serie et changement de classe pendant la pose conservent ces reglages.

## v175 (2026-12-25)

- **Replays des ecrans (vitrine) en reportage tele** : la vitrine n'utilise plus que les cameras de piste (cameras fixes de bord de piste qui suivent le coureur, avec leur bascule automatique), plus de camera de suivi aleatoire. Repli sur la camera de suivi par defaut pour un niveau sans camera de piste.
- **Focus sur le grand ecran du lobby (Billboard_Wide)** : deboarde devant l'ecran, Saut = vue de face cadree sur l'ecran (meme fondu que la carte des pistes) ; Saut, frein ou Echap pour revenir. Personnage fige pendant le focus.

## v174 (2026-12-25)

- **Sketchy divise les points par 2** : score de la figure et amplitude (le facteur se cumule avec celui de la chute), y compris dans la note d'epreuve half-pipe et big air.

## v173 (2026-12-25)

- **Qualificatif « Sketchy »** : devant le nom de la figure quand, a la reception, la planche est desalignee de plus de 20 degres avec la vitesse (|cos| < cos 20 deg). Sans effet sur le score ni sur le commentateur (pas d'echantillon « sketchy » dans `snd/announcer`).

## v172 (2026-12-24)

- **Commentateur d'origine** (`web/extras/lib/sbann.js`, sons `web/extras/snd/announcer.js` genere par `tools/build_announcer.py`) : 107 echantillons de `snd/announcer` et la grammaire de `lines.txt` (alternatives ponderees, mots-cles CHARACTER_NAME / TRICK_NAME / EVENT_NAME) mappes sur les evenements de la DLL : `END_normal` / `END_technical` / `END_high` a l'atterrissage (technical = vol >= 171 images, reception et grab > 0,7 ; high = half-pipe avec amplitude > 8 pts) avec les mots de la figure dans l'ordre du nom (switch, fs/bs, alley oop, degres, salto, grab final en variante `END_`), `falling` (chute dans les 2 s / 5 s apres une figure ou en l'air), `pipe_success` / `pipe_failure` / `big_air_success` / `big_air_failure` (note du juge), `welcome_to` + `next_up` a l'ouverture d'un half-pipe ou tremplin. Comme dans l'original, seuls les niveaux half-pipe et tremplin ont un commentateur (objet Speaker). Noms de grabs alignes sur la table de la DLL (Melanchollie, Japan Air, Roast Beef).

## v171 (2026-12-24)

- **Lobby : liste des niveaux extra** sur l'ecran vertical isole a gauche du panneau des pistes, meme format que la carte principale (pictogramme, nom, record) : Test 1/2, Entrainement, Special, et les niveaux convertis n_*. 7 lignes visibles, defilement automatique, indicateur « 1-7 / 20 ». Selection a la souris (clic), au clavier ou a la manette (fleche gauche depuis la colonne Alpine, droite pour revenir), puis meme ecran de choix du mode. La camera cadre les deux ecrans. Le rectangle de l'ecran est ajoute a `tools/build_skimap.py` (`panel.left`).

## v170 (2026-12-24)

- **Switch (correction 2)** : le mot-cle est decide a l'impulsion du saut : sauter en roulant avec le pied avant different du pied de depart suffit (la reception n'y change rien).

## v169 (2026-12-24)

- **Switch (correction)** : « Switch » n'est plus « stance differente de celle du decollage » mais le sens du pied de depart : le surfeur est switch quand il roule avec le pied avant different de celui avec lequel il a demarre (`S.dg`), y compris apres une reception a l'envers.

## v168 (2026-12-24)

- **Juge de figures d'origine** (`web/lib/judge.js`, port de la classe du "Trick snooper" de la DLL) : detection des figures reproduite (vol >= 0,5 s, rotation autour de l'axe haut du corps, passages tete en bas = saltos, sens de reception, grab le plus tenu, alley-oop, switch, to fakie), noms d'origine (Fs/Bs, Alley Oop, Double/Triple Frontflip/Backflip, Misty Flip, Mctwist, Wetcat, Haakon Flip, Ninety Roll, Rodeo, Corkscrew, To Fakie), score d'une figure et amplitude avec les `judge.txt` de chaque piste (`web/lib/judge_cfg.js`, genere par `tools/build_judge_cfg.py`), note d'epreuve half-pipe (4 composantes /10) et big air, facteur de chute. Remplace l'ancien calcul de points fixes. Test : `node tools/test_judge.mjs`.
- **4 modes de jeu** (`web/lib/modes.js`) : course (rivaux, comme avant), contre-la-montre (sans rivaux, meilleur ghost affiche), freestyle (meilleur score jusqu'a l'arrivee), competition (meilleur score en temps limite : 120 s pistes, 90 s half-pipe, 60 s tremplin ; la premiere chute termine l'epreuve, score conserve). Half-pipes et tremplins : freestyle et competition. Menu deroulant du mode dans le titre, ecran de resultats (temps, score, meilleure figure, note du juge, record), records separes par mode.
- **Lobby** : apres le choix de la piste sur la carte, un deuxieme ecran propose les modes disponibles (haut/bas, saut ou Entree pour partir, Echap pour revenir).
- Documentation : `docs/SCORING_ET_MODES.md` (detection decodee dans la DLL, formules, modes).

## v167 (2026-12-24)

- Document de conception `docs/SCORING_ET_MODES.md` : decodage du juge d'origine (judge.txt, formules de la DLL), etat du scoring du port, 4 modes de jeu (course, contre-la-montre, freestyle, freestyle competition), integration au lobby et plan de livraison. Aucun changement de code.

## v166 (2026-12-24)
- Half-pipes : le guidage de la DLL (plans Fixplane_Point, ajoute en v148) est desactive par defaut. Mesure sur forest_pipe : le surfeur lance a 10 m/s tombait a 0,7 m/s en arrivant au debut du plan (z=85) et restait bloque ; avec le guidage coupe il avance normalement et le saut part. Les murs du prototype (buildPipe : on retombe dans la courbe au lieu de s'ejecter) restent la regle. Reactivable : SB_PHYS.chute.guidage=true.

## v165 (2026-12-24)
- Helicoptere : vraie texture peinte a la place de la palette (extras/textures/heli__Livery.jpg, 2048x2048, planches orthographiques droite/gauche/dessus/dessous/avant/arriere) : livree rouge et blanche, vitres teintees avec reflets, panneaux, rivets, salissures, inscriptions SUPREME / H-27, pales a bouts jaunes. Les UV du corps, du rotor et du rotor de queue sont refaits. Repeindre : editer le jpg. Outil : tools/build_heli_texture.py (source : tools/data/).
- Perception de vitesse : la physique est inchangee (pas fixe de 10 ms, vitesses moyennes proches de l'original). L'elargissement du champ de vision avec la vitesse (+0,45 deg par m/s, jusqu'a +18 deg) etait une invention du port : ramene a +0,12 deg par m/s ; ?fovsp=0.45 restaure l'ancien comportement.

## v164 (2026-12-24)
- Sapins (Tree_Fir_1, Tree_Fir_2) : le modele d'origine n'a pas de tronc ; les UV des branches, etirees en v157 jusque dans la bande d'ecorce de la texture, sont remises a l'origine (plus de bandes sombres dans le feuillage).
- Vrai tronc ajoute (cylindre conique a 8 pans, du sol a la cime) mappe sur la bande d'ecorce de branch_snowy. Outil : tools/fix_fir_trunk.py.

## v163 (24/12/2026)
- Télécabines : les gares sont à l'échelle des cabines (x1,5 : câble à 7,4 m) ; la cabine est accrochée au câble et ne touche plus le quai (garde au sol mini 0,25 m mesurée sur toute la boucle). Plus de remontée artificielle de la cabine.
- Portiques de départ (vert) et d'arrivée (blanc) : ce sont des ajouts du prototype (barres 28 m + 2 poteaux), pas les bannières d'origine ni les checkpoints. Nouvelle case « Portiques de départ / arrivée » dans l'onglet Piste de l'éditeur ; champ level.json « gates:false » pour les masquer.

## v162 (24/12/2026)
- Cabine de télécabine : texture générique seule (blanc cassé), plus de teinte jaune.
- À pied : reculer (flèche bas / joystick vers le bas) faisait avancer lentement ; il recule maintenant.
- Éditeur : « Aplatir » amène le relief à l'altitude choisie dans les deux sens (abaisse et relève) : surfaces plates.
- Éditeur : 8 pinceaux du jeu d'origine (Brush01..08.tga, masques alpha 64x64 dans extras/lib/sbbrushes.js) en plus du rond estompé, pour le relief, le sol (matériaux) et les cartes de densité du décor.

## v161 (24/12/2026)
- Idle du lobby retiré (il écrasait WK.idle, le compteur de recentrage de la caméra de marche : la course était cassée). Le mode rider.puppet({hold}) et extras/models/anims_menu.js restent dans le dépôt, non chargés, pour y revenir plus tard.
- Télécabines : cabines 1,5x plus grosses (échelle autour du point d'accroche), plus de raclage (la cabine est remontée au-dessus du sol local, gares comprises ; câble plus haut). Sièges / cabines toujours verticaux (plus inclinés avec le câble).
- Éditeur, relief : outil « Aplatir » (touche F) : tout ce qui dépasse l'altitude choisie est abaissé jusqu'à elle ; « Prendre sous le curseur ».
- Sons 3D : une entrée d'ambiance peut avoir une position (x, z, rayon) et devient spatialisée (PannerNode, écouteur = caméra). Éditeur, onglet Sons : « Son 3D sur l'objet sélectionné ». Nouveau son « moteur » (synthétique) ; chaque remontée a automatiquement un moteur 3D à sa gare de départ (lift.motor=false pour le couper, lift.mv = volume).
- Pas : volume divisé par 4.
- Chargement des scènes des billboards : l'ombre du relief (≈ la moitié du blocage au changement de scène) est calculée par tranches de 5 ms par image au lieu d'un bloc ; terrain plus léger dans la vitrine. Le reste (construction du monde) est synchrone : un vrai chargement en arrière-plan demanderait un Worker + OffscreenCanvas (non fait).

## v160 (24/12/2026)
- Animations : liste des « non mappées » de l'éditeur corrigée (références par nom de fichier .skl) : les poses menu_b1/b2_pose* sont référencées par menu_character_cnf de chaque personnage ; liste regroupée par catégorie.
- Lobby, à pied : après 3 s d'immobilité, pose idle du menu d'origine propre au personnage (Akiko b1_pose2, Ulrika b1_pose1, Vincent b2_pose1, Keith b2_pose2, Karl b2_pose3, Mike b2_pose4), planche toujours tenue (rider.js : puppet({hold,hmix})). Fondu à l'entrée, retour à la marche dès qu'on bouge.
- Pas dans la neige : les 3 sons fournis remplacent le son d'origine (tirage aléatoire sans répétition immédiate).
- Sons d'ambiance par niveau (level.json « ambiance » : son, volume, fréquence), onglet « Sons » de l'éditeur ; 4 ambiances fournies, lobby configuré par défaut.

## v159 (24/12/2026)
- Cabine de télépherique : texture générique « gondola/Cabine » (web/extras/textures/gondola__Cabine.png) + UV en projection planaire (1 tuile = 2 m), pour pouvoir la surcharger plus tard (remplacer le fichier, ou manifest). Version intégrée : teintée par les couleurs d'origine ; un fichier de remplacement s'affiche tel quel. Script : tools/gondola_uv.py.

## v158 (24/12/2026)
- Sons : les sons d'origine (snd.zip) sont intégrés (web/extras/snd/ : core.js + une banque de voix par personnage, chargée à la demande) : glisse/carre par matière (neige, poudreuse, glace), vent, saut, réception, chocs d'objets, chutes, checkpoints, arrivée, voix des riders, pas dans la neige. Moteur : web/extras/lib/sbsnd.js. Les sons synthétiques restent en repli. Annonceur de figures non branché.
- Lobby : heightmap 512x512 avec relief de montagne (jusqu'à ~400 m), arbres sur les contreforts, skyboxes Alpine.
- Éditeur d'animations : marche et course disponibles (procédurales, converties en clips ; « Éditer une copie » pour les modifier).
- Textures des nouveaux modèles exportées dans web/extras/textures/ (+ manifest.json, prioritaire en http) ; répertoire web/textures/testdata supprimé.

## v157 (24/12/2026)
- Editeur, clotures : le clic ne posait aucun point quand la camera regardait la pente a angle rasant (le rayon ne rencontrait jamais le terrain) ; un point de repli est maintenant pris a 80 m le long du rayon. Nouveau bouton « + Ajouter des points » pour reprendre une cloture deja terminee. Un curseur reste verrouille (pointer lock) apres certains clics : il est libere au clic suivant.
- Editeur, sol : trois nouveaux materiaux de peinture, Asphalte, Beton 00 et Beton 01 (touches 8 et 9 pour les deux premiers), stockes dans la carte « urbain » (sol_urbain.png a l'export) ; la physique les lit comme les routes d'origine. Les niveaux sans carte urbaine sont reconstruits a la premiere peinture.
- Editeur, catalogue : la previsualisation suit de nouveau le catalogue apres avoir pose un objet (elle restait bloquee sur l'objet pose).
- Sapins Tree_Fir_1 et Tree_Fir_2 : le tronc utilisait une colonne de texture vide dans la version HD de tree_fir_1__branch_snowy.png ; UV deplacees sur la bande du tronc.
- Half-pipes : analyse (voir docs/PHYSIQUE_ECARTS.md §10), pas de correction encore.

## v156 (24/12/2026)
- **Niveaux reconstruits depuis LevelsUnmodded** (la base precedente etait deja modifiee) : outil `tools/rebuild_unmodded.py` (regenere depuis Object_Data d'origine les objets, clotures, cameras, lumieres et rivaux des 9 niveaux Alpine/Village/Forest x Facile/Moyen/Difficile ; les corrections de position/inclinaison des versions precedentes sont conservees quand l'objet existe dans l'original). Retire : les cameras, clotures, Light_Flare, fleches de pente, Varoitus_Aita, Valo_Tolppa_Big et Tree_Old ajoutes par la base modifiee (ex. Alpine Facile : 79 -> 66 cameras, 56 -> 34 clotures ; Forest Facile : 69 -> 32 cameras). Depart, arrivee, checkpoints et trace inchanges. Rivaux de Village Facile : nouveau chemin d'IA (ai_path_28) de l'original. Niveaux normalises (n_*) regeneres.
- **Physique, retour joueurs (virage lent / « delai enorme »)** : la prise de carre utilisait une inclinaison lissee a 0,995/0,005 par pas (constante de temps ~2 s, plus 0,94 de prise a pleine direction). Dans la DLL (FUN_10098360 / FUN_10095f40) la prise vaut sin(0,5 x direction) du controleur, **instantanee** (champ +0x28 = +0x24 x 0,5) ; le lissage 0,995 ne concerne que l'orientation de la planche (visuel, roulis). Corrige (`carreInstant`, `angleCarre` dans physique.js).
- **Nouveau, trouve dans la DLL** : la force laterale de prise s'oppose a la vitesse selon l'axe lateral de la planche *tourne* de turning_factor x direction (0,16 rad au maximum, matrice M3x3_V3_Spin autour de l'axe haut de la planche) : la prise tire la vitesse vers un cap en avance sur la planche, sans attendre le lacet. Implemente (`carveAngle` 0,16). Mesure (pleine direction a 13 m/s, a t = 1 s, lacet 74 deg) : ecart cap de la vitesse / lacet 28 deg avant, 16 deg apres ; la vitesse du premier quart de seconde tourne 2 fois plus vite (-12,7 deg contre -5,8). Le sens de la rotation est deduit (le sens inverse rend le virage plus mou : -41,8 deg a 1 s) car le repere de la DLL est en y vers le bas.
- **Planches** : reverifie, les 13 `boardcnf.txt` valent 1,0 pour les 3 facteurs ; aucune planche n'a d'effet sur la physique dans l'original (confirme).
- **Saut** (DLL, FUN_10098360 fin de fonction) : impulsion = max_jump_impulse x clamp(force x f(vitesse), jump_init 0,4, 1) le long de la normale de la planche, appliquee jump_move_time_len (0,04 s) apres le relachement ; f(vitesse) = courbe 1 -> 0,2 de 0 a 8 m/s de vitesse (lissee 0,98/0,02) qui *reduit* le saut quand on s'eloigne deja de la surface. Il n'y a donc pas de saut plus haut cache dans l'original (max 5 m/s soit ~1,3 m + 0,3 m) ; non porte : la reduction selon la vitesse et le delai de 0,04 s (voir docs/PHYSIQUE_ECARTS.md section 9).

## v155 (24/12/2026)
- Deux nouveaux panneaux d'affichage, meme fonctionnement que le Billboard (replay partage de la vitrine) : **Billboard_Curved** (triangle a 3 ecrans incurves, maillage d'ecran dedie) et **Billboard_Wide** (panneau simple 8 x 4,5 m sur 2 poteaux). Disponibles dans l'editeur (liste des objets) et places dans le lobby. Outil : tools/build_billboards2.py ; extras/models/billboard_curved.js, billboard_wide.js.

## v154 (23/12/2026)
- Lobby : le Billboard de test est deplace pres du depart (visible depuis le point de depart, devant l'atelier).

## v153 (23/12/2026)
- **Traduction** (extras/lib/sbi18n.js + dictionnaire extras/lib/i18n_en.js) : anglais par defaut, francais si le navigateur est en francais ; bouton FR/EN dans la barre du haut, l'accueil et l'editeur d'animations (choix memorise, ?lang=fr|en pour forcer). Le cadre traduit tous les noeuds texte / attributs (menus, HUD, panneaux de l'editeur, aide) a leur creation, ainsi que alert/confirm/prompt ; SB.t("texte") pour les textes dessines. Les textes restent ecrits en francais dans le code (cle du dictionnaire) ; un nombre dans un texte se note {n} ; regles regex pour les messages composes. Ajouter une langue = un fichier i18n_xx.js. ?i18nlog=1 + SB.i18n.missing() liste les textes sans traduction.

## v152 (23/12/2026)
- Objet **Billboard** (panneau 3 ecrans en triangle, extras/models/billboard.js) : les 3 ecrans montrent le meme replay que l'ecran du haut de la carte des pistes. Dans le lobby : pistes au hasard ; dans un autre niveau contenant un Billboard : replay au hasard du niveau en cours. Vitrine mutualisee dans extras/lib/sbvit.js (une seule iframe, demarree seulement si un ecran existe).
- **Telecabines** : bouton "Telecabine" a cote de "Telesiege" dans le menu des remontees mecaniques de l'editeur (kind:"gondola") ; modele Lift_Gondola, poteaux plus hauts, cabines suspendues a la verticale.
- **Helicoptere** (extras/models/heli.js) : un seul a la fois ; tantot il traverse la piste, tantot il stationne pres du joueur puis repart ; rotor principal et rotor de queue animes. ?heli=0 le desactive.

## v151 (23/12/2026)
- Textures d'effets d'origine branchees (extras/models/fxtex.js, genere par tools/build_fxtex.py, integrees pour le mode file://) : soleil = halo.tga + streak_flare.tga (dazzle additif), flocons = flake.tga, gerbes de neige = particle.tga + grain matto.tga, ombres = genshadow (diffuse), boasha (planche), ridsha (surfeur a pied), reflets additifs envi_soft sur les planches et envi2 sur les bannieres. Non branchees : ground_*00 (les originaux des sols existent deja en JPG), wood, rock00bump, colorshadow, volumetric_alpha (ombres deja precalculees).
- Ecran du haut du panneau des pistes : replays de pistes tirees au hasard (mode vitrine : une page `index.html?showcase=1` dans une iframe invisible rejoue une piste en demo auto, personnage / planche / camera de piste au hasard, et renvoie son image par postMessage ; a la fin, autre piste, autre replay). Desactivable : `localStorage.sb_vit="0"`. Arret des que l'on quitte le lobby.

## v150 (23/12/2026)
- Panneau des pistes : le modele FBX Rosa Khutor (`rk_infopanel`, converti par tools/build_skimap.py en classe de decor `Ski_Map`, web/extras/models/skimap.js, texture integree) remplace le panneau procedural. C'est un objet normal : on le place / deplace / tourne / met a l'echelle dans l'editeur (classe Ski_Map) et le lobby l'utilise ou qu'il soit (a defaut, `L.lobby.map`). La selection des pistes est dessinee sur le panneau du bas a droite ; la camera se cale selon sa taille.
- Half-pipes : le guidage de la DLL (v148) aspirait le surfeur sur la ligne du plan (la formule P*d + D*v n'est un rappel que cote exterieur) ; il ne s'applique plus que cote exterieur, en rappel vers le tube, et proportionnel au pas de temps.
- Stance : le pied avant par defaut (regular / goofy, enregistre depuis l'ecran d'accueil) est memorise (`S.dg`) ; « SWITCH » ne s'affiche que si le pied avant differe du defaut (goofy n'est plus « switch »).
- Lobby : changer de personnage / planche (stick gauche, V, K) ne rechausse plus (la fonction est verrouillee, pas la touche).
- Camera a pied : plus d'inclinaison laterale en courant (le roulis de la camera de jeu est fondu vers la verticale).
- Editeur d'animations : lien corrige (`extras/anim_editor.html`) ; les animations d'origine non reprises par le jeu (tools/build_anims_unmapped.py, extras/models/anims_unmapped.js, jamais chargees par le jeu) sont listees dans un groupe « non mappees ».
- Textures testdata rangees par role (effects/, effects/shadows/, objects/snowcat__envi.png, banner__envi2.png, boards/envi_soft.png, ground/, objects/wood.png) et analyse d'usage : docs/TEXTURES_TESTDATA.md.

## v149 (23/12/2026)
- Lobby : le jeu demarre dans un niveau "Lobby" (`n_lobby`, genere par tools/build_lobby.py), toujours a pied : impossible de chausser. Une "ski map" (panneau en bois, modele procedural : aucun modele de ce nom dans les donnees d'origine) permet de choisir la piste : s'en approcher + Saut (ou Entree) -> la camera se colle a sa face avant, le personnage disparait et reste fige ; fleches / stick / souris pour choisir un pictogramme (cercle vert, carre bleu, losange noir, U, tremplin ; records affiches), Saut / Entree / clic pour partir, Echap pour revenir. Fin de course : bouton "Retour au lobby" (le bouton LOBBY de la barre du haut revient aussi). La liste deroulante des niveaux est conservee. `?lv=<id>` ouvre un niveau directement.
- L'ecran de selection "montagne" (et le massif) est supprime, avec ses donnees (1,6 Mo) et ses outils.
- A pied : le buste penchait vers l'ARRIERE (mesure sur le maillage : tete 0,21 m derriere les pieds a l'arret). Maintenant droit a l'arret, legerement en avant a la marche, nettement en avant en course.
- Textures en double-clic : bouton TEX -> choisir le dossier `textures/` (ou le dossier du jeu) ; les images sont lues, gardees dans le navigateur (IndexedDB) et appliquees a chaque demarrage ; Alt + clic sur TEX revient aux textures embarquees. (En file://, le navigateur interdit la lecture directe du dossier.)
- testdata : tous les TGA convertis dans `textures/testdata/` (ENVI, flocon, flares, ombres de planche et de surfeur, neige, glace, roche...). ENVI.TGA sert de reflet additif aux vitres du ratrac.

## v148 (23/12/2026)
- Saut tap : un saut relache en moins de 0,08 s a une force fixe de 0,7 (DLL, etat 4), au lieu de 0,4 + 0,6 x charge/0,85.
- Collisions d'objets : la planche est une boite orientee (demi-longueur 0,55 m, demi-largeur 0,16 m) testee contre le cercle de l'objet (point le plus proche, normale de ce point), a la place du point avec marge de 0,2 m. Reglage `PX.boite` dans physique.js.
- Half-pipe : guidage de la DLL (FUN_1009d970) : deux plans verticaux (Fixplane_Point des niveaux pipe, `hpWalls` dans level.json via tools/add_hpwalls.py) ; dans la bande 0,7 m interieur / 2 m exterieur, impulsion (-d - vitesse normale) le long de la normale (hjf_p/d = -1). Reglage `PX.guidage`. Le signe de la normale est deduit (vers le centre du tube).
- Chute par impulsion : verifiee contre FUN_10096f60 (deja portee pour les objets : chute au-dela de 10,1 m/s de vitesse normale, titube au-dela de 2,5). Les atterrissages sur le terrain restent des regles d'angle et de vitesse : la DLL n'a pas de critere par impulsion pour eux.
- Atterrissage imminent (FUN_10096d80) decode : equivalent a la preparation de reception existante, pas de changement.
- Docs : BACKLOG_FIDELITE.md mis a jour.

## v147 (23/12/2026)
- Barriere d'avertissement (Varoitus_Aita) : les textures etaient inversees (les pieds en A portaient la texture a lattes, les panneaux celle du pied). Ordre corrige : on retrouve le chevalet noir et jaune.
- Snowcat_2 (ratrac) : le 2e materiau (vitres) est un additif a envmap dont la texture (testdata/ENVI.TGA) n'existe pas dans les fichiers. Remplace par un verre teinte semi-transparent.
- Dirigeable : coque, ailerons, helices et nacelle sont bien rendus (rien de manquant identifie, voir docs/BACKLOG_FIDELITE.md). alpine_pipe : relief coherent avec les objets (mediane 0,13 m) mais les hauteurs d'objets du fichier sont trop perimees pour trancher plus.
- docs/BACKLOG_FIDELITE.md : liste des ecarts restants avec le jeu d'origine.

## v146 (23/12/2026)
- Organisation : separation vanilla / extras. Tout ajout (editeur, ecran d'accueil, 2e montagne `levels_n`, massif, editeur d'animations, clips custom) est deplace sous `web/extras/` ; la racine de `web/` ne contient plus que le jeu d'origine et son moteur. Manifeste : `docs/VANILLA_VS_EXTRAS.md`. Chemins mis a jour (index, outils, docs).

## v145 (2026-12-23)
- Écran d'accueil (`lib/sbhome.js`) au lancement : choix du personnage, de la planche et du pied avant par défaut (Regular / Goofy) avec aperçu 3D ; choix gardés (sb_char, sb_board, sb_stance) ; `?nohome=1` pour le sauter. Le pied avant choisi s'applique à chaque départ.
- Décor moins facetté : les objets déformés (rochers fondus dans le relief) retrouvent des normales lissées par angle au lieu de facettes plates, et les petits objets (Rock, Arch, rampes, bâtiments... jusqu'à 700 faces) sont subdivisés une fois (PN-triangles) pour le rendu seulement ; les collisions gardent le maillage d'origine. `?notess=1` pour désactiver.

## v144 (2026-12-23)
- Pistes : départ, tracé et arrivée recalés depuis les fichiers d'origine (`tools/fix_start_finish.py`) : départ = première Player_Start_Location, tracé IA prolongé du départ du joueur jusqu'au Finish_Point ; la couleur de piste en surimpression suit ce nouveau tracé. Cause du décalage de la bannière d'arrivée : l'arrivée se déclenchait dès l'indice de trace `length-3` (4 à 15 m avant la bannière) ; elle se déclenche maintenant au franchissement du plan de la ligne (Finish_Point).
- Village facile : le tablier d'un pont n'est plus un sol pour un surfeur plus d'1,2 m en dessous (on passe dessous au lieu d'être catapulté) ; on peut toujours rouler dessus.
- Enfoncement de la planche : l'enfoncement « poudreuse » ne tient plus compte de la glace ni des pavés/asphalte (carte de poudreuse peinte sous ces matériaux).
- À pied : déchaussage possible après l'arrivée (U) ; course : genoux moins arqués, buste plus penché ; à l'arrêt : pieds en canard (±15°).
- Écran montagne : version affichée en bas à droite.
- Nouvelle page `anim_editor.html` (bouton ANIM) : éditeur d'animations de personnage par clés (voir docs/EDITEUR_ANIMATIONS.md) ; le jeu charge `models/anims_custom.js`.

## v143 (2026-12-23)
- Niveaux « vanilla » (extraits du jeu) : plus d'anneaux verts de checkpoint ni de compteur « Checkpoint x/y » (inventés par le prototype, absents de l'original) ; conservés pour les niveaux n_*, alpine_test* et personnalisés.
- Animation : à la réception d'un saut dont la rotation n'arrive pas dans l'axe, seules les jambes (et la planche) pivotent pour se remettre dans l'axe ; le torse suit juste après.
- Traces sur la neige pour les rivaux (IA) et les replays/fantômes (même rendu que le joueur).
- Jet de neige derrière la planche au décollage d'un saut (proportionnel à la vitesse et à la qualité de neige).
- Éditeur : onglet « Clôtures » : poser / déplacer / insérer / supprimer des points, choisir parmi toutes les pièces Fence_Mesh (bois, grillages, murs, tunnels, banderoles sponsors…), motif multi-pièces, hauteur/longueur/profondeur, annuler/refaire ; rendu et collisions reconstruits à chaud.

## v142 (2026-12-23)
- Ponts (Bridge_*, Silta, Kivisilta) : le tablier est maintenant un sol sur lequel on glisse (avant, on passait dessous), les garde-corps sont des parois. Forest moyen : le pont de la piste est franchissable.
- Tunnels ferroviaires (clôtures 13 à 16, Forest moyen) : parois à collisions, sans le sol ni le toit.
- Recherche dans le code d'origine : pas de calcul d'écartement des pieds (voir 9.28), `foot_offset` est un décalage vertical de la sonde de pied.
- Changement de personnage (V) vérifié : physique (masse, impulsion de saut) et modèle rechargés.

## v141 (2026-12-23)
- Personnages : le fichier de configuration (`uniform_scale`, `board_offset`, `board_scale` de plrcnf.txt) est enfin utilisé : tailles réelles de chaque personnage, planche mise à l'échelle et recalée sous les pieds.
- Switch : une réception en marche arrière devient directement un switch et garde l'orientation à la réception.
- Déchaussé : le personnage regardait vers l'arrière (régulier et switch) ; il marche maintenant face au sens de la marche, la caméra TPS derrière lui.
- Déchaussé : caméra libre sur le second joystick de la manette (se recentre derrière le personnage après 1,5 s de repos).
- Documentation : sections 9.26 et 9.27 de REVERSE_ENGINEERING.md.

## v140 (2026-12-23)
- Cartes de materiaux : un defaut de decodage de `Material_Map.bin` est corrige. Dans le DLL (FUN_1009bd30 et les classes de cases), une case uniforme renvoie `[poids1 = 255, poids2 = 0, materiau1, materiau2]` ; le convertisseur la lisait `[poids, A, B]`, donc toutes les cases pleines de roche (et de glace, d'asphalte, etc.) etaient lues comme le materiau 0 (neige). Les cases a 256 poids avaient aussi les deux quartets de materiau inverses (le poids va au quartet BAS). Il n'y a aucun seuil ni formule de correction dans le DLL : le melange est `poids1 x player_fall(m1) + poids2 x player_fall(m2)`, au pixel le plus proche, compare a 0,8. La chute sur la roche etait donc trop rare dans le proto (le coeur des rochers comptait pour de la neige).
- Les 4 calques de sol (`sol_friction.png`, `sol_materiaux.png`, `sol_poudreuse.png`, `sol_urbain.png`) de tous les niveaux (cote `levels/` et `levels_n/`) sont regeneres par `tools/fix_matmap.py`. La carte de frottement est maintenant en pleine resolution (1 pixel = 1 m d'origine, avant : 1 pixel sur 2) et retournee au plus proche voisin (avant : interpolation bilineaire des indices de materiau, ce qui fabriquait de faux indices aux bords). Avec `meta.gsh = [-0,5, 0,5]` la lecture est exactement celle du DLL.
- `?gsh=` reste disponible mais ne devrait plus etre necessaire.

## v139 (2026-12-23)
- Personnage moins facette : son maillage etait ombre face par face a chaque image. Chaque coin prend maintenant la moyenne des normales des faces voisines (angle < 60 degres), recalculee a chaque pose. Actif par defaut ; `?rsmooth=80` pour lisser davantage, `?flat=1` pour l'ancien aspect facette. La planche garde ses facettes.

## v138 (2026-12-23)
- Rendu moins facette des objets : deux options dans l'adresse. `?smooth=80` (angle en degres, 55 par defaut) : les normales des faces voisines sont moyennees jusqu'a cet angle, donc les rochers et sapins s'arrondissent. `?csmooth=1` : les couleurs de faces sont aussi moyennees aux sommets partages (interpolation facon Gouraud). `?flat=1` reste l'ancien aspect facette. Rien ne change par defaut.

## v137 (2026-12-23)
- Etat "en l'air" fidele a la DLL : le saut / la reception ne se declenchent que si le surfeur est sans contact et a plus de 3 m du sol (corps = planche + 1,1 m, soit ~1,9 m de planche), ou, pour un saut volontaire, a plus de 0,3 m. Les petites bosses a pleine vitesse (accroupi ou non) ne jouent plus l'animation de saut ni de reception et ne font plus les verifications d'atterrissage.
- Chocs contre les obstacles (seuils de la DLL) : chute seulement si la vitesse normale de choc depasse ~10 m/s (avant : 5 m/s de vitesse horizontale et 62 % de face) ; entre 2,5 et 10 m/s le surfeur titube (clips tumble_front/back/left/right, une fois) ; en dessous, simple ralentissement.
- Chute sur roche : verifie, c'est bien a haute vitesse (> 8 m/s) sur un materiau roche (poids > 0,8), comme deja implemente. Documente en 9.24.

## v136 (2026-12-23)
- Correctif majeur des rebonds : au sol, la vitesse etait reconstruite dans le repere (normale, cap, lateral) avec une composante normale lue apres la copie de la normale, donc toujours egale a 1 m/s vers le haut. Le surfeur etait donc propulse hors du sol a chaque pas, meme sur une pente reguliere. En mode PHYS la vraie vitesse normale est conservee et c'est le contact a 4 points qui la retire. Mesure sur trois niveaux : de 10 a 18 decollages par 8 s avant, 0 a 2 apres (decollages reels sur les cretes).
- Contact : la planche est inclinee comme le terrain pour tester les 4 points (sans cela le point amont s'enfoncait de 0,5 m x pente).
- Le mode hors PHYS garde son comportement d'origine (composante normale a 1 m/s).

## v135 (2026-12-22)
- Fondu des jambes de la DLL : poids = rampe lineaire de la hauteur du corps au-dessus du terrain (1,1 m + hauteur de la planche) entre fall_air_blend_start_height (1 m, poids 0) et fall_air_blend_end_height (3 m, poids 1), lisse de 0,1 par pas de 10 ms. Il melange la pose de virage au sol avec la pose jambes tendues (on_air) : quand la planche monte (bosse, petit saut) les jambes s'allongent. La suspension visuelle de la v133 est conservee en plus.
- Reglages : `fonduHMin`, `fonduHMax`, `fonduGain` dans physique.js.
- Documentation : docs/REVERSE_ENGINEERING.md 9.23 (contact a 4 points, +0x398, offsets de config).

## v134 (2026-12-22)
- Contact au sol porte de la DLL (FUN_1009c250) : la planche touche le terrain par 4 points (nez, talon, deux carres). Penetration tolérée jusqu'a 0,1 m (plafond 0,2 m) : en dessous, la vitesse normale est retiree a hauteur de 10 x penetration par pas ; au-dessus, le point est repousse de (penetration - 0,1). Les corrections des 4 points sont moyennees, appliquees a 80 % et la vitesse est recalculee depuis le deplacement, comme dans l'original. Plus de ressort de jambe artificiel ni de collage force au sol.
- Etat "en l'air" : il faut 12 pas (0,12 s) sans aucun contact avant de quitter le sol, ce qui evite de rejouer atterrissages et figures a chaque petite bosse.
- Limite connue : sur certains profils le relief du terrain fait encore decoller le surfeur ; le fondu d'animation des jambes pilote par la distance corps-terrain (+0x398) n'est pas encore branche, il manque ses coefficients dans la DLL.

## v133 (2026-12-22)
- Suspension des jambes (d'apres ta video du jeu d'origine : le haut du corps reste stable, la planche suit le terrain, les jambes se plient et s'etendent) : le torse est une masse sur ressort amorti attachee a la planche, soumise a son acceleration verticale (bosses, creux, receptions). Les vertex sont deformes avec le poids de la hauteur : les pieds restent sur la planche, tout ce qui est au-dessus de la hanche suit le corps. La camera suit le corps, pas la planche. Reglages dans `physique.js` : `suspGain` (0 = aucune), `suspMax` (0,22 m), `suspOmega`, `suspZeta`.

## v132 (2026-12-22)
- Physique PHYS : le surfeur rebondissait en permanence avec la tolerance de 0,1 m (v131). Les jambes sont maintenant un ressort amorti : extension max 0,3 m (`toleranceDecollage`, reglable par `?tkh=`), raideur `jambeK`, et les petites vitesses normales (< `jambeVmax` 2 m/s) sont absorbees ; au-dela (vrai tremplin, rocher) on decolle. La planche est rigide : elle enjambe les creux (points nez/talon/carres, `planchePointes`/`plancheCarres`). Pas encore de suspension visuelle du haut du corps (voir la video de reference).

## v131 (2026-12-22)
- Cartes de materiaux : decalage d'une demi-case corrige. Le DLL (FUN_10050b40/10050c60) lit les cartes au pixel le plus PROCHE (`ROUND(x / etendue * largeur)`, pixel j centre en x = j m), alors que nous prenions le pixel qui contient le point (centre en j + 0,5). Toutes les couches (materiaux, masque, poudreuse, urbain, friction, neige) sont decalees de (-0,5 m ; +0,5 m) en x et z du repere web, via `meta.gsh` (niveaux d'origine et convertis, `tools/set_gshift.py`). Les ombres, pistes et densites gardent leur calage. Reglage fin : `?gsh=dx,dz` (metres, s'ajoute) ; `?gsh0=1` supprime le decalage d'origine.
- Physique (mode PHYS) : tolerance de decollage ramenee a 0,1 m (valeur du DLL) et plus aucun rappel vers le sol : le surfeur suit une trajectoire balistique et decolle sur les cretes, au lieu d'etre colle au terrain.
- Collisions legeres sur les rochers : chaque cercle de collision garde desormais la normale de la face du maillage (composante verticale). Un choc sur une face inclinee reflechit la vitesse sur la normale 3D, sans rebond : le surfeur monte la face et decolle comme sur un tremplin ; au-dela de 41 degres de pente (`rampeNy`) il n'y a plus de chute par choc de face, et sur les faces moyennes le choc est amorti. Reglages dans `physique.js` (`rampeMini`, `rampeNy`).

## v130 (2026-12-22)
- Barrieres visibles reintegrees dans les 17 niveaux d'origine (704 splines `Fence` avec `safety_spline = 0`, retirees en v35 sous forme de boites orange) et dans leurs copies `n_*`. Les pieces sont les vrais modeles `Fence_Mesh` (62 maillages : clotures bois/grillage/filet, murs de roche, bannieres sponsors, murs d'arbres, batiments du village, poteaux, rails...), convertis par `tools/build_fences.py` (classes `FM<idx>` dans `web/models/props.js`, textures dans `ptex.js`, fusion par `tools/merge_fences.mjs`). Donnees ajoutees par `tools/add_fences.py` dans `level.json` : `fences[]` = `{h, w, d, safe:0, i:[indices], p:[[x,z]...]}`.
- Pose identique au DLL (FUN_1001f6d0 / FUN_1001f940 / FUN_1003fc80) : B-spline cubique uniforme par les points de controle, pieces enchainees dans l'ordre de `trimesh_idx_list`, chaque piece etiree sur la longueur de son modele x `width`, decalage `spline_length_offset` x `width` entre pieces, sommet = point de la courbe + normale x (z x `depth`), hauteur = relief sous le sommet + y x `height`. `?nofence=1` les masque. Non reproduits : variations aleatoires, fondu de couleur `gradient_blend_height`.
- Colliders : cercles le long de la tranche des pieces (entre 0,35 et 2 m au-dessus du relief), sauf rails, tunnels, grottes, cables et surfaces plates. Controle : la ligne de reference de chaque niveau ne traverse presque jamais un collider de barriere (3 points sur 2000).
- Premiere montagne = niveaux d'origine sans ajout : plus de decor genere (arbres, buissons et rochers semes) sur les 17 niveaux d'origine ; `?decor=1` le remet. Modele `Tolppa` (poteau a feu, 50 exemplaires sur Special) ajoute.
- Reste : Special (cartes TGA du relief absentes de toutes les archives), fondu de couleur des pieds de barriere.

## v129 (2026-12-22)
- Niveaux d'origine strictement inchanges : les valeurs par classe ne s'appliquent qu'aux niveaux dont `meta.classDef` est vrai (futurs niveaux, clones de la seconde montagne). L'editeur ecrit des valeurs explicites pour les objets qu'il cree.
- Parametres partages par classe : `melt_height` et decalage vertical par defaut = mediane des objets livres (`tools/build_class_defaults.py` -> `web/lib/class_defaults.js`). Un objet n'a qu'a donner [classe, x, y, z, echelle, yaw] ; les valeurs propres a l'objet (champs 6 et 8) priment quand elles existent. L'editeur ecrit la valeur de la classe dans les objets qu'il cree.
- Retrait de l'experience `?rawm=1` (infirmee) et de `models/mt.js`.

## v128 (2026-12-22)
- Deformation du bas des maillages (melt d'origine) activee par defaut, en mode 1 (melt en metres apres mise a l'echelle), valide visuellement. `?deform=0` la coupe, `?deform=2` donne l'autre interpretation (unites du modele). Cout : un maillage par objet concerne (environ 240 sur Alpine Easy) au lieu d'une instance.

## v127 (2026-12-22)
- Decouverte dans la DLL : `FUN_10132480` deforme la geometrie. Le "melt" d'origine ecrase le bas du maillage sur le relief (sommets sous `melt_height` : mis a cette hauteur puis tires vers la hauteur du terrain en (x,z) avec le poids 1 - h/melt ; sommets sous l'origine : colles au terrain en gardant leur profondeur). Experience `?deform=1` (melt en metres monde) ou `?deform=2` (melt en unites du modele, avant echelle). Un maillage par objet concerne (melt > 0). Details dans docs/REVERSE_ENGINEERING.md 9.18.

## v126 (2026-12-22)
- Calibrage des rochers seuls (Rock_*, Boulder, Rock_Wall) : `?rdy=-1` (metres, decalage fixe) et `?rks=-0.2` (metres par unite d'echelle, donc proportionnel a la taille de l'objet), cumulables. Sans effet sur arbres et panneaux. `?rawm=1` n'a rien corrige : le pivot des modeles n'est pas en cause.

## v125 (2026-12-22)
- Experience `?rawm=1` : hypothese "le moteur ignore la matrice de noeud 3ds max (pivot) des modeles" ; les modeles sont alors utilises bruts, ce qui decale chaque objet proportionnellement a son echelle (rochers, blocs, arches enterres ou remontes). Table `web/models/mt.js` produite par `tools/build_models.py` (`mt.json`). Par defaut : inchange.

## v124 (2026-12-22)
- Correction du miroir gauche/droite a la source (remplace le miroir d'affichage de la v123) : tous les niveaux (16 + 19 convertis), les modeles de decor, les cartes et les lumieres sont retournes en x ; le personnage est en miroir lateral par defaut. Le moteur n'a plus aucun miroir de vue ni inversion de direction. Details dans docs/REVERSE_ENGINEERING.md 9.17.
- Les anciens exports de l'editeur (sans `meta.mirrored`) et les fantomes enregistres avant cette version sont en miroir.

## v123 (2026-12-22)
- Correction du miroir gauche/droite : les donnees d'origine sont en repere direct (x droite, y bas, z avant). Le passage a y haut sans inverser un axe retournait toute la scene (niveaux, modeles, personnages) ; des textures (panneaux, fleches, bannieres) avaient ete retournees a la main pour compenser. Correction unique a la vue : projection de la camera principale retournee en x, sens des faces inverse pour cette camera seulement (ombres inchangees). Les donnees, les modeles et la physique restent dans le repere d'origine.
- Consequences : direction clavier/manette/tactile inversee dans le repere physique (a l'ecran, droite = droite), correctifs de textures a la main desactives, skybox retournee dans le monde (elle reste lisible), mini-carte retournee, deplacement de la camera de l'editeur (souris et lateral) inverse. Le menu massif et l'apercu de l'editeur gardent leur propre rendu.
- `?mirror=0` rend l'ancien comportement pour comparer.

## v122 (2026-12-21)
- Pose des objets : verification que le maillage visible du relief colle a la hauteur de pose (ecart median 0,001 m). Nouveau reglage `?objdy=` (metres, negatif = plus bas) pour calibrer l'ecart de hauteur observe par rapport au jeu original sur Alpine ; defaut 0. Le DLL ajoute un decalage de monde (x,z) lu dans une variable d'execution (0x101d540c/10, BSS), pas encore determine.

## v121 (2026-12-21)
- Mobile (ecrans tactiles) : mode allege par defaut, sans antialiasing, pixel ratio 1 (au lieu de 1,5) et maillage du relief ~3x plus leger sur les niveaux convertis. `?hq=1` restaure le rendu complet. Mesure v115 vs v120 : memes appels de rendu et triangles sur Alpine/Forest Facile, pas de regression geometrique ; le cout venait surtout de la resolution et de l'antialiasing.

## v120 (2026-12-21)
- Seconde montagne : bouton « Montagne : niveaux d'origine / niveaux convertis » dans le menu massif. La seconde liste les niveaux convertis au format normalise (ids n_<id>, dossier web/levels_n/, 16 niveaux : Alpine/Village/Forest x3, Practice, rampes et half-pipes x3). Special et les niveaux de test ne sont pas convertis.
- Format normalise (format 3, docs/FORMAT_NORMALISE.md) : 1 texel = 1 m pour toutes les couches (0,5 m pour les half-pipes Forest/Village), relief en texture 16 bits a constantes fixes (m = v/16 - 2048), lecture B-spline d'origine cuite dans la texture, objets sans y (origine du modele a relief + offset), pas de murs de bord ni de decor genere. Chargeur : meme code que les autres niveaux (aucune branche d'echantillonneur) ; seul le maillage visuel s'adapte (pas >= 2 m sur les grands niveaux), la physique lit la texture a 1 m.
- tools/convert_norm.py (nouveau). Verification : hauteurs du moteur originaux vs convertis sur 3000 points interieurs, ecart moyen < 0,03 m (p99 < 3 m, Village Easy 5,5 m), half-pipes 0,03 m ; aucune erreur console sur les 16.
- Menu : les niveaux convertis sont aussi dans la liste deroulante de niveaux ; l'export de l'editeur conserve le format 3.

## v119 (2026-12-21)
- Rampes et pipes revalides depuis les fichiers d'origine (Resource_Config, .bin, height_delta.bin, Object_Data) : le delta (k = taille de case = 1/binary_map_scale) manquait sur alpine_pipe (k=1), forest_pipe (k=0.5) et forest_ramp (k=2) ; ajoute. Controle : cameras/departs de forest_pipe a 0,03 m d'ecart median (6 points sur 6) ; objets de forest_ramp 86/115 a +-1,5 m (k=2) contre 52 sans delta ; alpine_ramp 38/82 (k=2). Hauteurs de depart du moteur a ~1 m du relief calcule sur les six niveaux.
- Les six niveaux (alpine/forest/village pipe et ramp) passent en meta.sampler='bspline' (meme echantillonneur que le jeu d'origine). Aucun replay n'existe pour ces niveaux (dossier replays vide) : validation par objets, cameras et departs seulement. alpine_pipe n'a que 10 points de controle (peu fiable).

## v118 (2026-12-20)
- Pose des objets d'origine : origine du modele au relief en (x,z) + offset.y, rotation `quat` du fichier telle quelle (FUN_100d38c0). Suppression pour les objets d'origine de l'appui sur la pente (groundLow, seat), de l'abaissement de la base des modeles (Tree_Fir_2, Bridge_Small, Train_Car_Log...) et de l'alignement des rochers a la normale (leur quat est yaw seul : tilt median 0 deg). Decor genere (scatter) inchange. `?pose=proto` rend l'ancienne pose pour comparer. tricnf.txt (maillage, echelle, LOD) ne contient aucune info de pivot ; offset.x/z toujours nuls sur les 10947 objets.

## v117 (2026-12-20)
- Placement des objets : le code d'origine replace automatiquement les objets. Supreme_Game.dll FUN_100d38c0 calcule la position d'un objet comme (x+offset.x, hauteur du relief en (x,z) * echelle verticale + offset.y, z+offset.z) : le y du fichier Object_Data.txt est ecrase (sauf avions, zeppelins, helicopteres, gardes tels quels). Les hauteurs perimees du fichier (jusqu'a 70-85 m sur Alpine Easy apres z=2100, 158 arbres) n'ont donc aucune incidence dans le jeu d'origine ; le relief, lui, est exact le long du chemin (rider a 0,5-1 m au-dessus du relief sur tout le replay).
- Moteur : tous les objets sont poses au sol (OBJY=0 par defaut, ?objy=1.5 rend l'ancienne regle) ; les bannieres suivent le relief + offset au lieu de y fichier + offset (doublon).

## v116 (2026-12-20)
- Forest : formule du relief retrouvee et exacte, sans constante : hauteur = (1600/255)*profil + (100/255)*detail + 4*delta (profil Forest_M.tga bilineaire, 1 pixel = 8 cases, meme decalage d'une case + lissage B-spline que les .bin). 756 objets sur 1971 tombent a +-0.5 m du relief (360 avant), medianes d'ecart ~0 sur les 3 difficultes. Coefficients = pixel_size x plage / 255 (plage profil 400, detail 25).
- Format unifie : chaque level.json declare `meta.sampler` ('bspline' ou 'bilinear') et `meta.edge_walls` ; plus aucune liste de niveaux en dur dans le moteur. Les murs de bord restent actifs (edge_walls=true) et se retirent par niveau pour l'open world.
- Couches deja lisibles : relief.png (16 bits), sol_*.png, ombres_*.png ; delta integre au relief a la conversion.

## v115 (2026-12-20)
- Alpine Medium et Hard : ils n'avaient AUCUNE donnee de sol (ni carte de materiaux, ni frottements, ni ombres) ; la roche venait d'une heuristique de pente. Leur Resource_Config pointe pourtant vers les fichiers d'Easy (Material_Map.bin, Land_Materials, alpine_easy.bin, height_delta.bin). Ils recoivent maintenant les memes cartes de sol qu'Alpine Easy (outil : tools/share_alpine_ground.py). Les ombres propres a Medium sont identiques a 99,8 % a celles d'Easy.
- Verification de l'alignement materiaux / relief sur Alpine Easy avec les replays d'origine : en decalant la carte de materiaux, la part de roche sous le coureur est minimale a decalage 0 (3,4 % ; 11 % a 4 m de decalage, 60 % au pire) ; l'interpretation du poids (255 = 100 % materiau A) est la bonne (l'inverse mettrait 55 % de roche sous le trace). Pas de decalage a corriger : le jeu d'origine passe lui aussi sur ~3 % de roche (vitesse inchangee sur roche).
- Trace IA : roche sous le trace 2,3 % (Easy) / 1,2 % (Medium) / 3,1 % (Hard), conforme aux replays.

## v114 (2026-12-20)
- Village : la rampe (village_ramp) recoit le delta d'origine (k = 2, meme config que la rampe Alpine) ; village_ramp et alpine_ramp passent aussi par la lecture B-spline decalee d'une case comme les autres niveaux .bin (objets a < 0,5 m de la rampe Alpine : 14 -> 32 avec le decalage ; Village : 7 -> 9).
- Village, etat complet : Easy/Medium/Hard (k = 4), Practice (k = 2), half-pipe (k = 0,5) et rampe (k = 2) ont le delta ; verification par objets : Easy 251 -> 402 objets a < 0,5 m, Hard 63 -> 97, Medium 742 -> 786. Le reste des objets Village est a l'ancien etat du terrain (meme phenomene que sur Alpine/Forest).
- Preuve plus faible pour la rampe Village : 33 objets seulement sont sur des cases modifiees ; l'ecart median passe par zero entre k = 1 et k = 2.

## v113 (2026-12-20)
- Forest Easy/Medium/Hard : relief reconstruit avec les vrais coefficients au lieu de mes estimations. hauteur = 6,24 x profil (Forest_M) + 0,392 x detail (Forest_D) + 1,75 + 4 x delta (height_delta.bin), avec le meme decalage d'une case et le meme lissage B-spline que les autres niveaux. Avant, le detail etait 4 fois trop faible (0,098), le delta absent, et Medium/Hard etaient ~115 m trop hauts par rapport aux objets.
- Ajustement par regression robuste sur les hauteurs d'objets (672, 639, 660 objets), coefficients stables d'un niveau a l'autre : profil 6,22 a 6,25 ; detail 0,37 a 0,38 ; delta 3,7 a 4,0 (4 = taille de case, comme Alpine/Village). Le profil n'est PAS multiplie par 500/450 sur Medium/Hard (la plage de profil ne change pas le coefficient mesure). Pres de la piste le delta a k=4 est le meilleur sur Medium et Hard (Hard : 26 a 50 objets a < 1,5 m).
- Objets a < 1,5 m du relief : 17 / 0 / 0 avant ; 188 / 227 / 223 apres (Easy / Medium / Hard). Mediane de l'ecart objet - relief : -18 / -115 / -116 m avant, ~0 apres.
- Reste inconnu : Special (TGA absentes du dossier de travail), rampes et half-pipes Forest.
- Outil : `tools/rebuild_forest_relief.py` (conversion seulement, deja applique).

## v112 (2026-12-20)
- Relief : la couche `height_delta.bin` d'origine est maintenant appliquee (elle manquait depuis le debut : c'est ce qui donnait des reliefs trop ecrases sur Alpine). Le moteur lit hauteur = brut - k x delta, avec k = taille de case (4 m Alpine/Village, 2 m Practice et rampe Alpine, 0,5 m half-pipe Village). Alpine Easy/Medium/Hard : jusqu'a +-320 m de modelage local (falaises, creux, bosses).
- Preuves independantes : (1) replays d'Alpine Easy : ecart surfeur - relief = -4,05 x delta (correlation -0,94 sur les cases modifiees) ; (2) objets : le nombre d'objets poses exactement sur le relief (< 0,5 m) passe de 251 a 402 (Village Easy), 88 a 154 (Practice), 63 a 97 (Village Hard), 742 a 786 (Village Medium), et le pic est net a k = taille de case (testee 0 a 8).
- Valeurs hors de la plage declaree {100,-100} du fichier (parasites dans un coin de carte) ignorees. Non traites : Forest et Special (relief reconstruit depuis les TGA, k non verifiable), autres rampes et half-pipes.
- Outil : `tools/apply_height_delta.py` (conversion seulement, deja applique aux fichiers du jeu).

## v111 (2026-12-20)
- Checkpoints : retour aux 2 points de passage d'origine par piste (Check_Point_1 et Check_Point_2 de Object_Data.txt ; pour Alpine Easy (486,676) et (497,1612)). Les 6 autres par piste avaient ete ajoutes par moi en v36 (aucun equivalent dans le jeu d'origine) ; ils sont retires sur les 13 niveaux concernes.
- Audit du zip Alpine Easy d'origine : fichiers de terrain, objets, materiaux, ombres, IA identiques a nos sources ; ecarts restants connus : 6 cloches visibles (Fence, safety_spline=0) non reprises, 12 Player_Start_Location (le proto n'en utilise qu'un), murs de bord ajoutes par raiseEdges (absents de l'original).
- Mesure : AI_Path_0 = Replay_0 sous-echantillonne ; les replays donnent une verite terrain de vitesse (moyenne ~84 km/h, pic ~124 km/h sur Alpine Easy).

## v110 (2026-12-20)
- Objets : la hauteur d'origine du fichier (`Object_Data.txt`, `loc` y) est de nouveau utilisee quand elle colle au relief corrige (ecart <= 1,5 m, reglage `?objy=1.5`, `?objy=0` = tout poser au sol comme en v109). Sinon la pose au sol reste. Avec le relief corrige, la hauteur du fichier est exactement celle du terrain pour 63 % des objets de Village Medium (85 % des sapins, ecart 0,00 m) : c'est la preuve que la fonction de hauteur est maintenant juste, et que ces objets etaient mal poses par la pose « au point le plus bas de l'emprise ».
- Mesure : ecart residuel de decalage du relief par rapport aux objets = (0, 0) m sur les 6 niveaux Alpine / Village. Alpine : seulement 5 % des objets ont une hauteur de fichier egale au relief (61 % sont plus de 6 m au-dessus, jusqu'a 90 m a l'arrivee) : les hauteurs du fichier y sont perimees, la pose au sol reste utilisee.
- Doc : section 9.12 de `docs/REVERSE_ENGINEERING.md`.

## v109 (2026-12-20)
- Heightmap decalee d'une case : la fonction de hauteur du DLL (FUN_100c8e30, utilisee par FUN_10014200) lit le .bin par une B-spline cubique avec u-2 et 4 appuis i..i+3, donc l'echantillon k est centre en (k+1) x pas, et non en k x pas. Le relief etait donc 4 m trop haut en x et z (2 m sur Practice) par rapport aux objets, a la piste et aux cartes de materiaux, et plus pointu que l'original (noeuds = (h[c-2]+4h[c-1]+h[c])/6 par axe). Corrige pour les niveaux .bin (alpine, village, practice) ; confirme par la pente laterale sous la ligne de piste (Alpine 2,57 -> 1,68, Village 1,12 -> 0,87).
- Non touche (non verifie) : Forest et Special (heightmap reconstruite depuis les TGA), tremplins et half-pipes.
- Doc : section 9.11 de `docs/REVERSE_ENGINEERING.md`.

## v108 (2026-12-20)
- Direction a la manette : la DLL (Supreme.exe 0x40e9c0) copie l'axe sans rampe ; le proto n'applique plus la rampe supposee de 0,1 (reglage `rampeManette` = 1, instantane). Le clavier garde 0,03 par pas.
- Docs : `docs/EXE_ANALYSE.md` (entrees clavier / manette / souris, modes de jeu, fichiers lus, inconnues) ; `tools/exedis.py` pour relire une fonction de l'exe.

## v107 (2026-12-19)
- Direction au clavier : la rampe d'entree vient du vrai code (Input::Update du clavier, Supreme.exe 0x40e1f0) : la direction approche la cible de 0,03 par pas de 10 ms (0,33 s pour 0 -> 1), sans dependance au bas. Manette et tactile gardent l'ancienne rampe (0,1). Reglage `rampeClavier` dans physique.js.
- Docs : section 9.10 (classe d'entree clavier du jeu d'origine).

## v106 (2026-12-19)
- Virage : le regulateur de couple de la DLL (turning_factor x masse x direction x courbe de vitesse, accumulateur x0,95, inertie masse/12) etait deja porte ; il continue maintenant de s'appliquer en l'air tant que la hauteur au-dessus du sol est <= `on_air_height_limit` (3 m) hors saut declenche (FUN_10095f40 garde l'etat normal sous 3 m).
- Half-pipes : prise de carre `halfpipe_board_canting_friction_coeff` 0,75 / `halfpipe_board_friction_coeff` 1 et vitesse de reference 16 / facteur 0,002 (au lieu de 0,5/0,5 et 20/0,001), pour les niveaux *_pipe.
- Docs : section 9.9 (cartographie des lecteurs de config).

## v105 (2026-12-19)
- Chute sur la roche (DLL FUN_10098360) : au sol, si le poids `player_fall` (melange des 2 materiaux sous le surfeur) depasse 0,8 et que la vitesse depasse `rock_fall_speed_limit` (8 m/s), le surfeur tombe. Auparavant la roche ne changeait que les frottements. Reglage `chute.rocheVitesse` dans physique.js.
- Docs : `binary_map_scale` corrige (echelle verticale nette = facteur x espacement = 1), `rigid+0x394` = |v|, `+0x398` = hauteur au-dessus du sol.

## v104 (2026-12-19)
- Terrain : en mode PHYS, la normale du sol est le gradient analytique du Catmull-Rom (hauteur + gradient, comme FUN_100ca9f0 du DLL) au lieu de differences finies a +-2 m. Verifie : ecart < 0,005 deg avec une difference finie de 1 cm ; l'ancienne methode s'ecartait jusqu'a 9 deg de la vraie pente. Les rampes gardent les differences finies.
- Micro-relief procedural (bosses de quelques cm, 4,5 et 8 m) desactive par defaut : il n'existe pas dans le jeu d'origine et, avec la pente exacte, il coutait ~5 km/h de moyenne (50 km/h au lieu de 66 a 15 s sur Forest Facile). `?micro=1` le remet.
- Mesure Forest Facile (pilote auto, sans micro-relief) : debout 111 km/h maxi, 80 km/h de moyenne ; accroupi 130 / 86 km/h, 0 chute.

## v103 (2026-12-19)
- Poussee a l'arret alignee sur le DLL (mode PHYS) : `start_push_speed_limit` vaut 9,7 m/s et `start_push_impulse_speed` 5,5 m/s dans plrgencnf.txt (2,5 et 4,5 ne sont que les valeurs par defaut du constructeur). Une poussee = +5,5 m/s le long du cap, 0,5 s apres le debut, repetee tant que le bouton est tenu et que la vitesse < 9,7 m/s. Plus de plafond 5,5 m/s a plat / 50 km/h en pente, plus de modulation par la pente, plus de coupure par le joystick bas. Le mode classique garde l'ancienne poussee.
- docs/REVERSE_ENGINEERING.md : nouvelle section 9.7 (resume de toutes les decouvertes physiques v96-v103) et correction de la ligne « terrain bilineaire » (le DLL fait du Catmull-Rom).

## v102 (2026-12-19)
- Prise laterale : le facteur materiau est maintenant celui du DLL. FUN_1009bdc0 melange `direction_friction_factor` des deux materiaux de la case (poids de Material_Map) ; il multiplie la force laterale. Les niveaux le lisaient deja (level.json ground.mats[2]) mais le proto l'ignorait et utilisait un facteur neige/glace maison (`gripNeige`, `gripGlace`, retires du mode PHYS). Valeurs : neige 1,2 ; poudreuse 1,2 ; glace 0,3 ; roche 2 ; asphalte 1,8 ; beton 0,7 (table de secours dans physique.js, 3e valeur).
- Accroupi : `squat_speed_limit` (12 m/s) est enfin utilise. Dans FUN_10095f40 (etat « glisse »), l'indicateur d'accroupi (this+0x38) est recalcule a chaque pas : bouton accroupi tenu, frein relache, vitesse > 12 m/s. Il agit sans lissage sur la traînee fluide (x0,5) et la direction (x0,4). Le proto utilisait un seuil de 5 m/s et un lissage de 1/8 s (qui reste pour la pose seulement). Pilote auto accroupi sur Forest Facile : 130 km/h maxi, 86 km/h de moyenne (rivaux d'origine : 87).
- `binary_map_scale` : conclusion dans docs/PHYSIQUE_ECARTS.md section 8 (pas une echelle de hauteur ; lecteur mort).

## v101 (2026-12-19)
- Prise laterale alignee sur le DLL (FUN_10098360) : force = -(0,5.sin(inclinaison)+0,5) x 3,3 x courbe(vitesse) x masse x v_laterale x echelle de direction x facteur materiau. Verifie : la courbe de vitesse (FUN_1009bc40) est un segment lineaire borne identique au proto (17 -> 60 m/s, min 0,15) ; this+0x238 est la masse, donc la prise est bien en 1/s. `gripMini` 0,6 -> 0 et `gripNeige` 1,2 -> 1 (le DLL n'a ni plancher ni facteur neige). Note : le corps rigide des IA (this+0x110, FUN_100887e0) a un facteur de prise x1,5 (+0x428) ; non porte, le joueur garde 1,0.

## v100 (2026-12-19)
- Rustines retirees : le mode PHYS (modele du DLL) est maintenant le mode par defaut (le mode classique reste via le bouton). Les freinages artificiels sans equivalent dans le DLL sont mis a 0 dans physique.js : `bas`, `basVirage`, `tenue`, `tenueVitesse`, `accroupiVirage` (tirer vers le bas / virer accroupi ralentissait) et `montee` (decel supplementaire en montee, qui doublait la gravite deja complete en PHYS). Il ne reste que le frein explicite.
- Ablation sur Forest Facile (pilote auto) : gripMini, gripNeige, toleranceDecollage et rappelSol ne changent la vitesse que de +-4 km/h ; non touches. Mesure : PHYS 111 km/h maxi, 80 km/h en moyenne, 0 chute.

## v99 (2026-12-19)
- Vitesse : cause principale trouvee. Le reglage du proto `glissement` (0,65) rendait en vitesse vers l'avant 65 % de la vitesse laterale perdue en derapant ; a haute vitesse cela injecte beaucoup d'energie (jusqu'a ~10 m/s^2 parasites mesures). Le DLL n'a rien de tel : la force laterale (prise de carre) ne fait que s'opposer au derapage. `glissement` passe a 0. Mesure sur Forest Facile (pilote automatique suivant la piste, sans accroupi, fluidSol 1, reference_speed actif) : vitesse maxi au sol 213 -> 115 km/h, moyenne 84 km/h (rivaux d'origine : 87), plus aucune chute sur les 40 premieres secondes.
- Correction de doc : les trois facteurs de `boardcnf.txt` ne sont pas jetes. `FUN_1007bbb0` les copie dans l'objet planche (+0x34 norm_friction_scale, +0x38 dir_friction_scale, +0x3c speed_compesation_scale) et `FUN_10098360` les relit (Coulomb x norm, reference_speed x speed_comp, prise laterale x dir). Les 13 planches valent 1,0 : aucun effet numerique, mais le mecanisme existe.

## v98 (2026-12-19)
- Vitesse : portage de `reference_speed` (20 m/s) et `reference_speed_factor` (0,001), lus dans le DLL (`FUN_10098360`, a chaque pas de 10 ms, a la descente hors chute : |v| <- |v| - f.(|v| - R), la quantite de mouvement est renormalisee). C'est une traînee supplementaire de 0,1 /s que le proto n'avait pas ; elle borne la vitesse de pointe (limite theorique ~112 km/h sur 22 degres, ~148 sur 32). Le DLL fait varier R entre 15 et 20 m/s selon l'ecart aux rivaux (`handicap_cnf` : max_slowdown_human 5) ; le proto garde 20. Mesure sur Forest Facile (pilote automatique suivant la piste, sans accroupi) : vitesse maxi au sol 281 -> 213 km/h. `fluidSol` revient a 1 (valeur du DLL) mais reste disponible : a 2, le maxi tombe a 162 km/h et la moyenne reste a 85 km/h (rivaux d'origine : 87).
- Verifie : l'echelle verticale des heightmaps est bien 1 (les objets du niveau suivent la heightmap brute, pente 0,9 a 1,0), donc `binary_map_scale` n'est pas un facteur de hauteur : les pistes sont reellement raides (22 degres en moyenne).

## v97 (2026-12-19)
- Vitesse : le frottement fluide au sol est multiplie par `SB_PHYS.joueur.fluidSol` (reglage, 2 par defaut). Avec la formule brute du DLL on atteignait ~220 km/h sur les pentes de Forest Facile (22 degres en moyenne, jusqu'a 39) alors que les rivaux d'origine y tiennent ~87 km/h de moyenne. A 2, la vitesse limite sur la pente moyenne est ~85 km/h, ~130 km/h sur les passages a 32 degres. Mesure : l'affichage du jeu d'origine est bien |v| x 3,6 (meme unite que le proto). Cause exacte de l'ecart avec le DLL encore inconnue (constante de traînee au sol non retrouvee, `binary_map_scale` 0,25 non applique, `squat_speed_limit` ignore) : a affiner avec une vitesse de reference du jeu d'origine.

## v96 (2026-12-19)
- Course : arquage des genoux retiré (genoux dans l'axe, comme la marche).

## v95 (2026-12-19)
- Menu massif : bouton "Editer le massif" (en haut a gauche). On choisit la carte de chaque emplacement dans une liste, on regle l'azimut et la distance au sommet, on ajoute/retire des emplacements, on importe une carte (zip du jeu/de l'editeur), puis "Regenerer le massif" : tout est recalcule dans le navigateur (nouveau `lib/sbmassif.js`, meme algorithme que `tools/build_massif.py`), sans Python ni outil externe. L'agencement est memorise dans le navigateur (localStorage) et reconstruit au chargement ; "Valeurs d'origine" revient au massif livre. Une carte importee n'est conservee que pour la session. Les pistes d'une meme carte (meme relief) suivent le choix automatiquement.
- `tools/build_massif.py` reste utile pour produire le massif livre par defaut (`lib/massif_data.js`, qui contient aussi le detail de relief precalcule).

## v94 (2026-12-19)
- Menu massif : les traces des pistes sont peintes directement dans la texture du terrain (texture 2048 px echantillonnee par le shader, plus de rubans 3D) ; le nom de la piste est place au milieu de la trace ; la piste selectionnee est mise en surbrillance (trace epaissie avec halo, les autres s'attenuent), le drapeau de depart n'apparait que sur la piste survolee/selectionnee. Le clic fonctionne sur toute la trace, pas seulement sur le nom.

## v93 (2026-12-19)
- Menu massif : presque plus d'herbe. Elle ne reste qu'en bas du massif (sous environ 400 m), avec la texture d'herbe du jeu (`ground_grass.jpg`) ; au-dessus, roche et neige.

## v92 (2026-12-19)
- Menu massif : le massif est maintenant fusionne a partir des vraies heightmaps des niveaux (a l'echelle reelle, ~16 km de large) : cartes posees en etoile autour du sommet, orientees dans le sens de la descente, decalees en altitude, et l'espace entre elles comble (equation de Poisson amortie + detail de `mountain/heightmap.png` + relief fractal). Les pistes sont dessinees avec leurs vraies traces. Outil : `tools/build_massif.py` -> `lib/massif_data.js` (donnees de placement et de decalage de chaque carte conservees pour la suite : chargement dynamique, monde ouvert). Sans ce fichier, l'ancien cone est utilise.
- Teintes par altitude (vallee, foret, alpage, roche) et neige au-dessus d'environ 1400 m.
- Analyse Facile/Moyen/Difficile : docs/FUSION_NIVEAUX.md.

## v91 (2026-12-19)
- Physique par personnage : masse, impulsion de saut et frottement fluide sont lus dans les `plrcnf.txt` d'origine (table `SB_PHYS.personnages`, 37 entrees : 6 personnages, guide et 30 Bulk) et appliques au changement de personnage. Le saut est quasi identique pour tous (5 m/s), 5,17 pour Vincent/guide ; la masse (50/55/60 kg) joue sur la traînee fluide (fluide/masse).
- Analyse des planches (docs/MATERIEL_PHYSIQUE.md) : aucune caracteristique de planche n'agit sur la physique dans l'original (facteurs de friction lus puis jetes, notes de menu = affichage).

## v90 (2026-12-19)
- Toutes les constantes de physique sont maintenant dans un fichier a part, lisible et commente : `web/physique.js` (joueur, mode PHYS, materiaux, mode classique, freinage et poussee, saut et reception, chutes). Chaque valeur porte son origine : [config] = plrgencnf.txt, [DLL] = lue dans la DLL, [reglage] = choix du prototype. Modifiable avec un editeur de texte, ou en direct dans la console (`SB_PHYS.joueur.mu = 0.05`). Verifie : meme simulation avant/apres, resultats identiques dans les deux modes.
- Les facteurs de frottement par materiau issus des fichiers d'origine (v89) restent dans `sol_friction.png` / `level.json`.

## v89 (2026-12-19)
- PHYS : les facteurs de frottement du sol viennent maintenant exactement des fichiers de configuration d'origine (`MATERIAL_CONFIGS/*_Material.txt` : friction_factor, fluid_friction_factor), pixel par pixel, avec la carte `Material_Map.bin` (2 materiaux + 1 poids, comme la DLL) : nouveau fichier `sol_friction.png` + table `ground.mats` dans chaque `level.json` (14 niveaux ; outil `tools/build_friction.py`). Cela couvre Ice01 (0,5/0,5), River00, Grass00, Snow_red, Snow01, asphalte, beton... qui n'etaient pas distingues avant. Pour forest_medium et forest_hard, `Land_Materials.txt` est absent de l'original : la table de forest_easy est utilisee (meme taille de carte, indices verifies dans la table).
- Si le niveau est repeint dans l'editeur, la carte exacte est ecartee (repli sur les canaux du sol) et n'est pas reexportee.

## v88 (2026-12-19)
- Physique PHYS (bouton PHYS, beta ; l'ancienne physique reste par defaut) : etapes 1 a 4 du plan docs/PHYSIQUE_ECARTS.md.
  - Pas fixe de 10 ms comme la DLL (le comportement ne depend plus de la machine).
  - Entrees de direction en rampe lineaire (pente 0,1 par pas, valeur supposee : le taux exact de la DLL reste a lire).
  - Inclinaison de la planche (cant) dynamique : cible atan2(k,1-k) avec k = 0,65 x direction, lissage 0,995/0,005 par pas ; la prise de carre en depend (0,5 + 0,5 sin(cant)). Le roulis visuel du surfeur la suit.
  - Materiaux : friction et frottement fluide d'origine (neige 1, poudreuse 3, glace 0,3, rocher 2/1, asphalte 1,8/1, beton 0,7) melanges par poids, sans lissage. Le facteur direction n'est utilise par aucune fonction de la DLL.
  - Contact au sol souple : gravite complete, la vitesse qui s'eloigne de la surface n'est plus recollee, decollage balistique au-dela de 0,3 m (la DLL utilise 0,1 m ; releve a 0,3 apres test, a 0,1 le terrain bosselé donne des dizaines de petits sauts a haute vitesse).

## v87 (2026-12-19)
- Course : la planche est de nouveau tenue exactement comme pour la marche (main droite, extremite haute vers l'arriere, -45 deg) ; l'essai de planche horizontale (v86) est retire.

## v86 (2026-12-19)
- Course (d'apres reference) : planche portee a l'horizontale, calee sous le bras au niveau de la hanche (main au centre, coude fléchi), au lieu de l'inclinaison de marche ; transition progressive avec la marche. La marche est inchangee.

## v85 (2026-12-19)
- Pose a pied a l'arret : arquage des genoux retire ; on garde les jambes legerement ecartees et les genoux flechis.

## v84 (2026-12-19)
- Marche : la planche passe dans la main droite (symetrique de la v83, meme orientation : extremite haute vers l'arriere, -45 deg).
- Pose a pied a l'arret : jambes ecartees, genoux flechis et arques vers l'exterieur, buste legerement penche ; s'efface des que la marche demarre.
- Marche : le torse pivote davantage (x1,5) avec le pas.
- Course : Maj enfoncee (ou stick pousse a fond) = le personnage court (3,9 m/s) ; transition progressive marche -> course au-dela de ~1,9 m/s : foulee ample avec phase aerienne, buste penche, bras flechis qui pompent, torse qui pivote ; la planche reste portee dans la main droite.

## v83 (2026-12-19)
- Marche (nouvelle photo de reference) : la planche est portee dans la MAIN GAUCHE (constante CARRY_K dans rider.js : 0 gauche, 1 droite), extremite haute vers l'ARRIERE (main a 35 % depuis cette extremite), extremite basse vers l'avant, -45 degres par rapport a l'horizontale du sol.

## v82 (2026-12-19)
- Marche : planche a 45 degres de l'horizontale du sol (avant en haut), main droite a 35 % de la longueur depuis l'avant de la planche.

## v81 (2026-12-18)
- Marche : l'inclinaison de la planche (~35 degres, pointe courte en haut vers l'avant, longue en bas vers l'arriere) est maintenant mesuree par rapport a l'horizontale du monde et non du corps : le personnage penche avec la pente, la planche ne se redresse plus.

## v80 (2026-12-18)
- Marche (d'apres photo de reference, personnage de profil) : planche le long du corps inclinee d'environ 35 degres par rapport au corps (pointe courte en haut vers l'avant, partie longue en bas vers l'arriere, prise a ~40 % depuis le haut) ; dos legerement voute et tete inclinee vers l'avant quand il porte la planche.

## v79 (2026-12-18)
- Marche : la planche pivote de 45 degres vers la verticale autour de son centre (position du centre inchangee).

## v78 (2026-12-18)
- Marche : la prise sur la planche est decalee vers l'extremite haute : partie courte en haut vers l'avant, partie longue en bas vers l'arriere.

## v77 (2026-12-18)
- Marche : la planche est portee le long du corps (cote droit, sur la tranche), inclinee d'environ 30 degres pointe vers l'avant, tenue par le milieu ; plus en travers devant le ventre (v76).

## v76 (2026-12-18)
- Marche : la planche est portee en travers devant le ventre, inclinee (une extremite plus haute), dessus vers l'avant, tenue par le milieu (comme sur la photo de reference), au lieu d'etre quasi verticale.
- A l'arret (a pied), pose plus detendue : genoux flechis et buste legerement penche, qui s'effacent des que la marche demarre.

## v75 (2026-12-18)
- Marche : la planche est tenue d'une main par le milieu de la tranche, le long de la jambe, quasi verticale, pointe en haut (au lieu d'etre calee horizontalement sous le bras).

## v74 (2026-12-18)
- Editeur, section Fichier : bouton "Sauvegarder (navigateur)" (enregistre le niveau dans le localStorage a la demande, en plus de l'auto-save) et bouton "Version serveur" (supprime le brouillon local apres confirmation et recharge le niveau tel que fourni).

## v73 (2026-12-18)
- La derniere camera choisie est memorisee dans le navigateur (localStorage, une pour les pistes et une pour les pipes) et reprise au chargement d'un niveau.

## v72 (2026-12-18)
- Dechaussage : sur une pente, le snowboarder ne descendait jamais sous 1,2 m/s et U/le bouton refusait de dechausser. Maintenant, appuyer sur U (ou le bouton) lance un freinage fort, puis le personnage se dechausse tout seul a l'arret ; re-appuyer annule.

## v71 (18/12/2026)
- Menu massif : texture d'herbe supprimee (neige et roche uniquement ; plus de chargement de `ground_grass.jpg` dans le menu).

## v70 (18/12/2026)
- Menu massif : le skybox Alpine jour du jeu sert de fond (6 faces redessinees en 1024 px : la face du sol ne fait que 256 px, ce qui empechait le cubemap de s'afficher). Le massif se fond dans le paysage (bordure en degrade transparent, plus de plaque au sol), camera un peu plus eloignee pour voir l'horizon.

## v69 (18/12/2026)
- Massif : forme de cone (58 %) melangee a la heightmap (42 %) : relief nettement plus doux, garde les aretes et couloirs de l'image ; hauteur 60.

## v68 (18/12/2026)
- Massif : relief moins contraste (courbe de hauteur ^0,62 : vallees moins creusees, sommets conserves) ; la neige descend presque jusqu'au pied des pentes (l'herbe ne subsiste que sur la bordure exterieure) et n'est plus teintee de vert.

## v67 (18/12/2026)
- Massif : textures du jeu (neige, roche, herbe : `textures/ground/*.jpg`, deja livrees avec le jeu, pas de doublon) reduites a 256 px, projetees en triplanaire (pas d'etirement sur les pentes) et fondues selon l'altitude et la pente (neige en haut, roche sur les pentes raides, herbe en vallee), teintees par la couleur de sommet.

## v66 (18/12/2026)
- Massif : utilise la heightmap fournie (`web/mountain/heightmap.png`, 768 px : image d'origine recadree sur le pic, fond remis a zero, niveaux de gris etires). Relief adouci au chargement (flou), hauteur reduite pour que les pistes restent visibles.
- Pistes sur le massif : chaque trace descend maintenant la ligne de plus grande pente (vallees) depuis son drapeau, avec le caractere lateral de la vraie piste ; le relief est aplani en couloir le long de la trace et autour des departs sans trace (half-pipes, tremplins). Cadre du titre plus lisible.

## v65 (18/12/2026)
- Menu massif, mobile : rotation continue (sensibilite doublee au doigt, inertie apres le lancer, le navigateur ne reprend plus le geste : `touch-action:none` sur le canvas pendant le menu).

## v64 (18/12/2026)
- Menu "massif" : au lancement (et via le bouton MAP ou la touche J) le jeu affiche une montagne 3D en cone que l'on fait tourner a 360 degres (glisser, fleches, rotation automatique), zoom molette / pincement. Chaque piste y est dessinee (trace simplifiee en ruban colore : vert facile, bleu moyen, rouge difficile, violet descente, cyan entrainement, orange half-pipe / jaune tremplin) avec un drapeau de depart ; clic sur un drapeau = fiche (nom, longueur, record), "Descendre" (ou Entree / double-clic) charge le niveau. Pendant le menu la course est en pause ; la croix (haut droite) revient a la course. Les niveaux de test n'y figurent pas (la liste deroulante reste).
- Heightmap du massif : si `web/mountain/heightmap.png` existe (carre, niveaux de gris, blanc = sommet, centre = centre du massif) elle remplace le cone ; sinon cone procedural. Les emplacements des departs sont en (angle, rayon) dans `lib/sbmountain.js` (table PLACE), donc suivent le relief fourni.
- Outil `tools/build_mountain.py` -> `lib/mountain_data.js` (noms + traces simplifiees des niveaux).

## v63 (18/12/2026)
- Marche : le cycle de marche procedural est remplace par un cycle capture (modele fourni "Mr Man Walking", squelette Mixamo, 32 images, boucle de 1,03 s). Seules les courbes sont reprises (outil `tools/build_walkcycle.mjs` -> `web/models/walkcycle.js`, 5 Ko) : positions des pieds (avance, ecart lateral, hauteur), tangage des pieds, ballant du bassin (lateral et vertical), inclinaison du buste, torsion epaules/hanches, balancement des bras. Tout est remis a l'echelle des proportions du personnage du jeu ; la planche reste portee sous le bras droit. Foulee 25 % plus courte que dans la capture (evite l'etirement du pantalon). L'ancienne marche reste en secours si le fichier est absent. Le maillage et les textures du modele ne sont pas utilises (120 000 sommets, trop lourd) ni commites.

## v62 (17/12/2026)
- Editeur, onglet "Cameras" : poser des cameras de piste (clic sur le sol), les deplacer (glisser le marqueur), les supprimer (Suppr). "Suit le joueur" (type 1, l'orientation n'a pas de sens : elle vise le pilote) ou "Vue fixe" (type 2 : tirer depuis la camera jusqu'au point vise). Hauteur au-dessus du sol et champ de vision reglables. Sauvegardees dans le niveau (cle `cams`), annulables.
- Editeur, onglet "Formes" : half-pipe, quarter-pipe et kicker (largeur, hauteur, rayon, cote reglables). Glisser A vers B sur le sol : la forme sculpte le relief (comme l'original) et ajoute les murs invisibles de tricks, affiches en bleu translucide dans l'editeur (touche B en jeu). Un seul Ctrl+Z defait forme + relief. Sauvegardees dans le niveau (cle `shapes`). Limite : resolution du relief 4 m sur les pistes (viser >= 12 m).
- Jeu : collision avec les murs des formes, camera pipe quand le niveau contient un half-pipe, cameras fixes de type 2 prises en compte par la vue TV.

## v61 (17/12/2026)
- Cameras : ajout de "Behind 4" et "Behind 5" (memes filtres/comportement que "Behind 1", vue plus large : camera plus reculee et champ 82 / 95 deg) pour les petits ecrans ; aussi dans le half-pipe. Ces deux vues sont des ajouts du proto (pas dans le jeu d'origine).

## v60 (17/12/2026)
- Cameras : portage du gestionnaire de cameras d'origine (decompile de Supreme_Game.dll 0x10011c10 + configs `GENERAL/ingamecamera.txt`, `ingamecamera_halfpipe.txt`, `observer_config.txt`). Les 13 vues de suivi du jeu (Behind 1/2/3, Right behind, Right, Side, Front, Heli, Above, first person...) remplacent les 3 vues du proto ; touche C / bouton CAM / manette pour passer de l'une a l'autre (le nom s'affiche).
- Fonctionnement fidele : direction = vitesse moyennee sur 0,1 s (a l'arret on regarde vers la pente), repere autour de cette direction, decalage `offset` et point vise `target_offset`, filtres passe-bas par axe (pas de 0,01 s) sur la position puis la visee, hauteur mini `min_height` au-dessus du sol, roulis selon le derapage lateral (`roll_scale`/`roll_max`/`filter_coef_roll`), fondu de 0,3 s entre deux vues. Les vues du half-pipe utilisent leur propre fichier.
- Vue "first person" (tete du pilote, pilote masque) et cameras fixes de bord de piste (type 1, visent le joueur, la plus proche, 3 s mini ; champ = `view_distance`) comme derniere vue du cycle. Donnees : `lib/cameras.js` et `cams` dans chaque `level.json` (outil `tools/build_cameras.py`).
- Non porte : cameras speciales type 2/4/5 (arrivee, ceremonie), camera_shake des vues Heli/Above, FOV d'origine des vues de suivi (garde le zoom selon la vitesse).

## v59 (17/12/2026)
- Bouton PHYS : orientation de la planche ajustee sur un plan a 4 points de contact (nez/talon +-0,55 m, carres +-0,42 m, tailles lues dans la DLL) avec lissage de type ressort (18/s), au lieu de la normale lissee a +-2 m : la planche suit les bosses et les rampes. Verifie numeriquement sur un plan incline.
- Animations : audit complet par rapport a plrbnecnf (liste des 'handles' lus par le jeu). Les 44 handles (identiques pour les deux jeux de squelette) existent tous dans le proto. Receptions : landing_left / landing_right sont maintenant melangees au centre selon le sens du virage (avant : jamais jouees). Les chutes (fall_*, tumble_*, fall_roll_air) restent remplacees par le ragdoll, par choix. Non resolu : declencheur des variantes canting_down0_tilt / canting_down1_tilt (non retrouve dans le code decompile), non branchees.
- Les clips non references par plrbnecnf (turn_hispd_*, stiffy, lien, etc.) ne sont pas utilises par le jeu : mapping inchange.

## v58 (17/12/2026)
- Bouton PHYS : couple de direction et courbe de vitesse retrouves dans la DLL. Courbe de vitesse = 1 jusqu'a 17 m/s (canting_damping_start_speed) puis decroissance lineaire jusqu'a 0,15 a 60 m/s (canting_damping_end_speed / max_canting_damping) ; elle multiplie l'adherence laterale et le couple de direction. Direction : couple cible = masse 50 x turning_factor 0,16 x board_dir_scale 0,7 x direction x courbe, passe par un accumulateur lisse (x0,95 par 0,01 s) puis un moment cinetique amorti (x0,95 par 0,01 s), vitesse de lacet = moment / (masse/12). A 10 m/s plein braquage : ~1,3 rad/s, comme l'ancien modele, mais le virage ne se reduit qu'au-dela de 17 m/s.
- Limite : l'inertie (masse/12) est une lecture du code d'init, non confirmee. Orientation 3D complete de la planche toujours pas portee.

## v57 (17/12/2026)
- Bouton PHYS (barre du haut, memorise) : physique d'origine en beta, desactivee par defaut. Active, l'adherence laterale de la planche suit la DLL : taux = (board_canting_friction 0,5 x sin(angle de carre) + board_friction 0,5) x board_friction_scale 3,3 x direction_friction du sol (neige/poudreuse 1,2, glace 0,3), angle de carre = 0,5 x direction (x squat_control_factor 0,4 accroupi). La planche glisse donc plus de travers qu'avec le modele precedent.
- La boucle de jeu tourne deja a pas fixe de 1/120 s (l'original : 0,01 s), donc pas de changement de ce cote.
- Pas porte : couple de direction amorti et orientation 3D complete (constantes de la courbe de vitesse non retrouvees), collisions balayees.

## v56 (17/12/2026)
- Particules de neige : le code des gerbes est inchange depuis la v54, mais la physique de la v55 atteint des vitesses plus elevees et les gerbes (nombre et vitesse de projection) augmentaient avec elles. La vitesse prise en compte par les particules est maintenant plafonnee a 22 m/s : retour au rendu d'avant.

## v55 (17/12/2026)
- Physique : premiere passe de fidelite issue de la decompilation de Supreme_Game.dll (voir claude/analyse_physique_dll.md dans le projet). Frottement au sol = Coulomb constant (normal_friction_coeff x 9,81 x facteur matiere : neige 1, poudreuse 3, glace 0,3) + frottement fluide LINEAIRE (fluid_friction_coeff 3 / masse 50 x vitesse x facteur matiere, divise par 2 en position accroupie), au lieu de l'ancienne trainee en v2 : on atteint des vitesses plus elevees.
- En l'air : frottement fluide lineaire air_fluid_friction_coeff 4 / masse 50 (au lieu de v2). Chute : frottement sec 8 x 0,075 x g + fluide 7,5 x 3 / 50 (le rider glisse plus loin avant de se relever).
- Saut : impulsion = max_jump_impulse 250 / masse 50 = 5 m/s x (0,4 + 0,6 x charge), sans l'ancienne dependance a la vitesse.
- Pas encore porte : corps rigide oriente, sous-pas de 0,01 s, force de carre, collisions balayees (prevus v56-v57).

## v54 (16/12/2026)
- A pied : on peut deshabiller la planche (touche U ou bouton botte en haut a gauche) quand on est a l'arret (sous 1,2 m/s, au sol). Sequence de dechaussage (~1,9 s : le surfeur s'accroupit, s'affaire sur les fixations, souleve la planche, se releve et se tourne dans le sens de la marche), puis la planche est portee sous le bras sur la tranche, pointe vers l'avant. Meme touche pour rechausser (sequence inverse, pente maximale ~45 deg), le chrono repart au rechaussage.
- Marche : fleches / ZQSD (gauche-droite = tourner, haut = avancer a 1,45 m/s, bas = reculer lentement), suit le relief, s'enfonce dans la poudreuse, collisions avec arbres / poteaux / gares, montees tres raides bloquees, limites de la carte. Camera TPS rapprochee pendant la marche (fondu avec la camera choisie). Le chrono est en pause (indicateur "A pied" dans le bandeau).
- Animations : aucun clip d'origine ne contient de marche ni de dechaussage, elles sont generees par le code (rider.js, R.puppet) : une pose cible (bassin, torse, chevilles, poignets) est convertie en rotations d'os du squelette d'origine (jambes et bras en cinematique inverse a 2 segments, cycle de marche a pas fixes sans glissement, balancement des bras, planche attachee au poignet). Fondu avec les clips d'origine au debut du dechaussage et a la fin du rechaussage.
- Ghosts : une course avec marche (chrono en pause) n'est pas enregistree comme ghost ; l'enregistrement est suspendu pendant la marche.

## v53 (16/12/2026)
- Ghosts : a chaque arrivee, la course est enregistree (20 Hz : position, orientation, miroir/switch, calques d'animation donc grabs, spins, flips, receptions) et sauvegardee dans le navigateur (localStorage "sb_ghosts_<niveau>", ~75 octets par image, 8 ghosts max par niveau, les plus anciens supprimes si le stockage est plein). Le modele (personnage + planche) est celui du debut de la course.
- Lecture : chaque ghost actif rejoue sa course en boucle (translucide, pastille de couleur, point sur la minimap), de facon independante et non synchronisee avec le joueur ni entre eux ; plusieurs en meme temps possibles. Pendant une chute (ragdoll) le ghost glisse en gardant sa derniere pose.
- Menu : bouton ghost en haut a gauche : liste (temps, personnage, date), case pour activer/masquer, croix pour supprimer, tout activer / masquer / supprimer.
- Brouillard volumetrique de l'ambiance Nuageux supprime (retour au brouillard lineaire).

## v52 (16/12/2026)
- Telesiege dynamique : une ligne = un depart + une arrivee (level.json : `lifts:[{a:[x,z],b:[x,z],sp,speed,gap}]`). Le moteur place deux gares (modele "Ski Lift", cable retire), des poteaux en ligne droite tous les 40 m (reglable), cale un poteau sur chaque sommet du trace, ajuste leur hauteur pour que les sieges ne touchent jamais le relief, tend le cable par sections entre les poteaux (affaissement) accroche aux roues, et fait circuler des sieges (modele "Chair lift", 4 places) sur la boucle complete (brin montant, tour dans la gare d'arrivee, brin descendant, tour dans la gare de depart) a 5 m/s, un siege tous les 12 m, avec un leger balancement. Collisions : poteaux et murs des gares.
- Editeur : nouvel onglet "Telesiege" (clic = depart, second clic = arrivee, glisser les marqueurs, Suppr, curseurs ecart poteaux / vitesse / ecart sieges), annuler/refaire, brouillon, export/import zip.
- Modeles et textures : models/lift.js + textures/objects/lift__*.png (tools/build_lift.py). Credits : gare "Ski Lift" par grimren13, poteau "ski lift pole", siege issu de "Chair lift" (Sketchfab, CC-BY-NC-4.0, usage non commercial).

## v51 (16/12/2026)
- Ambiance Nuageux : vrai brouillard en nappes. Le moteur integre la densite de bancs de nuages (bruit 3D en coordonnees monde, ~150-300 m) le long de chaque rayon de vue : on traverse des passages nuageux a tres faible visibilite (quelques dizaines de metres), entre des zones degagees ; leger voile de distance conserve.
- Oiseaux : 2 groupes seulement sur Alpine (haute altitude), inchange ailleurs.

## v50 (16/12/2026)
- Oiseaux : vol 2,5x plus rapide (24-34 m/s), anticipation du relief (ils montent avant les cretes et suivent les pentes, tangage), boucles aleatoires de temps en temps.
- Brouillard volumetrique "Nuageux" plus dense (x2,2) avec des nappes plus contrastees.
- Depot / GitHub Pages : les textures (textures/ : terrain, objets, personnages, planches) n'etaient jamais versionnees ; elles le sont maintenant, ce qui corrige l'absence de textures sur Pages. Le zip les contient aussi.

## v49 (16/12/2026)
- Oiseaux : groupes de 3 a 6 oiseaux en formation en V qui survolent la carte (virages lents, battements ou vol plane), reapparaissent autour du joueur quand ils s'eloignent ; modele "Birds" (Zacxophone, Sketchfab), animation cuite en 16 images (tools/build_birds.py -> models/birds.js). ?birds=0 les desactive, ?birds=2 double leur nombre.
- Nouvel objet Tree_Fir_New (sapin 15,5 m, 438 faces, texture fir_tree/basecolor, collision tronc), selectionnable dans l'editeur ; ne remplace pas encore les sapins d'origine (tools/build_fir.py).

## v48 (16/12/2026)
- Skyboxes externalises : skyboxes/<monde>_<ambiance>/{px,nx,py,ny,pz,nz}.jpg, charges a la volee (comme textures/) via textures/manifest.json (groupe "sky"). Les copies embarquees (models/sky_*.js) restent le repli du double-clic ; pack_textures.py reintegre les faces modifiees (models/override.js).

## v47 (16/12/2026)
- Test : leger brouillard volumetrique en ambiance Nuageux (densite modulee par un bruit 3D en coordonnees monde, plus dense en dessous de la camera). Les autres ambiances gardent le brouillard lineaire.

## v46 (16/12/2026)
- Supprime le relevement automatique des bords de carte (+55 m) et l'ajout de congeres (bruit) sur le relief : le terrain est desormais celui des donnees, retouchable dans l'editeur.

## v45 (16/12/2026)
- Ombres de nuages : supprimees au coucher du soleil, plus claires et moins denses le jour (inchangees en nuageux).
- Nouveau skybox Forest Night (6 faces fournies).

## v44 (16/12/2026)
- Ombres de nuages : taches de 10 a 15 m maximum, qui se deplacent visiblement.
- Plus de repositionnement automatique quand le joueur est arrete (seule une chute ou une sortie de carte repositionne).

## v43 (16/12/2026)
- Ombres de nuages nettement plus visibles (plus contrastees, taches plus petites).
- Textures des pins / branches / buissons enneiges (snowpack) externalisees dans textures/objects/ comme les autres.

## v42 (16/12/2026)
- Ombres portees dynamiques : plus de cartes precalculees ; la texture d'ombre est recalculee (relief + objets) au chargement, au changement d'ambiance et apres chaque ajout / deplacement / suppression d'objet dans l'editeur.
- Editeur : curseurs Soleil / lune (azimut, hauteur) pour l'ambiance courante, sauvegardes avec le niveau.
- Ombres de nuages dynamiques sur le sol (derivent dans le temps, assombrissent les textures).
- Lumieres liees a leur objet : elles suivent la position / hauteur du projecteur ou lampadaire, et une lumiere est creee automatiquement pour tout nouvel objet source.

## v41 (16/12/2026)
- Camera : retour au comportement d'avant la v38 (les autres modifications de la v38 sont conservees).

## v40 (16/12/2026)
- Correctif v38/v39 : S.pdp (profondeur de poudreuse) n'etait pas initialise a la premiere image -> vitesse NaN, ecran noir et erreur audio. Initialise et calcule avant usage.

## v39 (16/12/2026)
- Correctif v38 : ecran noir (erreur de compilation du shader de la trace de planche, vMapUv inexistant dans cette version de three.js).

## v38 (16/12/2026)
- Editeur : clic droit (sans glisser) pendant la pose d'un objet = annule l'ajout ; changer d'objet (fleches / liste) pendant la pose remplace l'objet en cours.
- Camera : l'altitude par rapport au sol augmente avec la vitesse (de ~2,8 m a ~11 m en Poursuite vers 90 km/h), elle recule un peu, et reste braquee sur le surfeur.
- Poudreuse a 2 niveaux : legere (valeur peinte 128) et profonde (255, comme avant). Enfoncement, ralentissement et projections de neige plus faibles en legere. Nouveau pinceau « Poudreuse legere » dans l'editeur (touche 6 ; Auto/piste/effacer passent en 7, 8, 9).
- Trace de planche en poudreuse : 1/3 plus fine, plus transparente et bords estompes.

## v37 (16/12/2026)
- Projecteurs : les tetes de lampes (Valo_Tolppa_Big) flottaient sans support. Le mat en treillis (Valo_Tolppa) est maintenant ajoute sous chaque tete, comme decor non editable.

## v36 (16/12/2026)
- Projecteurs : lumiere et halo encore reduits.
- Checkpoints : 4x plus nombreux (8 par piste, un tous les ~130 a 330 m selon la piste). Un checkpoint n'est valide que si on traverse l'anneau (tolerance : 2x son rayon) ; sinon il est marque manque (anneau rouge) et le compteur ne le compte pas.

## v35 (16/12/2026)
- Sapins : nouvelle texture branch_snowy (branche + tronc givre) pour Tree_Fir_1 / Tree_Fir_2.
- Tree_Snow_P1..P3 / B1..B3 (sans modele d'origine) : affichees avec les modeles textures Tree_Alpine02 / Tree / Tree_Fir_1 / Tree_Fir_2.
- Projecteurs : lumiere et halo nettement reduits (les blancs ne brulent plus).
- Skybox Forest Night : version assombrie.
- Barrieres orange sans texture supprimees : plus de rendu, et retirees des donnees des niveaux (354 segments).

## v34 (16/12/2026)
- Skybox Forest Night remplace (cubemap lune, neige et sapins).
- Projecteurs (Valo_Tolppa / Valo_Tolppa_Big) : lumiere et halo remontes en tete de mat (~20 m), rayon d'eclairage elargi.
- Sources lumineuses : portee d'activation 50 m -> 170 m avec fondu progressif, on ne les voit plus s'allumer.

## v33 (16/12/2026)
- Rampes (Ramp_Snowy / Ramp_Wooden) : correction, la surface des rampes est reellement un sol praticable (tremplin). En v32 elle n'etait pas prise en compte (geometrie indexee mal lue).

## v32 (16/12/2026)
- Varoitus_Aita : textures `warning_fence` / `warning_fence_side` ajoutees (plus de barriere orange translucide).
- Bannieres (Banner_Flag / Slow / Wide) : maintenant affichees, bi-face (meme texture des deux cotes).
- Buissons (Bush_Bare / Bush_Snow) et rampes : plus de collision bloquante.
- Flammes des braseros (Light_Stand) et flares (Light_Flare) : abaissees au niveau du modele.
- Ramp_Snowy / Ramp_Wooden : deviennent un sol praticable (rampes de saut).
- Textures en miroir corrigees : panneaux (Sign_*), fleches (Slope_Arrow_Left/Right), bannieres.

## v31 (16/12/2026)
- Textures des sapins remplacées par les nouvelles images fournies (redimensionnées en 512 px) : `tree_alpine02` et `tree_alpine03` (feuillage en mosaïque), `tree_fir_1/branch_snowy` (branche), `tree_fir_cross/cross` et `tree_fir_cross_2/cross` (croix de deux sapins). Les fonds blancs des sapins ont été détourés en transparence. Intégrées via `models/override.js` (`pack_textures.py`).

## v30 (16/12/2026)
- Correctif : en v29, un commentaire inséré dans le shader du sol en désactivait la fin de ligne (compilation GLSL en échec) : plus aucune texture de sol. Corrigé.

## v29 (16/12/2026)
- Freinage « bas + virage » nettement renforcé : le ralentissement monte en 1 s environ (au lieu de 3 s) et devient proportionnel à la vitesse.
- Poussée à l'arrêt (« haut ») : coups successifs synchronisés sur l'animation `start_push` (un coup tous les 0,85 s, +11 km/h chacun, davantage dans la pente). Vitesse plafonnée à 20 km/h à plat et à 50 km/h dans le sens de la pente ; en montée la poussée devient nulle et la gravité freine fortement. L'animation reste jouée tant que la poussée dure (elle était coupée après le premier coup).
- 31 nouveaux personnages jouables (touche V, ou manette) : les 30 habillages Bulk_1 à Bulk_30 (veste et pantalon propres sur les maillages d'Akiko, Karl, Keith, Mike, Ulrika et Vincent, avec toutes leurs animations) et « Le guide ». Données : `models/skins.js`, généré par `tools/build_skins.py`.
- Tous les personnages (37) sont aussi des objets de décor plaçables dans l'éditeur (`Rider_<nom>`), figés en pose debout, avec leur planche.
- La touche de la trace de piste passe de G à O : G sert déjà aux grabs (Alt + G).
- Caméra : elle monte, recule et regarde plus loin quand la vitesse augmente (jusqu'à environ +2,5 m de hauteur à 100 km/h).
- Trace de la planche : plus discrète (opacité divisée par 2) et blanche au lieu de bleutée.
- Glace et neige01 : teinte bleue de la texture réduite de moitié.

## v28 (16/12/2026)
- Trace de piste en jeu : la teinte est maintenant multipliée sur la neige (au lieu d'un mélange) et le vert de la piste facile est plus jaune. Sur la neige ombrée, froide et bleutée, l'ancien vert tournait au cyan et donnait des aplats bleus.

## v27 (16/12/2026)
- Skybox : les rotations de 180° de la v26 sont retirées ; les faces haut et bas sont maintenant en miroir vertical. La transformation a été choisie par calcul : sur les arêtes communes avec les 4 faces latérales, l'écart de pixels passe de 27 à 0,5 (haut) et de 78 à 12 (bas, texture 256 px).
- Neige qui tombe par temps nuageux : 4 x plus dense (au lieu de 2,2), flocons 1,4 x plus gros et plus contrastés sur le ciel clair.

## v26 (16/12/2026)
- Skybox : faces haut et bas tournées de 180°.
- Neige qui tombe : 2,2 x plus dense par temps nuageux.
- Trace de piste en jeu : bande peinte de façon légère et transparente sur la neige, de largeur 2 x la trace de la planche (3,6 m), verte (facile), orange (moyen), rouge (difficile). Touche G pour l'afficher ou la masquer. Elle suit le tracé du niveau ; si une carte `piste.png` existe, c'est elle qui est utilisée.
- Poudreuse : projections beaucoup plus fournies (panache derrière la planche, flocons plus gros et plus durables), le personnage s'enfonce environ 2 x plus.
- Sols urbains retrouvés : asphalte, concrete00 et concrete01 (Village facile et difficile) lus depuis la carte de matériaux d'origine (`sol_urbain.png`, `tools/build_urban.py`). Ils sont affichés au sol, l'asphalte accroche plus (friction d'origine 1,8), le béton glisse un peu plus, et la poudreuse y disparaît.
- Trace dans la neige : utilise maintenant l'image `snowmark` 64x64 d'origine (« Copie de snowmark.tga ») au lieu de la version 256x256.

## v25 (15/12/2026)
- Modèles de décor (arbres, rochers, bâtiments...) : normales lissées (éclairage interpolé entre sommets, comme le jeu d'origine) au lieu d'un aspect facetté. Les arêtes vives (angle > 55°) restent marquées. Ajouter `?flat=1` à l'adresse pour retrouver l'ancien aspect.

## v24 (15/12/2026)
- Les arches (Arch_Rock, Arch_Snow) utilisent la texture de neige du sol (ground_snow) à la place de la texture manquante snow00.
- Déploiement GitHub Pages : attente de 20 s avant le déploiement et une 2e tentative automatique (échecs intermittents « Found 0 artifact(s) »).

## v23 (15/12/2026)
- Cartes de densité version 2 : la valeur maximale d'une carte (255, « 100 % » dans l'éditeur) donne désormais DEUX fois la densité standard (127 = 50 % = densité standard). Les anciennes cartes sont converties automatiquement (même résultat qu'avant). Pour une forêt très dense, peindre à 100 % ; sur Test 2, mesuré : 1,9x plus d'arbres.
- Tailles : arbres et buissons varient de 0,7x à 1,3x la taille standard (cartes et règles automatiques). Les rochers gardent leurs tailles.
- Le champ « v » est enregistré dans level.json (pop).

## v22 (15/12/2026)
- Éditeur, onglet Décor : prévisualisation en temps réel plus fluide. La régénération est différentielle (seuls les objets qui apparaissent ou disparaissent sont touchés, au lieu de tout reconstruire) et sa cadence s'adapte à la machine.
- Pinceau de densité plus réactif (force doublée, pas minimal pour atteindre vraiment la valeur visée).

## v21 (15/12/2026)
- Correctif : arbres et buissons (dont le décor de remplissage) sont de nouveau verticaux, quelle que soit la pente. Seuls les rochers suivent le sol.
- Éditeur : la case d'orientation s'appelle « Suivre la pente » pour les arbres et buissons (désactivée par défaut) et « Ignorer la pente » pour les rochers.

## v20 (15/12/2026)
- Performances : la surcouche de densité/poudreuse de l'éditeur n'est plus compilée dans le shader du sol en jeu (une lecture de texture de moins par pixel) ; elle n'est ajoutée qu'à la première utilisation dans l'éditeur.

## v19 (15/12/2026)
- Correctif : le pinceau de sol (onglet Sol) modifie maintenant la texture en temps réel pendant le trait (les textures du sol n'étaient pas rebranchées sur le matériau affiché).
- Éditeur, onglet Sol : surcouche bleue de la poudreuse (case « Voir la poudreuse »), visible dans l'éditeur uniquement.
- Correctif : le ciel ne reste plus figé quand on vole dans l'éditeur (il suit la caméra).
- Les arbres et buissons (comme les rochers) sont désormais perpendiculaires au sol, quelle que soit la pente.
- Éditeur, objets : rotation sur les trois axes (boutons Axe X / Axe Z en plus de la rotation verticale), « Remettre droit », et case « Ignorer la pente » pour garder un objet vertical.

## v18 (15/12/2026)
- Éditeur, onglet « Décor » : pinceau de densité (Peindre / Effacer / Lisser) pour les cartes de peuplement (sapins, buissons, rochers), avec prévisualisation : carte de densité colorée en surimpression sur le sol et décor généré (arbres, buissons, rochers) régénéré en direct pendant que l'on peint. Cases pour afficher ou masquer l'un ou l'autre.
- Les niveaux qui utilisent encore les règles automatiques peuvent être convertis en cartes de densité d'un clic (« Activer les cartes de densité »).
- Annuler / refaire, brouillon automatique et export zip (densite_*.png) prennent en charge les cartes de densité ; le niveau est reconstruit en quittant l'éditeur.

## v17 (15/12/2026)
- Éditeur, onglet « Sol » : pinceau de matériaux (neige, roche, glace, neige tassée, poudreuse, « Auto » = retour à la règle de pente) avec le même pinceau rond estompé et le même calque de visée ; les matériaux agissent aussi sur la physique du jeu. Peut créer la carte de sol d'un niveau qui n'en avait pas.
- Éditeur, onglet « Piste » : tracé de la piste (points de contrôle lissés), checkpoints, point de départ et d'arrivée ; carte de piste (piste.png) générée depuis le tracé et affichée en surimpression légère sur les matériaux ; peut aussi se peindre avec le pinceau de l'onglet Sol.
- Pinceau de relief : la force n'est plus linéaire (au maximum, le sol monte beaucoup plus vite).
- Éditeur des objets : liste déroulante lisible (texte blanc sur fond sombre) et aperçu 3D tournant de l'objet choisi, boutons ◀ ▶ pour parcourir le catalogue.
- **Noms de fichiers lisibles** pour toutes les cartes (voir docs/CARTES.md) ; les anciens noms restent lus à l'import.

## v16 (15/12/2026)
- Éditeur de relief (onglet « Relief ») : pinceau rond à bords estompés, taille réglable (slider ou molette), force réglable, trois outils : lever, baisser, lisser (+ / − / L au clavier), calque de visée posé sur le sol (réutilisable pour le pinceau de matériaux), annulation / refaire par trait, brouillon automatique du relief, export du relief dans le zip (hmin/hmax élargis si besoin). À la sortie de l'éditeur, le niveau est reconstruit (piste, anneaux et décor généré suivent le nouveau relief).

## v15 (15/12/2026)
Cumule tout ce qui s'est passé depuis la livraison alors nommée « v14 » :
- Niveaux au format dossier (level.json + PNG 16 bits pour le relief, cartes de matériaux, glace, etc.), les 18 niveaux convertis ; mode double-clic conservé grâce à level.js.
- Cartes de densité (arbres, buissons, rochers) et niveau « Test 2 ».
- Nouveau skybox Alpine Day.
- Éditeur (livraison 1) : caméra libre, sélection / déplacement / rotation / taille / ajout / suppression / duplication d'objets, **altitude (R/F, PgUp/PgDn, boutons ▲▼, « Au sol »)**, annuler / refaire, brouillon automatique, export / import zip (avec level.js).
- Décor généré masqué et non éditable dans l'éditeur (placement délégué aux cartes).
- Numéro de version visible.

## v14 et antérieures
Voir docs/HISTORIQUE.md.
