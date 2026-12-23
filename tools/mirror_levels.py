#!/usr/bin/env python3
"""Retourne x dans tous les niveaux (json + PNG) : x' = XMAX - x, avec XMAX = (w-1) * cell.

Pourquoi : les donnees d'origine sont en repere direct (x a droite, y vers le bas, z vers l'avant). Le moteur
web est en y vers le haut ; l'ancien passage (x, -y, z) retournait la gauche et la droite de tout. Les niveaux
sont donc retournes une fois pour toutes, a la source (voir docs/REVERSE_ENGINEERING.md 9.17).
Un niveau deja retourne porte meta.mirrored = true ; le script ne le retraite pas.

Transformations :
- relief : colonnes inversees (noeud k a k*cell <-> noeud w-1-k) : exact.
- calques (sol, ombres, friction, poudreuse, neige, piste) : une image de largeur n couvre [0, w*cell] (pixel j = [j*s, (j+1)*s[) ;
  reechantillonnee de facon que le pixel j' prenne la valeur de la position XMAX - centre(j') ; plus proche voisin pour les masques.
- objets : x, yaw -> -yaw, quaternion (qx,-qy,-qz,qw), inclinaison autour de z negee ; clotures, points de controle, depart, trace, rivaux, lumieres ;
- lumiere directionnelle : dir.x negee ; cameras : x, vecteurs de visee x negee.
Usage : python3 tools/mirror_levels.py web/levels web/extras/levels_n
"""
import sys, os, json, glob
import numpy as np
import cv2
from PIL import Image

NEAREST = {"sol_zone_materiaux.png", "sol_friction.png"}   # cartes d'indices : jamais d'interpolation


def mirror_img(path, span, A):
    im = Image.open(path)
    a = np.array(im)
    n = a.shape[1]
    s = span / n
    j = np.arange(n)
    f = (A - (j + 0.5) * s) / s - 0.5                      # indice flottant du pixel source
    f = np.clip(f, 0, n - 1)
    if os.path.basename(path) in NEAREST:
        out = a[:, np.rint(f).astype(int)]
    else:
        i0 = np.floor(f).astype(int); i1 = np.minimum(i0 + 1, n - 1); t = (f - i0)
        if a.ndim == 3: t = t[None, :, None]
        else: t = t[None, :]
        out = (a[:, i0].astype(np.float64) * (1 - t) + a[:, i1].astype(np.float64) * t)
        out = np.rint(out).astype(a.dtype)
    Image.fromarray(out, im.mode if a.dtype != np.uint16 else "I;16").save(path)


def bspline_nodes(h):
    """Valeur de la B-spline cubique uniforme du jeu aux noeuds x = k*cell (filtre du chargeur : (h[c-2] + 4 h[c-1] + h[c]) / 6, en x puis en z)."""
    H, W = h.shape
    ix = np.maximum(np.arange(W) - 1, 0); jx = np.maximum(np.arange(W) - 2, 0)
    t = (h[:, jx] + 4 * h[:, ix] + h) / 6
    iz = np.maximum(np.arange(H) - 1, 0); jz = np.maximum(np.arange(H) - 2, 0)
    return (t[jz] + 4 * t[iz] + t) / 6


def mirror_relief(path, meta):
    """Retourne le relief. Le chargeur d'origine appliquait la B-spline au chargement (filtre non symetrique) : on la cuit dans l'image
    (valeurs aux noeuds), ce qui rend le relief symetrisable et supprime le filtre du moteur (meta.sampler = 'direct')."""
    a = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    assert a is not None and a.dtype == np.uint16 and a.ndim == 2, path
    if meta.get("sampler") == "bspline":
        hs = np.float32((meta["hmax"] - meta["hmin"]) / 65535)
        hv = (np.float32(meta["hmin"]) + a.astype(np.float32) * hs).astype(np.float32)
        hv = bspline_nodes(hv).astype(np.float32)
        a = np.clip(np.rint((hv - np.float32(meta["hmin"])) / hs), 0, 65535).astype(np.uint16)
        meta["sampler"] = "direct"
    cv2.imwrite(path, np.ascontiguousarray(a[:, ::-1]))


def mirror_level(d):
    jf = os.path.join(d, "level.json")
    L = json.load(open(jf))
    M = L["meta"]
    if M.get("mirrored"):
        print(os.path.basename(d), "deja retourne"); return
    W, C = M["w"], M["cell"]
    XM = (W - 1) * C
    span = W * C
    fx = lambda x: round(XM - x, 3)
    # relief
    mirror_relief(os.path.join(d, "relief.png"), M)
    # calques
    done = {"relief.png"}
    for n in sorted(os.listdir(d)):
        if not n.endswith(".png") or n in done: continue
        if n.startswith("densite_"):                       # cartes de densite (pop) : grille de la carte, noeuds
            im = Image.open(os.path.join(d, n)); a = np.array(im)
            Image.fromarray(a[:, ::-1].copy(), im.mode).save(os.path.join(d, n)); continue
        mirror_img(os.path.join(d, n), span, XM)
    # objets
    for o in L["objects"]:
        o[1] = fx(o[1]); o[5] = round(-o[5], 4) if o[5] else o[5]
        if len(o) > 7 and o[7]:
            q = o[7]; o[7] = [q[0], -q[1], -q[2], q[3]]
        if len(o) > 9 and o[9]:
            e = o[9]; e[1] = -e[1] if len(e) > 1 and e[1] else (e[1] if len(e) > 1 else 0)
    for f in L.get("fences", []):
        f["p"] = [[fx(p[0]), p[1]] for p in f["p"]]
    L["checkpoints"] = [[fx(c[0])] + list(c[1:]) for c in L.get("checkpoints", [])]
    L["start"] = [fx(L["start"][0])] + list(L["start"][1:])
    L["path"] = [[fx(p[0])] + list(p[1:]) for p in L.get("path", [])]
    for r in L.get("rivals", []):
        p = r["p"]
        for i in range(0, len(p), 2): p[i] = fx(p[i])
    L["lights"] = [[l[0], fx(l[1])] + list(l[2:]) for l in L.get("lights", [])]
    for k, v in (L.get("light") or {}).items():
        if isinstance(v, dict) and "dir" in v: v["dir"][0] = -v["dir"][0]
    for c in L.get("cams", []):
        c[1] = fx(c[1])
        for k in (5, 6):
            if len(c) > k and c[k] and c[k][0]: c[k][0] = -c[k][0]
    M["mirrored"] = True
    json.dump(L, open(jf, "w"), separators=(",", ":"))
    print(os.path.basename(d), "ok")


if __name__ == "__main__":
    for root in sys.argv[1:]:
        for jf in sorted(glob.glob(os.path.join(root, "*", "level.json"))):
            mirror_level(os.path.dirname(jf))
