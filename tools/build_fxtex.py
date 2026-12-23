#!/usr/bin/env python3
"""Integre les petites textures d'effets (ex testdata) dans web/extras/models/fxtex.js (SB.fx, data URL) : fonctionne en file://."""
import base64,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+"/web/textures/"
F={"flake":"effects/flake.png","halo":"effects/halo.png","streak":"effects/streak_flare.png","particle":"effects/particle.png","matto":"effects/snow_stream_matto.png",
   "boasha":"effects/shadows/boasha.png","ridsha":"effects/shadows/ridsha.png","genshadow":"effects/shadows/genshadow.png","enviSoft":"boards/envi_soft.png","envi2":"objects/banner__envi2.png"}
o="/* GENERE par tools/build_fxtex.py : textures d'effets d'origine (testdata) */\n(window.SB=window.SB||{levels:{}}).fx={"
o+=",".join('"%s":"data:image/png;base64,%s"'%(k,base64.b64encode(open(R+v,"rb").read()).decode()) for k,v in F.items())+"};\n"
open(R+"../extras/models/fxtex.js","w").write(o);print(len(o)//1024,"Ko")
