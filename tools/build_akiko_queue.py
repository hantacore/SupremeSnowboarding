#!/usr/bin/env python3
"""Habillage "Akiko (queue haute)" (v192) : recolore le bonnet d'Akiko (bandes vert olive / jaune -> bruns) dans sa texture de tete.
Sorties : web/extras/textures/akiko_q_peau.jpg et web/extras/models/skin_akiko_queue.js (habillage + texture embarquee, double-clic).
usage : python3 tools/build_akiko_queue.py   (outil du depot, jamais necessaire pour jouer)"""
import os, base64, io
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web")
im = Image.open(os.path.join(R, "textures/chars/akiko_peau.jpg")).convert("RGB")
hsv = np.asarray(im.convert("HSV")).astype(np.float32)
h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
m = (h > 45) & (h < 150) & (s > 0.18)                       # pixels du bonnet (olive/jaune) ; la peau est vers 10-30 deg
m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(__import__("PIL.ImageFilter", fromlist=["x"]).GaussianBlur(0.8))).astype(np.float32) / 255
bright = np.clip((v - 0.28) / 0.35, 0, 1)                    # bande claire (jaune) vs bande sombre (vert)
nh = 24 + 6 * bright; ns = 0.55 - 0.1 * bright; nv = 0.17 + 0.36 * bright * v / max(v.max(), 1e-3) + 0.12 * v   # noir-brun (sombre) / brun chocolat (clair), relief du tricot conserve
out = np.stack([np.where(m > 0.5, nh * 255 / 360, h * 255 / 360), np.where(m > 0.5, ns * 255, s * 255), np.where(m > 0.5, nv * 255, v * 255)], -1)
new = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "HSV").convert("RGB")
res = Image.composite(new, im, Image.fromarray((m * 255).astype(np.uint8)))
os.makedirs(os.path.join(R, "extras/textures"), exist_ok=True)
p = os.path.join(R, "extras/textures/akiko_q_peau.jpg"); res.save(p, quality=90)
b = io.BytesIO(); res.save(b, "JPEG", quality=90)
open(os.path.join(R, "extras/models/skin_akiko_queue.js"), "w").write('''/* Habillage "Akiko (queue haute)" (v192, extra) : meme maillage/animations qu'Akiko, bonnet recolore en brun, queue de cheval haute. Genere par tools/build_akiko_queue.py */
(function(){const SB=window.SB=window.SB||{levels:{}};SB.skins=SB.skins||{};SB.tex=SB.tex||{};
SB.skins.akiko_q0={base:"akiko",after:"akiko",name:"Akiko (queue basse)",hair:{}};
SB.skins.akiko_q={base:"akiko",after:"akiko",name:"Akiko (queue haute)",hair:{y:0.66,dir:[0,0.55,1],stiff:1.8,len:1.05,color:0x1b130f,tie:0x7a1f1f}};
SB.tex.akiko_q_peau="data:image/jpeg;base64,%s";})();
''' % base64.b64encode(b.getvalue()).decode())
res.resize((512, 512)).save("/tmp/ak_q.png")
print("ok")
