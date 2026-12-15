#!/usr/bin/env python3
"""Reconstruit les heightmaps de Forest (absentes sous forme de .bin) a partir de Resource_Config.txt :
 profile_map_file (Forest_M.tga, 32x76 : relief a grande echelle, 1 pixel = 8 cases) + height_map_file (Forest_D.tga, 256x608 : detail 0..25 m).
Ecrit Levels/Forest/TRACKS/<Niveau>/forest_<niveau>.bin au meme format que les autres heightmaps (int32 w,h puis float32, y du jeu : vers le bas).
usage : build_forest_height.py <Data_cleared> <dossier Forest TRACKS du zip (Forest_D.tga, Forest_M.TGA)>"""
import sys, os, re, struct, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
ROOT, ZIP = sys.argv[1], sys.argv[2]
def ci(d, n): return next(os.path.join(d, e) for e in os.listdir(d) if e.lower() == n.lower())
M = np.array(Image.open(ci(os.path.join(ZIP, "Easy"), "Forest_M.TGA")).convert("L"), float)
D = np.array(Image.open(ci(os.path.join(ZIP, "Easy"), "Forest_D.tga")).convert("L"), float)
h, w = D.shape
yy, xx = np.mgrid[0:h, 0:w]
Mi = map_coordinates(M, [(yy + .5) / 8 - .5, (xx + .5) / 8 - .5], order=3, mode="nearest")      # profil sur-echantillonne (cubique)
A_EASY = 6.4          # m (game-y) par niveau de gris du profil : calibre sur l'altitude mediane des objets (voir notes)
for lvl in ("Easy", "Medium", "Hard"):
    rc = open(ci(os.path.join(ROOT, "Levels/Forest/TRACKS", lvl), "Resource_Config.txt")).read()
    prof = float(re.search(r"profile_map_range\s*=\s*\{[^,]*,\s*([-\d.]+)", rc).group(1))     # -450 (Easy) / -500 (Medium, Hard)
    a = A_EASY * prof / -450.0
    y = -(a * Mi + 25.0 / 255 * D) - 6.0
    # y du jeu : hauteur "haut" = -y  =>  on stocke y (negatif en altitude) comme les autres .bin
    out = os.path.join(ROOT, "Levels/Forest/TRACKS", lvl, "forest_%s.bin" % lvl.lower())
    # les autres .bin stockent des floats dont l'oppose est l'altitude : ici y est deja de ce signe
    open(out, "wb").write(struct.pack("<ii", w, h) + y.astype("<f4").tobytes())
    print(lvl, "profil", prof, "a=%.2f" % a, "y de %.0f a %.0f" % (y.max(), y.min()), "->", out)
