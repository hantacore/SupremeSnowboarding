#!/usr/bin/env python3
"""Importe le modele FBX "panneau des pistes" (Rosa Khutor info panel) en classe de decor "Ski_Map" :
web/extras/models/skimap.js (SB.models.Ski_Map + texture SB.ptex) et affiche le rectangle du panneau du bas a droite
(la photo de snowboardeur), ou le lobby dessine la selection des pistes. Outil de generation seulement.
Usage : python3 tools/build_skimap.py <dossier contenant source/rk_infopanel.fbx et textures/rk_infopanel_d.png>"""
import sys,os,json,base64,math,zlib,struct
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fbxp import parse,find
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));SRC=sys.argv[1]
T=parse(f"{SRC}/source/rk_infopanel.fbx");root=("root",[],T);g=find(root,'Geometry')[0]
def lay(n,k):return [x for x in g[2] if x[0]==n][0]
V=np.array([x for x in g[2] if x[0]=='Vertices'][0][1][0]).reshape(-1,3)
I=np.array([x for x in g[2] if x[0]=='PolygonVertexIndex'][0][1][0])
lu=lay('LayerElementUV',0);UV=np.array([y for y in lu[2] if y[0]=='UV'][0][1][0]).reshape(-1,2);UI=np.array([y for y in lu[2] if y[0]=='UVIndex'][0][1][0])
ln=lay('LayerElementNormal',0);NR=np.array([y for y in ln[2] if y[0]=='Normals'][0][1][0]).reshape(-1,3)
gt=np.array([0.791761040687561,-0.0007802039617672563,-1.5906729698181152]);sc=np.array([0.9139583110809326,0.332476407289505,0.9344593286514282])
def tr(v):   # translation geometrique, echelle locale, PreRotation -90 deg autour de X : (x,y,z) -> (x,z,-y)
    w=(v+gt)*sc;return np.stack([w[...,0],w[...,2],-w[...,1]],-1)
def trn(n):
    w=n*np.array([1/sc[0],1/sc[1],1/sc[2]]);w=w/np.linalg.norm(w,axis=-1,keepdims=True);return np.stack([w[...,0],w[...,2],-w[...,1]],-1)
tris=[];cur=[]
for i,ix in enumerate(I):
    if ix<0:cur.append((~ix,i));[tris.append((cur[0],cur[k],cur[k+1])) for k in range(1,len(cur)-1)];cur=[]
    else:cur.append((ix,i))
P=np.array([[tr(V[a]) for a,_ in t] for t in tris]);U=np.array([[UV[UI[i]] for _,i in t] for t in tris]);N=np.array([[trn(NR[i]) for _,i in t] for t in tris])
# sens des triangles : coherent avec les normales
cr=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);flip=(cr*N.mean(1)).sum(1)<0
for k in np.where(flip)[0]:P[k]=P[k][[0,2,1]];U[k]=U[k][[0,2,1]];N[k]=N[k][[0,2,1]]
# faces du panneau bas-droite du modele (coordonnees avant recalage)
sel=[k for k in range(len(tris)) if P[k][:,0].min()>-0.4 and P[k][:,0].max()<1.7 and P[k][:,1].min()>-1.5 and P[k][:,1].max()<-0.05 and abs(N[k].mean(0)[2])>0.9]   # panneau du bas a droite (vu de face)
pn=N[sel].mean((0,1));pn/=np.linalg.norm(pn);print("faces du panneau",len(sel),"normale",pn.round(2))
if pn[2]<0:   # face avant vers +z : demi-tour autour de Y
    P=P*np.array([-1,1,-1]);N=N*np.array([-1,1,-1]);P=P[:,[0,2,1]];U=U[:,[0,2,1]];N=N[:,[0,2,1]]
allp=P.reshape(-1,3);cx=(allp[:,0].min()+allp[:,0].max())/2;P[...,0]-=cx;P[...,1]-=allp[:,1].min();P[...,2]-=0
def rect(sl):
    pp=P[sl].reshape(-1,3);lo=pp.min(0);hi=pp.max(0);c=(lo+hi)/2
    return dict(c=[round(float(v),3) for v in c],w=round(float(hi[0]-lo[0]),3),h=round(float(hi[1]-lo[1]),3),z=round(float(pp[:,2].mean()),3))
panel=rect(sel)
sel2=[k for k in range(len(tris)) if True]
# panneau du haut (ecran du replay) : meme x, au-dessus du panneau des pistes
top=[k for k in range(len(tris)) if abs(N[k].mean(0)[2])>0.9 and P[k][:,0].min()>-0.4 and P[k][:,0].max()<1.7 and P[k][:,1].min()>panel["c"][1]+panel["h"]/2+0.05 and P[k][:,1].max()<panel["c"][1]+panel["h"]/2+3.0]
if top:panel["top"]=rect(top)
# ecran vertical isole a gauche du panneau (liste des niveaux extra, v171)
left=[k for k in range(len(tris)) if abs(N[k].mean(0)[2])>0.9 and P[k][:,0].max()<-0.8 and abs(P[k][:,2].mean())<0.01 and P[k][:,1].min()>panel["c"][1]-panel["h"]/2-0.05 and P[k][:,1].max()<panel["c"][1]+panel["h"]/2+0.05]
if left:panel["left"]=rect(left)
print("panneau",panel)
ctr=np.array(panel["c"])
# vertices uniques
key={};verts=[];idx=[]
for t in range(len(P)):
    for c in range(3):
        k=tuple(np.round(P[t,c]*100).astype(int))
        if k not in key:key[k]=len(verts);verts.append(k)
        idx.append(key[k])
q=np.array(verts,np.int16);idx=np.array(idx,np.uint16);n=len(P)
us=2048;uvq=np.round(U.reshape(-1,2)*us).astype(np.int16)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
zmin=allp[:,1].min()-allp[:,1].min();H=P[...,1].max()
# emprise et collision : tranche 0,4..2 m
cells={}
for f in range(n):
    Tt=P[f];ya,yb=Tt[:,1].min(),Tt[:,1].max()
    if yb<0.4 or ya>2.0:continue
    e=max(np.linalg.norm(Tt[1]-Tt[0]),np.linalg.norm(Tt[2]-Tt[1]),np.linalg.norm(Tt[0]-Tt[2]));m=max(1,int(math.ceil(e/0.7)))
    for i in range(m+1):
        for j in range(m+1-i):
            u,v=i/m,j/m;pt=Tt[0]*(1-u-v)+Tt[1]*u+Tt[2]*v;k=(int(math.floor(pt[0]/0.8)),int(math.floor(pt[2]/0.8)));c0=cells.setdefault(k,[0,0,0]);c0[0]+=pt[0];c0[1]+=pt[2];c0[2]+=1
cc=[[round(c0[0]/c0[2],2),round(c0[1]/c0[2],2),0.55] for c0 in cells.values()]
low=P.reshape(-1,3);low=low[low[:,1]<=min(0.35*H,2.5)]
ext=[float(low[:,0].min()),float(low[:,2].min()),float(low[:,0].max()),float(low[:,2].max())];ctx=[(ext[0]+ext[2])/2,(ext[1]+ext[3])/2]
r=float(np.sqrt(((low[:,[0,2]]-ctx)**2).sum(1)).mean())
mdl=dict(uv=b64(uvq),us=us,g=[[0,0,n]],tx=["skimap/rk_infopanel_d"],p=b64(q.ravel()),i=b64(idx),c=b64(np.full(n*3,255,np.uint8)),n=n,cc=cc,
         b=[round(float(v),2) for v in (*allp.min(0),*allp.max(0))],r=round(r,2),t=0,ctr=[round(ctx[0],2),round(ctx[1],2)],fp=[round(v,2) for v in ext],mirrored=0,panel=panel)
png=open(f"{SRC}/textures/rk_infopanel_d.png","rb").read()
out=f"{ROOT}/web/extras/models/skimap.js"
open(out,"w").write("/* GENERE par tools/build_skimap.py (modele : Rosa Khutor info panel) */\n(window.SB=window.SB||{levels:{}});SB.models=SB.models||{};SB.models.Ski_Map="+json.dumps(mdl,separators=(",",":"))+";\nSB.ptex=SB.ptex||{};SB.ptex[\"skimap/rk_infopanel_d\"]=\"data:image/png;base64,"+base64.b64encode(png).decode()+"\";\n")
print("ok",n,"triangles",len(verts),"sommets",len(cc),"cercles de collision",os.path.getsize(out)//1024,"Ko")
