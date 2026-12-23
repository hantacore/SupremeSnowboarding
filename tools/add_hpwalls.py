#!/usr/bin/env python3
# Ajoute "hpWalls" (guidage demi-tube, Fixplane_Point de la DLL) aux level.json des pipes.
# Coordonnees web (x miroir = XMAX - x). Usage : python3 tools/add_hpwalls.py
import json,re,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA="/home/claude/work/data/Data_cleared/Levels"
for biome,lid in (("Alpine","alpine_pipe"),("Forest","forest_pipe"),("Village","village_pipe")):
    t=open(f"{DATA}/{biome}/HALFPIPE/Easy/Object_Data.txt",errors="ignore").read()
    pts=[]
    for n,b in re.findall(r"^(\w+) \{(.*?)^\};",t,re.M|re.S):
        if n!="Fixplane_Point":continue
        m=re.search(r"loc\t= \{([-\d.e]+),([-\d.e]+),([-\d.e]+)\}",b);pts.append((float(m.group(1)),float(m.group(3))))
    p=f"{ROOT}/web/levels/{lid}/level.json";L=json.load(open(p));m=L["meta"];xm=m["w"]*m["cell"]
    L["hpWalls"]=[[round(xm-pts[i][0],2),pts[i][1],round(xm-pts[i+1][0],2),pts[i+1][1]] for i in (0,2)]
    json.dump(L,open(p,"w"),separators=(",",":"));print(lid,L["hpWalls"])
