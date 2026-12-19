# Impact du materiel (planches, personnages) sur la physique

Source : `Data_cleared/Boards`, `Data_cleared/Characters`, DLL decompilee (Supreme_Game.dll, Main_Menu.dll).

## Planches (13)
- `boardcnf.txt` : `norm_friction_scale`, `dir_friction_scale`, `speed_compesation_scale` = **1,0 pour les 13 planches** (lus par la DLL, defaut 1,0). Aucun effet : toutes les planches glissent pareil.
- `menu_board_cnf.txt` : `sidecut_radius`, `friction`, `flexibility` (notes 1 a 5). Ces mots n'existent que dans **Main_Menu.dll** (barres d'affichage du menu), pas dans Supreme_Game.dll : aucun effet sur la physique.
- `uniform_scale`, `board_scale`, `board_offset` (par personnage) : visuel uniquement (echelle/position du modele de planche).
- Conclusion : le choix de la planche est **cosmetique** dans le jeu d'origine.

## Personnages (`plrcnf.txt`)
Trois valeurs agissent sur la physique (lues dans le config rigide : +0x34 fluide, +0x58 masse, +0x6c impulsion de saut) :

| groupe | masse | impulsion de saut max | vitesse de saut (imp/masse) | fluide |
|---|---|---|---|---|
| Akiko, Mike, 10 Bulk (12) | 50 | 250 | 5,0 m/s | 3 |
| Ulrika, Karl, Bulk (12) | 55 | 275 | 5,0 | 3 |
| Keith, 6 Bulk | 60 | 300 | 5,0 | 3 |
| Vincent, Guide, 7 Bulk | 60 | 310 | 5,17 | 3 |
| Ghost_1 (fantome) | 50 | 350 | 7,0 | 3 (defaut) |

- Le saut est quasi identique pour tous (5 m/s) ; seuls Vincent/Guide (+3 %) et le fantome (+40 %) different.
- La masse agit surtout sur la trainee lineaire `fluide/masse` : 0,06 /s a 50 kg, 0,05 /s a 60 kg (-17 %). Vitesse limite sur 20 degres (mu 0,075) : environ 44 m/s a 50 kg contre 53 m/s a 60 kg (+20 %), a confirmer en jeu.
- Le couple de direction et l'inertie de lacet sont tous deux proportionnels a la masse (dans le proto : `masse * virage`, inertie `masse/12`) : la masse s'annule, la maniabilite ne change pas.
- `handicap_cnf.txt` : `max_slowdown_human = 5`, `max_slowdown_ai = 13`, `goal_dist_diff_max_meters = 60` : ralentissement/rattrapage des IA, pas du joueur.

## Etat du proto
`P.mass=50`, `P.jumpImp=250`, `P.fluid=3` = exactement les valeurs d'Akiko/Mike (ce n'etaient donc pas des reglages mais des valeurs de config, correction de la note de PHYSIQUE_ECARTS.md). Le proto ignore la difference de masse/saut entre personnages.

## Proposition
Ajouter dans `physique.js` une table par personnage (masse, saut, fluide) et l'appliquer selon le personnage choisi : cout faible, effet visible surtout par la vitesse limite des personnages de 60 kg.
