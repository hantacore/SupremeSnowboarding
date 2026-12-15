# Proto web — notes v7 (2026-12-08) : contrôles + Village/Forest

Complète `proto_notes.md` (v6).

## Contrôles : ce qui est accessible
- **Config textuelle disponible** (plrgencnf.txt) : turning_factor 0.16, squat_control_factor 0.4, squat_speed_limit 12, board_canting_friction_coeff 0.5, updown_dir_scale 2, spin_scale 1, **flip_scale 2.5**, jump_max_load_time 0.85, jump_init_magnitude_factor 0.4, trick_break_ang_momentum_scale 0.3, landing_* (landing_start_height 2.8, landing_reacting_time 0.5) ; morph_cnf.txt (vitesses de morphing par état) ; animations `Bone_Player/*.skl` (voir `anim_mapping.md`).
- **Non accessible** : le mapping touches/axes → actions et la loi de commande (code machine de Supreme_Game.dll : Player, Physics, Air_Controller, Trick, Trick_Snooper, Down, Push, Ollie…). Un désassemblage x86 serait nécessaire (non fait). Le proto reconstruit donc les contrôles d'après ces paramètres et les conventions du genre.

## Implémentation proto v7
- Au sol : stick/bas = `down` analogique (0..1) → tassement : virage ×(1+0,8·tuck), adhérence latérale +4·tuck·|steer|, traînée −38 %, freinage de carving 1,2·tuck·|steer|.
- En l'air : gauche/droite = vrille ; haut/bas = salto (vitesse flip_scale·2,2 rad/s, lissée) ; grabs : points au temps de maintien (>0,25 s) ; réception : salto non terminé = « Salto raté ! » (chute) ; points salto 300 par tour.
- Pad : stick Y analogique, croix haut/bas aussi ; X/Y/B = grabs en l'air seulement (B freine, Y caméra, X se tasse au sol).

## Village / Forest
- Les classes sans `trimesh_file` dans `_Class` ont un bloc séparé `<Classe>_Mesh` (trimesh_file/material_file) ou `<Classe>_Animated_Mesh` (morph_data_file → Morph.txt : hx_name, default_mesh_name, scale). `build_models.py` les parse : Slope_*, Sign_*, Valo_Tolppa, Tree_Fir_*, Tree_Old, souches, clôtures, bannières…
- **Bannières** : texture = `animated_mesh_texture_id` de l'instance → liste `Animated_Mesh_Texture {filename, idx}` de Object_Classes.txt. Clé de modèle `Banner_Wide#<id>` (suffixe ajouté par build_levels). Maillage par défaut du morph (non animé).
- UV > 8 (tuilage) : échelle int16 par prop (`us`).
- Village_Easy/Medium/Hard : Material_Map + shadow.qua.bin appliqués (`build_ground.py <id> <dossier>` ; sous-dossiers d'ambiance de casse variable ; résolutions d'ombre différentes selon ambiance → rééchantillonnées).
