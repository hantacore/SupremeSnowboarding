# Scoring (juge d'origine) et modes de jeu

Spec de travail, v167. Rien n'est encore code dans le jeu : ce document fixe le modele a porter.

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
Rampe (Big Air) : 2 composantes (figures + amplitude Bigair). La somme est comparee a deux seuils : en dessous du plus bas = `pipe_failure` (annonceur), sinon `END_normal` / `END_technical` (apres 170 ms... soit >=0xab figures + criteres de mesure) / `END_high` (amplitude haute). Chute = annonce `FALL`/`falling` et run invalide (`fall_point_factor` reduit le score d'une figure ratee).
Orientation : "Switch" si pied inverse, "Corkscrew" (rotation + flip), "To Fakie", "Alley Oop" (FUN_100aa870) ; noms de figure construits a partir de ces etats (FUN_100ab040/100ab2e0).

## 2. Ce que fait le port aujourd'hui
`trickName(spin,flip,grabs)` (index.html) : points fixes (flips*300 + rot/90*100 + 200 corkscrew + 120/s de grab + 60/grab), ajoutes a `S.score` a l'atterrissage. Pas d'amplitude, pas de moyenne, pas de seuils, pas de judge.txt.

## 3. Cible : un module `SB.judge`
- Charge `judge.txt` du niveau (ou valeurs par defaut par type), calcule score par figure (formule 1), note d'epreuve (formule 2), garde le total libre (arcade) en plus de la note 0-10.
- Le score arcade actuel reste affiche ; la note juge sert au championnat (types half-pipe/rampe) et aux modes freestyle.

## 4. Les 4 modes
| Mode | Objectif | Fin | Classement |
|---|---|---|---|
| Course | arriver premier | ligne d'arrivee | place (points championnat 10/6/4/2/1/0) |
| Contre-la-montre | meilleur temps, seul, ghost optionnel | ligne d'arrivee | temps (record local + ghost) |
| Freestyle | meilleur score | ligne d'arrivee | score du juge (arcade + note) |
| Freestyle competition | meilleur score en temps limite, sans chute | fin du chrono ; une chute = run termine (score conserve jusqu'a la chute, ou 0 : a trancher) | score |

Parametres par niveau : `modes` autorises (ex. half-pipe/rampe : freestyle + competition seulement ; descente : course + CLM + freestyle), `timeLimit` pour la competition (defaut 90 s, 60 s rampe).

## 5. Integration lobby / selection de niveau
- Carte des pistes : apres choix du niveau, un second ecran (ou onglets) propose les modes disponibles ; icone par mode.
- Etat commun `S.mode` ∈ {race, trial, free, comp}, memorise par niveau dans localStorage (`sb_mode_<niveau>`).
- Records separes par mode : temps (race/trial), score (free/comp) ; ghost uniquement trial et race.
- HUD : race = place/N ; trial = temps + delta ghost ; free = score ; comp = score + compte a rebours + indicateur "sans chute".
- Fin d'epreuve : ecran de resultats (temps / score / note juge, nouveau record).

## 6. Plan de livraison
1. v168 : `SB.judge` (config + formules) + HUD note, sur half-pipe uniquement, avec tests de coherence contre judge.txt.
2. v169 : selecteur de mode dans la carte des pistes + etat S.mode + records par mode.
3. v170 : freestyle competition (chrono, fin sur chute) + ecran de resultats.
4. v171 : ghost du contre-la-montre integre au mode, port rampes/Big Air.

## 7. Points a confirmer
- Mapping exact des coefficients de la formule 1 (test : rejouer une figure connue et comparer).
- Seuils numeriques `_DAT_1016afc4/1016afc8/10163a6c/1016aca0` (a lire dans le binaire).
- Competition : score conserve ou nul apres chute.
