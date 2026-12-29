#!/usr/bin/env python3
"""Textures haute definition d'Ulrika (v230, extra) : tools/data/ulrika_hd/{peau,veste,pantalon}.jpg (1254 px)
-> web/extras/models/skin_ulrika_hd.js (habillage "Ulrika (HD)" ; les bottes restent celles d'origine). usage : python3 tools/build_ulrika_hd.py"""
import io, base64, json, os
from PIL import Image
D = os.path.join(os.path.dirname(__file__), "data", "ulrika_hd"); OUT = os.path.join(os.path.dirname(__file__), "..", "web", "extras", "models", "skin_ulrika_hd.js")
SIZE = 1024
def uri(n):
    im = Image.open(os.path.join(D, n + ".jpg")).convert("RGB").resize((SIZE, SIZE), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "JPEG", quality=88, optimize=True); return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
tex = {"ulrika_hd_" + n: uri(n) for n in ("peau", "veste", "pantalon")}
js = ("/* Habillage \"Ulrika (HD)\" (v230, extra) : memes maillage/UV/animations qu'Ulrika, textures peau/veste/pantalon en haute definition (bottes d'origine). Genere par tools/build_ulrika_hd.py */\n"
      "(function(){const SB=window.SB=window.SB||{levels:{}};SB.skins=SB.skins||{};SB.tex=SB.tex||{};\n"
      "SB.skins.ulrika_hd={base:\"ulrika\",after:\"ulrika\",name:\"Ulrika (HD)\"};\n"
      "Object.assign(SB.tex," + json.dumps(tex, separators=(",", ":")) + ");})();\n")
open(OUT, "w").write(js); print(len(js) // 1024, "Ko")
