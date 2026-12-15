# Journal des versions

Le numéro de version est dans `web/lib/version.js` (affiché dans le titre de l'onglet et dans le bandeau du jeu). Il est incrémenté à chaque livraison ; chaque version est taguée dans git (v15, v16, …) et l'archive zip porte le même numéro.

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
