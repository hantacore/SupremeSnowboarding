# Mode procédural (v245)

Niveau `n_procedural` (« Procedural - descente infinie »), code dans `web/extras/lib/sbproc.js`.

- **Relief** : fonction analytique `SB.proc.h(x,z)` (bruit de valeur à octaves, graine `seed`), pente moyenne 45° qui varie de 37° à 51°, couloir sinueux `SB.proc.xc(z)` autour duquel le relief est adouci (cuvette). La physique l'interroge directement (`height0`/`normalA` dans `index.html`, uniquement si `PROCON`).
- **Rendu** : tuiles de 64 m créées devant le joueur et libérées derrière (rayon 640 m), 3 niveaux de détail (2, 4, 8 m) avec jupes anti-fractures ; matériau du sol réutilisé depuis un terrain factice 3×3 construit par `buildWorld`.
- **Graine** : `?seed=1234`, sinon la dernière utilisée (`localStorage sb_procseed`), sinon aléatoire. `SB.proc.setSeed(n)` la change et recharge le niveau.
- **Piste** : polyligne de 300 km le long du couloir (pour la progression et les respawns) ; pas de portiques, checkpoints ni tracé peint.
- **Précision** : coordonnées de départ (50000, 1000) pour rester positives ; à 100 km la précision float32 reste de l'ordre du centimètre.

Étapes suivantes prévues : arbres et rochers instanciés par cellule, poudreuse, tremplins naturels, règles de fin de run et score.

## Neige et décor (v246)
- `SB.proc.snow(x,z)` -> [glace, poudreuse] : période de 1500 m (zones dans `SNZ`), lue par `matAt` (physique) et encodée dans l'attribut `aSn` du sol (poids de texture glace / poudreuse du shader d'origine).
- Décor : `cellObjs` (cellules de 32 m, graine + coordonnées de cellule) ; ajout/retrait via `EDOBJ.add/remove` (instances + collisions) dans un rayon de 300 m, 1 cellule ajoutée et 2 retirées par image. Les ombres dynamiques sont désactivées en procédural.

(v248) `SB.proc.rock(x,z)` : plaques de roche (physique + aspect). Zones de tempête : troncs debout, souches, troncs couchés (`ex` = inclinaison, collisions ajoutées via `EDOBJ.circle`). Ciel : `skyWorld()` renvoie alpine pour `procedural`.

## Relief (v249)
Inspire de alpine_test2 (pentes hors couloir p50 55 deg, p95 77 deg ; couloir median 33-48 deg). `mtn()` : fbm a cretes (1-|n|)^2 avec amortissement par gradient cumule (bruit de gradient `nd`), 6 octaves, longueur d'onde 320 m (x) / 640 m (z), amplitude 260 m, fondu `sm(5,135,dc)` depuis le couloir. Les decors sont ignores si la pente depasse 1.35 (arbres) / 1.5 (rochers).

## v251
Plus de couloir lisse : `relief()` = `mtn()` (amplitude 120 m, arrondi, 5 octaves, fondu GFLOOR=0.4 pres de `O.xc`) + 3 rouleaux gradient-noise (lambda 95/48/24 m, amplitudes 7/3/0.8 m). Constantes `MWL, MAMP, ROLL*, R*A` en tete de `mtn`.

## v252 (profil Alpine)
Pente de base `SLOPE0=0.27` (+/- `SLOPE_V`), vallee centrée sur `O.xc` (parois `mtn()` montant de `VW0`=20 m a `VW1`=300 m), crevasses = lignes d'annulation d'un champ gradient-noise, profil en cloche (`CW`, `CD`), presence modulee par un second champ.

## v253
Pente de base revenue a 0.78. Rochers : echelle max x2, pitons 0.8-1.7 / 1.1-2.1. Demi-arches : `cellObjs`, 2 tirages par cellule de 32 m, probabilite 0.07, dc 26-170 m, pente > 0.55, y = -(0.38..0.5)*7.8*echelle.

## v254
Relief : deuxieme harmonique de pente (lambda 380 m), rouleaux 13/5/0.9 m, tremplins (`jmp`, constante `JA`). Neige : `snowSet(3)` a l'entree, reglage L retabli a la sortie (sans ecraser localStorage).

## v255
Exclusion centrale supprimee (`CF` : seul le depart, 110-170 m, est degage). `peaks()` dans `relief` (maille `PG`=170 m). Objets `O.RD`=440 m, brouillard 0.2R-0.8R. Pitons et Boulder retires.

## v256
Liste d'objets : voir CHANGELOG v256. Helicoptere `HEL.follow` (heliSpawn/heliTick), oiseaux `nfl` = 3 si `L.proc`.

## v257
Zones `Zc`/`Zt`/`Zr` dans `relief()` ; troncs et barrieres poses a plat (`layFlat`) ; foule (`PROCON` dans le test `fsm`). Debug : `SB.proc.dbg()` liste les objets charges.
