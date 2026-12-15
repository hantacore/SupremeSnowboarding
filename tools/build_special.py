#!/usr/bin/env python3
"""Reconstruit la heightmap de la piste speciale (SPECIAL/TRACKS/Easy de Data_more_tracks.zip) : pas de .bin direct, mais
 - Track00m.tga (15x60, profil de pente, range -250) + Track00d.tga (256x608, detail, range -25) + height_delta.bin (256x608, metres)
 up = c + K*profil + detail + delta ; K=6 et c sont calibres pour que les points Start_Point / Finish_Point de Object_Data.txt retombent sur leurs altitudes.
usage : python3 build_special.py <dossier SPECIAL/TRACKS/Easy> <sortie special_easy.bin>   (puis build_levels.py avec MORE=1 + entree special_easy)"""
import sys, struct, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
p = np.array(Image.open(src + "/Track00m.tga").convert("L")).astype(np.float32)
d = np.array(Image.open(src + "/Track00d.tga").convert("L")).astype(np.float32)
raw = open(src + "/height_delta.bin", "rb").read(); w, h = struct.unpack_from("<ii", raw, 0)
dl = np.frombuffer(raw, np.float32, w * h, 8).reshape(h, w)
P = np.array(Image.fromarray(p, "F").resize((w, h), Image.BILINEAR)) / 255 * 250
D = d / 255 * 25
K = 6.0
base = K * P + D + dl
s = base[int(185.65 / 4), int(463.48 / 4)]; c = 1068.55 - s
up = c + base
print("up min/max", up.min(), up.max(), "c", c, "fin", up[int(2215.85 / 4), int(470.36 / 4)])
open(out, "wb").write(struct.pack("<ii", w, h) + (-up).astype(np.float32).tobytes())   # le haut du jeu est -y
