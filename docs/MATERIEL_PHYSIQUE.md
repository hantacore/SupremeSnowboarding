# Impact du materiel (planches, personnages) sur la physique

Source : `Data_cleared/Boards`, `Data_cleared/Characters`, DLL decompilee (Supreme_Game.dll, Main_Menu.dll).

## Planches (13)
- `boardcnf.txt` : `norm_friction_scale`, `dir_friction_scale`, `speed_compesation_scale` = **1,0 pour les 13 planches** (lus par la DLL, defaut 1,0). Aucun effet : toutes les planches glissent pareil.
- `menu_board_cnf.txt` : `sidecut_radius`, `friction`, `flexibility` (notes 1 a 5). Ces mots n'existent que dans **Main_Menu.dll** (barres d'affichage du menu), pas dans Supreme_Game.dll : aucun effet sur la physique.
- `uniform_scale`, `board_scale`, `board_offset` (par personnage) : visuel uniquement (echelle/position du modele de planche).
- Verification approfondie (v91) :
  - Les 13 `boardcnf.txt`, `board_tri.txt` et `board_mat.txt` ne different que par les chemins de fichiers/textures ; rotations (-pi/2 sur y), `y_offset` 0 et echelles 1 sont identiques.
  - `boardcnf.txt` n'a qu'un seul lecteur dans la DLL (FUN_1007b780, appele par le chargeur de modele FUN_1007bbb0). Correction v99 : les trois facteurs ne sont PAS jetes. A la fin de `FUN_1007bbb0` ils sont copies dans l'objet planche (`+0x34` norm_friction_scale, `+0x38` dir_friction_scale, `+0x3c` speed_compesation_scale) et le corps rigide (`FUN_10098360`, via `this+500`) les relit : coefficient de Coulomb x norm, prise laterale x dir, `reference_speed` x speed_comp. Comme les 13 planches valent 1,0, l'effet numerique reste nul.
  - Les quatre points d'appui du sol (nez, talon, carres) sont calcules dans le repere du corps rigide (FUN_1009bc70), sans lien avec le maillage de la planche ; la longueur des planches (150 a 162 cm) est donc visuelle.
  - Limite : je n'ai pas pu verifier a 100 % chaque constante des points d'appui (le decompilateur les a perdues) ; je n'ai rien trouve qui les relie a la planche.
- Conclusion : le choix de la planche est **sans effet numerique** dans le jeu d'origine (les trois facteurs existent mais valent 1,0 partout) (les caracteristiques du menu sont de l'affichage).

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

## Fait en v91
`SB_PHYS.personnages` (37 entrees : 6 personnages, guide, 30 Bulk) lu dans les `plrcnf.txt` ; `SB_PHYS.choisir(nom)` est appele au changement de personnage (touche V / L3). Mesure sur 40 s de descente : vitesse max 38,4 (50 kg) contre 38,6 (60 kg) : la difference de traînee n'apparait pas encore a cette vitesse (non terminale) ; le saut de Vincent/guide est +3 %.

## Verification de la chaine complete (24/12/2026)
- `menu_board_cnf.txt` (sidecut_radius / friction / flexibility, differents d'une planche a l'autre) : seul lecteur = Main_Menu.dll (parseur a 0x1002f660 : 3 attributs enregistres dans l'objet du menu aux offsets +0x20/+0x24/+0x28, utilises par Board_Shower::Paint pour les barres de notes). Aucune de ces chaines n'existe dans Supreme_Game.dll, Supreme.exe, Supreme_Server.dll ni HMG_*.dll (recherche ASCII et UTF-16).
- Supreme_Game.dll n'importe rien de Main_Menu.dll ; Supreme.exe n'importe de Main_Menu que des fonctions de menu generiques (Select, Change_Page, Init_Game_Menu...), aucune de Board_Shower. Seul l'index de la planche choisie arrive au jeu.
- Cote jeu : index -> `data/boards/board_types.txt` -> `boardcnf.txt` de la planche -> objet planche (+0x34 norm_friction_scale, +0x38 dir_friction_scale, +0x3c speed_compesation_scale, valeurs par defaut 1,0 dans le chargeur) -> corps rigide (construit avec le pointeur de la planche du joueur : board_type_list[board_index], FUN_1007fb40 / constructeur du rigide, champ this+500). Le seul ecrivain de +0x34..0x3c est le chargeur FUN_1007bbb0 ; les 13 boardcnf.txt valent 1,0.
- Conclusion inchangee : les valeurs de menu_board_cnf.txt ne sont que de l'affichage ; elles n'ecrasent ni ne remplacent rien dans la physique.
