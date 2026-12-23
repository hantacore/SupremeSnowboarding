#!/usr/bin/env python3
"""Ajoute a chaque personnage de web/models/chars.js sa configuration d'origine (Characters/<nom>/plrcnf.txt) :
  cfg = {us: uniform_scale, bo: board_offset, bs: board_scale}
Le DLL construit toute la hierarchie du personnage et importe sa peau avec uniform_scale (0,0082 a 0,0105 selon le personnage, 0,01 par defaut),
et place / met a l'echelle la planche avec board_offset / board_scale (repere du modele de planche : x = longueur).
usage : python3 tools/patch_char_cfg.py   (outil de conversion uniquement ; idempotent)"""
import os, re, json
ROOT = os.environ.get("DATA_CHARS", "/home/claude/work/data/Data_cleared/Characters")
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "models", "chars.js")
s = open(F).read()
i = s.index(".chars=") + len(".chars="); j = s.index(";(window.SB.boards=")
chars = json.loads(s[i:j])
def v3(t, k):
    m = re.search(k + r"\s*=\s*\{([^}]*)\}", t); return [float(x) for x in m.group(1).split(",")]
for key, c in chars.items():
    d = next(x for x in os.listdir(ROOT) if x.lower() == key)
    t = open(os.path.join(ROOT, d, "plrcnf.txt"), errors="ignore").read()
    c["cfg"] = {"us": float(re.search(r"uniform_scale\s*=\s*([-\d.e]+)", t).group(1)), "bo": v3(t, "board_offset"), "bs": v3(t, "board_scale")}
    print(key, c["cfg"])
open(F, "w").write(s[:i] + json.dumps(chars, separators=(",", ":")) + s[j:])
