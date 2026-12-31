# Mode procédural (v245)

Niveau `n_procedural` (« Procedural - descente infinie »), code dans `web/extras/lib/sbproc.js`.

- **Relief** : fonction analytique `SB.proc.h(x,z)` (bruit de valeur à octaves, graine `seed`), pente moyenne 27° qui varie de 19° à 33°, couloir sinueux `SB.proc.xc(z)` autour duquel le relief est adouci (cuvette). La physique l'interroge directement (`height0`/`normalA` dans `index.html`, uniquement si `PROCON`).
- **Rendu** : tuiles de 64 m créées devant le joueur et libérées derrière (rayon 640 m), 3 niveaux de détail (2, 4, 8 m) avec jupes anti-fractures ; matériau du sol réutilisé depuis un terrain factice 3×3 construit par `buildWorld`.
- **Graine** : `?seed=1234`, sinon la dernière utilisée (`localStorage sb_procseed`), sinon aléatoire. `SB.proc.setSeed(n)` la change et recharge le niveau.
- **Piste** : polyligne de 300 km le long du couloir (pour la progression et les respawns) ; pas de portiques, checkpoints ni tracé peint.
- **Précision** : coordonnées de départ (50000, 1000) pour rester positives ; à 100 km la précision float32 reste de l'ordre du centimètre.

Étapes suivantes prévues : arbres et rochers instanciés par cellule, poudreuse, tremplins naturels, règles de fin de run et score.
