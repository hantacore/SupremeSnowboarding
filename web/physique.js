/* ============================================================================
   PHYSIQUE : toutes les constantes du jeu au meme endroit, modifiables a la main.
   ----------------------------------------------------------------------------
   Comment s'en servir
   - Ouvrir ce fichier dans un editeur de texte, changer un nombre, enregistrer, recharger la page (F5).
   - Aucun outil a installer, ca marche aussi en double-clic.
   - En cours de partie, on peut aussi essayer une valeur dans la console du navigateur (F12), par exemple
         SB_PHYS.joueur.mu = 0.05      (effet immediat, perdu au rechargement : pensez a le reporter ici)
   - Si une valeur est cassee, il suffit de remettre celle indiquee en commentaire apres "defaut".

   Origine de chaque valeur (etiquette entre crochets)
     [config]   copie de plrgencnf.txt du jeu d'origine (fait foi)
     [DLL]      lue dans le code de Supreme_Game.dll (decompilation), pas dans un fichier texte
     [reglage]  choix du prototype, ne vient pas du jeu d'origine : a modifier librement
   Unites : metres, secondes, radians, m/s (1 m/s = 3,6 km/h). Le haut est +y.
   ============================================================================ */
window.SB_PHYS = {

  /* ---------- Les personnages (Characters/<nom>/plrcnf.txt, fait foi) ----------
     masse (kg), impulsion de saut max (N.s), frottement fluide. Appliques au changement de personnage (touche V) par SB_PHYS.choisir(nom).
     Effets : traînee lineaire = fluide / masse ; vitesse de saut = jumpImp / masse (5 m/s pour presque tous, 5,17 pour Vincent et le guide). */
  personnages: {
    mike:        {mass:50, jumpImp:250, fluid:3},   // Mike
    akiko:       {mass:50, jumpImp:250, fluid:3},   // Akiko
    karl:        {mass:55, jumpImp:275, fluid:3},   // Karl
    keith:       {mass:60, jumpImp:300, fluid:3},   // Keith
    ulrika:      {mass:55, jumpImp:275, fluid:3},   // Ulrika
    vincent:     {mass:60, jumpImp:310, fluid:3},   // Vincent
    guide:       {mass:60, jumpImp:310, fluid:3},   // guide
    akiko_b1:    {mass:50, jumpImp:250, fluid:3},   // Bulk_1
    akiko_b2:    {mass:50, jumpImp:250, fluid:3},   // Bulk_2
    akiko_b3:    {mass:50, jumpImp:250, fluid:3},   // Bulk_3
    akiko_b4:    {mass:50, jumpImp:250, fluid:3},   // Bulk_4
    akiko_b5:    {mass:50, jumpImp:250, fluid:3},   // Bulk_5
    karl_b6:     {mass:55, jumpImp:275, fluid:3},   // Bulk_6
    karl_b7:     {mass:55, jumpImp:275, fluid:3},   // Bulk_7
    karl_b8:     {mass:55, jumpImp:275, fluid:3},   // Bulk_8
    karl_b9:     {mass:55, jumpImp:275, fluid:3},   // Bulk_9
    karl_b10:    {mass:55, jumpImp:275, fluid:3},   // Bulk_10
    keith_b11:   {mass:60, jumpImp:300, fluid:3},   // Bulk_11
    keith_b12:   {mass:60, jumpImp:300, fluid:3},   // Bulk_12
    keith_b13:   {mass:60, jumpImp:300, fluid:3},   // Bulk_13
    keith_b14:   {mass:60, jumpImp:300, fluid:3},   // Bulk_14
    keith_b15:   {mass:60, jumpImp:300, fluid:3},   // Bulk_15
    mike_b16:    {mass:50, jumpImp:250, fluid:3},   // Bulk_16
    mike_b17:    {mass:50, jumpImp:250, fluid:3},   // Bulk_17
    mike_b18:    {mass:50, jumpImp:250, fluid:3},   // Bulk_18
    mike_b19:    {mass:50, jumpImp:250, fluid:3},   // Bulk_19
    mike_b20:    {mass:50, jumpImp:250, fluid:3},   // Bulk_20
    ulrika_b21:  {mass:55, jumpImp:275, fluid:3},   // Bulk_21
    ulrika_b22:  {mass:55, jumpImp:275, fluid:3},   // Bulk_22
    ulrika_b23:  {mass:55, jumpImp:275, fluid:3},   // Bulk_23
    ulrika_b24:  {mass:55, jumpImp:275, fluid:3},   // Bulk_24
    ulrika_b25:  {mass:55, jumpImp:275, fluid:3},   // Bulk_25
    vincent_b26: {mass:60, jumpImp:310, fluid:3},   // Bulk_26
    vincent_b27: {mass:60, jumpImp:310, fluid:3},   // Bulk_27
    vincent_b28: {mass:60, jumpImp:310, fluid:3},   // Bulk_28
    vincent_b29: {mass:60, jumpImp:310, fluid:3},   // Bulk_29
    vincent_b30: {mass:60, jumpImp:310, fluid:3},   // Bulk_30
  },
  choisir: function(nom){const c=this.personnages[nom];if(!c)return false;Object.assign(this.joueur,c);return true;},

  /* ---------- Le surfeur (plrgencnf.txt) ---------- */
  joueur: {
    mu: 0.075,            // [config] normal_friction_coeff : frottement de glissement sur la neige (0 = glace parfaite, plus haut = plus de freinage)
    k: 0.0095,            // [reglage] ancien coefficient de traînee, plus utilise directement
    g: 9.81,              // [DLL] gravite
    mass: 50,             // [config] valeur d'Akiko/Mike, remplacee par le personnage choisi (voir personnages) ; joue sur le freinage fluide et l'inertie de virage
    fluid: 3,             // [config] fluid_friction_coeff (3 pour tous) ; frottement fluide sur la neige (traînee proportionnelle a la vitesse, multipliee par le facteur de la neige)
    fluidSol: 1,          // [reglage] multiplicateur du frottement fluide au sol (1 = valeur du DLL ; garde comme bouton de reglage de la vitesse de pointe)
    refSpeedPipe: 16,     // [config] halfpipe_reference_speed
    refFactorPipe: 0.002, // [config] halfpipe_reference_speed_factor
    refSpeed: 20,         // [config] reference_speed : a la descente la vitesse est ramenee vers cette valeur (m/s)
    refFactor: 0.001,     // [config] reference_speed_factor : part de l'ecart corrigee a chaque pas de 10 ms (0,001 = traînee supplementaire de 0,1 /s). Le DLL fait varier la reference entre 15 et 20 m/s selon l'ecart aux rivaux (handicap_cnf : max_slowdown_human 5) : le proto garde 20.
    airFl: 4,             // [config] air_fluid_friction_coeff : traînee de l'air quand on saute
    fallN: 8,             // [config] fall_friction_factor_norm : frottement de Coulomb pendant une chute
    fallFl: 7.5,          // [config] fall_friction_factor_fluid : frottement fluide pendant une chute
    jumpImp: 250,         // [config] max_jump_impulse d'Akiko/Mike, remplacee par le personnage ; impulsion de saut (N.s) ; la vitesse ajoutee = jumpImp / mass * (charge)
    jumpInit: 0.4,        // [config] jump_init_magnitude_factor : force minimale d'un saut sans charge (0 a 1)
    sqFl: 0.5,            // [config] squat_fluid_friction_factor : en position accroupie, la traînee est multipliee par ce facteur
    initSpeed: 3.5,       // [config] player_init_speed : vitesse de depart (m/s)
    pushLimit: 9.7,       // [config] start_push_speed_limit
    jumpLoad: 0.85,       // [config] jump_max_load_time : duree de charge maximale du saut (s)
    fallWait: 2.5,        // [config] fall_wait_time : duree d'une chute avant de repartir (s)
    jumpUp: 0.3,          // [config] jump_move_up : le surfeur est releve de cette hauteur au decollage (m)
    spinScale: 1,         // [config] spin_scale
    flipScale: 2.5,       // [config] flip_scale
    airHaut: 3,           // [config] on_air_height_limit : hauteur (m) au-dessus du sol sous laquelle le surfeur reste dans l'etat 'normal' (le couple de direction s'applique encore en l'air)
    squatSpeed: 12,       // [config] squat_speed_limit : l'accroupi n'a d'effet physique qu'au-dessus de cette vitesse (m/s) (FUN_10095f40)
    squatCtl: 0.4,        // [config] squat_control_factor : en position accroupie, la direction n'est efficace qu'a ce taux
  },

  /* ---------- Mode PHYS (bouton PHYS) : modele proche du jeu d'origine ---------- */
  phys: {
    pas: 0.01,                  // [DLL] pas de calcul fixe (s) : le jeu d'origine tourne a 100 Hz
    rampeClavier: 0.03,         // [DLL] Input::Update du clavier (Supreme.exe 0x40e1f0) : la direction approche la cible de 0,03 par pas de 10 ms (0,33 s pour aller de 0 a 1)
    rampeManette: 1,            // [DLL] manette (Joystick, Supreme.exe 0x40e9c0) : la direction suit l'axe sans rampe (valeur instantanee) ; une rampe de 1 par pas = aucune
    rampeDirection: 0.1,        // [reglage, mode classique uniquement] ancienne rampe supposee
    rampeBas: 1.2,              // [reglage, mode classique uniquement]
    inclinaisonCible: 0.65,     // [DLL] FUN_1009d760 : melange direction -> angle de la planche ; angle = atan2(k, 1-k), k = 0,65 x direction
    inclinaisonLissage: 0.995,  // [DLL] la planche se rapproche de la cible de (1 - ceci) par pas de 10 ms ; plus proche de 1 = virages plus mous
    inclinaisonAir: 3,          // [reglage] en l'air, l'inclinaison revient a zero a cette vitesse (1/s)
    gripCarrePipe: 0.75,        // [config] halfpipe_board_canting_friction_coeff (DLL : utilise a la place de board_canting_friction_coeff dans les half-pipes)
    gripPlanchePipe: 1,         // [config] halfpipe_board_friction_coeff
    carreInstant: 1,            // [DLL] FUN_10098360 : la prise de carre utilise sin(0,5 x direction) du controleur (+0x28 = +0x24 x 0,5), instantanee ; 0 = ancien modele (inclinaison lissee 0,995/0,005, retard ~2 s)
    angleCarre: 0.5,            // [DLL] _DAT_10163a68 : angle de carre = 0,5 x direction
    carveAngle: 0.16,           // [DLL] rotation de l'axe lateral de la force de prise = turning_factor x direction (rad) ; 0 = desactive
    gripCarre: 0.5,             // [config] board_canting_friction_coeff : part de la prise de carre qui depend de l'inclinaison (sin)
    gripPlanche: 0.5,           // [config] board_friction_coeff : part fixe de la prise de carre
    gripEchelle: 3.3,           // [config] board_friction_scale : multiplicateur de toute la prise de carre
    gripMini: 0,                // [reglage] prise de carre minimale ; 0 = comme le DLL (qui n'a aucun plancher : a plat la prise vaut 0,5 x 3,3 x courbe)
    gripFrein: 6,               // [reglage] prise supplementaire quand on freine
    virage: 0.16,               // [config] turning_factor : force du couple de direction
    echelleDirection: 0.7,      // [config] board_dir_scale
    amortCouple: 0.95,          // [DLL] le couple de direction est amorti de ce facteur a chaque pas de 10 ms
    planchePointes: 0.55,       // [DLL] demi-longueur entre nez et talon (points de contact), m
    plancheCarres: 0.42,        // [DLL] demi-largeur entre carres, m
    contactTol: 0.1, penMax: 0.2, contactRaideur: 10, airPas: 12,
    corpsHauteur: 1.1, airHautSaut: 0.3,   // DLL : start_height ; saut volontaire = corps a 1,4 m du sol
    fonduHMin: 1, fonduHMax: 3, fonduGain: 1,   // DLL : rampe de fondu des jambes (fall_air_blend_start/end_height)
    toleranceDecollage: 0.3,    // [reglage] hauteur (m) au-dessus du sol a partir de laquelle on est en l'air ; la DLL utilise 0,1 mais notre terrain est plus bosselé
    suspGain: 1,                // [reglage] amplitude de la suspension visuelle des jambes (0 = aucune)
    suspMax: 0.22,              // [reglage] debattement max des jambes (m)
    suspOmega: 9,               // [reglage] pulsation propre des jambes (rad/s)
    suspZeta: 0.55,             // [reglage] amortissement des jambes (1 = critique)
    jambeK: 600,                // [reglage] raideur des jambes (1/s2) : ressort qui ramene le centre de masse vers la planche
    jambeC: 100,                // [reglage] amortissement des jambes (1/s), applique seulement aux petites vitesses normales (les vrais tremplins decollent)
    jambeVmax: 2,               // [reglage] vitesse normale (m/s) au-dela de laquelle les jambes n'amortissent plus : c'est un vrai decollage
    rappelSol: 0,               // [reglage] le surfeur au-dessus du sol mais sous la tolerance est ramene vers le sol a cette vitesse (1/s)
    courbeCarre: {              // [config] amortissement de la prise de carre selon la vitesse (canting_damping_*)
      debut: 17,                //   canting_damping_start_speed : en dessous, aucun amortissement (m/s)
      fin: 60,                  //   canting_damping_end_speed : au-dessus, amortissement maximal (m/s)
      mini: 0.15,               //   max_canting_damping : facteur residuel a la vitesse maximale
    },
  },

  /* ---------- Neige : facteurs de frottement selon le materiau ----------
     Les niveaux dont la carte d'origine a ete convertie lisent ces facteurs directement dans les fichiers *_Material.txt
     (voir sol_friction.png). Ce tableau ne sert que pour les niveaux sans cette carte et pour les zones repeintes dans l'editeur.
     Format : [friction, fluide, direction] ; 1 = neige normale. */
  materiaux: {
    neige: [1, 1, 1.2],              // [config] Snow00 (3e valeur : direction_friction_factor)
    poudreuse: [3, 3, 1.2],          // [config] Powder00 (3e valeur : direction_friction_factor)
    glace: [0.3, 0.3, 0.3],          // [config] Ice00 (3e valeur : direction_friction_factor)
    roche: [2, 1, 2],              // [config] Rock00 (3e valeur : direction_friction_factor)
    asphalte: [1.8, 1, 1.8],         // [config] Asphalt00 (3e valeur : direction_friction_factor)
    beton: [0.7, 0.7, 0.7],          // [config] Concrete00 (3e valeur : direction_friction_factor)
  },

  /* ---------- Mode classique (PHYS desactive) : loi de virage et de prise de carre du prototype ---------- */
  classique: {
    lissageDirection: 10,       // [reglage] vitesse de reponse de la direction (1/s) ; + 'lissageBas' quand on tire vers le bas
    lissageBas: 12,
    gripBase: 4.5,              // [reglage] prise de carre de base (1/s)
    gripFrein: 9,               // [reglage] prise de base quand on freine
    gripDirection: 5,           // [reglage] prise supplementaire proportionnelle a la direction
    gripAccroupi: 4,            // [reglage] idem en position accroupie
    gripBas: 2.6,               // [reglage] retrait de prise quand on tire vers le bas en tournant (derapage controle)
    gripMini: 1.2,              // [reglage] prise minimale
    gripGlace: 0.45,            // [reglage] la glace retire cette part de la prise
    virage: 2.3,                // [reglage] vitesse de rotation maximale (rad/s) a basse vitesse
    virageVitesse: 14,          // [reglage] la rotation diminue en 1 / (1 + vitesse / ceci)
  },

  /* ---------- Freinage et poussee (les deux modes) ----------
     v100 : les freinages artificiels (bas, basVirage, tenue, tenueVitesse, accroupiVirage, montee) sont mis a 0. Ils n'existent pas dans le DLL ;
     seul le frein explicite reste. Remettre une valeur > 0 pour les retrouver. */
  frein: {
    frein: 6,                   // [reglage] deceleration quand on freine (m/s2)
    bas: 0,                   // [reglage] deceleration de base quand on tire vers le bas
    basVitesse: 5,              //   ... atteinte pleinement a cette vitesse (m/s)
    basVirage: 0,             // [reglage] deceleration en tirant vers le bas en tournant
    tenue: 0,                  // [reglage] deceleration max apres une longue tenue de bas + direction
    tenueDuree: 1.1,            //   duree (s) pour atteindre la tenue maximale
    tenueVitesse: 0,         // [reglage] part proportionnelle a la vitesse de ce freinage
    tenueVitesseDuree: 0.6,     //   duree (s) pour atteindre cette part
    accroupiVirage: 0,        // [reglage] petite perte de vitesse en tournant accroupi
    accroupiVitesse: 12,        //   vitesse (m/s) a partir de laquelle elle est complete
    glissement: 0,              // [reglage] part de la vitesse laterale perdue en derapant qui est rendue en vitesse vers l'avant. 0 = comme le DLL (la force laterale ne fait que s'opposer au derapage, rien n'est rendu). L'ancienne valeur 0,65 injectait de l'energie : ~213 km/h au lieu de ~115 km/h sur Forest Facile.
    montee: 0,                // [reglage] deceleration supplementaire en montee
    startVitesse: 9.7,          // [config] start_push_speed_limit : en dessous de cette vitesse (m/s) le bouton de poussee lance une poussee (mode PHYS)
    startImpulsion: 5.5,        // [config] start_push_impulse_speed : gain de vitesse de chaque poussee (m/s) (mode PHYS)
    startDelai: 0.5,            // [DLL] delai (s) entre le debut de la poussee et l'impulsion (FUN_10095f40, etat 10)
    pousseeCoup: 3.1,           // [reglage] (mode classique seulement) gain de vitesse a chaque coup de baton / de jambe a l'arret (m/s)
    pousseePeriode: 0.85,       // [reglage] duree d'un cycle de poussee (s)
    pousseeInstant: 0.55,       // [reglage] instant du coup dans le cycle (0 a 1)
    pousseePlat: 5.5,           // [reglage] vitesse maximale atteignable en poussant a plat (m/s)
    pousseePente: 50 / 3.6,     // [reglage] vitesse maximale atteignable en poussant dans la pente (m/s)
    depart: 8,                  // [reglage] sous cette vitesse (m/s) le pilote automatique pousse
  },

  /* ---------- Saut, figures et reception ---------- */
  saut: {
    vrille: 7,                  // [reglage] vitesse de vrille (rad/s) pour une jauge pleine
    salto: 6.5,                 // [reglage] vitesse de salto (rad/s) pour une jauge pleine
    chargeMini: 0.75,           // [reglage] part de la rotation obtenue sans charge ; le reste (1 - ceci) vient de la charge
    amortRotation: 0.18,        // [reglage] amortissement de la rotation en l'air (1/s) ; plus bas = rotation qui dure
    redressement: 2.5,          // [reglage] vitesse a laquelle le surfeur corrige de petits ecarts en l'air (1/s)
    tapDuree: 0.08,             // [DLL] DAT_1016ac1c : charge < 0,08 s = saut "tap" (etat 4)
    tapForce: 0.7,              // [DLL] force fixe du saut tap (au lieu de 0,4 + 0,6 x charge/0,85)
    receptionHauteur: 2.8,      // [config] landing_start_height : sous cette hauteur le surfeur prepare sa reception (m)
    receptionCorrection: 2,     // [reglage] sous cette hauteur le joystick peut corriger la rotation (m)
    receptionVitesse: 3.2,      // [reglage] vitesse de cette correction (rad/s)
    receptionMax: Math.PI / 2,  // [reglage] correction maximale cumulee par axe (rad)
  },

  /* ---------- Chutes ---------- */
  chute: {
    atterrissageDur: 24,        // [reglage] vitesse verticale (m/s) au-dela de laquelle l'atterrissage est trop dur
    atterrissageAngle: 1.15,    // [reglage] ecart (rad) entre la planche et la direction a l'atterrissage au-dela duquel on tombe
    saltoRate: 0.95,            // [reglage] ecart d'inclinaison (rad) apres un salto au-dela duquel on tombe
    vitesseMini: 4,             // [reglage] sous cette vitesse horizontale (m/s) on ne tombe pas a l'atterrissage
    collisionVitesse: 5,        // [reglage] vitesse (m/s) a partir de laquelle un choc de face est une chute
    collisionPart: 0.62,        // [reglage] part de la vitesse dirigee contre l'obstacle au-dela de laquelle c'est un choc de face
    rocheVitesse: 8,            // [config] rock_fall_speed_limit : au-dela de cette vitesse (m/s), rouler sur un materiau player_fall (roche) fait tomber
    chocChuteVn: 10.1, chocTitubeVn: 2.5, titubeDuree: 1.3,   // [DLL] vitesse normale de choc : chute (impulsion 1,1 x (v+0,5) x 60 > 700) / titube (> 200)
    guidage: false,              // [DLL] guidage de demi-tube (plans Fixplane_Point des niveaux pipe) : DESACTIVE par defaut (v166) : il freinait le surfeur a zero au bord du plan (forest_pipe, z=85) et empechait de sauter ; les murs du prototype (buildPipe) font ce role. window.SB_PHYS.chute.guidage=true le reactive
    guidageP: -1, guidageD: -1, guidagePos: 0.7, guidageNeg: 2,   // [config] hjf_p_factor, hjf_d_factor, hjf_plane_pos_width, hjf_plane_neg_width
    boite: true,                // [DLL] collision de la planche = boite orientee (sinon : point + marge de 0,2 m)
    boiteDemiLong: 0.55, boiteDemiLarg: 0.16,   // [DLL] demi-dimensions de la boite de la planche (m)
    rampeMini: 0.35,            // [reglage] composante verticale mini (0..1) de la normale d'une face de rocher pour la traiter en tremplin
    rampeNy: 0.75,              // [reglage] au-dela, la face est une rampe : jamais de chute par choc de face
    collisionRalenti: 0.25,     // [reglage] ralentissement en frottant lateralement un obstacle
  },
};
