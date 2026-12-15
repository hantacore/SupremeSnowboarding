# Genere le niveau "Test 1" (alpine_test1) a partir d'une heightmap IA : relief = image, vallee jouable creusee par-dessus
import numpy as np, json, base64, math, sys
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
SRC=sys.argv[1]; OUT=sys.argv[2]; DROP=float(sys.argv[3]) if len(sys.argv)>3 else 1100.0
rng=np.random.default_rng(int(__import__('os').environ.get('SEED','7')))
W,H,C=256,608,4; XM,ZM=(W-1)*C,(H-1)*C
img=Image.open(SRC).convert("L").resize((W,H),Image.LANCZOS); a=np.asarray(img,float)/255
det=a-gaussian_filter(a,9); det=np.tanh(det/(2.6*det.std()))          # relief local, ecrete les taches blanches
det=gaussian_filter(det,0.5); det/=det.std()
low=gaussian_filter(a,6)-gaussian_filter(a,25); low/=low.std()          # ondulations douces pour le sol de la piste
# ligne de piste
N=6000; t=np.linspace(0,1,N); sm=lambda e0,e1,x:(lambda u:u*u*(3-2*u))(np.clip((x-e0)/(e1-e0),0,1))
cost=gaussian_filter(a,3)-gaussian_filter(a,22); cost=cost/cost.std()
cols=np.arange(W); INF=1e9; r0,r1=6,H-30
D=np.full((H,W),INF); B=np.zeros((H,W),int); D[r0]=cost[r0]+0.0007*(cols-W/2)**2
for rr in range(r0+1,r1+1):
    for dc,pen in ((-1,0.5),(0,0.0),(1,0.5)):
        prev=np.roll(D[rr-1],-dc) if False else None
    best=np.full(W,INF); arg=np.zeros(W,int)
    for dc,pen in ((-1,0.15),(0,0.0),(1,0.15)):
        src=np.arange(W)+dc; ok=(src>=0)&(src<W); cand=np.full(W,INF); cand[ok]=D[rr-1][src[ok]]+pen
        m=cand<best; best[m]=cand[m]; arg[m]=dc
    D[rr]=best+cost[rr]+0.0007*(cols-W/2)**2*0.5; B[rr]=arg
lo,hi=int(W*0.3),int(W*0.7); c=lo+int(np.argmin(D[r1][lo:hi])); pc=[c]
for rr in range(r1,r0,-1): c=int(np.clip(c+B[rr][c],0,W-1)); pc.append(c)
pc=np.array(pc[::-1],float); rows=np.arange(r0,r1+1)*C
pcx=gaussian_filter(pc,5,mode="nearest")*C; pcx=XM/2+(pcx-XM/2)*float(__import__("os").environ.get("AMP","1.6"))   # amplifie un peu les virages
pcx=np.clip(pcx,150,XM-150)
cx=np.interp(np.linspace(rows[0],rows[-1],N),rows,pcx); cz=np.linspace(rows[0],rows[-1],N)
CH=float(__import__("os").environ.get("CHAOS","1"))
wg=gaussian_filter(rng.standard_normal(N),55); wg/=wg.std(); cx=np.clip(cx+4.5*CH*wg*sm(0.02,0.06,t)*sm(0.99,0.95,t),120,XM-120)
wd=gaussian_filter(rng.standard_normal(N),90); wd/=wd.std()
s=np.concatenate([[0],np.cumsum(np.hypot(np.diff(cx),np.diff(cz)))]); L=s[-1]
f=s/L; r=1+0.38*np.sin(2*math.pi*3.3*f+1)
for c0,sg,k in [(0.03,0.04,0.7),(0.5,0.025,0.8),(0.97,0.03,0.85)]: r*=1-k*np.exp(-0.5*((f-c0)/sg)**2)
r=np.maximum(r,0.12); alt=np.concatenate([[0],np.cumsum((r[1:]+r[:-1])/2*np.diff(s))]); alt=DROP*(1-alt/alt[-1])
for k in range(26):
    c0=rng.uniform(0.07,0.93)*L; alt-=rng.uniform(-1.5,3.5)*CH*sm(c0-9,c0+9,s)
sl=np.degrees(np.arctan(np.abs(np.gradient(alt,s)))); print("longueur piste %.0f m  pente moy %.1f  max %.1f"%(L,np.degrees(math.atan(DROP/L)),sl.max()))
X,Z=np.meshgrid(np.arange(W)*C,np.arange(H)*C)
def gs(sg):
    z=gaussian_filter(rng.standard_normal((H,W)),sg); return z/z.std()
tree=cKDTree(np.c_[cx,cz]); d,i=tree.query(np.c_[X.ravel(),Z.ravel()]); d=d.reshape(H,W); i=i.reshape(H,W)
# altitude de base lissee (moyenne ponderee des points de piste proches) : evite les falaises entre deux virages
ks=np.arange(0,N,20); ck=np.c_[cx[ks],cz[ks]]; ak=alt[ks]; P2=np.c_[X.ravel(),Z.ravel()]
A=np.empty(P2.shape[0])
for a0 in range(0,P2.shape[0],20000):
    pp=P2[a0:a0+20000]; D2=((pp[:,None,:]-ck[None])**2).sum(-1); dm=D2.min(1,keepdims=True)
    sg=(0.35*np.sqrt(dm)+12)**2; w=np.exp(-(D2-dm)/(2*sg)); A[a0:a0+20000]=(w*ak).sum(1)/w.sum(1)
A=A.reshape(H,W); fl=sm(25,90,d); A=A*fl+alt[i]*(1-fl)
hw=9+3.0*CH*wd[i]; u=np.maximum(0,d-hw); wall=520*u/(u+560)*sm(0,22,u)
h=A+wall+ float(__import__("os").environ.get("DET","60"))*det*sm(25,120,u)*(0.55+0.45*sm(0,500,u)) + (1.3+1.6*CH)*low*(1-sm(0,30,u)) + CH*(1.15*gs(3)+0.35*gs(1.1))*(1-sm(0,26,u))
for k in range(int(26*CH)):   # bosses/rampes aleatoires sur la piste
    kk=int(rng.uniform(0.05,0.94)*N); off=rng.uniform(-6,6); nx_,nz_=-(cz[min(N-1,kk+20)]-cz[kk]),cx[min(N-1,kk+20)]-cx[kk]; nn=math.hypot(nx_,nz_) or 1
    px_,pz_=cx[kk]+nx_/nn*off,cz[kk]+nz_/nn*off; rr=np.hypot(X-px_,Z-pz_); h+=rng.uniform(1.2,4.2)*np.exp(-0.5*(rr/rng.uniform(4,8))**2)
h=gaussian_filter(h,0.9)*(1-sm(15,60,d))+gaussian_filter(h,0.35)*sm(15,60,d); h-=h.min()
hmin,hmax=0.0,float(h.max()); q=np.round(h/hmax*65535).astype('<u2')
sx=np.arange(0,N,int(N/ (L/12))) ; P=[[round(float(cx[k]),1),round(float(cz[k]),1)] for k in sx]
cps=[[round(float(cx[int(N*fr)]),1),round(float(cz[int(N*fr)]),1)] for fr in (0.34,0.67)]
tt=L/24.0
riv=[]
for k in range(8):
    off=(k-3.5)*2.2; p=[]
    for j in sx:
        j2=min(N-1,j+30);dx,dz=cx[j2]-cx[j],cz[j2]-cz[j];n=math.hypot(dx,dz) or 1
        p+= [round(float(cx[j]-dz/n*off),1),round(float(cz[j]+dx/n*off),1)]
    riv.append({"t":round(tt*(1.0+0.012*k),2),"p":p})
hh=h; gyy,gxx=np.gradient(hh,C); sl_=np.hypot(gxx,gyy)
def pick(n,dlo,dhi,zlo=70,zhi=ZM-90,rad=0.0,track=False,minsep=0,placed=None):
    out=[];tries=0
    while len(out)<n and tries<n*80:
        tries+=1; x=rng.uniform(20,XM-20); z=rng.uniform(zlo,zhi); ci,ri=int(x/C),int(z/C)
        dd_=d[ri,ci]; clear=hw[ri,ci]+3.0+rad
        if track:
            if not (2.5<=dd_<=hw[ri,ci]*0.55): continue
            if any(math.hypot(x-px,z-pz)<minsep for px,pz in placed): continue
        else:
            if not (dlo<=dd_<=dhi and dd_>=max(dlo,hw[ri,ci]+2.0)): continue
        if sl_[ri,ci]<1.1:
            out.append((x,z,float(hh[ri,ci]),float(dd_)))
            if track: placed.append((x,z))
    return out
OBJ=[]
def add(nm,x,z,y,sc,rot): OBJ.append([nm,round(x,1),round(y,1),round(z,1),round(sc,2),round(rot,2)])
rocks=["Rock_1","Rock_2","Rock_3","Rock_4"]; trees=["Tree","Tree","Tree","Tree_Old","Tree_Alpine02"]
def band(n,dlo,dhi,rad,gen):
    for x,z,y,dd in pick(n,dlo,dhi,rad=rad): gen(x,z,y)
def capsc(dd,x,z,sc,k=1.6,gap=3.0):   # reduit la taille d'un gros rocher pour qu'il ne bouche jamais le passage
    ri,ci=int(z/C),int(x/C); mx=(dd-hw[ri,ci]-gap)/k; return min(sc,mx)
def rockat(x,z,y,dd,lo,hi,names=rocks):
    sc=capsc(dd,x,z,rng.uniform(lo,hi))
    if sc>=0.8: add(rng.choice(names),x,z,y,sc,rng.uniform(0,6.28))
for x,z,y,dd in pick(int(420*CH),10,38):
    r=rng.random()
    if r<0.45: add(rng.choice(trees),x,z,y,rng.uniform(.8,1.6),rng.uniform(0,6.28))
    elif r<0.8: rockat(x,z,y,dd,.9,3.6)
    elif r<0.88: rockat(x,z,y,dd,2,5,["Boulder_1"])
    elif r<0.94: add("Kaatunut_Puu",x,z,y,rng.uniform(.8,1.5),rng.uniform(0,6.28))
    else: add(rng.choice(["Tree_Stump_1","Tree_Stump_2","Log"]),x,z,y,rng.uniform(.8,2),rng.uniform(0,6.28))
for x,z,y,dd in pick(int(450*CH),38,120):
    r=rng.random()
    if r<0.5: add(rng.choice(trees),x,z,y,rng.uniform(.9,1.8),rng.uniform(0,6.28))
    else: rockat(x,z,y,dd,1.5,5,rocks+["Boulder_1"])
placed=[]
for x,z,y,dd in pick(int(32*CH),0,0,140,ZM-160,track=True,minsep=20,placed=placed):   # petits obstacles isoles sur la piste (jamais deux a moins de 34 m)
    add(rng.choice(["Rock_1","Rock_3","Rock_4","Tree_Stump_2","Log"]),x,z,y,rng.uniform(.45,.8),rng.uniform(0,6.28))
# qualites de neige : taches allongees dans le sens de la pente (glace / poudreuse), cellules de 8 m
SW,SH,SC=128,304,8
def fld(sz,sx): 
    z=gaussian_filter(rng.standard_normal((SH,SW)),(sz,sx),mode="reflect"); return z/z.std()
n1,n2,n3,n4=fld(10,3),fld(9,3.5),fld(4,1.4),fld(4,1.6)
ice=np.maximum(np.clip((n1-1.0)/0.5,0,1),np.clip((n3-1.5)/0.4,0,1)*0.8)
pw=np.maximum(np.clip((n2-0.7)/0.5,0,1),np.clip((n4-1.5)/0.4,0,1)*0.8)*(1-ice)
zz=(np.arange(SH)*SC)[:,None]; fade=np.clip((zz-90)/50,0,1)*np.clip((ZM-100-zz)/50,0,1); ice*=fade; pw*=fade
snow={"w":SW,"h":SH,"cell":SC,"ice":base64.b64encode((ice*255).astype('u1').tobytes()).decode(),"pw":base64.b64encode((pw*255).astype('u1').tobytes()).decode()}
print("neige : glace %.0f%% poudreuse %.0f%%"%(100*(ice>0.4).mean(),100*(pw>0.4).mean()))
src=open('levels/alpine_easy.js').read(); ae=json.loads(src[src.index('={')+1:src.rstrip().rstrip(';').rindex('}')+1])
D={"id":"alpine_test1","name":"Test 1","meta":{"w":W,"h":H,"cell":C,"hmin":hmin,"hmax":hmax},"terrain":base64.b64encode(q.tobytes()).decode(),
   "objects":OBJ,"snow":snow,"fences":[],"checkpoints":cps,"start":[P[2][0],P[2][1]],"path":P,"rivals":riv,"aiTimes":[round(tt*(1+0.012*k),1) for k in range(8)],"light":ae["light"],"lights":[]}
open(OUT,"w").write('(window.SB=window.SB||{levels:{}}).levels["alpine_test1"]='+json.dumps(D,separators=(',',':'))+';\n')
# apercu relief ombre
gy,gx=np.gradient(h,C); sh=np.clip(0.5+0.0035*(gx*-0.6+gy*-0.8)*40,0,1)
rgb=np.stack([sh*(.55+.45*h/hmax)]*3,-1);Image.fromarray((np.clip(rgb,0,1)*255).astype('uint8')).save("test1_preview.png")
Image.fromarray((h/hmax*255).astype('uint8')).save("test1_heightmap.png")
print("objets",len(OBJ));print("hmax %.0f m, path %d pts, start"%(hmax,len(P)),D["start"])
