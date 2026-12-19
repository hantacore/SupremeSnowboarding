# Championnat : calcul des points (Supreme.exe)

Source : decompilation de `Supreme.exe` (fonctions 0x43bee0, 0x43c110, 0x43afc0, 0x421ff0 et suivantes). Le proto n'a pas de championnat ; ce document decrit le calcul d'origine.

## 1. Points d'une epreuve (par rang)
Table fixe, identique pour tous les modes : **10, 6, 4, 2, 1** points pour les rangs 1 a 5, **0** ensuite.

Deux classements existent, avec la meme table :
- **Course (temps)** — fonction 0x43bee0 : tri par temps croissant (champ +0x18 de la fiche joueur) parmi les participants dont l'indicateur +0x31 est a 1.
- **Epreuve a score (ramp, half-pipe)** — fonction 0x43c110 : tri par score decroissant (champ +0x2c), sans condition de participation.

Les deux sont des tris par selection : a egalite, le premier de la liste l'emporte (comparaison stricte).

## 2. Cumul sur le club
Apres chaque epreuve (0x43afc0) : pour chaque joueur du classement de l'epreuve, on cherche son nom dans le classement du club ; s'il y est, `points_club += points_epreuve`, sinon il est ajoute avec ses points. Le classement du club est ensuite retrie (0x43c3a0) et les points affiches pour chaque joueur sont ses points cumules.
Trois clubs (1, 2, 3) de difficulte croissante ; le jeu garde un classement par club et la progression (« club termine », « tous les clubs termines »).

## 3. Resultats simules des IA
Les IA ne courent pas pour le classement du championnat : leurs resultats sont tires au hasard a chaque epreuve (0x421ff0 et la fonction qui lit `AI_OEE_Club_N_Config.txt`).

**Course** (type 5) : pour chaque IA, `temps = min + (max - min) * (rand() % 10000) * 0,0001`, ou `min` / `max` = `ai_minimum_time` / `ai_maximum_time` du fichier `AI_Times_Config.txt` de la piste (defauts 40 et 60). Tirage uniforme ; la note de l'IA (`AI_Ratings.txt`) n'intervient pas ici.

**Epreuve a score** : la i-eme IA de la liste (i = 0..4) recoit `score = score_i + sin((rand() % 10000) * 0,001) * variance`, puis borne a [min, max], avec `score_0..4`, `variance`, `min`, `max` lus dans `AI_OEE_Club_N_Config.txt` (ou `AI_Qualification_Club_N_Config.txt`). Exemple club 1 : 6, 8, 10, 12, 14, variance 2, bornes 0 a 20 ; club 2 : 8, 10, 12, 14, 15, variance 3 ; club 3 : 11, 14, 15, 17, 18, variance 2. L'angle du sinus va de 0 a 10 rad : le bruit est borne par +/- variance, sans etre uniforme.
Le score est ensuite decoupe en composantes (deux, ou quatre pour le type 9 = half-pipe) avec une repartition aleatoire `r = (rand() % 1000) * 0,001`, chaque composante etant plafonnee a 10 (le total ne depasse pas 20).

## 4. Reserves
- La correspondance des numeros de type (5 = course, 9 = half-pipe, autre = ramp) est deduite du code, pas confirmee par un nom.
- Les temps de `AI_Times_Config.txt` (27 a 40 pour Forest Easy) ne correspondent pas aux temps de course vus dans le proto (~100 s pour 2400 m) : l'unite ou l'usage exact (temps simule du championnat, a comparer a celui du joueur) n'est pas verifie.
- Le numero d'IA = rang dans la liste des joueurs, pas la note de `AI_Ratings.txt` (0,5 a 1) ; l'usage de cette note n'a pas ete retrouve dans cette partie du code.
