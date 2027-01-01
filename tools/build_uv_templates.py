#!/usr/bin/env python3
"""v257 : textures "par UV" pour la camera (tripodes broadcast / video), le drone et la boutique.
- Camera et drone : les modeles d'origine n'avaient qu'une palette (UV ecrasees sur quelques pastilles de couleur).
  On les deplie pour de vrai (ilots plans regroupes par orientation, un atlas par objet), on cuit les couleurs actuelles
  dans l'atlas (l'aspect ne change pas) et on ecrit les UV dans web/extras/models/cams3d.js.
  Textures remplacables : web/extras/textures/cam__broadcast.png, cam__video.png, cam__drone.png (1024x1024, meme nom).
  ATTENTION : a lancer UNE fois (il cuit la texture courante ; relance = nouveau depliage + nouvelle cuisson).
- Gabarits (lignes d'UV sur fond gris) : docs/uv_templates/*.png, pour camera, drone et boutique.
usage : python3 tools/build_uv_templates.py"""
import re,json,base64,io,hashlib,os,math
import numpy as np,cv2
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));N=1024;PAD=6
TPL=R+"/docs/uv_templates";os.makedirs(TPL,exist_ok=True)
dec=lambda s,t:np.frombuffer(base64.b64decode(s),t)
enc=lambda a:base64.b64encode(a.tobytes()).decode()
def png(img):
    ok,b=cv2.imencode(".png",img);return b.tobytes()
def sample_palette(tex,uv):   # couleur de la texture courante (BGRA) au point uv (v vers le haut)
    h,w=tex.shape[:2];x=np.clip((uv[...,0]*w).astype(int),0,w-1);y=np.clip(((1-uv[...,1])*h).astype(int),0,h-1);return tex[y,x]
def decode_data_uri(u):
    b=base64.b64decode(u.split(",",1)[1]);return cv2.imdecode(np.frombuffer(b,np.uint8),cv2.IMREAD_UNCHANGED)
def faces(m):
    P=dec(m["p"],np.int16).reshape(-1,3)/100.0;I=dec(m["i"],np.uint16).reshape(-1,3);return P,I
def charts(P,I,thr=50.0):
    """ilots : faces voisines (arete commune) dont la normale reste a moins de thr deg de celle de l'ilot"""
    T=P[I];nrm=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);ar=np.linalg.norm(nrm,axis=1)+1e-12;nrm/=ar[:,None]
    key=lambda p:tuple(np.round(p,3));E={}
    for f in range(len(I)):
        for a,b in((0,1),(1,2),(2,0)):
            k=tuple(sorted((key(T[f,a]),key(T[f,b]))));E.setdefault(k,[]).append(f)
    nb=[[] for _ in range(len(I))]
    for fs in E.values():
        for a in fs:
            for b in fs:
                if a!=b:nb[a].append(b)
    ct=np.cos(math.radians(thr));lab=-np.ones(len(I),int);out=[]
    for s in np.argsort(-ar):
        if lab[s]>=0:continue
        cid=len(out);lab[s]=cid;mem=[s];n0=nrm[s].copy();st=[s]
        while st:
            f=st.pop()
            for g in nb[f]:
                if lab[g]<0 and np.dot(nrm[g],n0)>ct:lab[g]=cid;mem.append(g);st.append(g)
        out.append(mem)
    return out,nrm,ar
def project(P,I,mem,nrm,ar):
    n=(nrm[mem]*ar[mem,None]).sum(0);ln=np.linalg.norm(n);n=n/ln if ln>1e-9 else np.array([0,1.0,0])
    a=np.array([0,1,0]) if abs(n[1])<0.9 else np.array([1,0,0]);u=np.cross(a,n);u/=np.linalg.norm(u);v=np.cross(n,u)
    pts=P[I[mem]].reshape(-1,3);xy=np.stack([pts@u,pts@v],1).reshape(len(mem),3,2)
    best=None
    for ang in range(0,90,6):   # rotation qui minimise l'emprise
        c,s=math.cos(math.radians(ang)),math.sin(math.radians(ang));q=xy@np.array([[c,-s],[s,c]]);w=q[...,0].max()-q[...,0].min();h=q[...,1].max()-q[...,1].min()
        if best is None or w*h<best[0]:best=(w*h,q)
    q=best[1];return q-q.reshape(-1,2).min(0)
def pack(isl,scale):
    """rangement par etageres ; renvoie les decalages (px) ou None si ca ne tient pas"""
    order=sorted(range(len(isl)),key=lambda i:-isl[i][1].reshape(-1,2).max(0)[1]);pos={};x=y=PAD;rh=0
    for i in order:
        w,h=np.nan_to_num(isl[i][1].reshape(-1,2).max(0))*scale+1;w=int(math.ceil(w))+PAD;h=int(math.ceil(h))+PAD
        if x+w>N-PAD:x=PAD;y+=rh;rh=0
        if y+h>N-PAD:return None
        pos[i]=(x,y);x+=w;rh=max(rh,h)
    return pos
def unwrap(meshes,texes):
    """meshes : liste de dicts modele ; texes : texture courante (BGRA) de chacun. Renvoie (uv par maillage, atlas BGR, gabarit BGR)"""
    data=[]
    for m,tx in zip(meshes,texes):
        P,I=faces(m);uvold=dec(m["uv"],np.int16).reshape(-1,3,2)/m["us"];col=sample_palette(tx,uvold.mean(1))
        ch,nrm,ar=charts(P,I);isl=[(mem,project(P,I,mem,nrm,ar)) for mem in ch];data.append((P,I,col,isl))
    allisl=[(k,j,it) for k,d in enumerate(data) for j,it in enumerate(d[3])]
    flat=[(it[0],it[1]) for _,_,it in allisl]
    lo,hi=1.0,20000.0;best=None
    for _ in range(40):
        mid=(lo*hi)**0.5;pp=pack(flat,mid)
        if pp:best=(mid,pp);lo=mid
        else:hi=mid
    sc,pos=best;print("  ilots",len(flat),"densite",round(sc/100,1),"px/cm")
    atlas=np.full((N,N,3),128,np.uint8);mask=np.zeros((N,N),np.uint8);tpl=np.full((N,N,3),70,np.uint8);uvs=[np.zeros((len(d[1]),3,2)) for d in data]
    rng=np.random.RandomState(3)
    for idx,(k,j,(mem,xy)) in enumerate(allisl):
        ox,oy=pos[idx];px=xy*sc+np.array([ox,oy]);P,I,col,_=data[k];tone=tuple(int(v) for v in rng.randint(95,150,3))
        for f,q in zip(mem,px):
            poly=np.round(q*16).astype(np.int32)
            c=tuple(int(v) for v in col[f][:3]);cv2.fillConvexPoly(atlas,poly,c,shift=4);cv2.fillConvexPoly(mask,poly,255,shift=4)
            cv2.polylines(atlas,[poly],True,c,2,shift=4);cv2.polylines(mask,[poly],True,255,2,shift=4)
            cv2.fillConvexPoly(tpl,poly,tone,shift=4)
            uvs[k][f]=np.stack([q[:,0]/N,1-q[:,1]/N],1)
    for idx,(k,j,(mem,xy)) in enumerate(allisl):   # lignes d'aretes par dessus
        ox,oy=pos[idx];px=xy*sc+np.array([ox,oy])
        for q in px:cv2.polylines(tpl,[np.round(q*16).astype(np.int32)],True,(235,235,235),1,cv2.LINE_AA,shift=4)
    # bordure de securite : etend les couleurs au-dela des ilots (evite les liserés aux bords en filtrage bilineaire)
    for _ in range(PAD):
        dil=cv2.dilate(atlas,np.ones((3,3),np.uint8));md=cv2.dilate(mask,np.ones((3,3),np.uint8));new=(md>0)&(mask==0);atlas[new]=dil[new];mask[new]=255
    return uvs,atlas,tpl
# ------------------------------------------------------------------ camera et drone
f=R+"/web/extras/models/cams3d.js";s=open(f).read()
mm=re.search(r'SB\.cam3d=(\{.*\});\s*$',s,re.S);J=json.loads(mm.group(1))
pal=re.search(r'SB\.ptex\["cam/Palette"\]="(data:[^"]+)"',s)
cur={}
if pal:cur["cam/Palette"]=decode_data_uri(pal.group(1))
else:   # deja converti : on relit les textures courantes (fichiers)
    for k in("broadcast","video","drone"):cur["cam/"+k]=cv2.imread(R+"/web/extras/textures/cam__%s.png"%k,cv2.IMREAD_UNCHANGED)
def tex_of(m):return cur[m["tx"][0]]
objs={"broadcast":[J["broadcast"]["legs"],J["broadcast"]["head"]],"video":[J["video"]["legs"],J["video"]["head"]],"drone":[J["drone"]["body"],J["drone"]["rotors"][0]["g"]]}
names={"broadcast":"camera_broadcast","video":"camera_video","drone":"drone"};new={}
for key,ms in objs.items():
    print(key);uvs,atlas,tpl=unwrap(ms,[tex_of(m) for m in ms])
    tn="cam/"+key
    for m,uv in zip(ms,uvs):
        m["uv"]=enc(np.round(uv*m["us"]).astype(np.int16));m["tx"]=[tn]*len(m["tx"])
    if key=="drone":
        for r in J["drone"]["rotors"][1:]:r["g"]["uv"]=ms[1]["uv"];r["g"]["tx"]=[tn]*len(r["g"]["tx"])
    new[tn]=png(atlas);open(TPL+"/%s_uv.png"%names[key],"wb").write(png(tpl))
    open(R+"/web/extras/textures/cam__%s.png"%key,"wb").write(new[tn])
hdr="/* GENERE par tools/build_cams3d.py puis tools/build_uv_templates.py (modele : set of four low poly cameras ; textures cam/broadcast, cam/video, cam/drone, remplacables via extras/textures/cam__*.png ; gabarits UV dans docs/uv_templates/) */\n(window.SB=window.SB||{levels:{}});SB.ptex=SB.ptex||{};\n"
for tn,b in new.items():hdr+='SB.ptex["%s"]="data:image/png;base64,%s";\n'%(tn,base64.b64encode(b).decode())
open(f,"w").write(hdr+"SB.cam3d="+json.dumps(J,separators=(",",":"))+";\n")
mf=R+"/web/extras/textures/manifest.json";j=json.load(open(mf));j["ptex"].pop("cam/Palette",None)
for tn,b in new.items():j["ptex"][tn]={"f":"cam__%s.png"%tn.split("/")[1],"sha1":hashlib.sha1(b).hexdigest()}
json.dump(j,open(mf,"w"),indent=1)
try:os.remove(R+"/web/extras/textures/cam__Palette.png")
except OSError:pass
# ------------------------------------------------------------------ boutique : gabarits des UV existantes
fb=R+"/web/extras/models/boutique.js";sb=open(fb).read()
mb=re.search(r'S\.models\.Boutique_Look=(\{.*?\});\n',sb,re.S);B=json.loads(mb.group(1))
uv=dec(B["uv"],np.int16).reshape(-1,3,2)/B["us"];tx=B["tx"]
for gi,(mat,st,cnt) in enumerate(B["g"]):
    tpl=np.full((N,N,3),70,np.uint8)
    for q in uv[st:st+cnt]:
        xy=np.stack([(q[:,0]%1.0 if q[:,0].max()<=1.0001 else q[:,0])*N,(1-q[:,1])*N],1)
        cv2.polylines(tpl,[np.round(xy*16).astype(np.int32)],True,(235,235,235),1,cv2.LINE_AA,shift=4)
    nm="boutique_%s_uv.png"%(str(tx[mat]).split("/")[-1] if tx[mat] else "verre")
    open(TPL+"/"+nm,"wb").write(png(tpl));print("boutique",mat,tx[mat],nm)
print("ok")
