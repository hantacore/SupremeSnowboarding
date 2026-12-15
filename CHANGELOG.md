# Journal des versions

Le numéro de version est dans `web/lib/version.js` (affiché dans le titre de l'onglet et dans le bandeau du jeu). Il est incrémenté à chaque livraison ; chaque version est taguée dans git (v15, v16, …) et l'archive zip porte le même numéro.

## v25 (15/12/2026)
- Modèles de décor (arbres, rochers, bâtiments...) : normales lissées (éclairage interpolé entre sommets, comme le jeu d'origine) au lieu d'un aspect facetté. Les arêtes vives (angle > 55°) restent marquées. Ajouter `?flat=1` à l'adresse pour retrouver l'ancien aspect.

## v24 (15/12/2026)
- Les arches (Arch_Rock, Arch_Snow) utilisent la texture de neige du sol (ground_snow) à la place de la texture manquante snow00.
- Déploiement GitHub Pages : attente de 20 s avant le déploiement et une 2e tentative automatique (échecs intermittents « Found 0 artifact(s) »).

## v23 (15/12/2026)
- Cartes de densité version 2 : la valeur maximale d'une carte (255, « 100 % » dans l'éditeur) donne désormais DEUX fois la densité standard (127 = 50 % = densité standard). Les anciennes cartes sont converties automatiquement (même résultat qu'avant). Pour une forêt très dense, peindre à 100 % ; sur Test 2, mesuré : 1,9x plus d'arbres.
- Tailles : arbres et buissons varient de 0,7x à 1,3x la taille standard (cartes et règles automatiques). Les rochers gardent leurs tailles.
- Le champ « v » est enregistré dans level.json (pop).

## v22 (15/12/2026)
- Éditeur, onglet Décor : prévisualisation en temps réel plus fluide. La régénération est différentielle (seuls les objets qui apparaissent ou disparaissent sont touchés, au lieu de tout reconstruire) et sa cadence s'adapte à la machine.
- Pinceau de densité plus réactif (force doublée, pas minimal pour atteindre vraiment la valeur visée).

## v21 (15/12/2026)
- Correctif : arbres et buissons (dont le décor de remplissage) sont de nouveau verticaux, quelle que soit la pente. Seuls les rochers suivent le sol.
- Éditeur : la case d'orientation s'appelle « Suivre la pente » pour les arbres et buissons (désactivée par défaut) et « Ignorer la pente » pour les rochers.

## v20 (15/12/2026)
- Performances : la surcouche de densité/poudreuse de l'éditeur n'est plus compilée dans le shader du sol en jeu (une lecture de texture de moins par pixel) ; elle n'est ajoutée qu'à la première utilisation dans l'éditeur.

## v19 (15/12/2026)
- Correctif : le pinceau de sol (onglet Sol) modifie maintenant la texture en temps réel pendant le trait (les textures du sol n'étaient pas rebranchées sur le matériau affiché).
- Éditeur, onglet Sol : surcouche bleue de la poudreuse (case « Voir la poudreuse »), visible dans l'éditeur uniquement.
- Correctif : le ciel ne reste plus figé quand on vole dans l'éditeur (il suit la caméra).
- Les arbres et buissons (comme les rochers) sont désormais perpendiculaires au sol, quelle que soit la pente.
- Éditeur, objets : rotation sur les trois axes (boutons Axe X / Axe Z en plus de la rotation verticale), « Remettre droit », et case « Ignorer la pente » pour garder un objet vertical.

## v18 (15/12/2026)
- Éditeur, onglet « Décor » : pinceau de densité (Peindre / Effacer / Lisser) pour les cartes de peuplement (sapins, buissons, rochers), avec prévisualisation : carte de densité colorée en surimpression sur le sol et décor généré (arbres, buissons, rochers) régénéré en direct pendant que l'on peint. Cases pour afficher ou masquer l'un ou l'autre.
- Les niveaux qui utilisent encore les règles automatiques peuvent être convertis en cartes de densité d'un clic (« Activer les cartes de densité »).
- Annuler / refaire, brouillon automatique et export zip (densite_*.png) prennent en charge les cartes de densité ; le niveau est reconstruit en quittant l'éditeur.

## v17 (15/12/2026)
- Éditeur, onglet « Sol » : pinceau de matériaux (neige, roche, glace, neige tassée, poudreuse, « Auto » = retour à la règle de pente) avec le même pinceau rond estompé et le même calque de visée ; les matériaux agissent aussi sur la physique du jeu. Peut créer la carte de sol d'un niveau qui n'en avait pas.
- Éditeur, onglet « Piste » : tracé de la piste (points de contrôle lissés), checkpoints, point de départ et d'arrivée ; carte de piste (piste.png) générée depuis le tracé et affichée en surimpression légère sur les matériaux ; peut aussi se peindre avec le pinceau de l'onglet Sol.
- Pinceau de relief : la force n'est plus linéaire (au maximum, le sol monte beaucoup plus vite).
- Éditeur des objets : liste déroulante lisible (texte blanc sur fond sombre) et aperçu 3D tournant de l'objet choisi, boutons ◀ ▶ pour parcourir le catalogue.
- **Noms de fichiers lisibles** pour toutes les cartes (voir docs/CARTES.md) ; les anciens noms restent lus à l'import.

## v16 (15/12/2026)
- Éditeur de relief (onglet « Relief ») : pinceau rond à bords estompés, taille réglable (slider ou molette), force réglable, trois outils : lever, baisser, lisser (+ / − / L au clavier), calque de visée posé sur le sol (réutilisable pour le pinceau de matériaux), annulation / refaire par trait, brouillon automatique du relief, export du relief dans le zip (hmin/hmax élargis si besoin). À la sortie de l'éditeur, le niveau est reconstruit (piste, anneaux et décor généré suivent le nouveau relief).

## v15 (15/12/2026)
Cumule tout ce qui s'est passé depuis la livraison alors nommée « v14 » :
- Niveaux au format dossier (level.json + PNG 16 bits pour le relief, cartes de matériaux, glace, etc.), les 18 niveaux convertis ; mode double-clic conservé grâce à level.js.
- Cartes de densité (arbres, buissons, rochers) et niveau « Test 2 ».
- Nouveau skybox Alpine Day.
- Éditeur (livraison 1) : caméra libre, sélection / déplacement / rotation / taille / ajout / suppression / duplication d'objets, **altitude (R/F, PgUp/PgDn, boutons ▲▼, « Au sol »)**, annuler / refaire, brouillon automatique, export / import zip (avec level.js).
- Décor généré masqué et non éditable dans l'éditeur (placement délégué aux cartes).
- Numéro de version visible.

## v14 et antérieures
Voir docs/HISTORIQUE.md.
