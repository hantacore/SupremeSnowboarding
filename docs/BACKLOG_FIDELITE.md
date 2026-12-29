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
- Chute par impulsion de contact : FAIT pour les chocs d'objets (v148 : classification FUN_10096f60 verifiee, seuils 10,1 / 2,5 m/s de vitesse normale). Les atterrissages sur le terrain n'ont PAS d'equivalent par impulsion dans la DLL (le chemin d'impulsion terrain est quasi degenere) : les regles d'angle/vitesse restent des heuristiques du port.
- Machine d'etats du controleur : saut tap (< 0,08 s -> force 0,7) porte en v148 ; drapeau d'atterrissage imminent (FUN_10096d80) decode, equivalent a la rampe actuelle du port ; non portes : delai d'impulsion de saut 0,04 s, annulation 0,35 s / 1,4 m, evenements de prediction 10 m / 15 m (animations), etat 10 (poussee de depart).
- Collisions objets : boite orientee de la planche (0,55 x 0,16 m) contre le cercle de l'objet portee en v148 (PX.boite) ; pas de balayage temporel ni de primitives non circulaires (FUN_10004010).
- Elastique de vitesse (handicap_cnf, R de 15 a 20 m/s selon l'ecart au premier) : non porte.
- Half-pipe : guidage FUN_1009d970 decode et porte en v148 (plans Fixplane_Point, PX.guidage) ; le signe de la normale est deduit, non confirme. Non portes : FUN_10080bb0/FUN_100807f0 (table de seuils de hauteur, evenements/score de figures, modification de moment cinetique), orientation vers le vecteur de guidage (amortissement 0,975 / gain 0,15 au lieu de 0,99 / 0,05).
- Grip x1,5 des corps rigides IA : non verifie cote port.
- Inconnues : push_min_time, difference this+0x394 / this+0x398.
- Validation numerique contre les replays : seulement Alpine Easy.

## Chutes et masques (retour de test v221)
- Chutes : comportement juge OK mais a adapter (signe face/dos FSG, amplitude du choc de collision, reglages du corps rigide, atterrissages sur terrain / test de la tete en l'air, clip d'atterrissage selon la hauteur).
- Masques : corrections a faire (reprise annoncee : reglage par personnage, masques des pairs en ligne).
