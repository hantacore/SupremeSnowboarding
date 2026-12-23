"""Decodeur Material_Map.bin -> tableaux numpy, fidele aux classes de cases du DLL (Supreme_Game.dll, FUN_1009bd30 / vtables 0x1016b1c8..0x1016b2b8).
Fichier : int32 w, int32 h (en cellules), puis w*h enregistrements (ligne par ligne) : int32 k, puis selon k :
   0 : case vide                        -> 100 % materiau 0
   1 : 4 octets [p1, p2, m1, m2]         -> renvoyes tels quels par le DLL : poids p1 pour m1, p2 pour m2 (en pratique 255, 0, m1, 0 : case uniforme du materiau m1)
   2 : [idA, idB] + 256 poids w (16x16)  -> poids w pour idA, 255-w pour idB ; w = 0 : 100 % idB
   3 : 256 poids w + 256 octets d'ids    -> poids w pour le quartet BAS (id & 15), 255-w pour le quartet HAUT (id >> 4)
Chaque cellule couvre 16x16 pixels. A, B, W : materiau A de poids W/255, materiau B de poids (255-W)/255 (en kind 1, B n'a jamais de poids).
Correction v140 : avant, kind 1 etait lu [poids, idA, idB] (cases uniformes lues comme le materiau 0, c'est-a-dire de la neige) et kind 3 avait les deux quartets inverses."""

import struct, numpy as np
T=16
def load(path):
    d=open(path,"rb").read();w,h=struct.unpack("<ii",d[:8]);p=8
    A=np.zeros((h*T,w*T),np.uint8);B=np.zeros_like(A);Wt=np.zeros_like(A);K=np.zeros((h,w),np.uint8)
    for i in range(w*h):
        k=struct.unpack("<i",d[p:p+4])[0];p+=4;r,c=divmod(i,w);K[r,c]=k
        sl=(slice(r*T,r*T+T),slice(c*T,c*T+T))
        if k==0:continue
        if k==1:
            p1,p2,m1,m2=d[p:p+4];p+=4;A[sl]=m1;B[sl]=m2;Wt[sl]=p1   # p2 = 255-p1 dans tous les fichiers (255, 0)
        elif k==2:
            a,b=d[p],d[p+1];wp=np.frombuffer(d,np.uint8,256,p+2).reshape(T,T);p+=258;A[sl]=a;B[sl]=b;Wt[sl]=wp
        elif k==3:
            wp=np.frombuffer(d,np.uint8,256,p).reshape(T,T);ip=np.frombuffer(d,np.uint8,256,p+256).reshape(T,T);p+=512
            Wt[sl]=wp;A[sl]=ip&15;B[sl]=ip>>4
        else:raise ValueError("kind %d cell %d"%(k,i))
    assert p==len(d),(p,len(d))
    return dict(w=w,h=h,A=A,B=B,W=Wt,K=K)
