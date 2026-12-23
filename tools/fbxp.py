import struct,zlib,sys
def parse(path):
    d=open(path,'rb').read();ver=struct.unpack_from('<I',d,23)[0];p=27
    def node(p):
        end,nprops,plen,nl=struct.unpack_from('<IIIB',d,p);
        if end==0:return None,p+13
        p+=13;name=d[p:p+nl].decode();p+=nl;props=[]
        for _ in range(nprops):
            t=chr(d[p]);p+=1
            if t=='Y':props.append(struct.unpack_from('<h',d,p)[0]);p+=2
            elif t=='C':props.append(d[p]);p+=1
            elif t=='I':props.append(struct.unpack_from('<i',d,p)[0]);p+=4
            elif t=='F':props.append(struct.unpack_from('<f',d,p)[0]);p+=4
            elif t=='D':props.append(struct.unpack_from('<d',d,p)[0]);p+=8
            elif t=='L':props.append(struct.unpack_from('<q',d,p)[0]);p+=8
            elif t in 'fdlib':
                n,enc,cl=struct.unpack_from('<III',d,p);p+=12;raw=d[p:p+cl];p+=cl
                if enc:raw=zlib.decompress(raw)
                fmt={'f':'f','d':'d','l':'q','i':'i','b':'b'}[t];props.append(list(struct.unpack('<%d%s'%(n,fmt),raw)))
            elif t in 'SR':
                n=struct.unpack_from('<I',d,p)[0];p+=4;props.append(d[p:p+n]);p+=n
        kids=[]
        while p<end:
            k,p=node(p)
            if k is None:break
            kids.append(k)
        return (name,props,kids),end
    out=[]
    while p<len(d)-13:
        n,p2=node(p)
        if n is None:break
        out.append(n);p=p2
    return out
def find(n,name):
    r=[]
    for k in n[2]:
        if k[0]==name:r.append(k)
        r+=find(k,name)
    return r
if __name__=="__main__":
    T=parse(sys.argv[1])
    root=("root",[],T)
    for g in find(root,'Geometry'):
        print(g[1][1],g[1][2])
        for k in g[2]:
            print(' ',k[0],[ (len(x) if isinstance(x,list) else x) for x in k[1]][:3])
            for kk in k[2]:print('    ',kk[0],[ (len(x) if isinstance(x,list) else x) for x in kk[1]][:3])
    for m in find(root,'Model'):print('Model',m[1][1],m[1][2])
