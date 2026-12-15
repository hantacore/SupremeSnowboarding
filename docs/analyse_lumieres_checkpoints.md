# Lumières secondaires de nuit, checkpoints et bannières : analyse de faisabilité (2026-12-09)

## Ce que contiennent les données d'origine
- Les éclairages de nuit sont de vraies lumières ponctuelles définies par classe d'objet dans `GENERAL/night/Object_Classes.txt` (et `sunset/`), blocs `<Classe>_Light` : `light_color`, `light_intensity`, `light_offset` (axe Y vers le bas), `light_attenuation_qcoeff {1,1,0}`, `light_attenuation_limit 0.04`, plus un halo (`dazzle_*` : échelle, fondu entre 50 et 80 m). Les ambiances jour/nuageux n'en ont pas.
- **Light_Stand_Light** (Forest et half-pipe d'Alpine) : orange-rouge (1, 0.3, 0), intensité 30, décalé de 3 m sous l'objet, halo x10. Même valeur pour Tolppa_Light (poteau de feu du Village).
- **Light_Flare_Light** (fusées/torches rouges, Alpine) : nuit = (0.93, 0.1, 0.37) intensité 20 ; coucher de soleil = bleu sombre (0.18, 0.23, 0.35) intensité 12.
- **Lamp_Light** (Village) : (1, 0.5, 0.2) intensité 50 ; **Streetlight_3_Light** : (1, 0.5, 0.1) intensité 50 ; Valo_Tolppa : bleu-blanc (0.4, 0.7, 1) intensité 50 / 300.
- Textures : `Light_flare/flare.tga` (128x128, atlas de gerbes verticales), `fire0001..9.tga` (32x64, flamme animée en 9 images, matériau additif) dans Data_Textures_Forest_Objects.zip. Maillages : light_flare.HX, fire.HX, light_stand.HX (+ tulitolppa.HX, tuli.hx au Village).
- Les objets sont dans Object_Data.txt : Light_Flare 472 (Alpine Facile), 505 (Difficile), 482 (Moyen), 16 (half-pipe), 8 (rampe) ; Light_Stand 118/84/76 (Forest Facile/Moyen/Difficile), 17 (Forest half-pipe), 8 (Alpine half-pipe) ; Lamp 32 (Village Facile), 91 (Village Difficile).
- Positions : Alpine Facile, 167 flares à moins de 15 m de la piste, espacement médian ~9 m ; Forest Facile, 38 stands à moins de 15 m, 66 à moins de 30 m ; Village Facile, 10 lampes à moins de 30 m.

## Checkpoints et bannières
- Check_Point_1/2 : classes sans maillage (positions seulement). Le proto déduit l'indice de piste le plus proche (`cpIdx`) et valide quand la progression le dépasse (raceLogic).
- Banner_Wide / Banner_Slow / Banner_Flag : objets animés (morph) ; le proto les remplace par des poteaux et un panneau coloré.

## Faisabilité (état à la date de l'analyse)
- Lumières de nuit : exporter les positions et couleurs par classe/ambiance, sprites additifs instanciés (halo + flamme animée), et éclairage réel limité aux 6-8 sources les plus proches du joueur. Atténuation d'origine non totalement décodée : rayon utile à calibrer (~25-40 m).
- Checkpoints en anneaux semi-transparents, validation par traversée du plan dans le rayon (variante souple recommandée).
