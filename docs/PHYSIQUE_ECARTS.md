# Physique : ce qui manque pour coller au jeu original

Source : décompilation complète de `Supreme_Game.dll` (Ghidra) : `FUN_10098360` (corps rigide du rider, 1787 lignes), `FUN_10095f40` (contrôleur d'états), `FUN_1009c250/c3e0/c5a0/c650/c670/cc30` (contacts et collisions), `FUN_1009d760` (cible d'inclinaison), `FUN_10096f60/ca0/ce0/cf0/70b0`, solveur rigide `FUN_10015480/15810/158b0/15dc0/16030/16170/161f0/162a0`, plus `plrgencnf.txt` et `MATERIAL_CONFIGS/*.txt`. Les replays n'ont pas servi de point de départ. Constantes lues directement dans le binaire.

## 1. Ce qui est déjà identique (RG beta, v57-v59)
- Courbe d'amortissement de carre : la table 0x4f0 est construite par `FUN_100d2f00(start 17 -> 1.0, end 60 -> 0.15)` ; c'est exactement `rgCurve` du proto. Elle sert aussi au couple de direction (clamp entre min/max de la même table).
- Accumulateurs de couple amortis x0,95 par pas de 10 ms (x0,9954 en l'air), force de carre `(0,5*sin(cant)+0,5)*3,3*courbe`, `masse/12` comme inertie de lacet, 4 points d'appui nez/talon/carres.
- Gravité 9,81, frottement de Coulomb `0,075 * m * g * facteur matériau`.

## 2. Écarts, du plus important au moins important

### A. Pas de temps fixe de 10 ms (impact : élevé, facile)
Tout est à 100 Hz : le contrôleur incrémente ses temps de `0,01` en dur (`_DAT_1016aabc`), le corps rigide intègre en sous-pas `local_cc = 0,01`. Le proto utilise le `dt` de l'image, donc les amortissements, les lissages d'entrée et les seuils temporels diffèrent selon la machine. Port : accumulateur à 0,01 s dans `step()`, avec interpolation de l'affichage.

### B. Le sol est un contact à ressort aux 4 coins de la planche, pas une projection sur la pente (impact : élevé)
`FUN_1009c250` est appelée pour 4 points (nez, talon, 2 carres) : profondeur de pénétration `d` sous la heightmap.
- `d <= 0,1 m` : si la vitesse normale est vers le sol, correction douce `-(v·n) * d * 10 * dt` ; aucune correction sinon.
- `d > 0,1 m` : la position est repoussée de `d - 0,1` (contact dur).
Les 4 corrections sont moyennées (poids 0,25 chacune), puis le résultat règle la position et l'orientation (voir C). Conséquences : le rider peut quitter le sol tout seul (balistique pure), la compression/détente sur les bosses et les réceptions viennent de là, le décollage n'a pas de détection spéciale. Le proto colle à la heightmap et utilise un test d'anticipation de décollage (`TKM`) : c'est une approximation qui change le ressenti des kickers et du half-pipe.

### C. Orientation 3D réelle (impact : élevé)
La matrice 3x3 (offset 0x294) est ré-orthonormalisée à chaque sous-pas. Au sol, l'axe vertical de la planche est la normale ajustée sur les 4 points (`FUN_1009c0a0` : rotation axe-angle, seuil 5e-6), mélangée à 0,2 avec le résultat précédent, puis à la cible d'inclinaison. L'inclinaison (cant) est donc **un état dynamique** :
- Cible (`FUN_1009d760`) : `normalize(-axe*(1-k) + (0,1,0)*k)` avec `k = steer * 0,65` (steer = champ +0x24 du contrôleur, signe inversé selon le pied avant). Soit environ 40° au maximum.
- Lissage : `axe = normalize(0,995*axe + 0,005*cible)` par pas de 10 ms.
Le proto utilise `0,5*|steer|` instantané comme angle de carre. Il manque cet état et son retard, qui donne l'inertie au virage et la sensation de « prise de carre ».

### D. Entrées : rampes linéaires, pas exponentielles (impact : moyen, facile)
`FUN_100d2eb0` est une rampe à pente bornée (`valeur += clamp(cible - valeur, -r, r)` par tick de 10 ms), clampée à [-1, 1]. Elle s'applique à steer (+0x64) et à up/down (+0x68, signe selon le pied). Le proto utilise `1-exp(-dt*(10+12*dwn))`. La valeur de `r` (champ param_2[6] de l'objet d'entrée) n'est pas encore localisée : à lire dans le constructeur de l'objet d'entrée.

### E. Frottements : trois facteurs matériau distincts, mélangés par cellule (impact : moyen)
`FUN_1009be00/bde0/bdc0` = `w0*mat0.champ + w1*mat1.champ` avec les champs 0x20 (friction_factor), 0x24 (fluid_friction_factor), 0x28 (direction_friction_factor). Poids et indices viennent de la carte de matériaux (4 octets par cellule, `FUN_1009bd30`). Valeurs réelles (MATERIAL_CONFIGS) :

| matériau | friction | fluide | direction | chute joueur |
|---|---|---|---|---|
| Snow00 / Void | 1 | 1 | 1,2 | non |
| Snow01 / Snow_red | 1 | 1 | 1 | non |
| Powder00 | 3 | 3 | 1,2 | non |
| Ice00 | 0,3 | 0,3 | 0,3 | non |
| Rock00 | 2 | 1 | 2 | oui |
| Grass00 | 1,4 | 1 | 1,4 | non |
| River00 | 0,5 | 0,5 | 0,5 | non |
| Concrete | 0,7 | 0,7 | 0,7 | non |
| Asphalt | 1,8 | 1 | 1,8 | non |

Écarts du proto : il lisse les matériaux avec une exponentielle (4/s) alors que le jeu ne lisse pas (le mélange vient seulement des poids de la carte) ; il déduit « glace » et « poudreuse » par heuristique au lieu d'utiliser ces 3 facteurs ; le facteur direction (0x28) n'est pas utilisé. À vérifier : la constante qui multiplie le frottement fluide au sol (le 0,0095 du proto a été ajusté, je ne l'ai pas retrouvé en dur dans la DLL ; il vient sans doute d'une autre classe de config).

### F. Machine d'états du contrôleur (impact : moyen)
`FUN_10095f40` : états 1 normal, 2/0xb chute-tumble, 3 charge de saut, 4 relâche, 5/6 air, 7/8/9 réception, 10 poussée de départ. Seuils lus : tap de saut si `charge < 0,35 s` (sinon état 5), seuil de hauteur de 15 m dans l'état 7 (réception, déclenche un événement d'animation ; interprétation à confirmer), entrée de réception > 0,15, prédiction balistique à `0,5*9,81` avec `landing_prediction_offset`. Le proto a une version simplifiée de ces états (S.charge, S.low, correction de réception à 2 m) mais pas les seuils exacts ni la prédiction de point d'atterrissage via la heightmap, que le jeu utilise pour faire se préparer le rider.

### G. Chute / impulsions (impact : moyen)
`FUN_10096f60` : la norme de l'impulsion de contact `|J| * 60` est comparée à `fall_impulse_limit` (700) pour déclencher la chute (état 0xb) ; entre `tumble_impulse_limit` (200) et cette limite, le contrôleur passe en état 1 avec le drapeau de tumble (d'après les seuils ; à confirmer). L'impulsion des collisions vient de `((v·n) - 0,5) * inertie * (-1,1)` avec rebond de ~10 %. Le proto déclenche les chutes par des règles d'angle/vitesse (« Mauvais atterrissage », « Atterrissage trop dur »), pas par l'impulsion. Rock-fall : vitesse > 8, impulsion `-0,7 * m * v` bornée par 701.

### H. Collisions avec les objets (impact : faible pour le gameplay actuel)
Boîte orientée balayée entre position/orientation précédente et actuelle, recherche dans la liste de primitives (marge 1,3 m), jusqu'à 5 essais de recul (x0,5 à chaque échec). Le proto utilise des cylindres 2D dans une grille.

## 3. Plan de portage chiffré (ordre conseillé)
1. **v+1, pas fixe 0,01 s + rampes d'entrée** (A, D) : environ 1/2 journée, risque faible, rend le comportement indépendant de la machine.
2. **v+2, cant dynamique** (C, partie cible/lissage) : l'inclinaison devient un état, les virages gagnent l'inertie d'origine. Réglage de `0,995/0,005` à valider en comparant avec les replays *après coup* (pas comme point de départ).
3. **v+3, matériaux à 3 facteurs sans lissage** (E) : lecture des 3 champs depuis `MATERIAL_CONFIGS` et de la carte de mélange. Demande de vérifier que les cartes de matériaux converties conservent les 2 indices + 2 poids (à contrôler dans `tools/`).
4. **v+4, contacts 4 points à ressort** (B) : le plus gros chantier (réception, kickers, half-pipe). À faire derrière l'interrupteur PHYS pour comparer.
5. **v+5, chute par impulsion + rock-fall + états de réception exacts** (F, G).
6. Collisions orientées (H) en dernier.

## 4. Ce qui reste à lire pour avoir 100 %
- Constructeur de l'objet d'entrée (rampe `r` de steer/up-down).
- Constante de frottement fluide au sol et les champs 0x20.. des matériaux (confirmer que 0x20/0x24/0x28 correspondent bien à friction/fluide/direction dans le chargeur de matériaux).
- `FUN_1009dad0` / `FUN_10080bb0` (half-pipe : forces de guidage), `FUN_1009cb10` (mise à jour des points de collision), `FUN_1009bef0` (liste de primitives).
- Le solveur rigide est classique : état (p, orientation 3x3, quantité de mouvement, moment cinétique, masse m, inertie 3x3 inversée), force et couple accumulés, intégration d'Euler semi-implicite ; aucun mystère, les autres champs sont des copies d'état.

## 5. Addendum v89 : provenance des valeurs
- `plrgencnf.txt` : toutes les valeurs de `P` du proto qui y figurent ont ete recoupees (mu 0,075 ; air 4 ; chute 8/7,5 ; saut 0,4/0,85/0,3 ; squat 0,4/0,5 ; push 9,7/3,5 ; spin 1 ; flip 2,5 ; carre 0,5/0,5/3,3 ; turning 0,16 ; dir 0,7 ; courbe 17/60/0,15). Non presentes dans le fichier (viennent de la DLL ou du reglage) : `P.fluid` (3) et `P.mass` (50), `P.jumpImp` (250), `P.k`, ainsi que 0,65 (cible d'inclinaison), 0,995/0,005, 0,1 m de tolerance, 0,95.
- Materiaux : depuis v89, lus dans les `*_Material.txt` et la `Material_Map.bin` de chaque niveau (voir `tools/build_friction.py`). Le champ direction_friction_factor n'a aucun appelant dans la DLL.
- `player_fall` (Rock00/01/02 = 1) est dans les configs mais pas encore utilise par le proto.

## 6. Addendum v98 : vitesse de pointe
- **Trouvé dans le DLL** (`FUN_10098360`, vers 0x10098a47) : à chaque pas de 10 ms, si le contrôleur n'est pas en chute (`FUN_10096ca0`) et que la vitesse verticale est descendante, la quantité de mouvement est renormalisée à `m·((1−f)·|v| + f·R)`, avec `R = reference_speed` (20 m/s, 16 en half-pipe) × un facteur de handicap et `f = reference_speed_factor` (0,001, 0,002 en half-pipe). Le proto ne l'avait pas : portage dans `refRelax()` (v98).
- `R` est réglé par `FUN_100843a0` : `R = reference_speed − (1 − x)·max_slowdown` avec `max_slowdown_human = 5` et `max_slowdown_ai = 13` (`handicap_cnf.txt`), où x dépend de l'écart au premier (`goal_dist_diff_max_meters 60`) : un système d'élastique. Non porté (R = 20 fixe).
- Affichage de la vitesse : `|v| × 3,6` (sprintf `%3.3dkm/h`, `FUN_10045xxx`).
- Échelle verticale : les objets (`Object_Data.txt`) suivent la heightmap brute (régression y = 0,9–1,0 × hauteur), échelle nette 1 (voir section 8, binary_map_scale x espacement = 1). Forest Facile : 982 m de dénivelé sur 2396 m, 22° en moyenne, 32° sur les 10 % les plus raides.
- Reste inconnu : la constante de frottement fluide au sol (le proto utilise fluide/masse = 0,06 /s) et la valeur réelle du paramètre `binary_map_scale`.

## 7. Addendum v99 : cause de l'exces de vitesse
- La cause principale n'etait pas dans le DLL mais dans le proto : le reglage `frein.glissement` (0,65) convertissait en vitesse avant 65 % de la vitesse laterale perdue en derapant. A haute vitesse, `vf + 0,65.|perte laterale|` injecte une energie bien superieure a l'energie laterale perdue (mesure : ~6 J/kg par pas de 10 ms a 55 m/s). Mis a 0.
- Forces au sol du DLL (`FUN_10098360`, lignes ~760-830 de la decompilation) : traînee fluide `-fluide*facteur_materiau*v` (non divisee par la masse dans la force ; a = fluide/m.v), Coulomb `-m.g.mu.facteur_materiau.norm_friction_scale.v^`, prise laterale `-(0,5.sin(cant)+0,5).3,3.courbe(v).m.dir_scale.v_lat`, puis (apres integration) la relaxation vers `reference_speed`. Aucune autre traînee n'a ete trouvee.
- Verification : sur Forest Facile (pilote automatique), vitesse moyenne 84 km/h contre 87 km/h pour les rivaux d'origine.

## 8. Addendum v102 : materiaux, accroupi, binary_map_scale
**Prise laterale et materiaux.** Les trois accesseurs FUN_1009be00 / FUN_1009bde0 / FUN_1009bdc0 melangent les deux materiaux d'une case (poids `w`, `1-w`) : champ +0x20 = `friction_factor` (Coulomb), +0x24 = `fluid_friction_factor` (traînee fluide), +0x28 = `direction_friction_factor` (prise laterale). Le proto n'utilisait que les deux premiers ; le troisieme est applique depuis la v102. Il n'y a pas de plancher de prise ni de facteur « neige » dans le DLL : a plat la prise vaut 0,5 x 3,3 x courbe x facteur materiau. (Le corps rigide des IA a un facteur x1,5 en plus : this+0x428, ecrit a la creation de l'IA.)

**Accroupi (`squat_speed_limit` = 12).** FUN_10095f40, etat 1 : `this+0x38 = 0` a chaque pas, puis `= 1` si le bouton accroupi est tenu, que l'autre bouton (param_2[4], frein) ne l'est pas et que la vitesse (rigide+0x394) depasse `squat_speed_limit`. Le corps rigide lit cet indicateur : `fluid_friction x squat_fluid_friction_factor (0,5)` ; la direction est multipliee par `squat_control_factor` (0,4). Assertion de chargement : `squat_speed_limit > start_push_speed_limit` (12 > 9,7). Correction v103 : 2,5 n'est que la valeur par defaut du constructeur ; `plrgencnf.txt` donne `start_push_speed_limit = 9,7` et `start_push_impulse_speed = 5,5`.

**Poussee a l'arret (v103).** Etat 1 -> 10 : vitesse < 9,7 m/s, bouton pousser tenu, frein relache, au sol. En etat 10, 0,5 s apres l'entree (timer d'etat `this+0x10`) et quand l'animation est arrivee, retour a l'etat 1 et impulsion `masse x 5,5` le long du cap (`FUN_1009dda0`), x(-1) si le surfeur est en fakie. La poussee se relance tant que le bouton est tenu et que la vitesse reste < 9,7 : +5,5 m/s toutes les ~0,5 s, donc jusqu'a ~15 m/s. Pas de modulation par la pente. Le proto faisait +3,1 m/s toutes les 0,85 s, plafonne a 5,5 m/s a plat et 50 km/h en descente, et coupe par la manette « bas » : remplace en mode PHYS.

**binary_map_scale (corrige v105).** Le vrai chargeur est FUN_100b9760 (via FUN_100b9ac0 -> FUN_100b96b0 -> FUN_100cb610) : chaque flottant du .bin est multiplie par `binary_map_scale` (config +0x60), puis la hauteur interpolee (FUN_10014200) est multipliee par l'espacement ([4]). Echelle nette = binary_map_scale x espacement = 1 partout : Alpine/Village 0,25x4, rampes/Practice 0,5x2, half-pipes 2x0,5, Alpine half-pipe 1x1. Forest et SPECIAL n'ont pas de binary_map_file : la hauteur vient des TGA (height_map_range), donc le facteur n'y sert pas (ajustement objets/heightmap : pente 1,001, correlation 0,96). L'echelle verticale 1 du proto est donc correcte ; l'ancienne conclusion "champ sans effet" etait fausse (le champ compense l'espacement).

## 9. Addendum v156 : reponse du virage, saut, planches
- **Prise de carre** : `FUN_10098360` calcule le taux de prise avec `sin(local_b0)` ou `local_b0 = FUN_10096cf0` = champ +0x28 du controleur, ecrit dans `FUN_10095f40` : `+0x28 = +0x24 x 0,5` (+0x24 = direction apres rampe et squat_control_factor). Instantane. L'inclinaison lissee 0,995/0,005 (`FUN_1009d760`) est l'axe haut de la planche (matrice +0x294), utilise pour l'orientation et le couple, pas pour le taux de prise. Le proto les confondait depuis la v57 (retard ~2 s, prise 0,94 au lieu de 0,74 a pleine direction).
- **Axe de la force laterale** : tourne de `turning_factor x direction` (cfg +0x64 = 0,16) autour de l'axe haut (M3x3_V3_Spin) ; force = -(taux x (v.d)) d. Implemente avec le sens « cap en avance sur la planche » (inverse = virage mou).
- **Saut** : impulsion `max_jump_impulse x clamp(strength x f(v), 0,4, 1)` selon l'axe -haut de la planche, retardee de 0,04 s (cfg +0x128), f = courbe construite par `FUN_100d2f00(0->1,8->0,2)` appliquee a la vitesse lissee (0,98/0,02) projetee sur l'axe de la planche. Non porte : f(v) et le delai.
- **Planches** : 13 x (1,0 ; 1,0 ; 1,0) : aucun effet.
- **Encore non porte** : etats 7/8/9 exacts (seuils 0,15 / 15 m), prediction de point d'atterrissage, impulsion de chute (700/200), niveau de rampe de l'entree clavier au-dela de la rampe lineaire.

## 10. Half-pipes (v157, analyse sans correction)
- Planes de guidage (FUN_1009d970) : bande [-hjf_plane_neg_width, +hjf_plane_pos_width] = [-2 ; 0,7] m ; force = (P*d + D*(n.v)) * masse le long de la normale du plan. Elle est deja portee (v148/v150) ; les plans Fixplane_Point de alpine_pipe se trouvent a mi-paroi, pas a la levre.
- Les tests de reproduction (ligne droite, virage constant, depart a l'autopilote) donnent les memes trajectoires en v147 (avant guidage), v155 et v157 : le guidage n'est pas la cause d'un comportement casse. Aucune regression de v156 non plus.
- Constat sur alpine_pipe : le depart est sur de la poudre (frottement x3), puis la descente vers le tube traverse des plaques de roche (Rock00 : frottement x2, chute au-dela de 8 m/s). Ces plaques sont dans Material_Map.bin d'origine (identique dans LevelsUnmodded).
- Reste a faire : un retour precis (quel half-pipe, quel symptome) pour cibler la correction.
