# Chutes et tumbles : mécanique d'origine (analyse du 2026-12-29)

But : remplacer le ragdoll du port par le comportement d'origine (clips + corps rigide), sans correction de trajectoire.
Sources : `Supreme_Game.dll` décompilé (`gh_out/dec_all.c`), `plrgencnf.txt`, `morph_cnf.txt`, `plrbnecnf_*.txt`, clips `.skl`.
Légende : **[lu]** lu dans le décompilé, **[déduit]** déduit, **[à faire]** non résolu.

## 1. Deux événements distincts : tumble et chute

États du contrôleur (`FUN_10095f40`, champ `this+0x18`) : 1 normal, **2 transition de chute/tumble**, **0xb chute**, 3 charge de saut, 4/5/6 saut et air, 7/8/9 réception, 10 poussée de départ.

**Déclenchement** (`FUN_10096f60`, appelé avec le vecteur d'impulsion de contact J) **[lu]**
- ignoré si déjà en chute (drapeau `+0x98`) ou si l'état courant ou demandé est 2.
- `f = |J| * 60` (la constante `_DAT_1016aa78` est lue comme 60 d'après la doc physique).
- `f > fall_impulse_limit (700)` : drapeau chute `+0x98 = 1`, état cible `+0x20 = 0xb` (chute).
- sinon `f > tumble_impulse_limit (200)` **et** état courant = 1 (sol normal) : état cible `+0x20 = 1` (tumble : on retombe en état 1 après l'animation).
- sinon rien : en dessous de 200, le choc est ignoré. Un tumble n'a jamais lieu en l'air.
- Dans les deux cas l'état courant passe à 2, et la **direction** `+0x84` est choisie ainsi, avec s = +1, ou −1 si le drapeau de stance `+0x39` est actif (stance inversée) :
  - si `|Jx| < |Jz|` : `s*Jz <= 0` donne 0 (avant), sinon 1 (arrière)
  - sinon : `s*Jx > 0` donne 2 (gauche), sinon 3 (droite)
  Ces valeurs 0 à 3 sont l'ordre de `tumble_front/back/left/right`.
- `FUN_100970b0` force directement l'état 0xb (drapeaux `+0x95` et `+0x98`) sans impulsion : c'est le chemin « chute imposée » (appelé par un événement externe, à identifier **[à faire]**).

**Entrée en état 2** (case 2 de `FUN_10095f40`) **[lu]** : la première fois, si la cible est 0xb on appelle la méthode +8 de l'objet événementiel du joueur (`FUN_100882a0`, probablement le son/vibration de chute), sinon la méthode +0x1c (son de tumble). Dès que l'état demandé est atteint, `état = cible (0xb ou 1)` et `+0x84 = 4` (direction « aucune »).

**Fin de chute** (case 0xb) **[lu]** : tant que la vitesse `|v|` (`+0x394`) est inférieure à `fall_end_speed (8)`, un compteur `+0x44` augmente d'un pas de temps ; quand il dépasse `fall_wait_time (2.5)`, `FUN_10085170` est appelé. Cette fonction réinitialise le joueur (position et repère de départ, compteur de resets `+0x1c4`). **Le compteur ne baisse pas** quand on repasse au-dessus de 8 m/s : c'est un cumul de temps lent, pas une durée fixe de 2,5 s.

## 2. Physique pendant la chute (déjà portée, à vérifier)

- Frottement de Coulomb `fall_friction_factor_norm = 8`, fluide `fall_friction_factor_fluid = 7.5`, air `air_fluid_friction_coeff_fall = 14` (doc `REVERSE_ENGINEERING.md` §9).
- La renormalisation de vitesse (vitesse de référence) est désactivée en chute (`FUN_10096ca0`).
- **Le joueur reste un corps rigide unique** (le même qu'en jeu normal) : la trajectoire n'est pas pilotée par un ragdoll. Le port, lui, remplace la position du joueur par le bassin d'un ragdoll de 15 particules (rider.js, `R.rag`). C'est l'écart principal à supprimer.

## 3. Animations

Handles (`plrbnecnf_*.txt`) : `tumble_front/back/left/right` (= `balance1/3/4/2.skl`, 31 à 51 images), `fall_roll` (`fall_roll.skl`, **2 images**), `fall_roll_air` (`air_wobble1`, 21), `fall_falling_face/back` (`fall_face/back`, 11), `fall_ground_face/back` (11 / 13).

**Tumble** **[lu]** (`FUN_1008a020`, init de la sous-machine) : id d'animation = `direction + 0x17` ; **phase de départ = `tumble_start_index_temp` = 0,25** du clip (on saute le premier quart). Vitesse de fondu `tumble_morphing_speed` 0,013 et `tumble_trans_speed` 0,067 (morph_cnf). C'est un clip joué une fois, que le port sait déjà jouer (`S.tumb`, `tumbDir`).

**Chute** **[déduit]** : les clips `fall_*` sont les poses d'un état « chute » avec leurs vitesses de fondu :
`fall_sub_trans_speed 0,065`, `fall_roll_morphing_speed 0,01`, `fall_ground_morphing_speed 0,015`, `fall_falling_morphing_speed 0,04`, `fall_trans_speed 0,05`, plus `fall_air_blend_start/end_height 1/3`.
Hypothèse de fonctionnement (à valider) : en l'air, `fall_falling_face/back` (11 images : le corps part vers l'avant ou l'arrière) puis, au contact du sol, `fall_ground_face/back` ; `fall_roll` (seulement 2 images) est une pose de roulé qui sert de base à une rotation pilotée par la physique ; `fall_roll_air` (`air_wobble1`) est la version en l'air.
**[à faire]** : décoder la sous-machine de chute elle-même (les fonctions des vtables `1016a8c0` à `1016a908`, autour de `FUN_1008b620` et `FUN_1008b7f0`, qui sortent des ids de clips 0xb, 0xc, 0xd, 0xe) pour confirmer : le critère face/dos, le critère air/sol, ce qui pilote la rotation du roulé, et la table id interne vers handle (les ids du décompilé ne sont pas l'indice de `sequence_data`, ex. 0x17 à 0x1a pour les tumbles).

## 4. Ce que fait le port aujourd'hui (écarts)

| Sujet | Original | Port |
|---|---|---|
| Déclencheur | impulsion de contact : > 700 chute, 200 à 700 tumble (sol seulement) | règles d'angle/vitesse (« Mauvais atterrissage », « Atterrissage trop dur », « Salto raté », collision objet, roche) ; tumble séparé via `S.tumb` |
| Direction du tumble | signe et composante dominante de J | déjà reprise pour les chocs d'objets (v148) |
| Pendant la chute | même corps rigide, frottements de chute | `S.v*0.55` au déclenchement, puis le joueur suit le bassin du ragdoll |
| Durée | cumul de temps à `|v|` < 8, seuil 2,5 s | durée fixe `fallWait` 2,5 s |
| Rendu | clips fall_* / tumble_* | ragdoll verlet, aucun clip de chute joué |

## 5. Plan proposé

1. **Corps rigide en chute** : supprimer le pilotage du joueur par le ragdoll (le joueur garde sa physique avec les frottements de chute) ; fin de chute au cumul `|v| < 8` pendant 2,5 s au lieu de la durée fixe ; supprimer le `×0,55` (pas de correction de trajectoire).
2. **Déclenchement par impulsion** quand l'impulsion existe (objets, rock-fall déjà là) ; garder les règles d'atterrissage actuelles pour le terrain, car l'original n'en a pas d'équivalent connu (voir `BACKLOG_FIDELITE.md`).
3. **Clips** : tumble déjà là (ajouter le départ à 25 %) ; chute : jouer `fall_falling_*` puis `fall_ground_*`, `fall_roll` avec fondus de morph_cnf, une fois la sous-machine décodée.
4. **Interrupteur** `?ragdoll=1` pour comparer, et vanilla/extras : le ragdoll reste disponible comme extra si on veut le garder.


## Complements (v221)
- Table d'ids d'animation du moteur : 17 fall_roll, 18 fall_roll_air, 19/20 fall_ground_face/back, 21/22 fall_falling_face/back, 23-26 tumble front/back/left/right.
- Controleur de chute FUN_1008a0a0, 3 modes : 0 roulade (temps +0,01/pas, melange par hauteur 1 a 3 m), 1 sol (temps vers 1 a 0,015, face/dos vers m3<0 a 0,065), 2 chute (temps vers 1-penetration a 0,04). Transitions : mode0->2 si dot<pi/2 et contact planche ; ->1 si contact tete et dot<0,2pi ; mode1->0 si h>1 ou (en l'air/sans contact et pen>0,4).
- Declenchement : impulsion |J|*60 > 700 = chute, > 200 = tumble ; contact du 4e point (tete) force la chute (FUN_100970b0).
- Fin : chrono lance sous 8 m/s, +0,01/pas, > 2,5 -> reinit joueur (FUN_10085170).
- Clips : tete-bassin dans fall_falling_face (+7 en y Max) vs back (-9), ground_face (+26) vs back (-22) : face = tete vers +y Max. Signe cote port non verifie en jeu (FSG).
