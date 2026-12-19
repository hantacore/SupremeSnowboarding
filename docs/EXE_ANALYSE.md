# Analyse de Supreme.exe

Resume de ce qui a ete lu dans l'executable d'origine (decompilation Ghidra + desassemblage) et ce qui reste inconnu. L'exe n'est pas dans le depot ; `tools/exedis.py` sert a relire une fonction par son adresse.

## 1. Architecture
- `Supreme.exe` est le menu et l'orchestrateur : il charge `Supreme_Game.dll` (le jeu et la physique), `Main_Menu.dll`, `HMG_*.dll` (noyau, 3D, son, entrees Cetsup/DirectInput) et `UIT.dll`. Les textes viennent de `Data/Main_Menu` (listes d'identifiants `ID_*`, `TEXT_ID_*`).
- Les classes de l'exe sont dans l'espace `Structure` (menus et sequences) ; la classe d'entree de jeu est `Supreme_Snowboarding::Input` (classe de base abstraite dans l'exe) avec trois implementations dans l'exe : clavier (vtable 0x46d80c, mise a jour 0x40e1f0), manette (vtable 0x46d864, mise a jour 0x40e9c0) et souris (vtable 0x46d8a0, mise a jour 0x40f2b0). L'IA a la sienne dans la DLL (`AI_Player_Input`).

## 2. Entrees (lues au desassembleur)
Toutes remplissent le meme bloc, lu par l'automate de la DLL : +4/+5 = axe vertical > 0,2 (accroupi / poussee), +6/+7 = boutons, +8 = bouton arme-saut, +0xc = direction (-1..1), +0x20 = axe vertical brut.
- **Clavier** : direction cible = -1/+1 (gauche/droite), multipliee par 0,5 tant que la touche (0) n'est pas tenue ; avec la touche de saut tenue la cible vaut 0 (ou x0,3 si la touche (0) est tenue). Rampe 0,03 par pas de 10 ms. Touches : 0 (modificateur d'amplitude), 1 (saut), 2 (figure), 3 gauche, 4 droite, 5 arriere (+1), 6 avant (-1).
- **Manette** : axes lus normalises puis x1,25 et bornes a [-1,1] (champs +0x28/+0x2c). Direction = axe X sans rampe. Bouton saut relache : direction = X x (0,5 + 0,5 x avant), avant = max(0, -Y) ; bouton saut tenu : seule la partie de |X| au-dessus de 0,8 compte, x1,1 (donc 0 a 0,22).
- **Souris** : X = (axe - 512)/512 ; zone morte puis, bouton A tenu : (X -/+ 0,2) x 1,2. Utilisee surtout par les menus.
- Une classe `Time_Compensated_Keyboard` (file de touches horodatees) sert aux parties en reseau, pas a la physique.

## 3. Modes de jeu (classes de l'exe)
Arcade (course, half-pipe, stadium ramp, time attack), Championnat (qualification, courses, pratique, cérémonie, trois clubs), « OEE » (jeu avec classement de clubs et points), Practise, multijoueur (reseau, ecran partage, half-pipe, stadium ramp), Hall of Fame (5 pistes), replays / fantomes (5 temps fantomes par piste). Les 4 moments de la journee (jour, nuageux, coucher de soleil, nuit) et 4 niveaux de detail sont des reglages du menu.

## 4. Donnees lues par l'exe
`Data/Levels/Available_Levels.txt`, `Data/Boards/Available_Boards.txt` (liste des planches), `Data/Characters`, `Data/*_Config.txt` (qualite graphique), `Data/Sound_Config.txt`, `data/general/AI_Plr_Config.txt` (nom, note et sexe des IA), par piste `AI_Ratings.txt` (player_0..4 = 1 ; 0,875 ; 0,75 ; 0,625 ; 0,5) et `AI_Times_Config.txt` (ai_minimum_time, ai_maximum_time). Fichiers sauves : `Saved_Data/` (Arcade_Player, Available_*, Control_Config, Defaults, Language, Saved_Players) ; scores `_high_scores.txt` / `_high_times.txt`.
- Les 5 notes et les deux temps servent au classement des IA du championnat (non lus par la physique) : le proto ne les utilise pas. Leur sens exact (temps simules ?) n'est pas verifie.
- `handicap_cnf.txt` (goal_dist_diff_max_meters 60, max_slowdown_human 5, max_slowdown_ai 13) pilote l'elastique de la course (non porte ; lecteur cote DLL non retrouve).

## 5. Reglages par defaut sauves (cles du fichier Defaults)
default_board, default_character, default_stance, default_level, default_daytime, default_environment, default_graphics_detail, default_gfx_quality, default_hall_of_fame_track, control_device, available_tracks, completed, human_player, qualification_mode, attack_players, attack_plrs_locked, encore, variance, rating.

## 6. Inconnu
- Le calcul des points du championnat est decrit dans `docs/CHAMPIONNAT_POINTS.md` (points 10/6/4/2/1, cumul par club, resultats d'IA tires au hasard) ; restent l'usage de `AI_Ratings.txt` et l'unite des temps d'IA.
- La touche reelle du modificateur d'amplitude clavier (ordre des textes TEXT_ID_BUTTON_* : JUMP, CANT, TRICK, LEFT, RIGHT, FORWARD, BACKWARD, MENU, qui ne coincide pas avec l'usage observe).
- L'ordre d'appel des mises a jour d'entree par rapport a la physique (hypothese : une par pas de 10 ms, car la mise a jour precede l'automate dans la boucle du joueur).
