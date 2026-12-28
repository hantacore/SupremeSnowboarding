#!/usr/bin/env python3
"""Importe 5 masques de ski (ski-goggles.zip : source/GOGGLES 5.fbx + textures/*.jpeg) -> web/extras/models/goggles.js (v209).
Chaque masque (sangle comprise) est simplifie (quelques milliers de triangles) ; les textures sont cuites en couleurs de sommet (pas de texture au runtime).
Repere de sortie : X = largeur, Y = haut, Z = avant (+Z), unite = metre, masque centre sur la lentille ; w = largeur du masque en metres.
usage : python3 tools/build_goggles.py <three (dossier node_modules/three parent)> <dossier dezippe ski-goggles>   (outil de generation seulement)"""
import sys,os,json,base64,threading,http.server,functools
import numpy as np
from PIL import Image
import fast_simplification as fs
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));T3=sys.argv[1];UP=sys.argv[2]
SPEC=[ # nom, noeud, [(mesh, texture ou None, est_lentille)]
 ("g1","goggles1_4",[("goggles1_4","10530_snov_skiing_goggles_v01_difuse.jpeg",0,1),("goggles1_4","10530_snov_skiing_goggles_v01_difuse.jpeg",1,0)]),
 ("g2","goggles2_3",[("Goggles_2","12316_Goggles_v1_diffuse.jpeg",0),("Plastic_2","12313_Goggles_v1_diffuse.jpeg",1)]),
 ("g3","goggles3_2",[("Googles_1","12314_Googles_diffuse.jpeg",0),("Googles","12314_Googles_diffuse.jpeg",1)]),
 ("g4","goggles4_1",[("Goggles",None,0),("Plastic",None,1)]),
 ("g5","goggles5_0",[("12315_Goggles_v1","12315_Goggles_v1_diff.jpeg",0),("Glass",None,1)])]
TARGET={"g1":[220,80],"g2":[220,80],"g3":[300,70],"g4":[200,80],"g5":[220,80]}   # triangles par partie : [monture, lentille] (les personnages font ~1100 triangles : un masque reste sous ~300)
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=T3);H.log_message=lambda *a:None
os.system("cp %s/tools/props_export/export.html %s/export.html"%(R,T3))
if os.path.lexists(T3+"/gg"):os.remove(T3+"/gg")
os.symlink(UP,T3+"/gg")
srv=http.server.ThreadingHTTPServer(("127.0.0.1",8796),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
JS="""(names)=>{const s=S['gg/source/GOGGLES 5.fbx'],out={};s.traverse(o=>{if(!o.isMesh||!names.includes(o.name))return;
 const g=o.geometry,pos=g.attributes.position,uv=g.attributes.uv,idx=g.index,mats=Array.isArray(o.material)?o.material:[o.material];
 const M=o.matrix.clone();const root=o.parent&&o.parent.name&&/^goggles/.test(o.parent.name)?o.parent:null;
 const P=[],U=[],G=[],I=[];const v=new o.position.constructor();
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(o===root?new M.constructor().makeRotationFromQuaternion(o.quaternion):M);P.push(v.x,v.y,v.z);U.push(uv?uv.getX(i):0,uv?uv.getY(i):0);}
 const groups=g.groups&&g.groups.length?g.groups:[{start:0,count:idx?idx.count:pos.count,materialIndex:0}];
 for(const gr of groups)for(let t=gr.start;t<gr.start+gr.count;t++){I.push(idx?idx.getX(t):t);G.push(gr.materialIndex);}
 out[o.name]={P,U,I,G:G.filter((_,i)=>i%3==0),C:mats.map(m=>[m.color.r,m.color.g,m.color.b,m.name])};});return out;}"""
pw=sync_playwright().start();br=pw.chromium.launch(args=["--no-sandbox"]);pg=br.new_page()
pg.goto("http://127.0.0.1:8796/export.html");pg.wait_for_function("window.READY");pg.evaluate("load('fbx','gg/source/GOGGLES 5.fbx')")
names=list({p[0] for _,_,l in SPEC for p in l});data=pg.evaluate(JS,names);br.close();pw.stop()
def srgb(c):return np.where(c<=0.0031308,12.92*c,1.055*np.power(np.maximum(c,0),1/2.4)-0.055)
def sample(img,uv):
    h,w=img.shape[:2];x=(uv[:,0]%1)*(w-1);y=(1-(uv[:,1]%1))*(h-1);x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);x1=np.minimum(x0+1,w-1);y1=np.minimum(y0+1,h-1);fx=(x-x0)[:,None];fy=(y-y0)[:,None]
    return (img[y0,x0]*(1-fx)*(1-fy)+img[y0,x1]*fx*(1-fy)+img[y1,x0]*(1-fx)*fy+img[y1,x1]*fx*fy)
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
res={};FOAM=26   # epaisseur de mousse conservee derriere la lentille (unites du modele)
def part(P,C,I,tgt,cluster=False):
    """soudure par position, simplification, 1 subdivision, couleurs reechantillonnees sur le maillage dense (par partie : lentille et monture ne se melangent pas)"""
    q=np.round(P*100).astype(np.int64);_,first,inv=np.unique(q,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    Pw=P[first];Cw=np.zeros((len(first),3));cnt=np.zeros(len(first));np.add.at(Cw,inv,C);np.add.at(cnt,inv,1);Cw/=cnt[:,None];Iw=inv[I]
    Iw=Iw[(Iw[:,0]!=Iw[:,1])&(Iw[:,1]!=Iw[:,2])&(Iw[:,0]!=Iw[:,2])]
    ratio=max(0.0,1-tgt/len(Iw));Ps,Fs=fs.simplify(Pw.astype(np.float32),Iw.astype(np.int32),target_reduction=ratio,agg=8)
    for _ in range(3):
        if len(Fs)>1.4*tgt:Ps,Fs=fs.simplify(Ps,Fs,target_reduction=1-tgt/len(Fs),agg=10)
    from scipy.spatial import cKDTree
    print('   part',len(Iw),'->',len(Fs),'cible',tgt)
    if cluster or len(Fs)>1.6*tgt:   # maillage non manifold (le simplificateur s'arrete) : regroupement de sommets par grille, cellule ajustee a la cible
        lo_,hi_=0.5,60;best=None
        for _ in range(14):
            cell=(lo_*hi_)**.5;qq=np.floor(Pw/cell).astype(np.int64);_,fi,iv=np.unique(qq,axis=0,return_index=True,return_inverse=True);iv=iv.ravel()
            Pc=np.zeros((len(fi),3));cn=np.zeros(len(fi));np.add.at(Pc,iv,Pw);np.add.at(cn,iv,1);Pc/=cn[:,None];Fc=iv[Iw];Fc=Fc[(Fc[:,0]!=Fc[:,1])&(Fc[:,1]!=Fc[:,2])&(Fc[:,0]!=Fc[:,2])]
            if len(Fc)>tgt:lo_=cell
            else:hi_=cell;best=(Pc,Fc)
        if best:Ps,Fs=best[0].astype(np.float32),best[1].astype(np.int32)
    return Ps,Fs,Cw[cKDTree(Pw).query(Ps)[1]]
for key,node,parts in SPEC:
    L=[]
    for pt in parts:
        mname,tex,lens=pt[:3];only=pt[3] if len(pt)>3 else None
        d=data[mname];P=np.array(d["P"]).reshape(-1,3);U=np.array(d["U"]).reshape(-1,2);I=np.array(d["I"]).reshape(-1,3);G=np.array(d["G"])
        if only is not None:I=I[G==only];G=G[G==only]
        if key=="g1":P=P*[-1,1,-1]   # noeud pivote de pi autour de Y (cloner) : l'avant doit etre +Z
        if key=="g2":P=P*[-1,-1,1]   # modele livre la tete en bas (encoche vers le haut) : retourne autour de Z
        img=np.asarray(Image.open(UP+"/textures/"+tex).convert("RGB"),np.float32)/255 if tex else None
        col=np.zeros((len(P),3))
        for gi,(r,g,b,nm) in enumerate(d["C"]):
            vs=np.unique(I[G==gi].ravel())
            col[vs]=(sample(img,U[vs]) if img is not None else np.tile(np.clip(srgb(np.array([r,g,b])),0,1),(len(vs),1)))
        L.append((P,col,I,lens))
    # l'elastique (sangle autour de la tete) est supprime : les tetes n'ont pas toutes la meme taille. On coupe la monture derriere la mousse.
    lz=min(P[np.unique(I.ravel())][:,2].min() for P,_,I,l in L if l)
    cut=lz-FOAM
    PP=[];CC=[];FF=[];off=0;LENS=[]
    for P,col,I,lens in L:
        if not lens:
            I=I[P[I][:,:,2].min(1)>=cut-6]
            xm=np.abs(P[np.unique(I.ravel())][:,0]).max();T=P[I].mean(1);I=I[~((np.abs(T[:,0])>0.9*xm)&(T[:,2]<lz-2))]   # pattes de fixation de l'elastique sur les cotes
        Ps,Fs,Cs=part(P,col,I,TARGET[key][lens],key=="g3" and not lens)
        PP.append(Ps);CC.append(Cs);FF.append(Fs+off);off+=len(Ps)
        if lens:LENS.append(Ps[np.unique(Fs)])
    Ps=np.concatenate(PP);Fs=np.concatenate(FF);Cs=np.concatenate(CC)
    u=np.unique(Fs);mp=-np.ones(len(Ps),int);mp[u]=np.arange(len(u));Ps=Ps[u];Cs=Cs[u];Fs=mp[Fs]   # sommets non references (restes de simplification) retires
    # repere de sortie : X centre (largeur), Y = sommet de l'encoche du nez (y=0, vers le haut), Z = face arriere du masque (z=0, l'avant en +Z) ; metres
    lo,hi=Ps.min(0),Ps.max(0);w=hi[0]-lo[0];s=0.17/w
    mid=np.abs(Ps[:,0]-(lo[0]+hi[0])/2)<0.03*w
    LP=np.concatenate(LENS);lcy=(LP[:,1].min()+LP[:,1].max())/2
    apex=lcy-0.032/s   # origine verticale : le centre de la lentille est 3,2 cm au-dessus (encoche du nez en bas) ; les 5 modeles n'ont pas la meme profondeur d'encoche
    ctr=np.array([(lo[0]+hi[0])/2,apex,lo[2]])
    Pm=(Ps-ctr)*s
    res[key]=dict(w=0.17,n=int(len(Fs)),b=[[round(float(v),4) for v in Pm.min(0)],[round(float(v),4) for v in Pm.max(0)]],p=b64(np.round(Pm*10000).astype(np.int16).ravel()),i=b64(Fs.astype(np.uint16).ravel()),c=b64(np.round(np.clip(Cs,0,1)*255).astype(np.uint8).ravel()))
    print(key,"->",len(Fs),"tri ; bbox m",Pm.min(0).round(3),Pm.max(0).round(3))
open(R+"/web/extras/models/goggles.js","w").write("/* GENERE par tools/build_goggles.py (5 masques de ski sans elastique ; sommets x1e-4 m ; origine = sommet de l'encoche du nez, face arriere ; couleurs cuites) */\n(window.SB=window.SB||{levels:{}});SB.goggles="+json.dumps(res,separators=(",",":"))+";\n")
print(os.path.getsize(R+"/web/extras/models/goggles.js")//1024,"Ko")
