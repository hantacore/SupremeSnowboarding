# Backlog fidelite au jeu d'origine (23/12/2026)

## Physique / gameplay
- Frottements et forces de pente de Supreme_Game.dll : pas tous valides contre le decompile (prioritaire pour le ressenti).
- Melange des animations des jambes : non valide contre l'original.
- Hauteurs des rochers : erreurs residuelles.
- Niveau alpine_pipe : relief coherent (mediane objets 0,13 m) mais validation par objets impossible (hauteurs du fichier perimees) ; depart a ~20 m d'ecart du relief calcule ; chemin 10 points peu fiable.
- Niveaux Special : textures TGA manquantes.

## Graphisme
- Dirigeable (zeppelin) : modele complet a l'ecran (v147) ; point "ballon" a preciser (voir changelog v147). Des formes noires dechiquetees flottent pres du dirigeable d'Alpine : origine non identifiee.
- Corniches / falaises encore facettees (tessellation v145 non verifiee visuellement ; pistes : tessellation plus forte, texture triplanaire).
- Non verifies a l'ecran : traces de neige, jet de decollage, torsion des jambes, pose de course.
- (fait v147) Snowcat_2 : vitre remplacee par un verre teinte (la texture d'origine ENVI.TGA est absente des fichiers).
- (fait v147) Barriere Varoitus_Aita : textures inversees corrigees.

## Technique / divers
- Performances mobiles non testees.
- `?stance=` (facultatif).
- Copie Projet de REVERSE_ENGINEERING.md en retard.

## Physique : ce qu'il reste techniquement (vs docs/PHYSIQUE_ECARTS.md)
- Chute par impulsion de contact (|J|x60 vs fall_impulse_limit 700, tumble 200) : non porte (regles d'angle/vitesse a la place).
- Machine d'etats du controleur : seuils exacts (tap de saut 0,35 s, etat 7 a 15 m, prediction de reception) non portes.
- Collisions objets : cylindres 2D au lieu de boites orientees balayees (FUN_1009c250 et suivantes).
- Elastique de vitesse (handicap_cnf, R de 15 a 20 m/s selon l'ecart au premier) : non porte.
- Half-pipe : forces de guidage (FUN_1009dad0 / FUN_10080bb0) et chemin de friction propre non lus.
- Grip x1,5 des corps rigides IA : non verifie cote port.
- Inconnues : push_min_time, difference this+0x394 / this+0x398.
- Validation numerique contre les replays : seulement Alpine Easy.
