#!/usr/bin/env python3
"""Convertit levels/<id>.js (format historique) en dossiers levels/<id>/ :
level.json + height.png (gris 16 bits) + splat/mask/pw/sh/shc.png + ice.png/snowpw.png (gris 8 bits).
Usage : python3 levels_to_folders.py <dossier_js_entree> <dossier_sortie> [id ...]"""
import sys, os, json, base64, zlib, struct, glob
import numpy as np

def chunk(t, d):
    c = struct.pack(">I", len(d)) + t + d
    return c + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)

def write_gray_png(path, arr, depth):
    """arr: 2D uint8 (depth 8) ou uint16 (depth 16) ; filtre Sub par ligne."""
    h, w = arr.shape
    if depth == 16:
        raw = arr.astype('>u2').tobytes(); bpp = 2
    else:
        raw = arr.astype('u1').tobytes(); bpp = 1
    rows = np.frombuffer(raw, np.uint8).reshape(h, w * bpp).astype(np.int16)
    sub = rows.copy(); sub[:, bpp:] = (rows[:, bpp:] - rows[:, :-bpp]) & 255
    sub = sub.astype(np.uint8)
    data = b"".join(b"\x01" + sub[r].tobytes() for r in range(h))
    ihdr = struct.pack(">IIBBBBB", w, h, depth, 0, 0, 0, 0)
    open(path, "wb").write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(data, 9)) + chunk(b"IEND", b""))

def load_js(path):
    s = open(path).read(); i = s.index("=", s.index("levels[")) + 1
    return json.loads(s[i:].rstrip().rstrip(";"))

def convert(src, dst):
    L = load_js(src); out = os.path.join(dst, L["id"]); os.makedirs(out, exist_ok=True)
    M = L["meta"]; W, H = M["w"], M["h"]
    q = np.frombuffer(base64.b64decode(L.pop("terrain")), dtype="<u2").reshape(H, W)
    write_gray_png(os.path.join(out, "height.png"), q, 16)
    files = {"height": "height.png"}
    g = L.pop("ground", None)
    if g:
        gg = {"cw": g["cw"], "ch": g["ch"], "files": {}}
        for k in ("splat", "mask", "pw", "sh", "shc"):
            if k in g:
                v = g[k]; assert v.startswith("data:image/png;base64,"), (L["id"], k, v[:30])
                open(os.path.join(out, k + ".png"), "wb").write(base64.b64decode(v.split(",", 1)[1]))
                gg["files"][k] = k + ".png"
        L["ground"] = gg
    sn = L.get("snow")
    if sn:
        for k, name in (("ice", "ice.png"), ("pw", "snowpw.png")):
            a = np.frombuffer(base64.b64decode(sn[k]), np.uint8).reshape(sn["h"], sn["w"])
            write_gray_png(os.path.join(out, name), a, 8); sn[k] = name
    L["format"] = 2
    json.dump(L, open(os.path.join(out, "level.json"), "w"), separators=(",", ":"))
    return L["id"], sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out))

if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]; only = set(sys.argv[3:])
    for f in sorted(glob.glob(os.path.join(src, "*.js"))):
        if only and os.path.basename(f)[:-3] not in only: continue
        i, n = convert(f, dst); print(i, n // 1024, "Ko")
