#!/usr/bin/env python3
"""v242 : ajoute la boutique de look (Boutique_Look) au lobby n_lobby (json + js) et y masque checkpoints (rings:false) et trace de piste (trace:false). Usage : python3 tools/lobby_add_boutique.py X Z YAW"""
import json,sys,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));x,z,yaw=map(float,sys.argv[1:4])
f=R+"/web/extras/levels_n/n_lobby/level.json";L=json.load(open(f))
L["objects"]=[o for o in L["objects"] if o[0]!="Boutique_Look"]+[["Boutique_Look",x,0,z,1.0,yaw,0,0,0]]
L["rings"]=False;L["trace"]=False   # le lobby n'a ni checkpoints ni trace de piste
json.dump(L,open(f,"w"),separators=(",",":"),ensure_ascii=False)
j=f[:-4]+"js";s=open(j,encoding="utf-8").read();i=s.index("json:")+5;obj,end=json.JSONDecoder().raw_decode(s,i)
open(j,"w",encoding="utf-8").write(s[:i]+json.dumps(L,separators=(",",":"),ensure_ascii=False)+s[end:]);print("ok")
