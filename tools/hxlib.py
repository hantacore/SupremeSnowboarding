"""Lecture des formats Housemarque : .hx (maillages SurRender), .skn (influences de peau). Voir claude/analyse_hx.md."""
import struct,re,os,sys
def u32(d,p): return struct.unpack_from("<I",d,p)[0]
def find_table(d):
    best=None
    for p in range(0x18,min(len(d)-16,0x40000),4):
        off=u32(d,p)
        if off<=p or (off-p)%8 or off>len(d):continue
        n=(off-p)//8
        if n<3 or n>20000:continue
        ok=True;q=off
        for i in range(n):
            o,l=u32(d,p+8*i),u32(d,p+8*i+4)
            if o!=q or o+l>len(d):ok=False;break
            q=o+l
        if ok and (best is None or n>best[1]):best=(p,n)
    return best
def blobs(d):
    t=find_table(d)
    if not t:return None,[]
    p,n=t;return t,[(u32(d,p+8*i),u32(d,p+8*i+4)) for i in range(n)]

def meshes(path):
    d=open(path,"rb").read();t,b=blobs(d)
    if not t:return None
    B=[(o,l) for o,l in b];out=[];i=0
    def raw(k):o,l=B[k];return d[o:o+l]
    def s(k):
        r=raw(k);return r.rstrip(b"\0").decode("latin1") if r and all(32<=c<127 for c in r.rstrip(b"\0")) else None
    while i<len(B):
        if s(i)=="mesh" and i+7<len(B):
            li,lv=B[i+1][1],B[i+2][1]
            if li%12==0 and lv%12==0 and B[i+3][1]==64:
                F,V=li//12,lv//12
                ok=all(B[i+k][1]==4*F for k in(4,5,7)) and B[i+6][1]==24*F
                if ok:
                    idx=struct.unpack("<%di"%(3*F),raw(i+1));vt=struct.unpack("<%df"%(3*V),raw(i+2))
                    M=struct.unpack("<16f",raw(i+3));uv=struct.unpack("<%df"%(6*F*1),raw(i+6)) if False else struct.unpack("<%df"%(6*F),raw(i+6))
                    mat=struct.unpack("<%di"%F,raw(i+7));fa=struct.unpack("<%di"%F,raw(i+4));fb=struct.unpack("<%di"%F,raw(i+5))
                    name=None
                    for j in range(i+8,min(len(B),i+14)):
                        if s(j)=="object":
                            for k in(j+1,j+2):
                                if k<len(B):
                                    n=s(k)
                                    if n and len(n)>3:name=n;break
                            if name:break
                    out.append(dict(name=name,V=V,F=F,idx=idx,vt=vt,M=M,uv=uv,mat=mat,fa=fa,fb=fb,ok=max(idx)<V and min(idx)>=0))
                    i+=8;continue
        i+=1
    return out

def load_skn(path):
    d=open(path,"rb").read();assert d[:4]==b"SKIN"
    n=struct.unpack_from("<I",d,5)[0]; p=13
    # bone list: names, with index ints  : 'Bip01\0' idx(4) name ...
    names=[];q=9
    s=d[9:]
    # parse: first name starts at 0x0d? use regex over text region
    end=d.index(b"SIGN")
    txt=d[9:end];parts=re.findall(rb"([A-Za-z0-9 _]+)\x00",txt);names=[x.decode() for x in parts if not x.isdigit()]
    p=end+5;q=d.index(b"\0",p);meshname=d[p:q].decode();q+=1
    cnt=struct.unpack_from("<I",d,q)[0];q+=4
    inf=[]
    for i in range(cnt):
        b,x,y,z,w,v=struct.unpack_from("<i4fi",d,q);q+=24;inf.append((b,x,y,z,w,v))
    return names,meshname,inf
