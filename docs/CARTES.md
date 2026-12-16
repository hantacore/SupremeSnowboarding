# Cartes d'un niveau (dossier web/levels/<id>/)

| Fichier | Contenu |
|---|---|
| `level.json` | Données du niveau : objets, barrières, tracé (`path`), checkpoints, départ, rivaux, lumières, ambiances |
| `level.js` | Même niveau, encodé pour le lancement par double-clic (sans serveur) |
| `relief.png` | Hauteurs du terrain, gris 16 bits : hauteur = hmin + valeur x (hmax - hmin) / 65535 |
| `sol_materiaux.png` | Matériaux du sol, RVB : R = roche, V = glace, B = neige tassée (le reste = neige) |
| `sol_zone_materiaux.png` | Où la carte de matériaux s'applique (blanc) ; ailleurs, le sol suit la règle automatique selon la pente |
| `sol_poudreuse.png` | Poudreuse (gris) |
| `ombres_jour_coucher_nuit.png` | Ombres cuites : R = jour, V = coucher de soleil, B = nuit |
| `ombres_nuageux.png` | Ombres cuites par temps nuageux |
| `sol_urbain.png` | Sols urbains (RVB) : R asphalte, V concrete00, B concrete01 (lus de Material_Map d'origine, Village facile/difficile) |
| `piste.png` | Surcouche de piste (gris), posée légèrement par-dessus les matériaux (visuel uniquement) |
| `jeu_glace.png`, `jeu_poudreuse.png` | Qualité de neige pour la physique des niveaux de test sans carte de sol |
| `densite_<nom>.png` | Cartes de densité du décor généré (sapins, buissons, rochers…) |

Anciens noms (toujours acceptés à l'import) : height, splat, mask, pw, sh, shc, ice, snowpw, pop_<nom>.
