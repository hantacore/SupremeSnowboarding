# Supreme Snowboarding — analyse des DLL du moteur (2026-12-08)

Complète `analyse_initiale.md`. Source : strings/exports/imports des 20 binaires (aucun désassemblage poussé pour l'instant).

## Architecture
Moteur Housemarque « Game Construction Kit » (namespace `Housemarque::`), C++ MSVC 6 (STL MSVCP60), x86, Windows 9x.
- `Supreme.exe` : lanceur ; charge Supreme_Game / Supreme_Server / Main_Menu / HMG_*.
- `Supreme_Game.dll` : le jeu (namespace `Supreme_Snowboarding`). `Supreme_Server.dll` : réseau multijoueur. `Main_Menu.dll` : menus (+ lecture vidéo HMS). `UIT.dll` : toolkit UI.
- `HMG_Kernel` (base, temps, erreurs), `HMG_HTL_2` (Template_Library : Config_Base, vecteurs, matrices, parseur de configs), `HMG_Grandma` (parseur/formateur texte du format `cle = valeur;`), `HMG_Legacy`, `HMG_BNI` (Bone_Import : Skin_File, Hierarchy, Sequence, Frame), `HMG_3DE` (Threedee_Engine : Trimesh, Morphing_Mesh, Morph_Data, Skin_Mesh, Resource_Handler, textures), `HMG_Cetsup*` (entrées : clavier/souris/joystick, DirectInput, Win32), `HMG_Sound` (son), `HMG_OSD` / `HMG_Profiler` (debug/outils), `HMG_Tenor*` (réseau, Winsock), `hmsDecod` (décodeur vidéo HMS).
- Rendu : DLL tierce `sr.dll` (SurRender, backends Glide3x/OpenGL/DirectDraw d'après les chaînes) + `SR_UIT.dll`. **Absentes du projet** — inutiles pour un portage web (le rendu est réécrit en WebGL).
- Son : bibliothèque MIDAS (Petteri Kangaslampi), ADPCM (`.adp` pour la musique, `.au`/`.wav` pour les samples).
- Vidéo : codec maison `Hms` (LZSS + macroblocs, audio MIDAS), fichiers `.hms` (ex. `data/anims/snow.hms`).

## Arborescence des données attendue par le code
- `Data/Boards/{Available_Boards,board_types}.txt`, `Data/Characters/{ai_config,ai_steering_tweak_config,handicap_cnf,morph_cnf,player_types,plrsndcnf}.txt`, `Data/Levels/Available_Levels.txt` (+ `Levels/Alpine/Tracks/Easy/…`, `Trackside_Hotels`), `Data/Material_Configs/`, `Data/General/{Object_Classes,System_Classes,HUD_Config,observer_config,AI_Plr_Config,Ground_Textures/*.tga,Flares/*.jpg}`, `Data/Snow_Effect/{board,body,hand}_trail_config.txt` + `Particles/gfx/particle.tga`, `Data/Music/Music_Config.txt`, `Data/Snd/**` (.au, announcer/lines.txt), `Data/Objects/**` (meshes `.hx`, `Tricnf.txt`, `matlist.txt`), `Data/Main_Menu/**`, `Data/{Low,Medium,High,Very_High}_Config.txt`, `ingamecamera*.txt`, `testdata/bone_player/plrmshcnf.txt`.
- Formats d'assets : meshes `.hx` (+ `Tricnf.txt` = Trimesh_Config, `matlist.txt`), textures `.tga`/`.jpg`, animations joueur = squelette (Bone_Import : Skin_File/Hierarchy/Sequence) + morphing (Morph_Data, `morph_cnf.txt`).

## Logique du jeu (classes de Supreme_Game.dll)
- Joueur : Player, Player_Base, Player_Config (= plrgencnf.txt), Physics, Material_Physics, états Push / Down / Air_Controller / On_Air / Landing / Ollie / Fall / Tumble, Trick, Trick_Snooper, Stance_Simple, Player_Trail, Player_Particles, Player_Sound, Player_Speech, Morph_State/Morph_Config.
- Modes : Race_Controller, Time_Race_Controller, Practise_Controller, Championship_Practise_Controller, Qualification_Controller, Replay_Controller, Multiplayer_Controller, Pipe_Controller (halfpipe).
- IA : AI_Player, AI_Heuristic_Controller, AI_Player_Input, AI_Fence ; Ghost_Player ; Net_Player.
- Monde : Ground_Resource/Ground_2_Model (terrain), Materials/Material_Line, Fence/Fence2/Safety_Spline, Check_Point/Startpoint/Finishpoint, Environment_Cube, Light_Class, Dazzle (flares), Global_Snowmesh, Dust/Snow_Stream/Snow_Trail, ~100 classes d'objets `MD_*` (arbres, rochers, hôtels, trains, ponts, foules, panneaux…).
- Éditeur de niveau intégré (Editor_Item_*, brosses de hauteur/matériaux, génération d'ombres).
- Mode caméra : Basic_Camera/Camera, `ingamecamera.txt`, `ingamecamera_halfpipe.txt`.
