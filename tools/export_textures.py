#!/usr/bin/env python3
"""Exporte les textures embarquees (models/textures.js, ptex.js, chars.js) en fichiers dans textures/ + textures/manifest.json.
Le jeu (servi en http) charge alors ces fichiers a la place des versions embarquees : on peut les remplacer a la main (meme nom).
usage : python3 export_textures.py   (a lancer dans le dossier du jeu)"""
import json, os, base64, hashlib, re
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "textures")
def load(p, marker, end=";"):
    s = open(os.path.join(HERE, p)).read(); i = s.index(marker) + len(marker); return json.loads(s[i:s.rindex(end)])
def save(group, key, uri):
    m = re.match(r"data:image/(\w+);base64,", uri); ext = {"jpeg": "jpg", "png": "png"}.get(m.group(1), m.group(1))
    sub = {"tex": ("chars" if re.match(r"(mike|akiko|karl|keith|ulrika|vincent)_", key) else "ground" if key.startswith("ground_") else "effects"), "ptex": "objects", "boards": "boards"}[group]
    name = key.replace("/", "__") if group == "ptex" else key
    rel = "%s/%s.%s" % (sub, name, ext); p = os.path.join(OUT, *rel.split("/")); os.makedirs(os.path.dirname(p), exist_ok=True)
    data = base64.b64decode(uri[m.end():]); open(p, "wb").write(data)
    return dict(f=rel, sha1=hashlib.sha1(data).hexdigest())
man = {"tex": {}, "ptex": {}, "boards": {}}
for k, u in load("models/textures.js", ".tex=").items(): man["tex"][k] = save("tex", k, u)
for k, u in load("models/ptex.js", ".ptex=").items(): man["ptex"][k] = save("ptex", k, u)
s = open(os.path.join(HERE, "models/chars.js")).read(); i = s.index("(window.SB.boards=") + len("(window.SB.boards="); b = json.loads(s[i:s.rindex(");")])
for k, v in b.items():
    if v.get("tex"): man["boards"][k] = save("boards", k, v["tex"])
json.dump(man, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
print({g: len(v) for g, v in man.items()}, "textures exportees dans", OUT)
