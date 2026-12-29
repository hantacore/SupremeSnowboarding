#!/usr/bin/env python3
"""Cameras 3D de bord de piste (lot "low poly cameras") -> web/extras/models/cams3d.js + extras/textures/cam__Palette.png.
Source : tools/data/cams3d_src.glb (+ cams_palette.png). Modeles : 2 cameras sur trepied (broadcast, video), chacune coupee en
pieds + tete (la tete pivote vers le joueur) ; drone (corps + 4 rotors qui tournent). Texture = palette (cles "cam/Palette", remplacable).
Usage : python3 tools/build_cams3d.py   (depuis la racine du depot)"""
import json,struct,base64,hashlib,os,io,numpy as np
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d=open(R+"/tools/data/cams3d_src.glb","rb").read()
n=struct.unpack('<I',d[12:16])[0];J=json.loads(d[20:20+n]);B=d[20+n+8:]
def acc(i):
    a=J['accessors'][i];bv=J['bufferViews'][a['bufferView']]
    ct={5126:'f4',5123:'u2',5121:'u1',5125:'u4'}[a['componentType']];nc={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    return np.frombuffer(B,ct,a['count']*nc,bv.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],nc)
def prim(m,k):
    p=J['meshes'][m]['primitives'][k];A=p['attributes']
    r=dict(P=acc(A['POSITION']).astype(float),UV=acc(A['TEXCOORD_0']).astype(float),I=acc(p['indices']).reshape(-1,3).astype(int),mat=p['material']%3)
    if 'JOINTS_0' in A:r['J']=acc(A['JOINTS_0'])[:,0]
    return r
_im=np.array(Image.open(R+"/tools/data/cams_palette.png").convert("RGB")).astype(float)
lum=(_im*[0.299,0.587,0.114]).sum(2)/255;lum=(lum-lum.min())/max(1e-6,lum.max()-lum.min())
g=(14+52*lum**1.3).astype(np.uint8)   # v225 : palette noir / gris fonce (garde le relief des teintes d'origine en niveaux de gris)
PAL=np.stack([g,g,g],2);PALIMG=Image.fromarray(PAL)
def enc(a,t):return base64.b64encode(np.ascontiguousarray(a,t).tobytes()).decode()
def pack(faces):
    """faces : liste de (tri(3,3), uv(3,2), mat) -> dict propGeo (faces triees par materiau)"""
    faces=sorted(faces,key=lambda f:f[2]);P=[];I=[];UV=[];C=[];g=[];cur=None
    for fi,(t,uv,mi) in enumerate(faces):
        base=len(P);P+=list(t);I.append([base,base+1,base+2]);UV.append([[u,1-v] for u,v in uv])
        c=uv.mean(0);C.append(PAL[min(255,max(0,int(c[1]*256))),min(255,max(0,int(c[0]*256)))])
        if cur is None or g[-1][0]!=mi:g.append([mi,fi,0]);cur=mi
        g[-1][2]+=1
    P=np.array(P);return {"p":enc(np.round(P*100),np.int16),"i":enc(I,np.uint16),"c":enc(C,np.uint8),"n":len(I),"uv":enc(np.round(np.array(UV)*16384),np.int16),"us":16384,"g":g,"tx":["cam/Palette"]*3}
def faces_of(m,sel=None,shift=(0,0,0)):
    out=[]
    for k in range(len(J['meshes'][m]['primitives'])):
        r=prim(m,k)
        for f in r['I']:
            if sel and not sel(r,f):continue
            out.append((r['P'][f]-np.array(shift),r['UV'][f],r['mat']))
    return out
HY=1.3   # hauteur de coupe pieds/tete
out={}
for name,m in (("broadcast",0),("video",2)):
    fs=faces_of(m)
    head=[f for f in fs if f[0][:,1].mean()>HY];legs=[f for f in fs if f[0][:,1].mean()<=HY]
    head=[(t-np.array([0,HY,0]),uv,mi) for t,uv,mi in head]
    out[name]={"legs":pack(legs),"head":pack(head),"pivot":[0,HY,0]}
# drone : corps (arrete) + 4 rotors autour de leur pivot (os Wing*)
ARM=np.array([3,0,0]);BASE=np.array([0.012310266494750977,1.7116584777832031,0.013668805360794067])
wing={1:[-0.5545194149017334,0,0.3914024531841278],2:[0.5298988819122314,0,-0.41874006390571594],3:[-0.5545194149017334,0,-0.41874006390571594],4:[0.5298988819122314,0,0.3914024531841278]}
body=[];rot={k:[] for k in wing}
for k in range(len(J['meshes'][3]['primitives'])):
    r=prim(3,k);jn=r.get('J')
    for f in r['I']:
        t=r['P'][f]-ARM;uv=r['UV'][f]
        js=set(jn[f].tolist()) if jn is not None else {0}
        if len(js)==1 and list(js)[0]>=1:
            q=list(js)[0];rot[q].append((t-(BASE+np.array(wing[q])),uv,r['mat']))
        else:body.append((t,uv,r['mat']))
out["drone"]={"body":pack(body),"rotors":[{"g":pack(rot[q]),"at":[round(float(x),3) for x in BASE+np.array(wing[q])],"dir":1 if q in(1,3) else -1} for q in (1,2,3,4)]}
buf=io.BytesIO();PALIMG.save(buf,"PNG",optimize=True);b64=base64.b64encode(buf.getvalue()).decode()
os.makedirs(R+"/web/extras/textures",exist_ok=True)
open(R+"/web/extras/textures/cam__Palette.png","wb").write(buf.getvalue())
js="/* GENERE par tools/build_cams3d.py (modele : set of four low poly cameras ; texture palette cam/Palette, remplacable via extras/textures/cam__Palette.png) */\n(window.SB=window.SB||{levels:{}});SB.ptex=SB.ptex||{};SB.ptex[\"cam/Palette\"]=\"data:image/png;base64,"+b64+"\";\nSB.cam3d="+json.dumps(out,separators=(",",":"))+";\n"
open(R+"/web/extras/models/cams3d.js","w").write(js)
# manifeste de textures extras
mp=R+"/web/extras/textures/manifest.json";M=json.load(open(mp));M["ptex"]["cam/Palette"]={"f":"cam__Palette.png","sha1":hashlib.sha1(buf.getvalue()).hexdigest()};json.dump(M,open(mp,"w"),indent=1)
print({k:(v if k!="drone" else "ok") for k,v in {a:(b['legs']['n'],b['head']['n']) if a!="drone" else 0 for a,b in out.items()}.items()},"drone",out["drone"]["body"]["n"],[r["g"]["n"] for r in out["drone"]["rotors"]],len(js)//1024,"Ko")
