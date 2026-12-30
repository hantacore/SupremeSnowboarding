#!/usr/bin/env python3
"""v240 : regroupe dalle (Slab) + mat (Valo_Tolppa) + bloc de lampes (Valo_Tolppa_Big) en objets « Projecteur » dans les copies editables web/extras/levels_n/n_*/ (niveaux d'origine : intacts).
Regles : chaque tete de lampes absorbe le mat le plus proche a moins de 4 m (un pour un) ; un mat sans tete devient un Projecteur a lui seul ;
toute dalle a moins de 3,5 m du centre d'un projecteur est absorbee ; les dalles isolees restent des Slab. Les lumieres libres d'ancienne generation (L.lights de type 4/5) posees sur les objets convertis sont supprimees (le Projecteur porte sa lumiere).
Usage : python3 tools/merge_projecteurs.py [--dry]"""
import json,glob,math,os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));DRY="--dry" in sys.argv
d2=lambda a,b:math.hypot(a[1]-b[1],a[3]-b[3])
key=lambda x,z:(round(x*2),round(z*2))
def conv(L):
    O=L["objects"];T=[o for o in O if o[0]=="Valo_Tolppa"];B=[o for o in O if o[0]=="Valo_Tolppa_Big"];S=[o for o in O if o[0]=="Slab"]
    if not T and not B:return None
    usedT=set();new=[];gone=set();lk=set()
    for h in B:   # tete + mat voisin
        best=None
        for i,t in enumerate(T):
            if i in usedT:continue
            dd=d2(h,t)
            if dd<4 and (best is None or dd<best[0]):best=(dd,i)
        lk.add(key(h[1],h[3]))
        if best:usedT.add(best[1]);gone.add(id(T[best[1]]));lk.add(key(T[best[1]][1],T[best[1]][3]))
        p=list(h);p[0]="Projecteur";new.append((h,p))
    for i,t in enumerate(T):
        if i in usedT:continue
        lk.add(key(t[1],t[3]));p=list(t);p[0]="Projecteur";new.append((t,p))
    for src,p in new:   # champs : x y z echelle yaw dy quat melt(ignore) ex
        while len(p)<9:p.append(0)
        p[8]=0
    cx=[(p[1],p[3]) for _,p in new];nslab=0;sl=set()
    for s in S:
        if any(math.hypot(s[1]-x,s[3]-z)<3.5 for x,z in cx):sl.add(id(s));nslab+=1
    srcs={id(src) for src,_ in new};rep={id(src):p for src,p in new}
    out=[]
    for o in O:
        if id(o) in rep:out.append(rep[id(o)])
        elif id(o) in gone or id(o) in sl:continue
        else:out.append(o)
    L["objects"]=out
    nl=len(L.get("lights") or []);L["lights"]=[l for l in (L.get("lights") or []) if not(l[0] in (4,5) and key(l[1],l[2]) in lk)]
    return len(new),len(B),len(T),len(gone),nslab,nl-len(L["lights"])
tot=0
for f in sorted(glob.glob(ROOT+"/web/extras/levels_n/n_*/level.json")):
    L=json.load(open(f));r=conv(L)
    if not r:continue
    print(os.path.basename(os.path.dirname(f)),"projecteurs",r[0],"(têtes",r[1],"mâts",r[2],"mâts absorbés",r[3],") dalles absorbées",r[4],"lumières libres retirées",r[5]);tot+=r[0]
    if DRY:continue
    json.dump(L,open(f,"w"),separators=(",",":"),ensure_ascii=False)
    j=f[:-4]+"js";s=open(j,encoding="utf-8").read();i=s.index("json:")+5;obj,end=json.JSONDecoder().raw_decode(s,i);assert obj["id"]==L["id"]
    open(j,"w",encoding="utf-8").write(s[:i]+json.dumps(L,separators=(",",":"),ensure_ascii=False)+s[end:])
print("total",tot)
