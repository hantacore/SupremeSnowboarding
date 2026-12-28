import re,struct,numpy as np,sys
sys.path.insert(0,'/home/claude/supremesnowboarding/tools');import hxlib
def blocks(path):
    d=open(path,'rb').read();names=hxlib.load_skn(path)[0];out={}
    for m in re.finditer(b'SIGN',d):
        q=m.start()+5
        if q>=len(d):continue
        if q>=len(d)-8:continue
        e=d.index(b'\0',q);nm=d[q:e].decode();q=e+1;cnt=struct.unpack_from('<I',d,q)[0];q+=4
        if q+24*cnt>len(d):continue
        out[nm]=[struct.unpack_from('<i4fi',d,q+24*i) for i in range(cnt)]
    return names,out
