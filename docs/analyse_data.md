# Supreme Snowboarding — analyse de Data_cleared.zip (2026-12-08)

85 Mo décompressés, 2 023 fichiers. **Sans aucune texture** (tous les dossiers hires/medres/lores/vlores/24bit/256 sont vides ; les textures viennent des archives `Data_Textures_*.zip`), sans sons .au, sans replays dans Levels/, un seul .adp (menu.adp) et 5 .hms.

## Contenu
- `Characters/` : 6 personnages nommés (Akiko, Karl, Keith, Mike, Ulrika, Vincent) + Bulk_1..30 (figurants/IA) + Ghost_1. Par perso : `*.hx` (mesh, LOD), `*.skn` (skinning), `plrcnf.txt`, `plrmshcnf.txt`, `Info_<langue>.txt`. Communs : `Bone_Player/*.skl` (182 animations squelettiques), `plrbnecnf*.txt`, `player_types.txt`, `ai_config.txt`, `handicap_cnf.txt`, `plrSndCnf.txt`.
- `Boards/` : ~14 planches (Board_1…), chacune avec boardcnf.txt (frictions, rotation), board_mat.txt, board_tri.txt, *.hx.
- `Levels/` : Alpine, Village (Easy/Medium/Hard + halfpipe + ramp), Forest (halfpipe/ramp), PRACTICE, SPECIAL. 17 Object_Data.txt, 165 AI_Path_*.dat. Toutes les heightmaps testées se décodent avec le format `int32 w, int32 h, w*h float32` (Alpine Easy 320×704, Village Medium 352×704, Practice 320×768, halfpipes 416×1056).
- `Objects/` (~100 sous-dossiers, `*.hx` + tricnf.txt), `GENERAL/` (Object_Classes, ingamecamera, HUD_Config, observer_config, config jour/nuit/coucher/nuageux), `HUD/`, `Fonts/` (.chs + .mat), `Main_Menu/` + `mainmenu/` (templates `.vue`), `INTRO/`, `SNOW_EFFECT/`, `MUSIC/`, `Anims/*.hms`.

## Limites
Sons : un seul .adp, les `.au` de Snd/ ne sont pas inclus.
