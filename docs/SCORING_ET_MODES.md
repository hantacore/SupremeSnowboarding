# Scoring (juge d'origine) et modes de jeu

Etat : **implemente en v168** (`web/lib/judge.js`, `web/lib/judge_cfg.js`, `web/lib/modes.js`, hooks dans `web/index.html`, ecran de modes dans `web/extras/lib/sblobby.js`).
Test unitaire du juge : `node tools/test_judge.mjs`. Les `judge.txt` sont convertis par `tools/build_judge_cfg.py` (outil de developpement).

## 0. Detection des figures dans la DLL (decodee en v168)

Un "Trick snooper" est branche sur le joueur (FUN_10085130 : joueur+0x1c8). Le corps (FUN_10098360, pas fixe de 10 ms) l'appelle :
- **decollage** (FUN_100aa260), au saut voulu : cree une figure (0x4c octets) si le juge n'est pas deja en vol. Enregistre : mur (type 0 = big air, 1/2 = mur du half-pipe), position du surfeur (`flipped`), sens avant/arriere de la planche par rapport a la vitesse (`fwd`), sens du salto voulu (`flip_type` 1 avant / 2 arriere, seuil sur l'entree).
- **chaque pas en l'air** (FUN_100aa650) : compte les images, le temps de vol, le grab tenu (nom ; la DLL ne remet jamais le nom a vide : le ratio de grab compte donc toutes les images apres le premier grab), le point haut, les **passages tete en bas** (`head_down_count` : front montant de M[4] < 0, une inversion = un salto) et integre la **rotation autour de l'axe haut du corps** (`spin += (M[1]*w.x + M[4]*w.y + M[7]*w.z) * 0,01`).
- **atterrissage** (FUN_100aa870, param = cosinus entre l'axe avant de la planche et la direction de la vitesse) : n'a lieu que si le vol a dure >= 0,5 s. Calcule : `landing = |cos|` ; `reversed` = (cos > 0) != `fwd` ; `flips` = nombre d'inversions (negatif si salto arriere) ; **demi-tours** `p180` = `2 x tours entiers + 1` (si l'orientation est inversee par rapport au decollage en big air) ou `2 x tour le plus proche` (sinon), signe selon le sens de rotation et la position du surfeur (frontside/backside) ; `grab_ratio` = images en grab / images ; `Switch` si le pied avant a l'arrivee differe du pied de depart ; en half-pipe `alley_oop` = (mur, position, sens de rotation).
- **chute** (FUN_100ac460) : dans les 2 s (big air) ou 5 s (half-pipe) apres une figure, ou en vol, la figure est marquee tombee (`fall_point_factor`).

**Noms** (FUN_100ab6e0/100abfa0/100abd50/100ac240/100ab590) : `Switch` + `Fs`/`Bs` (+ `Alley Oop`) + degres (|demi-tours| x 180) + salto (`Frontflip`/`Backflip`, `Double`, `Triple`) + grab le plus tenu ; combinaisons : `Ninety Roll`, `Misty Flip` (big air) / `Mctwist` (pipe), `Wetcat` (-5 demi-tours), `Haakon Flip`, `Rodeo` (salto arriere + rotation), `Corkscrew` (rotation avec salto de depart), `To Fakie` (pipe : vol droit qui ressort en arriere), `Air` si rien.

**Score** d'une figure (FUN_100ac9e0) : `landing x c.landing + grab_ratio x c.grab + |p180| x c.p180 + |flips| x c.flip + c.offset (+ c.alley_oop) (+ c.to_fakie si inverse)`, plafonne a `clamp` (10). Categories : sans rotation (`flips == 0` et `|p180| < 2`) -> Non_Rotation ; sinon Rotation ; big air -> Bigair. Amplitude (FUN_100ab000) : `max_points x clamp((hauteur + height_offset) / max_height)`.

**Notes d'epreuve** : half-pipe (FUN_100ac5b0) : moyenne sans rotation + moyenne rotation + amplitude moyenne + somme / (max(min_rot_hits, nb rot) + max(min_non_rot_hits, nb non rot)) ; < 20 echec, > 31 reussi. Big air (FUN_100aca60) : figure la plus longue : score + amplitude ; < 12 echec, > 18 reussi. Les figures tombees sont multipliees par `fall_point_factor`.

Points a verifier (hypotheses marquees dans le code) : cote du mur (type 1/2 selon le signe de l'ecart a l'axe : si "Alley Oop" apparait du mauvais cote, inverser dans `jdgPipeType`) ; `Switch` = le surfeur roule avec le pied avant different de son pied de depart a l'impulsion du saut (corrige en v170) ; `ptsScale` (50 points de jeu par point de juge).

## 1. Le juge d'origine (Supreme_Game.dll)

Fichiers : `Levels/<Biome>/{HALFPIPE,RAMP}/Easy/judge.txt` et `PRACTICE/Tracks/Easy/judge.txt`.
Config chargee par FUN_100a9a80 (x3, une par categorie) et FUN_100a9cf0 (x2, amplitudes).

Sections : `Rotation`, `Non_Rotation`, `Bigair` (cles p180, alley_oop, flip, grab, to_fakie, offset, landing, clamp), `Bigair_Amplitude` / `Pipe_Amplitude` (max_height, height_offset), `Misc` (fall_point_factor, min_rot_hits, min_non_rot_hits). Valeurs par defaut DLL : fall_point_factor 0.25, min_rot_hits 5, min_non_rot_hits 1.

### Score d'une figure (FUN_100ac9e0)
Lineaire, plafonne par `clamp` :
`pts = cfg.A*x0 + cfg.B*x1 + |x3|*cfg.C + |x2|*cfg.D + offset (+ cfg.alley_oop si alley-oop) (+ cfg.to_fakie si to fakie)`, min(pts, clamp)
ou x0..x3 = parametres mesures de la figure (rotation en demi-tours p180, flip, temps de grab, nombre de rotations). La correspondance exacte cle -> coefficient (offsets +0xc, +0x14, +0x1c, +0x20) reste a confirmer par un test en jeu.
Le total est multiplie par un facteur par figure (champ +0xc de la config, 1.0 si absent).

### Note de l'epreuve (FUN_100ac5b0, fin de run)
Quatre composantes, chacune sur 0-10 (half-pipe) :
1. moyenne des figures avec rotation (Rotation), 
2. moyenne des figures sans rotation (Non_Rotation),
3. amplitude : `FUN_100ab000` = ((hauteur + height_offset) / max_height), plafonne a 1, x facteur ; moyenne sur les sauts,
4. variete/quantite : somme des points / (max(min_rot_hits, nb_rot) + min_non_rot_hits), plafonne.
Rampe (Big Air) : 2 composantes (figures + amplitude Bigair). La somme est comparee a deux seuils : en dessous du plus bas = `pipe_failure` (annonceur), sinon `END_normal` / `END_technical` (selon le nombre de figures et les criteres de mesure) / `END_high` (amplitude haute). Chute = annonce `FALL`/`falling` et run invalide (`fall_point_factor` reduit le score d'une figure ratee).
Orientation : "Switch" si pied inverse, "Corkscrew" (rotation + flip), "To Fakie", "Alley Oop" (FUN_100aa870) ; noms de figure construits a partir de ces etats (FUN_100ab040/100ab2e0).

## 2. Ce que fait le port aujourd'hui
`trickName(spin,flip,grabs)` (index.html) : points fixes (flips*300 + rot/90*100 + 200 corkscrew + 120/s de grab + 60/grab), ajoutes a `S.score` a l'atterrissage. Pas d'amplitude, pas de moyenne, pas de seuils, pas de judge.txt.

## 3. Module `SB.judge` (fait)
- Charge `judge.txt` du niveau (ou valeurs par defaut par type), calcule score par figure (formule 1), note d'epreuve (formule 2), garde le total libre (arcade) en plus de la note 0-10.
- Le score arcade actuel reste affiche ; la note juge sert au championnat (types half-pipe/rampe) et aux modes freestyle.

## 4. Les 4 modes
| Mode | Objectif | Fin | Classement |
|---|---|---|---|
| Course | arriver premier | ligne d'arrivee | place (points championnat 10/6/4/2/1/0) |
| Contre-la-montre | meilleur temps, seul, ghost optionnel | ligne d'arrivee | temps (record local + ghost) |
| Freestyle | meilleur score | ligne d'arrivee | score du juge (arcade + note) |
| Freestyle competition | meilleur score en temps limite, sans chute | fin du chrono ; une chute = run termine (score conserve jusqu'a la chute, ou 0 : a trancher) | score |
| Figure imposee (v186) | comme la competition ; une figure obligatoire (ex. 720 en half-pipe) doit etre reussie au moins une fois, sinon score = 0 | fin du chrono ou chute | score (0 si non reussie) |

Parametres par niveau : `modes` autorises (ex. half-pipe/rampe : freestyle + competition seulement ; descente : course + CLM + freestyle), `timeLimit` pour la competition (defaut 90 s, 60 s rampe).

## 5. Integration lobby / selection de niveau
- Carte des pistes : apres choix du niveau, un second ecran (ou onglets) propose les modes disponibles ; icone par mode.
- Etat commun `S.mode` ∈ {race, trial, free, comp}, memorise par niveau dans localStorage (`sb_mode_<niveau>`).
- Records separes par mode : temps (race/trial), score (free/comp) ; ghost uniquement trial et race.
- HUD : race = place/N ; trial = temps + delta ghost ; free = score ; comp = score + compte a rebours + indicateur "sans chute".
- Fin d'epreuve : ecran de resultats (temps / score / note juge, nouveau record).

## 6. Livraison
Tout est livre en v168 (juge, 4 modes, selection dans la carte du lobby, records par mode). Anciennement prevu :
1. v168 : `SB.judge` (config + formules) + HUD note, sur half-pipe uniquement, avec tests de coherence contre judge.txt.
2. v169 : selecteur de mode dans la carte des pistes + etat S.mode + records par mode.
3. v170 : freestyle competition (chrono, fin sur chute) + ecran de resultats.
4. v171 : ghost du contre-la-montre integre au mode, port rampes/Big Air.

## 7. Points a confirmer
- Mapping exact des coefficients de la formule 1 (test : rejouer une figure connue et comparer).
- Seuils numeriques `_DAT_1016afc4/1016afc8/10163a6c/1016aca0` (a lire dans le binaire).
- Competition : score conserve ou nul apres chute.


## Commentateur (v172)

`snd/announcer/lines.txt` est une grammaire : chaque regle = alternatives (une par ligne, poids entier optionnel en tete), mots entre guillemets = fichiers .au, autres mots = regles. Evenements declenches par la DLL (FUN_100aa870 atterrissage, FUN_100ac460 chute, FUN_100ac5b0 / FUN_100aca60 notes, FUN_10141860 presentation) : `END_normal`, `END_technical`, `END_high`, `falling`, `pipe_success`, `pipe_failure`, `big_air_success`, `big_air_failure`, `welcome_to`, `next_up`. TRICK_NAME = mots du nom de figure (minuscules, espaces -> `_`) ; le grab est marque `*` et prend `END_<grab>` s'il est le dernier mot. `jumping` et `quarter_pipe` ne sont references nulle part dans la DLL (inutilises). Implementation : `web/extras/lib/sbann.js`.

## Sketchy (ajout du port, hors DLL)
Points de la figure et de l'amplitude divises par 2 si, a la reception : (1) l'axe de la planche s'ecarte de plus de 45 deg de la direction de glisse (avant ou arriere ; tous deux projetes dans le plan de la pente, la vitesse verticale ne compte pas), ou (2) (v233) le haut de la planche s'ecarte de plus de 25 deg de la normale de la pente (ecart d'angle planche / pente au contact : nez, talon ou carre qui accroche).

