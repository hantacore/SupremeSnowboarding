# Animations du surfeur (.skl) : etat du mapping dans le proto v10

Jeux : Bone_Player (jeu 0, prototype, 38 os), Bone_Player_1 (Akiko, Ulrika), Bone_Player_2 (Mike, Karl, Keith, Vincent), 34 os. 109 clips distincts.

Bilan : EXPORTE 8, NON MAPPE 51, REFERENCE 1, REMPLACE 16, UTILISE 33.

Mapping des tricks (v15) : table d'origine du jeu (fournie par le joueur) : 8 directions en l'air (Droite=Mute, Haut+Droite=Slob, Haut=Nosegrab, Haut+Gauche=Method, Gauche=Melancholie, Gauche+Bas=Stalefish, Bas=Tailgrab, Bas+Droite=Indy) ; avec Alt : Japan, Backside Shifty, Nosebone, Frontside Shifty, Lien, Roastbeef, Stiffy, Candle. Ordre identique aux clips trick0..trick15 (sans Alt = 0..7, avec Alt = 8..15). Les clips method1, tailgrab1, mellon2 et z_indy_nosebone1/2 ne sont plus utilises.
Virages : turn_hi / turn_low / turn_squat = hauteurs du corps (debout / bas / accroupi profond) d'apres les donnees ; l'association low/midd/hi = vitesse reste une hypothese (turn_midd* n'existe que dans le jeu 0).

| clip | statut | images (par jeu) | usage |
|---|---|---|---|
| air_wobble1 | REMPLACE | jeu 1 : 21 im., jeu 2 : 21 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| balance1 | REMPLACE | jeu 1 : 31 im., jeu 2 : 31 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| balance2 | REMPLACE | jeu 1 : 31 im., jeu 2 : 31 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| balance3 | REMPLACE | jeu 1 : 51 im., jeu 2 : 31 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| balance4 | REMPLACE | jeu 1 : 31 im., jeu 2 : 51 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| bs_air | NON MAPPE | jeu 1 : 17 im., jeu 2 : 17 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| bs_shifty | UTILISE | jeu 1 : 13 im., jeu 2 : 13 im. | Trick : Alt + Haut+Droite (trick9, Backside Shifty) |
| bs_stance_change | NON MAPPE | jeu 2 : 25 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| candle | UTILISE | jeu 1 : 16 im., jeu 2 : 16 im. | Trick : Alt + Bas+Droite (trick15, Candle) |
| cool_flip | NON MAPPE | jeu 1 : 12 im., jeu 2 : 12 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| down_faster | NON MAPPE | jeu 1 : 4 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| fall_01 | REMPLACE | jeu 2 : 2 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| fall_02 | REMPLACE | jeu 2 : 2 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| fall_back | REMPLACE | jeu 1 : 11 im., jeu 2 : 11 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| fall_face | REMPLACE | jeu 1 : 11 im., jeu 2 : 11 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| fall_ground_back | REMPLACE | jeu 1 : 13 im., jeu 2 : 13 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| fall_ground_face | REMPLACE | jeu 1 : 11 im., jeu 2 : 11 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| fall_proto | REMPLACE | jeu 0 : 41 im., jeu 1 : 41 im., jeu 2 : 41 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| fall_proto2 | REMPLACE | jeu 1 : 3 im., jeu 2 : 3 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| fall_proto3 | REMPLACE | jeu 2 : 3 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| fall_roll | REMPLACE | jeu 1 : 2 im., jeu 2 : 2 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| fly01 | UTILISE | jeu 0 : 36 im., jeu 1 : 36 im., jeu 2 : 36 im. | Vol (on_air), en boucle |
| fly02 | NON MAPPE | jeu 0 : 25 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| fs_shifty | UTILISE | jeu 1 : 14 im., jeu 2 : 14 im. | Trick : Alt + Haut+Gauche (trick11, Frontside Shifty) |
| indy | UTILISE | jeu 1 : 26 im., jeu 2 : 19 im. | Trick : Bas+Droite (trick7, Indy) |
| indy_nosebone1 | NON MAPPE | jeu 0 : 62 im. | Clip alternatif, plus utilise depuis la v15 (table de grabs d'origine : trick0..15) |
| indy_nosebone2 | NON MAPPE | jeu 0 : 66 im. | Clip alternatif, plus utilise depuis la v15 (table de grabs d'origine : trick0..15) |
| japan | UTILISE | jeu 1 : 19 im., jeu 2 : 19 im. | Trick : Alt + Droite (trick8, Japan) |
| jump1 | UTILISE | jeu 0 : 41 im., jeu 1 : 11 im., jeu 2 : 11 im. | Impulsion de saut (push) en l'air apres un saut |
| jump2 | NON MAPPE | jeu 0 : 41 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| jump_bflip | UTILISE | jeu 1 : 11 im., jeu 2 : 11 im. | Pose pendant un salto avant / arriere (f_flip_push / b_flip_push) |
| jump_bsspin | UTILISE | jeu 1 : 11 im., jeu 2 : 11 im. | Pose pendant une vrille (fs/bs_spin_push) |
| jump_fflip | UTILISE | jeu 1 : 11 im., jeu 2 : 11 im. | Pose pendant un salto avant / arriere (f_flip_push / b_flip_push) |
| jump_fsspin | UTILISE | jeu 1 : 11 im., jeu 2 : 11 im. | Pose pendant une vrille (fs/bs_spin_push) |
| jump_ollie1 | UTILISE | jeu 1 : 7 im., jeu 2 : 7 im. | Impulsion du saut (premiers 0,26 s en l'air) |
| jump_prepare | UTILISE | jeu 2 : 15 im. | Preparation de saut (bouton saut maintenu) ; jeu 1 retargete depuis Bone_Player_2 |
| jump_speed1 | UTILISE | jeu 1 : 11 im., jeu 2 : 11 im. | Impulsion de depart (start_push) : a l'arret, haut pousse, le clip boucle pendant la poussee |
| landing1 | UTILISE | jeu 0 : 36 im., jeu 1 : 21 im., jeu 2 : 21 im. | Reception (landing, break_point 0.2857) |
| landing1_tumble | REMPLACE | jeu 2 : 66 im. | Chute : remplacee par le ragdoll (physique), clips non joues |
| landing2 | NON MAPPE | jeu 0 : 43 im., jeu 1 : 23 im., jeu 2 : 21 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| landing3 | NON MAPPE | jeu 2 : 23 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| landing_center | UTILISE | jeu 1 : 21 im., jeu 2 : 21 im. | Reception (landing, break_point 0.2857) |
| landing_left | EXPORTE | jeu 1 : 21 im., jeu 2 : 18 im. | Exporte, non utilise (reception gauche/droite : declenchement non branche) |
| landing_prepare1 | NON MAPPE | jeu 0 : 26 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| landing_prepare2 | NON MAPPE | jeu 0 : 26 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| landing_prepare3 | NON MAPPE | jeu 0 : 26 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| landing_right | EXPORTE | jeu 1 : 21 im., jeu 2 : 18 im. | Exporte, non utilise (reception gauche/droite : declenchement non branche) |
| lien | NON MAPPE | jeu 1 : 21 im., jeu 2 : 21 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| lien2 | UTILISE | jeu 1 : 21 im., jeu 2 : 21 im. | Trick : Alt + Gauche (trick12, Lien) |
| mellon1 | UTILISE | jeu 1 : 21 im., jeu 2 : 21 im. | Trick : Gauche (trick4, Melancholie) |
| mellon2 | NON MAPPE | jeu 1 : 21 im. | Clip alternatif, plus utilise depuis la v15 (table de grabs d'origine : trick0..15) |
| menu_b1_pose1 | NON MAPPE | jeu 1 : 167 im. | Poses / animation du menu de selection (pas de menu 3D dans le proto) |
| menu_b1_pose2 | NON MAPPE | jeu 1 : 167 im. | Poses / animation du menu de selection (pas de menu 3D dans le proto) |
| menu_b2_pose1 | NON MAPPE | jeu 2 : 167 im. | Poses / animation du menu de selection (pas de menu 3D dans le proto) |
| menu_b2_pose2 | NON MAPPE | jeu 2 : 167 im. | Poses / animation du menu de selection (pas de menu 3D dans le proto) |
| menu_b2_pose3 | NON MAPPE | jeu 2 : 167 im. | Poses / animation du menu de selection (pas de menu 3D dans le proto) |
| menu_b2_pose4 | NON MAPPE | jeu 2 : 167 im. | Poses / animation du menu de selection (pas de menu 3D dans le proto) |
| menu_blah | NON MAPPE | jeu 1 : 46 im., jeu 2 : 46 im. | Poses / animation du menu de selection (pas de menu 3D dans le proto) |
| method1 | NON MAPPE | jeu 0 : 43 im., jeu 1 : 41 im., jeu 2 : 24 im. | Clip alternatif, plus utilise depuis la v15 (table de grabs d'origine : trick0..15) |
| method2 | UTILISE | jeu 1 : 18 im., jeu 2 : 18 im. | Trick : Haut+Gauche (trick3, Method) |
| mute1 | UTILISE | jeu 1 : 19 im., jeu 2 : 19 im. | Trick : Droite (trick0, Mute) |
| nosebone1 | UTILISE | jeu 1 : 28 im., jeu 2 : 21 im. | Trick : Alt + Haut (trick10, Nosebone) |
| nosegrab1 | UTILISE | jeu 1 : 22 im., jeu 2 : 16 im. | Trick : Haut (trick2, Nosegrab) |
| roast_beef | UTILISE | jeu 1 : 24 im., jeu 2 : 24 im. | Trick : Alt + Gauche+Bas (trick13, Roastbeef) |
| slob | UTILISE | jeu 1 : 21 im., jeu 2 : 16 im. | Trick : Haut+Droite (trick1, Slob) |
| spin_blah1 | NON MAPPE | jeu 1 : 22 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| stale1 | UTILISE | jeu 1 : 27 im., jeu 2 : 27 im. | Trick : Gauche+Bas (trick5, Stalefish) |
| stance_change | NON MAPPE | jeu 0 : 25 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| stance_change2 | NON MAPPE | jeu 0 : 25 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| stance_change_simple | UTILISE | jeu 0 : 10 im., jeu 1 : 16 im., jeu 2 : 16 im. | Joue pendant le demi-tour du switch (stance_simple) |
| start1 | NON MAPPE | jeu 0 : 71 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| stiffy | NON MAPPE | jeu 2 : 46 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| stiffy1 | UTILISE | jeu 0 : 61 im., jeu 1 : 26 im., jeu 2 : 31 im. | Trick : Alt + Bas (trick14, Stiffy) |
| tailgrab1 | NON MAPPE | jeu 0 : 52 im., jeu 1 : 24 im., jeu 2 : 52 im. | Clip alternatif, plus utilise depuis la v15 (table de grabs d'origine : trick0..15) |
| tailgrab2 | NON MAPPE | jeu 2 : 31 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| tailgrab3 | UTILISE | jeu 1 : 16 im., jeu 2 : 15 im. | Trick : Bas (trick6, Tailgrab) |
| test | NON MAPPE | jeu 0 : 64 im. | Non reference par plrbnecnf_1/2 (variantes, prototypes ou declencheur inconnu) |
| trick_dummy | EXPORTE | jeu 1 : 11 im., jeu 2 : 11 im. | Exporte (null_trick), sans objet |
| turn_base | REFERENCE | jeu 0 : 3 im., jeu 1 : 2 im., jeu 2 : 2 im. | Pose neutre : sert de reference pour deduire le repere de la planche depuis les pieds |
| turn_hi | UTILISE | jeu 1 : 26 im., jeu 2 : 26 im. | Virage debout (canting_down0) ; hypothese : freinage a haute vitesse. Image 13 = neutre, 26 images de balayage |
| turn_hi1 | NON MAPPE | jeu 0 : 12 im., jeu 2 : 12 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_hi1_b | NON MAPPE | jeu 0 : 12 im., jeu 2 : 12 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_hi2 | NON MAPPE | jeu 0 : 11 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_hi3 | NON MAPPE | jeu 0 : 12 im., jeu 2 : 13 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_hi3_b | NON MAPPE | jeu 0 : 12 im., jeu 2 : 13 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_hi4 | NON MAPPE | jeu 0 : 11 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_hi_b | EXPORTE | jeu 1 : 26 im., jeu 2 : 26 im. | Exporte (variantes tilt), non utilise : role inconnu (inclinaison avant/arriere ?) |
| turn_hispd_base | NON MAPPE | jeu 2 : 2 im. | Virages grande vitesse (jeu 2 seulement) : non references par plrbnecnf, probablement selectionnes a haute vitesse (canting_damping 17-60 m/s) |
| turn_hispd_hi1 | NON MAPPE | jeu 2 : 12 im. | Virages grande vitesse (jeu 2 seulement) : non references par plrbnecnf, probablement selectionnes a haute vitesse (canting_damping 17-60 m/s) |
| turn_hispd_hi1_b | NON MAPPE | jeu 2 : 12 im. | Virages grande vitesse (jeu 2 seulement) : non references par plrbnecnf, probablement selectionnes a haute vitesse (canting_damping 17-60 m/s) |
| turn_hispd_hi3 | NON MAPPE | jeu 2 : 12 im. | Virages grande vitesse (jeu 2 seulement) : non references par plrbnecnf, probablement selectionnes a haute vitesse (canting_damping 17-60 m/s) |
| turn_hispd_hi3_b | NON MAPPE | jeu 2 : 12 im. | Virages grande vitesse (jeu 2 seulement) : non references par plrbnecnf, probablement selectionnes a haute vitesse (canting_damping 17-60 m/s) |
| turn_hispd_low1 | NON MAPPE | jeu 2 : 12 im. | Virages grande vitesse (jeu 2 seulement) : non references par plrbnecnf, probablement selectionnes a haute vitesse (canting_damping 17-60 m/s) |
| turn_hispd_low1_b | NON MAPPE | jeu 2 : 12 im. | Virages grande vitesse (jeu 2 seulement) : non references par plrbnecnf, probablement selectionnes a haute vitesse (canting_damping 17-60 m/s) |
| turn_hispd_low3 | NON MAPPE | jeu 2 : 12 im. | Virages grande vitesse (jeu 2 seulement) : non references par plrbnecnf, probablement selectionnes a haute vitesse (canting_damping 17-60 m/s) |
| turn_hispd_low3_b | NON MAPPE | jeu 2 : 12 im. | Virages grande vitesse (jeu 2 seulement) : non references par plrbnecnf, probablement selectionnes a haute vitesse (canting_damping 17-60 m/s) |
| turn_low | UTILISE | jeu 1 : 26 im., jeu 2 : 26 im. | Virage bas (canting_down1) ; hypothese : freinage derapant (bas + direction) a faible vitesse |
| turn_low1 | NON MAPPE | jeu 0 : 12 im., jeu 2 : 12 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_low1_b | NON MAPPE | jeu 0 : 12 im., jeu 2 : 12 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_low2 | NON MAPPE | jeu 0 : 11 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_low3 | NON MAPPE | jeu 0 : 12 im., jeu 2 : 13 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_low3_b | NON MAPPE | jeu 0 : 12 im., jeu 2 : 13 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_low4 | NON MAPPE | jeu 0 : 11 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_low_b | EXPORTE | jeu 1 : 26 im., jeu 2 : 26 im. | Exporte (variantes tilt), non utilise : role inconnu (inclinaison avant/arriere ?) |
| turn_midd1 | NON MAPPE | jeu 0 : 26 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_midd2 | NON MAPPE | jeu 0 : 26 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_midd3 | NON MAPPE | jeu 0 : 24 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_midd4 | NON MAPPE | jeu 0 : 11 im. | Ancien jeu de virages (prototype Bone_Player : 4 niveaux midd/hi/low en demi-balayages) remplace par turn_hi/low |
| turn_squat | UTILISE | jeu 1 : 26 im., jeu 2 : 26 im. | Schuss (haut maintenu, vitesse > 5 m/s) : accroupi profond (canting_squat) |
