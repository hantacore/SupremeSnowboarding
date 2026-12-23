#!/usr/bin/env python3
"""Massif fusionne : pose les heightmaps des niveaux (a leur echelle reelle) en etoile autour d'un sommet, orientees dans le sens de la descente,
puis remplit l'espace entre elles pour obtenir un seul relief continu.  Genere web/extras/lib/massif_data.js (SB.MASSIF) et un apercu /tmp/massif_preview.png.
Principe ("les niveaux d'abord") :
  1. chaque carte est decalee en hauteur pour que son depart soit a l'altitude du cone ideal a cet endroit ;
  2. une carte pese 1 a l'interieur de son emprise et s'estompe sur ses bords (plume) ;
  3. entre les cartes, le relief est resolu par une equation de Poisson amortie (les cartes sont des valeurs imposees, le cone est une pente douce par defaut),
     auquel on ajoute le detail de l'image mountain/heightmap.png (aretes, ravins) la ou il n'y a pas de niveau.
Usage : python3 tools/build_massif.py"""
import json,math,os,base64,sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','web')
CELL=24.0            # taille d'une maille du massif (m)
EXT=8600.0           # demi-largeur du monde (m)
HPEAK=3300.0         # altitude du sommet du cone ideal (m)
RM=7600.0            # rayon du cone ideal (m)
FEATHER=110.0        # largeur de la plume des cartes (m)

# (cle, niveaux qui l'utilisent, azimut deg (0 = +z, sens horaire), distance du depart au sommet en m)
BLOCKS=[
 ('alpine',     ['alpine_easy','alpine_medium','alpine_hard'], 62, 700),
 ('special',    ['special_easy'],                              12, 1500),
 ('forest_e',   ['forest_easy'],                              150, 1700),
 ('forest_mh',  ['forest_medium','forest_hard'],              210, 1700),
 ('practice',   ['practice'],                                 108, 3300),
 ('village_e',  ['village_easy'],                             258, 3000),
 ('village_m',  ['village_medium'],                           296, 2900),
 ('village_h',  ['village_hard'],                             336, 3000),
 ('alpine_pipe',['alpine_pipe'],                              88, 3500),
 ('alpine_ramp',['alpine_ramp'],                              36, 3400),
 ('forest_pipe',['forest_pipe'],                             180, 3800),
 ('forest_ramp',['forest_ramp'],                             234, 3700),
 ('village_pipe',['village_pipe'],                           276, 5000),
 ('village_ramp',['village_ramp'],                           318, 5100),
]
def smooth(t):t=np.clip(t,0,1);return t*t*(3-2*t)
def cone(r):return HPEAK*np.clip(1-r/RM,0,1)**1.12

def load_level(i):
    d=json.load(open(os.path.join(root,'levels',i,'level.json')));m=d['meta']
    a=np.array(Image.open(os.path.join(root,'levels',i,'relief.png'))).astype(np.float64)
    h=m['hmin']+a*(m['hmax']-m['hmin'])/65535.0
    return d,h,m['cell']

blocks=[]
for key,ids,az,r0 in BLOCKS:
    d,h,c=load_level(ids[0])
    p=np.array(d['path'],float) if d.get('path') else np.array([d['start'],[d['start'][0],d['start'][1]+100]])
    s=np.array(d['start'],float)
    beta=math.atan2(p[-1][0]-p[0][0],p[-1][1]-p[0][1])    # direction de la descente dans le repere du niveau
    th=math.radians(az);alpha=th-beta
    P=np.array([math.sin(th)*r0,math.cos(th)*r0])
    # filtrage pour le sous-echantillonnage a CELL
    sig=max(0.0,(CELL/c)/2.0)
    hf=ndi.gaussian_filter(h,sig) if sig>0.5 else h
    def hs(x,z,hf=hf,c=c):
        return ndi.map_coordinates(hf,[np.atleast_1d(z)/c,np.atleast_1d(x)/c],order=1,mode='nearest')[0]
    o=cone(r0)-hs(s[0],s[1])
    blocks.append(dict(key=key,ids=ids,az=az,r0=r0,alpha=alpha,P=P,s=s,c=c,h=h,hf=hf,off=o,W=h.shape[1]*c,H=h.shape[0]*c,d=d))

N=int(2*EXT/CELL)
xs=-EXT+(np.arange(N)+.5)*CELL
X,Z=np.meshgrid(xs,xs)           # X : colonne (est), Z : ligne
sumw=np.zeros((N,N));acc=np.zeros((N,N))
for b in blocks:
    # monde -> niveau : q = s + R(-alpha) (p - P)
    dx=X-b['P'][0];dz=Z-b['P'][1];ca,sa=math.cos(b['alpha']),math.sin(b['alpha'])
    # R(a): x'=x ca+z sa ; z'=-x sa+z ca  =>  inverse : x=x' ca - z' sa ; z=x' sa + z' ca
    qx=b['s'][0]+dx*ca-dz*sa;qz=b['s'][1]+dx*sa+dz*ca
    b['qx'],b['qz']=qx,qz
    f=min(FEATHER,0.18*min(b['W'],b['H']))
    dist=np.minimum.reduce([qx,b['W']-qx,qz,b['H']-qz])
    w=smooth(dist/f);b['w']=w
    inside=dist>0
    hv=np.zeros((N,N))
    hv[inside]=ndi.map_coordinates(b['hf'],[qz[inside]/b['c'],qx[inside]/b['c']],order=1,mode='nearest')+b['off']
    b['hv']=hv
    sumw+=w;acc+=w*hv
known=sumw>0.55
Hblk=np.where(sumw>1e-6,acc/np.maximum(sumw,1e-6),0)

r=np.hypot(X,Z)
# --- remplissage : Poisson amorti sur grille grossiere ---
G=8;n2=N//G;xs2=xs[:n2*G].reshape(n2,G).mean(1);X2,Z2=np.meshgrid(xs2,xs2)
T2=cone(np.hypot(X2,Z2))
K2=ndi.zoom(known[:n2*G,:n2*G].astype(float),1/G,order=1)>0.6
B2=ndi.zoom(Hblk[:n2*G,:n2*G],1/G,order=1)
Bf=np.where(K2,B2,T2);lam=(520.0/(CELL*G))**2;mu=1.0
for it in range(6000):
    nb=(np.roll(Bf,1,0)+np.roll(Bf,-1,0)+np.roll(Bf,1,1)+np.roll(Bf,-1,1))
    Bn=(mu*T2+lam*nb)/(mu+4*lam);Bn[K2]=B2[K2];Bf=Bn
B=ndi.zoom(Bf,N/n2,order=3,mode='nearest')[:N,:N]
if B.shape!=(N,N):B=np.pad(B,((0,N-B.shape[0]),(0,N-B.shape[1])),mode='edge')

# --- detail : aretes de l'image fournie, la ou il n'y a pas de niveau ---
imp=os.path.join(root,'mountain','heightmap.png')
if os.path.exists(imp):
    im=np.array(Image.open(imp).convert('L')).astype(float)/255
    im=ndi.zoom(im,N/im.shape[0],order=1)[:N,:N]
    if im.shape!=(N,N):im=np.pad(im,((0,N-im.shape[0]),(0,N-im.shape[1])),mode='edge')
    det=im-ndi.gaussian_filter(im,60/CELL*4)
    det=ndi.gaussian_filter(det,1.2)
else:det=np.zeros((N,N))
free=np.clip(1-sumw,0,1)
r=np.hypot(X,Z)
edge0=smooth((r-RM*0.8)/(RM*0.2)) if False else 0
rng=np.random.default_rng(7)
def octave(sig):
    g=ndi.gaussian_filter(rng.standard_normal((N,N)),sig/CELL);return g/g.std()
rid=sum(a_*(1-np.abs(np.tanh(octave(sg)*1.1)))**1.6 for sg,a_ in ((1100,1.0),(520,.55),(250,.3),(120,.15)))
rid=(rid-rid.mean())/rid.std()
env=np.clip(1-r/RM,0,1)**.6*smooth(r/900)          # pas de relief parasite pres du sommet, ni hors du massif
B=B+free*(det*900.0+rid*190.0)*env
den=sumw+np.maximum(0,1-sumw)
Hm=(acc+np.maximum(0,1-sumw)*B)/den
edge=smooth((r-RM*0.80)/(RM*0.22));Hm=Hm*(1-edge)+cone(r)*edge*0
Hm=np.maximum(Hm,0.0)
# adoucissement tres leger des raccords
Hm=ndi.gaussian_filter(Hm,0.6)

# --- traces dans le repere du massif ---
def to_world(b,x,z,hn):
    dx=x-b['s'][0];dz=z-b['s'][1];ca,sa=math.cos(b['alpha']),math.sin(b['alpha'])
    return b['P'][0]+dx*ca+dz*sa, b['P'][1]-dx*sa+dz*ca, hn+b['off']
levels=[]
for b in blocks:
    for i in b['ids']:
        d=json.load(open(os.path.join(root,'levels',i,'level.json')))
        p=d.get('path') or [d['start']]
        pts=[];prev=None
        step=max(1,int(round(26.0/max(1.0,(sum(math.hypot(p[k+1][0]-p[k][0],p[k+1][1]-p[k][1]) for k in range(len(p)-1))/max(1,len(p)-1))))))
        idx=list(range(0,len(p),step))
        if idx[-1]!=len(p)-1:idx.append(len(p)-1)
        for k in idx:
            x,z=p[k];hn=ndi.map_coordinates(b['h'],[[z/b['c']],[x/b['c']]],order=1,mode='nearest')[0]
            wx,wz,wy=to_world(b,x,z,hn);pts.append([round(wx,1),round(wy,1),round(wz,1)])
        levels.append({'id':i,'block':b['key'],'path':pts})
# fusion : le massif doit coller aux traces (les cartes pesent 1 sur leurs traces, on verifie l'ecart)
mx=0
for L in levels:
    for wx,wy,wz in L['path'][::10]:
        j=int((wz+EXT)/CELL);k=int((wx+EXT)/CELL)
        if 0<=j<N and 0<=k<N:mx=max(mx,abs(Hm[j,k]-wy))
print('ecart max trace/massif : %.1f m'%mx)

hmin,hmax=float(Hm.min()),float(Hm.max());q=np.round((Hm-hmin)/(hmax-hmin)*65535).astype('<u2')
dn=N//2;dsm=det[:dn*2,:dn*2].reshape(dn,2,dn,2).mean((1,3));dsc=float(np.abs(dsm).max()) or 1.0
detq=np.round(dsm/dsc*127).astype('i1')
meta={'cell':CELL,'n':N,'ext':EXT,'hmin':round(hmin,1),'hmax':round(hmax,1),'rm':RM,
      'det':{'n':dn,'s':round(dsc,5),'b64':base64.b64encode(detq.tobytes()).decode()},
      'blocks':[{'key':b['key'],'ids':b['ids'],'az':b['az'],'r0':b['r0'],'P':[round(b['P'][0],1),round(b['P'][1],1)],'alpha':round(b['alpha'],5),'off':round(b['off'],1),
                 's':b['s'].tolist(),'W':b['W'],'H':b['H']} for b in blocks],
      'levels':levels}
js='/* GENERE par tools/build_massif.py - ne pas modifier a la main. Massif fusionne : relief 16 bits (hauteur = hmin + v*(hmax-hmin)/65535), N x N mailles de CELL m, centre = sommet. */\nwindow.SB=window.SB||{levels:{}};SB.MASSIF=Object.assign(%s,{b64:"%s"});\n'%(json.dumps(meta,separators=(',',':')),base64.b64encode(q.tobytes()).decode())
open(os.path.join(root,'extras','lib','massif_data.js'),'w').write(js)
print('N',N,'hmin %.0f hmax %.0f'%(hmin,hmax),'taille js %.1f Mo'%(len(js)/1e6))

# --- apercu ---
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
from matplotlib.colors import LightSource
fig,ax=plt.subplots(figsize=(12,12));ls=LightSource(azdeg=315,altdeg=40)
ax.imshow(ls.shade(Hm,plt.cm.terrain,vert_exag=2.2,blend_mode='overlay',vmin=0,vmax=hmax),extent=[-EXT,EXT,EXT,-EXT])
col={'alpine':'#2fc45a','forest':'#1f9','village':'#fa3','special':'#b25cff','practice':'#0cc'}
for b in blocks:
    cs=[(0,0),(b['W'],0),(b['W'],b['H']),(0,b['H']),(0,0)]
    pp=[to_world(b,x,z,0) for x,z in cs];ax.plot([p[0] for p in pp],[p[1] for p in pp],'w-',lw=.6)
for L in levels:
    a=np.array(L['path']);ax.plot(a[:,0],a[:,2],'r-',lw=1);ax.text(a[0,0],a[0,2],L['id'],fontsize=6,color='yellow')
ax.set_title('massif %d x %d, cell %d m'%(N,N,CELL));plt.savefig('/tmp/massif_preview.png',dpi=90,bbox_inches='tight')
