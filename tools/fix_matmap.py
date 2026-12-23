#!/usr/bin/env python3
"""Regenere les cartes de sol d'un niveau depuis Material_Map.bin d'origine, avec le decodage fidele au DLL (matmap.py, v140) :
 - sol_friction.png : indice A, indice B, poids de A ; pleine resolution (1 pixel = 1 m d'origine), retournee en x au plus proche voisin
   (le DLL lit au pixel le plus proche : ni interpolation ni sous-echantillonnage) ;
 - sol_materiaux.png (roche / glace / neige01), sol_poudreuse.png, sol_urbain.png (si le niveau en a un) : memes definitions que
   build_ground.py / build_urban.py, a la resolution deja presente, moyennees puis retournees comme mirror_levels.py.
usage : python3 tools/fix_matmap.py web/levels web/extras/levels_n   (outil de conversion uniquement)"""
import sys, os, re, json, glob
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from matmap import load
import mirror_levels as ML
ROOT = os.environ.get("DATA_LEVELS", "/home/claude/work/data/Data_cleared/Levels")
SRC = {  # id de niveau -> dossier d'origine (Material_Map.bin) ; Land_Materials.txt cherche dans le meme dossier, sinon Easy
    "alpine_easy": "Alpine/Tracks/Easy", "alpine_medium": "Alpine/Tracks/Easy", "alpine_hard": "Alpine/Tracks/Easy",
    "alpine_pipe": "Alpine/HALFPIPE", "alpine_ramp": "Alpine/RAMP",
    "forest_easy": "Forest/TRACKS/Easy", "forest_medium": "Forest/TRACKS/Medium", "forest_hard": "Forest/TRACKS/Hard",
    "forest_pipe": "Forest/HALFPIPE", "forest_ramp": "Forest/RAMP", "practice": "PRACTICE/Tracks/Easy",
    "village_easy": "Village/Tracks/Easy", "village_medium": "Village/Tracks/Medium", "village_hard": "Village/Tracks/Hard",
    "village_pipe": "Village/HALFPIPE", "village_ramp": "Village/RAMP"}
ML.NEAREST.add("sol_friction.png")


def find(name, dirs):
    for d in dirs:
        if os.path.isdir(d):
            for e in os.listdir(d):
                if e.lower() == name.lower(): return os.path.join(d, e)
    return None


def names(srcdir):
    f = find("Land_Materials.txt", [srcdir, os.path.join(os.path.dirname(srcdir), "Easy"), os.path.join(os.path.dirname(srcdir), "EASY")])
    return [x.lower() for x in re.findall(r"(\w+)_Material\.txt", open(f, errors="ignore").read())]


def role_map(A, B, W, NM, roles, valid):
    ch = np.zeros(A.shape + (len(roles),), np.float32)
    w = W.astype(np.float32) / 255
    for c, pref in enumerate(roles):
        for i, n in enumerate(NM):
            if n.startswith(pref): ch[..., c] += (A == i) * w + (B == i) * (1 - w)
    ch[~valid] = 0
    return ch


def shrink(ch, shape):
    if shape[0] > ch.shape[0] or shape[1] > ch.shape[1]:        # n_*_pipe : calques deja agrandis x2
        ry, rx = shape[0] // ch.shape[0], shape[1] // ch.shape[1]
        assert ry * ch.shape[0] == shape[0] and rx * ch.shape[1] == shape[1], (ch.shape, shape)
        return np.repeat(np.repeat(ch, ry, 0), rx, 1)
    fy, fx = ch.shape[0] // shape[0], ch.shape[1] // shape[1]
    assert fy * shape[0] == ch.shape[0] and fx * shape[1] == ch.shape[1], (ch.shape, shape)
    if fy == 1 and fx == 1: return ch
    return ch.reshape(shape[0], fy, shape[1], fx, ch.shape[2]).mean((1, 3))


def save(path, arr, mode):
    Image.fromarray(arr, mode).save(path, optimize=False)


def fix(d):
    lid = os.path.basename(d)
    key = lid[2:] if lid.startswith("n_") else lid
    if key not in SRC: print(lid, ": pas de carte d'origine"); return
    L = json.load(open(os.path.join(d, "level.json")))
    M = L["meta"]
    span, XM = M["w"] * M["cell"], (M["w"] - 1) * M["cell"]
    srcdir = os.path.join(ROOT, SRC[key])
    m = load(find("Material_Map.bin", [srcdir]))
    A, B, W = m["A"], m["B"], m["W"]
    NM = names(srcdir)
    if max(int(A.max()), int(B.max())) >= len(NM): raise SystemExit(lid + " : indice hors table")
    valid = np.kron(m["K"] > 0, np.ones((16, 16), bool))
    A = np.where(valid, A, 0).astype(np.uint8); B = np.where(valid, B, 0).astype(np.uint8); W = np.where(valid, W, 255).astype(np.uint8)
    # friction : pleine resolution, plus proche voisin
    fp = os.path.join(d, "sol_friction.png")
    save(fp, np.stack([A, B, W], -1), "RGB"); ML.mirror_img(fp, span, XM)
    # calques de rendu : a la resolution actuelle
    def redo(name, roles):
        p = os.path.join(d, name)
        if not os.path.exists(p): return
        im = Image.open(p); shape = (im.size[1], im.size[0])
        ch = shrink(role_map(A, B, W, NM, roles, valid), shape)
        out = (np.clip(ch, 0, 1) * 255).round().astype(np.uint8)
        if im.mode == "L": save(p, out[..., 0], "L")
        else: save(p, out, "RGB")
        ML.mirror_img(p, span, XM)
    SPLAT = [("rock", "grass"), ("ice", "river"), ("snow01",)]
    p = os.path.join(d, "sol_materiaux.png")
    if os.path.exists(p):
        im = Image.open(p); shape = (im.size[1], im.size[0])
        ch = shrink(role_map(A, B, W, NM, SPLAT, valid), shape)
        save(p, (np.clip(ch, 0, 1) * 255).round().astype(np.uint8), "RGB"); ML.mirror_img(p, span, XM)
    redo("sol_poudreuse.png", [("powder",)])
    redo("sol_urbain.png", [("asphalt",), ("concrete00",), ("concrete01",)])
    print(lid, "ok", [n for n in NM])


if __name__ == "__main__":
    for root in sys.argv[1:]:
        for jf in sorted(glob.glob(os.path.join(root, "*", "level.json"))): fix(os.path.dirname(jf))
