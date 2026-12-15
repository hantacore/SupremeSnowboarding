"""Decodeur Material_Map.bin (format deduit, voir proto_notes) -> tableaux numpy.
Fichier : int32 w, int32 h (en cellules de 4x4 cases de hauteur), puis w*h enregistrements (parcours ligne par ligne) :
  int32 k, puis selon k :
   0 : rien (cellule hors carte / non peinte)
   1 : 4 octets  [poids, idA, idB, 0]            -> melange uniforme
   2 : 2 octets  [idA, idB] + 256 poids (16x16)  -> melange idA/idB par pixel
   3 : 256 poids + 256 octets d'ids (16x16, quartet fort = idA, quartet faible = idB)
Chaque cellule couvre 16x16 pixels. Poids 255 = 100% idA (a verifier visuellement)."""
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
            wt,a,b,_=d[p:p+4];p+=4;A[sl]=a;B[sl]=b;Wt[sl]=wt
        elif k==2:
            a,b=d[p],d[p+1];wp=np.frombuffer(d,np.uint8,256,p+2).reshape(T,T);p+=258;A[sl]=a;B[sl]=b;Wt[sl]=wp
        elif k==3:
            wp=np.frombuffer(d,np.uint8,256,p).reshape(T,T);ip=np.frombuffer(d,np.uint8,256,p+256).reshape(T,T);p+=512
            Wt[sl]=wp;A[sl]=ip>>4;B[sl]=ip&15
        else:raise ValueError("kind %d cell %d"%(k,i))
    assert p==len(d),(p,len(d))
    return dict(w=w,h=h,A=A,B=B,W=Wt,K=K)
