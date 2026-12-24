# Sapins Tree_Fir_1 / Tree_Fir_2 (web/models/props.js) : le modele d'origine n'a PAS de tronc (8 triangles par etage, sommet sur l'axe).
# 1) UV des branches remises a l'origine (u <= 0,87 : le v157 les avait etirees jusqu'a 0,94, dans la bande d'ecorce de la texture) ;
# 2) tronc ajoute : cylindre conique a 8 pans, UV sur la bande d'ecorce de branch_snowy (u 0,90-0,97, repetee en v).
# Idempotent (champ "trunk"). Usage : python3 tools/fix_fir_trunk.py   (depuis la racine du depot)
import json,base64,subprocess,numpy as np,math,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));F=R+"/web/models/props.js";head='(window.SB=window.SB||{levels:{}}).models='
src=open(F).read();j0=len(head);j1=src.rindex('}')+1;D=json.loads(src[j0:j1]);tail=src[j1:]
old=subprocess.run(['git','show','af91188~1:web/models/props.js'],capture_output=True,text=True,cwd=R).stdout;O=json.loads(old[j0:old.rindex('}')+1])
b64=lambda a:base64.b64encode(a.tobytes()).decode();dec=lambda m,k,t:np.frombuffer(base64.b64decode(m[k]),t)
SPEC={"Tree_Fir_1":(0.16,0.035,0.0,4.2,4),"Tree_Fir_2":(0.30,0.05,0.0,11.6,4)}   # rayon bas, rayon haut, y bas, y haut, metres par tuile en v
for name,(r0,r1,y0,y1,tile) in SPEC.items():
    m=D[name]
    if m.get("trunk"):print(name,"deja fait");continue
    m["uv"]=O[name]["uv"]                      # UV d'origine des branches
    p=dec(m,'p',np.int16).reshape(-1,3);i=dec(m,'i',np.uint16).reshape(-1,3);c=dec(m,'c',np.uint8).reshape(-1,3);uv=dec(m,'uv',np.int16).reshape(-1,3,2)
    N=8;n0=len(p);ring=[]
    for k in range(2):
        r=(r0,r1)[k];y=(y0,y1)[k]
        for s in range(N):a=2*math.pi*s/N;ring.append([round(r*math.cos(a)*100),round(y*100),round(r*math.sin(a)*100)])
    P=np.vstack([p,np.array(ring,np.int16)]);I=[];U=[];C=[]
    ua,ub=0.90,0.97;vt=(y1-y0)/tile
    for s in range(N):
        s2=(s+1)%N;a,b,c2,d=n0+s,n0+s2,n0+N+s2,n0+N+s     # bas s, bas s+1, haut s+1, haut s
        u0=ua+(ub-ua)*(s%2);u1=ua+(ub-ua)*((s+1)%2)
        I+=[[a,b,c2],[a,c2,d]];U+=[[[u0,0],[u1,0],[u1,vt]],[[u0,0],[u1,vt],[u0,vt]]];C+=[[150,128,104]]*2
    m["p"]=b64(P);m["i"]=b64(np.vstack([i,np.array(I,np.uint16)]));m["c"]=b64(np.vstack([c,np.array(C,np.uint8)]))
    m["uv"]=b64(np.concatenate([uv,np.round(np.array(U)*m["us"]).astype(np.int16)]))
    n=len(i)+len(I);m["n"]=n;m["g"]=[[0,0,n]];m["trunk"]=1
    print(name,"faces",len(i),"->",n)
open(F,"w").write(head+json.dumps(D,separators=(",",":"))+tail)
