# Supreme Snowboarding (Housemarque, 1999) — Reverse-engineering notes

Everything learned while porting the game to the web (three.js), written to be reusable in other projects: file formats, coordinate conventions, physics, animation system, engine architecture and the tooling used.

Source material: `Data_cleared.zip` (game data without textures), extra texture zips, and the original binaries (`Supreme.exe`, `Supreme_Game.dll`, `HMG_*.dll`). Original binaries are never redistributed; this document only describes them.

Confidence tags: **[verified]** checked against data or by running code, **[decompiled]** read from decompiled code but not validated at runtime, **[guess]** hypothesis.

Contents
1. Engine and file layout
2. Coordinate conventions
3. Text config format
4. Terrain (heightmap, material map, shadows)
5. Level data (objects, lights, AI paths, replays)
6. Meshes (.hx), skins (.skn), skeleton animations (.skl)
7. Textures and sky
8. Character, board and material configs
9. Physics (config values + decompiled model)
10. Animation system
11. Gameplay logic and controls
12. Tooling and method
13. Open questions

---

## 1. Engine and file layout

Housemarque "Game Construction Kit", C++ (MSVC 6, STL MSVCP60), PE32 x86, Windows 9x era. Namespaces `Housemarque::` (engine) and `Supreme_Snowboarding` (game).

| Binary | Role |
|---|---|
| `Supreme.exe` | launcher, loads the DLLs below |
| `Supreme_Game.dll` | the game: player, physics, camera, HUD, AI, level objects (image base 0x10000000, only ~71 exports, none useful) |
| `Supreme_Server.dll` | multiplayer networking |
| `Main_Menu.dll`, `UIT.dll` | menus, UI toolkit (`.vue` templates) |
| `HMG_Kernel` | base, time, error handling |
| `HMG_HTL_2` | template library: `Config_Base`, vectors, matrices, config parser |
| `HMG_Grandma` | text parser/formatter for the `key = value;` format |
| `HMG_BNI` | Bone_Import: skin file, hierarchy, sequence, frame |
| `HMG_3DE` | Threedee_Engine: Trimesh, Morphing_Mesh, Morph_Data, Skin_Mesh, textures |
| `HMG_Cetsup*` | input (keyboard/mouse/joystick, DirectInput, Win32) |
| `HMG_Sound` | sound (MIDAS player; ADPCM `.adp` music, `.au`/`.wav` samples) |
| `HMG_Tenor*` | networking (Winsock) |
| `hmsDecod` | video codec "HMS" (LZSS + macroblocks), files `*.hms` |
| `sr.dll` (absent) | SurRender 3D library (Glide/OpenGL/DDraw backends) |

Data tree expected by the code (`Data/`): `Boards/`, `Characters/` (+ `Bone_Player*/` skeleton animations), `Levels/<World>/Tracks/<Difficulty>/`, `Material_Configs/`, `General/` (Object_Classes, HUD, day/night configs, ground textures, flares), `Objects/` (~100 mesh folders with `*.hx`, `Tricnf.txt`, `matlist.txt`), `Snow_Effect/`, `Music/`, `Snd/`, `Main_Menu/`, `Anims/*.hms`.

Worlds: Alpine, Village (Easy/Medium/Hard + halfpipe + ramp), Forest (halfpipe/ramp, textures but no heightmaps in the dump), PRACTICE, SPECIAL. Ambiances per level: day, sunset, night, cloudy.

## 2. Coordinate conventions

- **The game's vertical axis points DOWN (−Y is up).** Height above ground in code is `ground_height − y`. Gravity is `+9.81` along +Y. **[decompiled]**
- Meshes are exported from 3ds max: **centimetres, Z up, right-handed** **[verified]**. Mesh vertex scale is `0.01` in `Tricnf.txt`.
- Conversion used for the web (Y up): mesh `(x, y, z) → (x, z, y) · 0.01` and reverse triangle winding **[verified]**. World positions from `Object_Data.txt` are in game space; the web world uses `Y = −y_game` (a reflection).
- Object rotation: quaternion `{w,{x,y,z}}`; yaw is `rotY = 2·atan2(qy, qw)` applied as-is on converted models **[verified on arches]**.
- Character (Mike): 185 cm, faces −Y in mesh space, board along X, left foot at +X (3ds max Biped frame: x = left, forward = −y, z up).
- Always place level objects on the **terrain height at their x,z** — the altitude stored in `Object_Data.txt` can be ~60 m off (trees floated). Exceptions: airplane/zeppelin/helicopter.

## 3. Text config format

Used by nearly every `*.txt`: `key = value;`, blocks `Name { ... };`, vectors `{x,y,z}`, quaternions `{w,{x,y,z}}`, strings in quotes, `//` comments. Parsed by `HMG_Grandma`/`HMG_HTL_2` (`Config_Base`). Config classes register each key with a member offset and a code default; **the shipped text files override those defaults** (e.g. `board_friction_scale` default 200 in code, 3.3 in `plrgencnf.txt`).

## 4. Terrain

### Heightmap `*.bin` **[verified]**
`int32 w, int32 h, then w·h float32` row-major (col = x/cell, row = z/cell). `height_map_pixel_size` (cell) = 4 m (2 m for Practice). Examples: Alpine Easy 320×704 (heights −862…1105 in game units, negative = up), Village Medium 352×704, halfpipes 416×1056. Alpine Medium/Hard reuse the Easy heightmap with other objects. `height_delta.bin`: same format (deltas, often empty).

### Material map `Material_Map.bin` **[verified]**
Per level in `Tracks/<level>/`. `Land_Materials.txt` lists up to 6 materials (index 0..5, e.g. snow00, rock00, ice00, snow01, powder00, void). `Resource_Config.txt`: `material_map_scale {4,4,0}` (1 cell = 4×4 heightmap cells = 16 m).
- Header: `int32 w, int32 h` (cells; 80×176 for Alpine Easy), then w·h records, row by row: `int32 k` then
  - k=0: unpainted (0 bytes)
  - k=1: 4 bytes `[weight, idA, idB, 0]` (uniform blend)
  - k=2: 2 bytes `[idA, idB]` + 256 weights (16×16 tile)
  - k=3: 256 weights + 256 id bytes (high nibble idA, low nibble idB)
- Each cell is 16×16 pixels (1 px = 1 m). Blend = `weight/255` of idA, remainder idB.
- `Material_Map.bin1/2/3` are mip levels (40×88, 20×44, 10×22).
- Only ~46% of cells are painted (the track corridor).

### Pre-baked shadows `shadow.qua.bin` (per ambiance) **[verified]**
`int32 1, int32 640, int32 1408`, then 640×1408 bytes (0 or 255 = cast shadow), 2 px per heightmap cell. Applied as ×0.62 darkening.

### Other
`Map.tga` (256×256 RGBA minimap), `Menu_Texture_*.tga`, `Illegal_Map.tga`.

## 5. Level data

### `Object_Data.txt`
Object placements `loc`, `quat`, `scale`, class name. Alpine Easy: 472 Light_Flare, 217 Tree, ~170 rocks, 79 Camera, 56 Fence, 12 Player_Start_Location, checkpoints, Start/Finish, slope signs. Classes defined in `General/Object_Classes.txt` (`<Class>_Class`, mesh via `trimesh_file` or separate `<Class>_Mesh` / `<Class>_Animated_Mesh` blocks with `morph_data_file` → `Morph.txt`).
- Banner texture: instance field `animated_mesh_texture_id` → `Animated_Mesh_Texture {filename, idx}` list.
- Fences with `safety_spline = 1` are invisible barriers.
- Check_Point_1/2 have no mesh (positions only).

### Lighting `Level_Data.txt` (day/night/sunset/cloudy)
Ambient and sun colors, `sun_direction` (points toward the sun, Y inverted), fog (linear 333→666), cubemap, flares, snow.
Night/sunset have real point lights per object class (`<Class>_Light`): `light_color`, `light_intensity`, `light_offset` (Y down), `light_attenuation_qcoeff {1,1,0}`, `light_attenuation_limit 0.04`, `dazzle_*` halos (fade 50–80 m). Examples: Light_Stand orange (1,0.3,0) i=30; Light_Flare night (0.93,0.1,0.37) i=20; Lamp (1,0.5,0.2) i=50. Attenuation formula not fully decoded (useful radius ~25–40 m).

### AI paths `AI_PATHS/AI_Path_N.dat` **[verified]**
16-byte records `int32 flag, float x, float z, float 0`, sampled ~every 0.5 s (`dt = T/(N−1)`; first step ≈ 3.5 m/s = `player_init_speed`). `Summary.lst`: id, time (s), point count. Alpine Easy AIs take ~133–143 s.

### Replays `replays/*.dat`
~1.3–1.5 MB each, per-frame input/state, player names in clear text. Not decoded; ideal to validate a physics port.

## 6. Meshes, skins, skeleton animations

### `.hx` (SurRender database) **[verified, 336/348 files]**
Header `SurRender database file\x1a`, then an object dump with pointers. Inside, a **blob table**: contiguous `(offset, size)` uint32 pairs (each offset = end of the previous; the first offset = end of the table). Find it by scanning for position `p` with `u32[p] == p + 8·n` and a contiguous chain.
A mesh = sequence of blobs: string `mesh`; **int32 indices** (12 B/face); **float32 xyz vertices** (12 B/vertex); 4×4 float32 matrix row-major (translation in last column); two int32 blobs per face (`fa` = material index into `matlist.txt`, `fb` unknown); **UVs float32 ×2 per face corner** (24 B/face); one int32 per face (always 1); then strings `object`, node name (`xxx_lod0`), `mtl`, material name, `tex`, 3ds max texture path. World vertex = matrix × vertex. No normals (flat shading). Several LODs per file (`name_lod0…lod4`); `tricnf.txt` gives `hx_file`, `hx_mesh_name_lod0..N`, `scale = 0.01`.
Some props use int16 UVs (/2048 or /4096) and a per-prop scale for UV > 8 (tiling). Faces are grouped by material.

### `.skn` (skinning) **[verified]**
`SKIN`, uint32 bone count (0x22), bone names (`Bip01 Spine1`, `Dummy21`…), then `SIGN\0<mesh name>\0`, uint32 N influences, then N × 24-byte records `int bone, float x, y, z, float weight, int vertex` ((x,y,z) = vertex in the bone's local frame). ~2 influences per vertex.
Rest pose recovery: for single-bone vertices (weight ≈ 1) a rigid (Procrustes) fit between local offsets and world vertices gives the bone's rest transform (scale 1.000, residual 0.000). 12 bones can be fitted this way (Spine1, Head, arms, thighs, calves, feet); others (pelvis, hands, fingers) lack rigid vertices. Pair `<name>.hx+.skn` for Mike/Keith/Vincent and `<name>_lod.hx+_lod.skn` for Akiko/Karl/Ulrika.

### `.skl` (skeleton animation) **[verified]**
`BONE`, uint32 bone count (0x26 = 38 for the prototype set, 34 for production sets), float 0.0402 (time step), then per bone: `SIGN\0<name>\0<parent>\0`, uint32 frame count, one header float, then per frame 7 floats: `time, rotX, rotY, rotZ (Euler, radians), posX, posY, posZ`. **Rotation = Rx·Ry·Rz** (0.014° error against skn rest poses). Position = bone offset in parent space (bone length along X). 182 files in `Characters/Bone_Player*`, 109 distinct clips. Three skeleton sets: `Bone_Player` (prototype), `_1` (Akiko, Ulrika), `_2` (Mike, Karl, Keith, Vincent).
CPU skinning with the original clips works in the web port; `turn_base.skl` is the neutral reference pose (used to derive the board frame from the feet).

## 7. Textures and sky

- Character textures: TGA 24-bit per character (face, jacket, pants, boots `*_bind`/`*_body`, gloves).
- Ground: `GROUND_TEXTURES/hires/24bit` (snow00/01, rock00/02, ice00..02, powder00, grass00…). UV repeat per unit from `*_Material.txt` `texture_u/v` (snow 0.1 = 10 m, rock 0.05, powder 0.3).
- Object textures: `Levels/<World>/OBJECTS/<dir>/<hires|medres>/<24bit|256>/<file>`; `matlist.txt` lists texture paths in material order. Textures are UV atlases (blue background = unused). Some have alpha (steel, pole, rope, ramp: alphaTest 0.5).
- Sky `Levels/<World>/bgr/<Day|Sunset|Night|Cloudy>/`: `top, bott, righ, left, front1..4, back` (512–2048 px). `cube.HX` (22 faces, 9 materials) has an unconventional layout (2×2 mosaic on one face, side faces rotated 90°); a plain cube reconstruction works well: `back` front (+Z), `left` right, `righ` left, `front1` behind, `top` zenith, `bott` nadir.
- Not in the dump: board textures, Village building textures (partly supplied later), original sounds, replays.

## 8. Character, board and material configs

### `Characters/<name>/plrcnf.txt` (per character) **[verified]**
Includes `mass = 50`, `fluid_friction_coeff = 3`, `max_jump_impulse = 250` (identical for the characters checked).

### `Boards/<Board_n>/boardcnf.txt`
Per board: `norm_friction_scale`, `dir_friction_scale` (multipliers), rotation parameters. `board_types.txt`, `Available_Boards.txt`.

### `Material_Configs/*_Material.txt`
Snow00/01, Ice00/01, Powder00, Rock00–02, Grass00, River00, Concrete, Asphalt, Void…: `friction_factor`, `fluid_friction_factor`, `direction_friction_factor`, snow depth, sounds, texture and UV scale. Typical `friction_factor`: snow 1, rock 2, ice 0.3, powder 3 (powder also ×3 fluid).

### `plrbnecnf_1/2.txt` (bone/animation config)
`def_skl` neutral pose, `info_skin` points, and `sequence_data`: **44 handles → clip files** (identical for both skeleton sets). The game reads only these 44; every other clip in the folder is dead data. Tricks have `break_point` values (fraction of clip where a grab is held).

Handles: `canting_down0/1` (+`_tilt`), `canting_squat`, `landing`, `landing_left/right`, `push`, `on_air`, `stance_simple`, `start_push`, `fall_roll`, `fall_roll_air`, `fall_ground_face/back`, `fall_falling_face/back`, `null_trick`, `trick0..15`, `b/f_flip_push`, `bs/fs_spin_push`, `ollie`, `tumble_front/back/left/right`.

Trick table (8 directions, Alt = second set, in air): Right=Mute, Up+Right=Slob, Up=Nosegrab, Up+Left=Method, Left=Melancholie, Left+Down=Stalefish, Down=Tailgrab, Down+Right=Indy; Alt: Japan, Backside Shifty, Nosebone, Frontside Shifty, Lien, Roastbeef, Stiffy, Candle. Order = `trick0..trick15`.

### `morph_cnf.txt`
Per-state blend speeds (`*_morphing_speed`, `*_trans_speed`): trick 0.015, on_air 0.016, push 0.0685, push_spin 0.095, down 0.01, turn 0.016, tilt 0.032, down_turn 0.006, landing 0.015, updown 0.035, start_push 0.015, tumble 0.013, fall_* 0.01–0.065, landing_turn 0.04, ollie 0.035; trans: default 0.035, push 0.35, trick 0.08, landing 0.055, on_air 0.065, down 0.05, start_push 0.05, tumble 0.067, fall 0.05, ollie 0.45. Also `landing_to_norm_direction_factor 0.5`, `fall_air_blend_start/end_height 1/3`, `tumble_start_index_temp 0.25`. Using `rate = speed × 60` per second matched the game feel in the port (the real tick rate is probably 100 Hz — **[guess]**).

## 9. Physics

### 9.1 `plrgencnf.txt` (Player_Config) — key values
`player_init_speed 3.5`, `normal_friction_coeff 0.075`, `air_fluid_friction_coeff 4`, `air_fluid_friction_coeff_fall 14`, `board_canting_friction_coeff 0.5`, `board_friction_coeff 0.5`, `board_friction_scale 3.3`, `board_dir_scale 0.7`, `turning_factor 0.16`, `squat_control_factor 0.4`, `squat_speed_limit 12`, `squat_fluid_friction_factor 0.5`, `reference_speed 20`, `canting_damping_start_speed 17`, `canting_damping_end_speed 60`, `max_canting_damping 0.15`, `updown_dir_scale 2`, `spin_scale 1`, `flip_scale 2.5`, `jump_init_magnitude_factor 0.4`, `jump_max_load_time 0.85`, `jump_move_up 0.3`, `landing_*`, `stance_change_speed_limit 0.5`, `stance_min_change_time 1.3`, `fall_end_speed 8`, `fall_impulse_limit 700`, `fall_wait_time 2.5`, `fall_friction_factor_norm 8`, `fall_friction_factor_fluid 7.5`, `rock_fall_speed_limit 8`, `rock_fall_speed_factor 0.7`, `start_push_speed_limit 9.7`, `start_push_impulse_speed 5.5`, `tumble_impulse_limit 200`.

### 9.2 Player_Config member offsets (constructor `0x10090500`) **[decompiled]**
Offsets are relative to the Player_Config object. `0x12c` and above were inferred from sequential registration (not individually verified).

| offset | field |
|---|---|
| 0x34 | `player_init_speed` |
| 0x38 | `on_air_height_limit` |
| 0x3c | `push_min_time` |
| 0x40 | `canting_damp_off_speed` |
| 0x44 | `updown_acceleration_limit` |
| 0x48 | `normal_friction_coeff` |
| 0x4c | `air_fluid_friction_coeff` |
| 0x50 | `air_fluid_friction_coeff_fall` |
| 0x54 | `board_canting_friction_coeff` |
| 0x58 | `board_friction_coeff` |
| 0x5c | `board_friction_scale` |
| 0x60 | `board_dir_scale_air` |
| 0x64 | `board_dir_scale` |
| 0x68 | `updown_dir_scale` |
| 0x6c | `halfpipe_board_canting_friction_coeff` |
| 0x70 | `halfpipe_board_friction_coeff` |
| 0x74 | `turning_factor` |
| 0x78 | `foot_offset` |
| 0x7c | `squat_control_factor` |
| 0x80 | `squat_speed_limit` |
| 0x84 | `squat_fluid_friction_factor` |
| 0x88 | `reference_speed` |
| 0x8c | `reference_speed_factor` |
| 0x90 | `halfpipe_reference_speed` |
| 0x94 | `halfpipe_reference_speed_factor` |
| 0x98 | `canting_damping_start_speed` |
| 0x9c | `canting_damping_end_speed` |
| 0xa0 | `max_canting_damping` |
| 0xa4 | `ice_normal_friction_factor` |
| 0xa8 | `ice_fluid_friction_factor` |
| 0xac | `ice_dir_friction_factor` |
| 0xb0 | `start_height` |
| 0xb4 | `landing_reacting_time` |
| 0xb8 | `landing_prediction_offset` |
| 0xbc | `landing_h_offset` |
| 0xc0 | `landing_h_scale` |
| 0xc4 | `landing_start_height` |
| 0xc8 | `stance_change_speed_limit` |
| 0xcc | `stance_simple_ms` |
| 0xd0 | `stance_min_change_time` |
| 0xd4 | `tremor_max_amplitude` |
| 0xd8 | `tremor_min_amplitude` |
| 0xdc | `tremor_relative_freq` |
| 0xe0 | `tremor_damp_start_speed` |
| 0xe4 | `tremor_damp_end_speed` |
| 0xe8 | `tremor_damp_start_acc` |
| 0xec | `tremor_damp_end_acc` |
| 0xf0 | `tremor_damp_rel_min_acc` |
| 0xf4 | `fall_end_speed` |
| 0xf8 | `fall_impulse_limit` |
| 0xfc | `fall_wait_time` |
| 0x100 | `fall_friction_factor_fluid` |
| 0x104 | `fall_friction_factor_norm` |
| 0x108 | `hjf_p_factor` |
| 0x10c | `hjf_d_factor` |
| 0x110 | `hjf_plane_pos_width` |
| 0x114 | `hjf_plane_neg_width` |
| 0x118 | `spin_scale` |
| 0x11c | `flip_scale` |
| 0x120 | `jump_init_magnitude_factor` |
| 0x124 | `jump_max_load_time` |
| 0x128 | `jump_move_time_len` |
| 0x12c | `jump_move_up` |
| 0x130 | `rock_fall_speed_limit` |
| 0x134 | `rock_fall_speed_factor` |
| 0x138 | `start_push_speed_limit` |
| 0x13c | `start_push_impulse_speed` |
| 0x140 | `tumble_impulse_limit` |
| 0x144 | `trick_break_ang_momentum_scale` |

### 9.3 Object structure (Player object, `Supreme_Game.dll`) **[decompiled]**
`this+0x1fc`: Player_Config pointer; `this+0x200`: character/rigid config (`+0x34` fluid friction coeff, `+0x58` mass); `this+0x208`: rigid body (position `+0x288`, velocity `+0x208…`, orientation 3×3 at `+0x294`, angular momentum `+0x2c4`, inertia scale = mass/12); `+0x394` scalar speed; `+0x398` height above ground; `+0x370..373` state flags (airborne, on snow…); force accumulators `+0x438…`.
Per frame (`Player::update`, `0x100849e0`): controller state machine (`0x10095f40`) → rigid-body physics step (`0x10098360`, ~70 KB) → animation selector (`0x1008a0a0` family) → effects/sound.

### 9.4 Physics step **[decompiled; constants verified against the config]**
Fixed sub-step **0.01 s**, body = oriented box with 5 board corner points (≈ ±0.55 m long, ±0.13..0.2 wide) and 3 ground sample points across the board at ±0.42 m. Orientation matrix re-orthonormalised each step.

Forces (per sub-step, as accelerations; `m` = mass 50):
- **Gravity**: `+9.81` along +Y (down).
- **Ground Coulomb friction**: `a = normal_friction_coeff · g · materialFriction · boardNormScale` (constant, along −v̂). Material factor = blend of the two materials under the board (`friction_factor`: snow 1, powder 3, ice 0.3).
- **Ground fluid friction**: `a = −v · (fluid_friction_coeff / m) · materialFluidFactor`, halved when squatting (`squat_fluid_friction_factor`). While falling: Coulomb `fall_friction_factor_norm · …`, fluid `fall_friction_factor_fluid · …`.
- **Air**: `a = −v · air_fluid_friction_coeff / m` (14 instead of 4 while falling).
- **Speed curve** `c(v)`: linear 1 at `canting_damping_start_speed` (17 m/s) down to `max_canting_damping` (0.15) at `canting_damping_end_speed` (60), clamped. Multiplies lateral grip and steering torque.
- **Lateral (edge) grip**: along the board's lateral axis, rate `= (board_canting_friction · sin|cant| + board_friction) · c(v) · board_friction_scale · directionFriction(material: snow/powder 1.2, ice 0.3)`, where `cant = 0.5 · steer` (× `squat_control_factor` when squatting). Halfpipe uses `halfpipe_board_*` coefficients.
- **Steering**: torque about the board's vertical axis. Target torque `T = m · turning_factor · board_dir_scale · steer · c(v)`; a smoothing accumulator (decays ×0.95 per 0.01 s) feeds an angular momentum `L` that is damped ×0.95 per 0.01 s on the ground (×0.9954 in air); yaw rate `= L / (m/12)`. Steady state at full steer and v ≤ 17 m/s ≈ 1.3 rad/s. (Inertia `m/12` is read from init code — **[guess]** for the exact value.)
- **Air control**: `board_dir_scale_air`, `updown_dir_scale` torques around board axes; `spin_scale`, `flip_scale`.
- **Rock fall**: if speed > `rock_fall_speed_limit` in a rock zone, impulse `−rock_fall_speed_factor · m · v`, limited by `fall_impulse_limit`.
- **Collisions**: swept oriented-box vs collision primitives each sub-step; impulse `((v·n) − 0.5) · m · (−1.1)` along the normal (≈10% bounce), penetration pushed out by 0.2×depth, last impulse stored (`+0x414`) for camera/animation. Upward normals on snow are handled by the heightmap instead.
- **Terrain**: **Catmull-Rom bicubic** interpolation of the heightmap (`FUN_100c8e30` returns the height; `FUN_100ca9f0` returns height plus the analytic gradient, used for the slope normal). Height and slope are continuous across cells. The port computes the normal from the analytic gradient too (v104); finite differences at ±2 m were up to 9° off the true slope, and the port's old procedural micro-relief (absent from the original) is now off by default. The grid spacing is `height_map_pixel_size`; see 9.7 for `binary_map_scale`.

### 9.5 Jump / controller states **[decompiled]**
Controller states: 1 normal, 2/0xb fall/tumble, 3 jump charge, 4 tap-jump release, 5/6 in air, 7/8/9 landing, 10 start push. Jump charge: `magnitude = (1 − init)·min(1, t / jump_max_load_time) + init` with `init = jump_init_magnitude_factor` (0.4); the impulse is `max_jump_impulse / mass · magnitude` (= 5 m/s × magnitude). Start push: impulse `start_push_impulse_speed` when speed < `start_push_speed_limit` (sign flipped in goofy stance). `stance_change_speed_limit 0.5` + `stance_min_change_time 1.3 s` control switch-stance turns (clip `stance_simple` plays during the flip).

### 9.6 Notes for porting
- A pure point-mass model with `μ·g·cosθ` Coulomb friction already gets close; the linear (not quadratic) fluid drag is what makes real speeds higher (terminal speed on a 20° slope ≈ 40 m/s).
- Turning needs the oriented body (yaw torque + lateral grip), not a direct heading law.
- Validate against the original replays (`replays/*.dat`) — not decoded yet.

### 9.7 Findings from the speed investigation (proto v96–v103) **[decompiled]**
All addresses refer to `Supreme_Game.dll` (Ghidra decompile of `FUN_10098360`, the rigid-body step, and `FUN_10095f40`, the player state machine).

**Units.** HUD speed = |v| × 3.6 (`sprintf("%3.3dkm/h")` near `0x10045d66`), same unit as the port. Game y axis is down (gravity +9.81 along +y).

**Ground forces** (when not in the fall state, `FUN_10098360` ~lines 760-830): Coulomb coefficient `= Board.norm_friction_scale · normal_friction_coeff (0.075) · material.friction_factor`, later × mass × 9.81; fluid coefficient `= fluid_friction_coeff (3) · material.fluid_friction_factor`, × `squat_fluid_friction_factor` (0.5) when the squat flag is set. Force `= −fluid·v − Coulomb·v̂`. The fluid term is not divided by the mass in the force, so the deceleration is `fluid/m · v` = 0.06 /s at 50 kg. Forces are integrated linearly into the momentum (`FUN_100158b0`). `FUN_100162a0` clamps angular momentum, not speed.

**Material mixing.** `FUN_1009be00 / 1009bde0 / 1009bdc0` blend the two materials of a cell (weights `w`, `1−w`, from `Material_Map.bin`): field `+0x20` friction_factor (Coulomb), `+0x24` fluid_friction_factor (drag), `+0x28` **direction_friction_factor (lateral grip)**. Typical direction factors: snow 1.2 (Snow01 1.0), powder 1.2, ice 0.3, ice01 0.7, rock 2, asphalt 1.8, grass 1.4, concrete 0.7, river 0.5.

**Lateral grip** (same function, ~lines 840-870): force `= −(0.5·sin(cant) + 0.5) · board_friction_scale (3.3) · c(v) · mass · v_lateral · Board.dir_friction_scale · directionFriction(material)`. `c(v)` (`FUN_1009bc40`) is a clamped linear function of the speed, parameters built by `FUN_100d2f00` from `canting_damping_start_speed`, `canting_damping_end_speed` and `max_canting_damping` (17 → 1, 60 → 0.15). `this+0x238` is the mass (momentum = `0x238` × v in `FUN_1009dda0`), so the grip is a plain rate in 1/s. There is no minimum grip and no separate "snow" factor. The AI rigid bodies have an extra ×1.5 (`this+0x428`, written at AI creation, `FUN_100887e0` call site); the human player keeps 1.0. The force only opposes the sideways velocity: nothing is converted into forward speed (the port's old `glissement` term, 0.65, injected energy and produced 213-220 km/h).

**Reference-speed relaxation** (top-speed limiter). At every 10 ms step, when not in the fall state (`FUN_10096ca0`) and descending, the momentum is renormalised (`FUN_100161f0`) to `m · ((1−f)·|v| + f·R)` with `R = reference_speed (20 m/s; 16 on half-pipes) · Board.speed_compensation_scale (+0x3c)` and `f = reference_speed_factor (0.001; 0.002 half-pipe)`, i.e. `|v| ← |v| − f(|v|−R)` per step (≈ 0.1 /s·(v−20) extra drag). `R` is modulated by `FUN_100843a0`: `R = reference − (1−x)·max_slowdown` with `handicap_cnf` (`max_slowdown_human 5`, `ai 13`, `goal_dist_diff_max_meters 60`), a rubber band on the distance to the leader (not ported; the port keeps R = 20).

**Board object.** `Board` (`this+0xb4` of the player, 0x4c bytes, `FUN_1007bb30` / `FUN_1007bbb0`) stores `norm_friction_scale`, `dir_friction_scale` and `speed_compesation_scale` at `+0x34/+0x38/+0x3c`; the rigid body reads them (Coulomb, lateral grip, reference speed). The earlier statement that they are "read then discarded" is wrong. All 13 boards have 1.0, so the board has no numerical effect.

**Squat (`squat_speed_limit` 12, `squat_control_factor` 0.4, `squat_fluid_friction_factor` 0.5).** `FUN_10095f40`, state 1: the squat flag `this+0x38` is reset to 0 at every step, then set to 1 if the squat button is held, the other button `param_2[4]` (brake) is not, and the speed (`rigid+0x394`) exceeds `squat_speed_limit`. The flag acts instantly (no smoothing) on the fluid drag (×0.5) and on the steering input (×0.4). Load-time assertion: `squat_speed_limit > start_push_speed_limit` (12 > 9.7).

**Start push (`start_push_speed_limit` 9.7, `start_push_impulse_speed` 5.5).** The default literals in the constructor are 2.5 and 4.5, but `plrgencnf.txt` overrides them: **9.7 and 5.5**. State 1 → 10 when the speed is below 9.7 m/s, the push button `param_2[5]` is held, the brake `param_2[4]` is not, and the player is not airborne (`FUN_1009be20` false). In state 10, once the animation has reached the state (`this+0x1b0` matches) and the state timer `this+0x10` (+0.01 per step, reset at each state change) exceeds **0.5 s**, the state returns to 1 and `FUN_1009dda0(5.5)` adds a momentum impulse `mass · 5.5` along the body heading (`this+0x3a8..0x3b0`); the impulse is multiplied by `_DAT_1016402c = −1.0` when the fakie flag `this+0x39` is set. Pushes therefore repeat about every 0.5 s while the button stays held and the speed stays below 9.7 m/s, each adding 5.5 m/s (so the speed can reach ~15 m/s). There is no slope or uphill scaling. `push_min_time` (0.8, `+0x3c`) has no reader that I could find.

**`binary_map_scale`** (level `Resource_Config.txt`, +0x60). Corrected in v105: the real `.bin` loader is `FUN_100b9760` (called by `FUN_100b9ac0` → `FUN_100b96b0(w,h,spacing,data)` → `FUN_100cb610`), which multiplies every stored float by `binary_map_scale`; the interpolated height (`FUN_10014200`/`FUN_100c8e30`) is then multiplied by the spacing (`[4]`). Net vertical scale = scale × spacing = 1 everywhere: Alpine/Village 0.25×4, ramps/Practice 0.5×2, half-pipes 2×0.5, Alpine half-pipe 1×1. Forest/SPECIAL have no `binary_map_file`; heights come from the TGAs (`height_map_range`), so the field is unused there (object-vs-heightmap fit: slope 1.001, r=0.96). The proto's vertical scale 1 is correct. `rigid+0x394` = |v| (3D speed), `+0x398` = height above ground, `+0x39c` = previous value.

**`height_map_delta_file` / `height_map_range` / `profile_map_*`.** Config fields `+0x74` (profile range), `+0x90` (height range), `+0x9c` (delta file) exist; `FUN_100ba650` (editor-side) loads `height_delta.bin` and subtracts it from the heightmap (`h −= delta`). **Correction (v112)** : the shipped `height_delta.bin` files are NOT empty (Alpine Easy: 84 k modified cells, -30..+30 typical, local sculpting) and the runtime applies them: height = raw - k*delta with k = cell size (= 1/binary_map_scale: 4 Alpine/Village, 2 Practice/Alpine ramp, 0.5 Village half-pipe). See 9.14.

**Measured behaviour of the port after these changes** (auto-pilot following the level path, Forest Easy, no tuck): max grounded speed 111 km/h, mean 80 km/h; tucked: 130 km/h max, 86 km/h mean. The original AI averages 87 km/h (from `AI_Times_Config`). Theoretical terminal speed with the relaxation: `s = (g(sinθ − μcosθ) + 2)/0.16` ≈ 31 m/s (112 km/h) at 22°, 41 m/s at 32°, 47 m/s at 39°.

**Still unknown.** Source of `push_min_time`; exact meaning of `this+0x394` vs `this+0x398` (two speed values; the port uses |v|); handicap rubber-band at runtime; AI/replay record layouts (`AI_Path_*.dat`, `Replay_*.dat`); half-pipe-specific friction path.

## 10. Animation system

- Skeleton: 34–38 bones; CPU skinning from `.skl` clips with up to 7 weighted layers; layer weights crossfaded per state.
- Ground turn layers: `canting_down0` (`turn_hi`, standing), `canting_down1` (`turn_low`, low), `canting_squat` (`turn_squat`, tuck). Each is a left→right sweep over a 1.0 s clip (26 frames; frame 13 = neutral): time = `(13 + 12·a)·0.04` for turn amount a ∈ [−1, 1]. The `_tilt` variants (`turn_hi_b`, `turn_low_b`) are the same sweeps with more fore/aft lean (head ~0.2 m further forward at the end of the sweep); the trigger was **not found** (**open**).
- Landing: `landing` (center) blended with `landing_left`/`landing_right` according to the turn sign (`landing_to_norm_direction_factor 0.5`); the left/right assignment was inferred from the head's lateral offset in the clips.
- Air: `fly01` (`on_air`, loop), `jump1` (`push`), `jump_ollie1` (first 0.26 s), tricks `trick0..15` held at `break_point`, flips/spins `jump_*flip` / `jump_*spin`.
- Falls: all fall/tumble clips can be replaced by a ragdoll; the original selects `tumble_*` by direction and `fall_*` by phase (air / ground, face / back).
- The animation selector in the DLL (`0x1008a0a0`) works on internal numeric ids (e.g. `0x11`, `0x12`) and a 3-mode state (0 ground, 1 landing approach when height < threshold, 2 air/tilt), not on handle strings.
- Walking/unstrapped animations do not exist in the original; the port generates them procedurally (IK).

## 11. Gameplay logic and controls

Classes in `Supreme_Game.dll` (from RTTI, 1454 vtables): Player, Player_Base, Player_Config, Physics (pure virtual interface), Material_Physics, states Push/Down/Air_Controller/On_Air/Landing/Ollie/Fall/Tumble, Trick, Trick_Snooper, Stance_Simple, Player_Trail/Particles/Sound/Speech, Morph_State/Config; modes Race_/Time_Race_/Practise_/Championship_Practise_/Qualification_/Replay_/Multiplayer_/Pipe_Controller; AI_Player, AI_Heuristic_Controller, Ghost_Player, Net_Player; world: Ground_Resource/Ground_2_Model, Materials/Material_Line, Fence/Safety_Spline, Check_Point/Startpoint/Finishpoint, Environment_Cube, Light_Class, Dazzle, Global_Snowmesh, Snow_Stream/Trail; ~100 `MD_*` object classes; a built-in level editor.
No key-binding config file exists in the data; only `control_device` (keyboard/joystick/mouse) strings. Controls in ports are reconstructed from the config parameters and genre conventions.

## 12. Tooling and method

- Python: `pefile`, `capstone` (x86 disassembly), `unicorn`. Scripts (not committed with binaries): RTTI/vtable extractor (walks `.?AV` type descriptors and vtables), string xref finder, full `.text` disassembly pickle (338k instructions, 6439 function starts), `Player_Config` constructor parser (key → member offset + default).
- **Ghidra 11.3.2 headless** (`analyzeHeadless … -postScript`) decompiles whole functions to C; far more reliable than hand-reading x87. Decompile with a long timeout (≥120 s) for giant functions (the physics step is ~70 KB). Name nothing a stdlib module name (e.g. `dis.py` shadows `dis`).
- Constants in `.rdata` (e.g. `DAT_10169c48`) are read directly from the PE image; config defaults are `0x40400000`-style float literals in constructors.
- Tests: node + three.js harness loading the converted models to compare skinned poses; headless Chrome (SwiftShader) for smoke tests (very slow: use static poses, not wall-clock simulation).

## 13. Open questions

1. Trigger of the `_tilt` turn variants and of `turn_hispd_*` clips (not referenced by the config, so probably unused).
2. Exact inertia tensor and contact-point forces (full rigid-body fidelity); exact speed curve use in the air. The `push_min_time` reader and the two speed values `rigid+0x394/0x398` are still unidentified (see 9.7).
3. Replays `*.dat` format; sound file layout; menu `.vue` templates.
4. Exact `cube.HX` skybox mapping; light attenuation formula.
5. Forest heightmaps absent from the dump (levels not playable); Village/Practice material maps not provided.
6. Real tick rate of the morph/blend speeds (60 vs 100 Hz).


### 9.8 Chutes sur roche et lecteurs de config (v105)
- FUN_10098360 (~ligne 700) : au sol (FUN_1009be20 faux), si `this[0]*mat8.player_fall + this[1]*mat12.player_fall > 0.8` (DAT_1016acc8) et `rigid+0x394 (|v|) > rock_fall_speed_limit` (config +0x130 = 8), une impulsion de chute est envoyee a FUN_10096f60 (direction opposee a la vitesse, intensite `fall_impulse_limit`+1 = 701) et la vitesse est modifiee par `rock_fall_speed_factor` (config +0x134 = 0,7). Materiaux avec player_fall = 1 : Rock00/01/02 ; tous les autres 0. Porte dans le proto en v105 (chute simple, sans reproduire l'impulsion exacte).
- `turning_factor` (config +0x74 = 0,16) sert de gain d'un regulateur d'orientation (couple = masse x gain x ecart d'axes, amortissement 0,9954 par pas) : le virage du DLL est un PD sur l'orientation, pas un taux de rotation. Non porte.
- `push_min_time` (+0x3c) et `on_air_height_limit` (+0x38) : aucun lecteur trouve via les acces `this+0x1fc` ; ils sont peut-etre lus par un alias local de la config.
- FUN_100d2eb0(valeur, cible, pas) : rampe lineaire (rapproche `valeur` de `cible` d'au plus `pas`), utilisee partout dans le controle des animations.

### 9.9 Cartographie des alias de config joueur (v106)
Offsets de la config joueur (plrgencnf) -> lecteurs trouves :
- 0x38 `on_air_height_limit` (3) : FUN_10095f40 etat 1 ; tant que `rigid+0x398` (hauteur au-dessus du sol) <= 3 le surfeur reste dans l'etat normal meme sans contact. Le drapeau aerien `rigid+0x370` vient du vrai contact (FUN_1009cc30 / FUN_1009c250, points de la planche), pas d'une hauteur.
- 0x3c `push_min_time` : aucun lecteur (les occurrences dans FUN_1007bbb0 / FUN_1012ef40 sont un analyseur de flux, sans rapport).
- 0x48 normal_friction, 0x4c/0x50 frottement air (normal / chute), 0x54/0x58/0x5c prise de carre, 0x60/0x64/0x68 echelles de direction (air / sol / haut-bas), 0x6c/0x70 prise en half-pipe (flag global +0x174), 0x74 turning_factor, 0x84 squat fluide, 0x100/0x104 frottements de chute, 0x118/0x11c spin/flip, 0x120/0x124/0x128/0x12c saut, 0x130/0x134 roche : lus dans FUN_10098360.
- 0x7c squat_control_factor, 0x80 squat_speed_limit, 0xf4/0xfc fall_end_speed / fall_wait_time, 0x138/0x13c poussee : FUN_10095f40.
- 0x88..0x94 vitesses de reference (normal / half-pipe), 0xb0 start_height : FUN_10097b70. 0x98..0xa0 : FUN_10097640 (amortissement de carre). 0xb4/0xb8/0xc4 : FUN_10096d80 (atterrissage). 0xc8/0xd0 : FUN_10096d00 (changement de pied). 0xf8/0x140 : FUN_10096f60 (chute).
- Sans lecteur trouve dans le code physique/etat : 0x34 player_init_speed, 0x44 updown_acceleration_limit, 0x78 foot_offset, 0xa4..0xac facteurs de glace du joueur, 0xbc/0xc0 landing_h_*, 0xcc stance_simple_ms, 0xd4..0xf0 tremor_*, 0x108..0x114 hjf_*, 0x144. Probablement lus par l'animation (classes FUN_1008*) ou par des alias non resolus.
- L'entree de direction de l'automate (`this+0x24`) vaut `param_2[3]` (ou `[5]` frein tenu) du controleur, multipliee par squat_control_factor si le drapeau accroupi est actif ; la rampe d'entree (equivalent de `rampeDirection`) est donc dans la classe du controleur, pas dans l'automate : non trouvee.

### 9.10 Entree clavier du jeu d'origine (v107)
La classe d'entree humaine (derivee de `Supreme_Snowboarding::Input`, vtable 0x46d80c) est dans `Supreme.exe`, pas dans la DLL ; sa mise a jour est a 0x40e1f0 (Ghidra ne l'avait pas coupee en fonction ; lue au desassembleur). Elle lit un tableau de 7 touches configurables [0..6] : (0), (1) = celle qui arme la charge de saut (octet +8), (2), gauche (3), droite (4), avant (5), arriere (6).
- Cible de direction = -1 (touche 3) ou +1 (touche 4). **Multipliee par 0,5 tant que la touche (0) n'est pas tenue** ; si la touche (1) est tenue : cible = cible x 0,3 quand (0) est tenue, sinon 0.
- Rampe : `|cible - direction| <= 0,03` -> direction = cible ; sinon direction +/-= 0,03 (par appel, c.-a-d. par pas de physique de 10 ms). Porte en v107 pour le clavier.
- Axe vertical brut : touche 5 -> +1, touche 6 -> -1 (champ +0x20) ; l'octet +4/+5 vaut 1 quand l'axe > 0,2 (c'est lui qui arme l'accroupi / la poussee dans l'automate). Octet +6 = etat de la touche (0), octet +7 = etat de la touche (2).
- Non porte : l'amplitude 0,5 par defaut du clavier (1 seulement avec la touche (0)) et l'annulation de la direction pendant la charge de saut. Le proto garde l'amplitude 1 pour ne pas changer la prise en main sans decision explicite.
- Les entrees manette (Joystick_Input) et souris (Mouse_Input, vtable 0x46d8a0, update 0x40f2b0) sont d'autres classes du meme exe, non lues.


### 9.11 Heightmap : B-spline cubique decalee d'une case (FUN_100c8e30)
`FUN_10014200(hmap, x, z)` multiplie x, z par `1/pas` (+0x0c) puis appelle `FUN_100c8e30`, qui fait `u' = u - 2.0`, `i = round(u' - 0.5)`, `t = u' - i`, puis combine les 4 appuis `i..i+3` (indices bornes a [0, taille-1]) avec les poids d'une B-spline cubique uniforme ((1-t)^3/6, (3t^3-6t^2+4)/6, (-3t^3+3t^2+3t+1)/6, t^3/6) dans chaque axe, et multiplie par l'echelle verticale (+0x10). Consequences :
- l'echantillon k du .bin est centre en x = (k+1) x pas (decalage d'une case en x et z par rapport a l'ancien proto, qui le mettait en k x pas) ;
- la surface est lissee, pas interpolante : valeur aux noeuds = (h[k-1] + 4 h[k] + h[k+1]) / 6 par axe.
Verification independante : sous la ligne de piste, la pente laterale moyenne (+-3 m) baisse quand on decale le relief d'une case : alpine_easy 2,57 -> 1,68, alpine_medium 2,03 -> 1,45, alpine_hard 1,83 -> 1,41, village_easy 1,12 -> 0,87, village_hard 1,23 -> 1,15, village_medium inchange, practice 1,86 -> 1,75 (cases de 2 m). Les altitudes des objets (arbres, panneaux) ne servent pas de test : elles s'ecartent de 40 a 70 m du relief dans la derniere partie d'Alpine, ecart non explique (hypothese non retenue : height_delta.bin, qui n'a pas de correlation avec l'ecart).
Applique en v109 a alpine/village (easy, medium, hard) et practice. Forest/Special (reconstruits depuis les TGA), tremplins et half-pipes : non verifies.


### 9.12 Hauteur des objets du fichier vs relief corrige
Test : `d = y_fichier - H(x, z)` avec la B-spline decalee de 9.11, pour les objets au sol (hors flares, cameras, bannieres, aeronefs).
- **Village Medium** : 63 % des objets ont |d| < 0,1 m ; sapins (`Tree_Fir_2`) 85 % avec une mediane et une MAD de 0,00 m. L'editeur avait donc enregistre `loc` y = hauteur du terrain au centre de l'objet, avec cette fonction exacte (a 1 cm pres, ce qui valide formule, decalage d'une case et poids).
- Ecart residuel de decalage horizontal (recherche de translation x, z minimisant l'ecart tronque) : (0, 0) sur alpine easy/medium/hard et village easy/medium/hard.
- **Alpine** (Easy, Medium, Hard) : seulement 5 % des objets sont a |d| < 0,5 m, 61 % sont plus de 6 m AU-DESSUS du relief du .bin (mediane des arbres -69 m, plateau a -91 m a l'arrivee), 11 % enterres. L'ecart est lisse avec la distance (z) et ne depend ni de `height_delta.bin` (correlation -0,17, pas de gain), ni d'un decalage horizontal ou d'une echelle verticale unique (RANSAC : 105 inliers sur 461). Les hauteurs du fichier y viennent d'une version anterieure du terrain.
- Village Easy / Hard : 25 % / 18 % d'objets a moins de 0,5 m, le reste disperse.
- `melt_height` n'explique pas l'ecart (correlation 0,25 avec d, `d + melt` mediane 2 m).
Regle du proto (v110) : hauteur d'origine si |d| <= 1,5 m (`?objy=`), sinon pose au sol (point le plus bas de l'emprise, ou pose du modele incline pour les rochers).


### 9.13 Alpine Easy : les hauteurs d'objets sont perimees, le relief est bon (verifie par les replays)
- `Levels_Aline_Tracks_Easy.zip` contient `Easy/replays/Replay_0..4.dat` et `Guide.dat` (1,2 a 1,5 Mo ; absents de Data_cleared). Dans `Replay_0.dat` et `Replay_1.dat`, les enregistrements font 109 floats (436 octets) a partir du float 44 ; la position du surfeur (x, y, z ; y vers le bas) est aux floats +6, +7, +8 de chaque enregistrement (premier enregistrement : 642,7 / -842,6 / 97,8 = le depart). `Guide.dat` et `Replay_2.dat` ont une disposition decalee (y, z, ?), `Replay_3/4.dat` n'ont pas ete decodes.
- Sur tout le parcours (2 888 et 2 897 enregistrements), `y_replay - H(x, z)` avec la B-spline decalee de 9.11 a pour mediane -0,7 a -1,25 m (le surfeur est ~0,75 m au-dessus du sol) et p10..p90 de -3 a +2 m hors sauts. Le relief du `.bin` est donc exact sur le couloir d'Alpine Easy.
- Les hauteurs `loc` y des objets Easy sont, elles, 22 a 90 m au-dessus de ce relief pres de la piste (arbres, panneaux Slope_Easy, arche d'arrivee), alors que les panneaux des couloirs Hard (loin de la piste Easy) collent a +-3 m. Meme motif dans Medium et Hard : chaque niveau a ses objets proches de sa propre piste a peu pres en accord avec le .bin partage (mediane -0,4 m pour Hard a moins de 30 m de sa piste, -4,5 m pour Medium, -33,6 m pour Easy). Les objets ont ete poses sur un etat anterieur du terrain.
- Conclusion : on ne peut pas se fier au `loc` y des objets Easy ; le moteur doit les poser lui-meme ou les laisser flotter, ce que le dump ne permet pas de trancher. A verifier par capture du jeu d'origine.


### 9.14 height_delta.bin : couche de modelage appliquee par le moteur (v112)
- Un seul binaire sait lire un terrain : `Supreme_Game.dll` (le parseur de Resource_Config est en 0x100bc0xx : material_map_scale +0x1c, pixel_size +0x4c, binary_map_file +0x50, binary_map_scale +0x60, profile_map_range +0x74, height_map_range +0x90, delta_file +0x9c). Supreme.exe, Supreme_Server.dll et les HMG_*.dll n'ont aucune chaine ni constante de terrain. Deux modes de chargement dans la meme config : `binary_map_file` (Alpine, Village, Practice, rampes, half-pipes ; B-spline de 9.11) ou paire TGA `profile_map_file` + `height_map_file` avec leurs `*_range` (Forest, Special ; Forest Medium/Hard reutilisent les TGA d'Easy avec profile range -500 au lieu de -450).
- Tous les niveaux ont un `height_delta.bin` de meme taille que la carte, non vide. Sur Alpine Easy : 84 362 cases non nulles, valeurs typiques +-3, extremes -30 et +30 ; un coin contient des parasites (1,9e31 et 267 en [703,318..319]).
- Mesure sur les replays Alpine Easy : (y_replay - brut) regresse sur delta (meme echantillonnage B-spline) donne une pente de -4,05 et -4,00 (Replay_0 et Replay_1) ; correlation -0,94 sur les cases modifiees. Donc hauteur_haut = -brut + 4 x delta.
- Mesure sur les objets (hauteur du fichier vs relief) : le nombre d'objets a < 0,5 m du relief passe de 251 a 402 (Village Easy), 88 a 154 (Practice), 63 a 97 (Village Hard), 742 a 786 (Village Medium), avec un pic net a k = taille de case en balayant k de 0 a 8. Alpine reste decale (mediane ~ 27 m) : les hauteurs d'objets d'Alpine sont toujours perimees.
- Non verifie : Forest et Special (relief reconstruit depuis les TGA, aucun k ne fait coller les objets), rampes Forest/Village, half-pipes Alpine/Forest.


### 9.15 Forest : coefficients du relief mesures sur les objets (v113)
- Forest n'a pas de `.bin` : relief = profil (Forest_M.tga 32x76, 1 pixel = 8 cases) + detail (Forest_D.tga 256x608) + delta. Mes anciens coefficients etaient des estimations (profil 6,4 x 500/450, detail 25/255, offset -6, pas de delta).
- Regression robuste (L1 iteree) de la hauteur des objets du fichier sur [profil bilineaire, detail, delta, 1], avec le decalage d'une case de 9.11 pour le detail et le delta : profil 6,247 / 6,231 / 6,219 ; detail 0,369 / 0,381 / 0,380 ; delta 3,98 / 3,78 / 3,68 (4 fixe : 127, 144, 127 objets a < 1 m) pour Easy / Medium / Hard. Detail = 25 x 4 / 255 = 0,392, delta = 4 (taille de case). Constante ~ 1,6 a 2,3 m (1,75 retenu).
- Profil Medium/Hard : le coefficient est le meme qu'Easy, donc `profile_map_range` -450 / -500 ne change pas l'amplitude mesuree.
- Les hauteurs d'objets de Forest sont en grande partie perimees comme celles d'Alpine (seulement ~25 % a < 1,5 m) ; l'ajustement ne repose que sur le sous-ensemble qui colle. Pas de replay Forest pour confirmer.
- Le point exact de lecture du profil (decalage de 0 a 2 cases fines) est faiblement contraint ; Special (track00m/d.tga) n'a pas ete refait faute de TGA dans le dossier de travail.

### 9.16 Replacement automatique des objets (v117)
Supreme_Game.dll FUN_100d38c0 : position d'un objet = (x + offset.x, H(x,z) * [sampler+0x10] + offset.y, z + offset.z), H = echantillonneur de relief FUN_100c8e30 (x et z multiplies par [sampler+0xc]). Le y de `loc` dans Object_Data.txt est ecrase au chargement. Appelee depuis ~18 sites (classes d'objets, cameras, checkpoints). Les hauteurs du fichier sont celles de l'editeur a une version anterieure du terrain (Alpine Easy : +-0 m jusqu'a z~1500, puis 70-85 m trop haut pour 158 arbres apres z=2100) ; positions x,z fiables (peu d'objets sur la ligne de course). Avions/zeppelins/helicopteres gardes au y du fichier par le moteur web (classe non confirmee).


### 9.17 Chiralite du repere (v123 puis v124)
Le jeu d'origine travaille en repere direct : x a droite, y vers le bas, z vers l'avant. Notre repere de rendu etait (x, -y, z), donc indirect : regarder vers +z place +x a gauche de l'ecran et toute la scene etait en miroir par rapport au jeu (niveaux, modeles, personnage ; exemple verifie : deux panneaux bleus sous la banniere d'Alpine Easy, a droite chez nous, a gauche dans le jeu). Les modeles etaient convertis par (x, z, y), une reflexion (tools/build_models.py `tr_mesh`), coherente avec les niveaux mais en miroir par rapport au jeu ; des textures de panneaux/fleches/bannieres avaient ete retournees a la main.

La v123 corrigeait seulement a l'affichage (projection retournee) : abandonne, car incomprehensible a la lecture du code. **Correction v124, a la source** : le repere web est maintenant (XMAX - x, -y, z), une rotation propre de 180 deg autour de z (determinant +1). Donc :
- niveaux (`tools/mirror_levels.py`, `meta.mirrored=true`) : x' = XMAX - x avec XMAX=(w-1)*cell ; yaw' = -yaw ; quaternions (qx,-qy,-qz,qw) ; inclinaison autour de z (ex[1]) niee ; reliefs, couches de sol et cartes de densite retournes (reechantillonnage au demi-pixel pres pour les couches de sol, voir la fonction `mirror_img`) ; lumieres, direction de la lumiere, cameras, clotures, points de passage, depart, trace, rivaux. Le filtre B-spline du chargeur (`sampler: bspline`) n'est pas symetrique : il est integre au relief avant retournement, et `meta.sampler='direct'` ;
- modeles de decor (`tools/mirror_models.mjs`, `mirrored:1`) : x -> -x (sommets, cercles de collision, boites, emprise, centre) et deux indices echanges par triangle (coins UV compris) pour garder la face avant ; plus de textures retournees a la main ;
- personnage : miroir lateral par defaut (`root.scale.z=-1`, regular = pied gauche devant ; switch = +1) ;
- moteur : plus aucun miroir de vue ; la direction droite fait decroitre x (a l'ecran : a droite). Verification : hauteurs identiques a l'ancienne version aux points symetriques (ecart < 0,02 m, quantification du PNG 16 bits), sur alpine_easy, forest_easy, village_easy, practice, alpine_pipe et les niveaux n_*.
Les outils de conversion (`convert_norm.py`...) produisent encore des donnees non retournees : `mirror_levels.py` est l'etape finale. Les exports de l'editeur plus anciens que la v124 ne sont pas retournes (pas de `meta.mirrored`).

### 9.18 melt_height : deformation du bas des maillages (DLL, v127)
Premiere lecture (erronee) : melt ne ferait qu'un fondu de couleur. Il fait les deux : `FUN_1000d7a0(this, melt)` -> `FUN_1000d8c0(modele, melt)` -> **`FUN_10132480(sommets, n, melt, translation, rotation, echelle)`** deforme les positions des sommets ; `FUN_1000db50` fond ensuite la couleur de 0 a 1 m au-dessus du sol (couleur terrain, poids = hauteur).
Algorithme de `FUN_10132480` (y vers le bas dans le jeu ; ci-dessous h = hauteur vers le haut au-dessus de l'origine locale du modele) :
1. pour chaque sommet avec h < melt : poids w = 1 - h/melt si h >= 0, sinon w = 1 et profondeur memorisee = -h ; le sommet est mis a h = melt ;
2. tous les sommets passent en monde (rotation x echelle + translation) ;
3. si w > 0 : T = H(x, z) (meme echantillonneur `FUN_100c8e30`) ; y = y + (T - y) x w ; le sommet ne passe jamais sous T ; puis il est abaisse de la profondeur memorisee ;
4. retour en repere local (inverse de l'echelle/rotation).
Donc le pied des rochers est etire/ecrase sur la pente, ce qui explique qu'ils collent aux pentes raides. Seul point non tranche : unite de `melt` (metres monde ou unites du modele avant echelle) -> `?deform=1` / `?deform=2` du proto. Autres lectures : `enable_melt = 0` de la classe force melt a 0 ; position = (x, H(x,z) + offset.y, z) (le `loc` y du fichier est ecrase) ; `scale_random`, `location_offset*` et `angle_random` valent 0.

`level_inclusion_mask` (instance, `this+0x14`) : `FUN_100d39e0` renvoie vrai si `(masque_objet & (global+0x178)) != 0`, ou `global+0x178` est le masque du niveau/variante en cours ; la classe a aussi un `object_inclusion_mask`. Les 6300 objets des niveaux d'origine ont tous `-1` (inclus partout) : aucun effet sur les niveaux livres ; utile pour des futurs niveaux (un objet present seulement dans certaines variantes). Non implemente.

### 9.19 Barrieres visibles (Fence, safety_spline = 0)
`Fence` (Object_Data.txt) : `height`, `width`, `depth` (facteurs d'echelle), `*_random_multiplier`, `trimesh_idx_list` (indices de `Fence_Mesh`, repris en boucle), `safety_spline` (1 = mur invisible de l'IA/limite, 0 = cloture visible), `control_points`. `Fence_Mesh` (GENERAL/Object_Classes.txt) : `trimesh_file`, `two_sided`, `transparent`, `spline_length_offset`, `gradient_blend_height`, `idx`.
Construction (Supreme_Game.dll) : FUN_1001f6d0 (une piece), FUN_1001f940 (sommets), FUN_1003fc80 (point de la courbe), FUN_1003fe10 (normale = tangente x haut), FUN_100400d0 (avance le long de la courbe d'une longueur donnee). La courbe est une B-spline cubique uniforme non interpolante (poids (1-f)^3/6, (4-6f^2+3f^3)/6, (1+3f+3f^2-3f^3)/6, f^3/6 ; indices k..k+3 bornes aux extremites). Pour chaque piece : longueur d'arc = (xmax - xmin du modele) x largeur ; l'abscisse locale de chaque sommet est reportee proportionnellement sur cet arc, le decalage lateral vaut z x profondeur le long de la normale, la hauteur est relief(x,z du sommet) + y x hauteur ; la piece suivante demarre apres `spline_length_offset` x largeur (negatif = recouvrement). Une piece sans modele (idx 99, polygone transparent) ne fait qu'avancer. Implementation : bloc "clotures visibles" de web/index.html.


### 9.20 Cartes de sol : lecture au pixel le plus proche
FUN_10050b40 -> FUN_10050c60/ca0 : indice = ROUND(invEtendue * pos * largeur_px), borne a [0, W-1] ; cases de 16x16 pixels (indice dans la case = (py&15)*16 + (px&15)). Le pixel k est donc centre en x = k * pas, et non (k + 0,5) * pas. L'etendue est W * espacement (FUN_100c6cc0). Echantillonneur de poids FUN_100c5410 : bilineaire atypique (p0 = round(u), p1 = p0 + 1, fraction = u - trunc(u)). Echantillonneur de hauteur FUN_100c8e30 : decalage d'une case deja integre dans le relief. Correction web : `meta.gsh = [-0.5, 0.5]` (repere web apres retournement en x).

### 9.21 Contact au sol et collisions legeres
Contact : FUN_1009c250 appelee pour 4 points ; penetration <= 0,1 m : correction douce, sinon dure ; aucun rappel vers le sol quand le point est au-dessus (decollage balistique). Web : tolerance 0,1 m, rappelSol 0. Rochers : les collisions sont des contacts boite/maillage ; le web les approxime par des cercles portant la normale de la face (`o.ny`) pour reproduire les rampes.

### 9.22 Suspension des jambes : ce que fait le jeu d'origine (relecture v133)
Il n'y a pas de ressort de jambes dans le DLL. Le corps rigide (centre de masse du surfeur) a un contact souple au sol, et l'animation est un **fondu de clips piloté par la distance du corps au terrain** :
- `FUN_10098360` (corps rigide) écrit à chaque pas `+0x398 = hauteur_terrain(x, z du corps, FUN_10014200) - y_du_corps` (0x39c garde la valeur précédente) et `+0x388..0x390` = vitesse précédente. Le corps est le centre de masse ; la planche est posée par les 4 points de contact (FUN_1009c250) : les deux ne sont pas rigidement liés, d'où le torse stable et la planche qui monte et descend sur la vidéo.
- `FUN_1008a0a0` (couche « virage ») : 3 états, chacun mélange une paire de clips (ids 0x11/0x12, 0x13/0x14, 0x15/0x16 = canting_down0 + variante tilt, canting_down1 + tilt, canting_squat + variante). Le poids de l'état normal est `clamp(+0x398 * k + offset, min, max)` (champs +4, +0x10, +8, +0xc de l'objet), lissé par `FUN_100d2eb0(.., 0.1)` (rampe 0,1 par pas de 10 ms). Les poids des états « bas » (1) et « absorption » (2) sont des rampes aux vitesses lues dans la config d'animation (DAT_101d5028 +0x64, +0x68, +0x6c, +0x70 = morph_cnf.txt).
- Transitions : état 0 -> 1 si le drapeau +0x372 est levé et si `v·axe` (+0x3d4/0x3e0/0x3ec contre +0x388/38c/390) < 0,628 (pi/5) ; état 0 -> 2 si +0x373 est levé et `v·axe` < 1,5708 (pi/2) ; retour à 0 si +0x398 > 1 ou si le contact est perdu (+0x370 = 0 et +0x373 = 0 et +0x374 > 0,4). +0x374 est la « hauteur normalisée au-dessus du sol » écrite par FUN_1009c3e0 (borne -1..1).
- Les paires `*_tilt` (variantes inclinées) sont donc bien choisies par ce fondu et par le cant ; `landing_h_offset` (1) et `landing_h_scale` (0,4) de plrgencnf servent à la réception : poids = 1 - (+0x398 - offset) * scale, borné à [0, 1] (FUN_1008b8b0).
- Non retrouvés : k, offset, min, max de l'état normal (valeurs d'un objet construit ailleurs), et les écrivains des drapeaux +0x372/+0x373.
- `hjf_*` de plrgencnf : aucun lecteur dans la physique du joueur (les décalages 0x108.. lus dans le DLL appartiennent à une autre config).
Port v133 : ressort amorti sur l'accélération verticale de la planche, calé sur la vidéo ; approximation, pas le calcul d'origine.

### 9.23 Contact au sol et corps rigide (FUN_10098360 / FUN_1009c250)
- 4 points de contact (FUN_1009bc70) : nez, talon, deux carres ; tous partagent la vitesse lineaire du corps. Par point : penetration p = terrain - point, bornee a [0 ; 0,2]. Si p <= 0,1 : rien si v.n >= 0, sinon deplacement -(v.n) * p * 10 * dt le long de la normale ; si p > 0,1 : p - 0,1. Moyenne des 4 corrections (x0,25, les points sans contact comptent 0). Flags +0x370 (aucun contact), +0x371 (objet), +0x372 (talon), +0x373 (nez/carres).
- Nouvelle position = 0,8 * (moyenne des points corriges - decalage tourne) + 0,2 * ancienne ; la vitesse est RECALCULEE depuis le deplacement (FUN_10015dc0). Gravite = 9,81 (vecteur (0,9.81,0) en repere y vers le bas), identique a la notre. Constantes : 10163a18=0, 10164090=0,2, 101641d8=10, 1016acc8=0,8.
- +0x398 = hauteur du corps au-dessus du terrain (terrain(x,z du corps) - y du corps). Le fondu d'une couche d'animation (vtable 1016a830) utilise une rampe lineaire FUN_100d2f00(x0=cfg+0xa8, 0, x1=cfg+0xac, 1) : cfg+0xa8/0xac = fall_air_blend_start_height (1) / end_height (3) de morph_cnf.txt. Decalage config = 0x30 + 4 * numero de ligne (tumble_start_index_temp, ligne 32 = +0xb0). Les 3 rampes (8,3->27,8 : 0..0,6 ; 6->30 : 1..0,25 ; 10->16 : 0..1) appartiennent a un autre objet de 0x4c octets (vitesses).
- Non porte : le fondu pilote par +0x398 dans l'animation web (la machine a etats d'animRider est evenementielle), et les forces de surface exactes.

### 9.24 Etat en l'air, chutes et titubement (machine d'etats du joueur, FUN_10096f60)
- Etat 1 (normal) -> 7 (en l'air) : contact perdu (+0x370) ET +0x398 (hauteur du corps) > on_air_height_limit (3 m). Corps = planche + start_height 1,1 m, donc la planche doit etre a ~1,9 m du sol. Saut volontaire (etat 3 -> 7) : charge > 0,35 s et +0x398 > 1,4 (planche a ~0,3 m). Les petites bosses ne declenchent donc ni animation de saut ni reception.
- Chute sur roche (materiau) : au sol, poids player_fall > 0,8 ET vitesse > rock_fall_speed_limit (8 m/s) : HAUTE vitesse. Impulsion fictive de fall_impulse_limit + 1 le long de -v, donc chute.
- Chocs d'objets : impulsion J = 1,1 x (vitesse normale + 0,5) x masse ; FUN_10096f60 teste |J/masse| x 60 : > fall_impulse_limit (700) -> chute (vitesse normale > ~10,1 m/s) ; entre tumble_impulse_limit (200) et 700 -> titubement (etat 2, clip tumble_front/back/left/right selon la direction de l'impulsion, vitesse normale 2,5 a 10,1 m/s) ; en dessous : seulement ralentissement.

### 9.25 Cartes de materiaux : format des cases et chute sur la roche (v140)
- FUN_10098360 appelle FUN_1009bd30 (position du corps -> pixel le plus proche) qui renvoie 4 octets : `[poids1, poids2, materiau1, materiau2]` (this[0], this[1], this+8, this+0xc). Aucune normalisation, aucun seuil, aucune exclusion des petits poids n'existe a l'execution.
- Chute sur la roche : contact ET `0,8 < player_fall(m1) * poids1/255 + player_fall(m2) * poids2/255` ET vitesse > rock_fall_speed_limit (8 m/s) ET pas deja tombe.
- Classes de cases (vtables 0x1016b1c8..0x1016b2b8, methode +0x1c) : vide -> `0xff` (100 % materiau 0) ; uniforme (4 octets du fichier recopies tels quels : `255, 0, m1, 0`) ; deux materiaux : poids w pour [0x104] (A), 255-w pour [0x105] (B), w = 0 -> 100 % B ; 256 poids + 256 ids : poids w pour le quartet BAS (id & 15), 255-w pour le quartet HAUT (id >> 4).
- FUN_100c7740 ("Removing lowest values (limit N out of 256) for mipmap level") et FUN_100c1f20 (construction des cases, au plus 2 materiaux par pixel) sont des outils d'edition : le seuil est deja cuit dans les `Material_Map.bin` livres.
- Erreur corrigee (v140) : le convertisseur lisait les cases uniformes `[poids, idA, idB]` (donc materiau 0 partout) et inversait les quartets des cases a 256 poids. Les calques sont regeneres par `tools/fix_matmap.py` ; la friction est en pleine resolution, retournee au plus proche voisin.

### 9.26 Configuration des personnages : echelle et planche (v141)
- Le constructeur du joueur (0x1008ff20) lit `plrcnf.txt` de chaque personnage : `uniform_scale` (this+0x70, defaut 0,01), `board_offset` (+0x74) et `board_scale` (+0x80). Valeurs : Mike 0,0082, Akiko 0,0102, Karl 0,0098, Keith 0,0105, Ulrika 0,0104, Vincent 0,01 (les variantes `Bulk_N` reprennent celles de leur personnage).
- `uniform_scale` sert a la hierarchie (FUN_1007c6d0(hierarchie, echelle)) et a l'echelle de la peau (Import_Skin) : tout le personnage, squelette compris, est mis a l'echelle `uniform_scale / 0,01` par rapport aux unites du modele (cm). Mike mesure donc 1,33 m (c'est "un jeune" dans la fiche du personnage), Keith 1,76 m.
- `board_scale` multiplie le modele de planche, `board_offset` la decale par rapport au centre du triangle des pieds (repere du modele de planche : x longueur, y epaisseur, z largeur). Le decalage vertical est ignore : les pieds suivent le dessus de la planche. Les signes du decalage ne sont pas verifies dans le code.
- Avant v141 le prototype n'utilisait aucun de ces trois champs (tous les personnages avaient la meme taille et la planche n'etait ni mise a l'echelle ni decalee). Ils sont maintenant copies dans `models/chars.js` (`cfg:{us,bo,bs}`, outil `tools/patch_char_cfg.py`).

### 9.27 Choix du prototype sans equivalent direct dans la DLL (v135 a v141)
- Melange des jambes (v135), correction du rebond (v136), seuils de l'etat en l'air (v137, voir 9.24) : approximations calibrees sur le comportement observe, pas encore validees contre la DLL.
- Reception en marche arriere (v141) : si le surfeur retombe en glissant a reculons, il devient immediatement "switch" (lacet + pi, pivot du torse remis a zero) et garde cette orientation, au lieu de revenir a l'orientation precedente apres un retournement.
- A pied (v141) : le maillage est tourne pour regarder dans le sens de la marche (+z du repere du surfeur) en regulier comme en switch ; l'ancienne formule le faisait regarder vers l'arriere. Camera libre a pied : le second joystick (axes 2/3 sur une manette standard, 3/4 sinon) fait orbiter la camera autour du personnage ; elle se recentre derriere lui apres 1,5 s de repos pendant la marche.
- Le lissage des normales (`?smooth=`, `?csmooth=`) et les options de rendu sont purement cote prototype.

### 9.28 Position des pieds et de la planche (relecture v142)
- Le jeu d'origine ne calcule pas d'ecartement des pieds : les points `point_lfoot`, `point_rfoot` et `point_board_triangle` du squelette (poignees lues a la construction, this+0x1d8/0x1dc/0x1e0) viennent des animations. La fonction qui place la planche (vers 0x1008e2a0, voisine de FUN_1008e4c0) construit son repere avec l'axe pied gauche - pied droit et le point du triangle, puis pose la planche au milieu des pieds + R * `board_offset` (this+0x170, +0x74). C'est donc la planche qui suit les pieds, comme dans le prototype.
- `foot_offset` (plrgencnf, config generale +0x78 = 0,175 m) a un lecteur : la fonction de suspension des jambes (FUN_1008e5d0, voir 9.22) l'ajoute a la hauteur (y) de chacun des deux points de pied avant d'interroger le sol (FUN_1009dfc0) : c'est un decalage vertical de la sonde de pied, pas un ecartement lateral.
- Ecartement mesure dans la pose neutre apres `uniform_scale` : 0,32 m (Mike), 0,33 (Akiko), 0,34 (Ulrika), 0,39 (Karl, Vincent), 0,42 (Keith) pour des planches de 1,30 a 1,48 m. Ces valeurs viennent des donnees d'animation, pas d'un reglage.

### 9.29 Ponts et tunnels (v142)
- Tablier des ponts (`Bridge_*`, `Silta`, `Kivisilta`) : surface de sol (comme les rampes, `RAMPS`), garde-corps en parois ; les rails des tunnels ferroviaires (`Fence_Mesh` 13 a 16) comptent seulement par leurs parois verticales (au-dessus de 0,35 m), pas par le sol ni le toit.

### 9.30 Prototype v143
Checkpoints : absents de l'original (2 entrées Check_Point seulement) -> anneaux/compteur désactivés pour les niveaux vanilla. Réception : torsion des jambes (sommets sous la hanche + planche autour de l'axe vertical du milieu des pieds) pour compenser l'écart d'angle, torse relâché via S.cl. Traces IA/replays : même ruban que le joueur, par instance. Décollage : jet de neige. Éditeur : clôtures reconstruites à chaud (buildFences).

### 9.31 Départs / arrivées (v144)
Les niveaux d'origine ont Start_Point (ligne), Player_Start_Location (12 emplacements de grille ; le joueur prend le premier du fichier), Finish_Point (une ou plusieurs bannières Banner_Wide qui coïncident avec le point). Les traces IA sont enregistrées à partir de leur propre emplacement et s'arrêtent 4 à 15 m avant la ligne ; la trace du proto est la plus rapide, prolongée des deux bouts. Arrivée = franchissement du plan perpendiculaire au dernier segment, passant par le Finish_Point le plus proche de la fin.
