import json,numpy as np,os
def load(D,name="scene.gltf"):
    G=json.load(open(D+"/"+name));B=open(D+"/scene.bin","rb").read() if os.path.exists(D+"/scene.bin") else None
    return G,B
def acc(G,B,i):
    a=G["accessors"][i];bv=G["bufferViews"][a["bufferView"]]
    nc={"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4,"MAT4":16}[a["type"]];dt={5126:np.float32,5123:np.uint16,5125:np.uint32,5121:np.uint8,5120:np.int8,5122:np.int16}[a["componentType"]]
    return np.frombuffer(B,dt,a["count"]*nc,bv.get("byteOffset",0)+a.get("byteOffset",0)).reshape(-1,nc)
def qmat(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),0],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),0],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y),0],[0,0,0,1]])
def local(n):
    if "matrix" in n: return np.array(n["matrix"]).reshape(4,4).T
    M=qmat(n.get("rotation",[0,0,0,1]));M[:3,:3]*=np.array(n.get("scale",[1,1,1]))[None,:];M[:3,3]=n.get("translation",[0,0,0]);return M
def worlds(G):
    par={};
    for i,n in enumerate(G["nodes"]):
        for c in n.get("children",[]):par[c]=i
    W={}
    def f(i):
        if i in W:return W[i]
        W[i]=(f(par[i])@local(G["nodes"][i])) if i in par else local(G["nodes"][i]);return W[i]
    for i in range(len(G["nodes"])):f(i)
    return W
def mesh_prims(G,B,ni,W):
    n=G["nodes"][ni];out=[]
    for p in G["meshes"][n["mesh"]]["primitives"]:
        P=acc(G,B,p["attributes"]["POSITION"]).astype(float);P=(np.c_[P,np.ones(len(P))]@W[ni].T)[:,:3]
        U=acc(G,B,p["attributes"]["TEXCOORD_0"]).astype(float) if "TEXCOORD_0" in p["attributes"] else None
        I=acc(G,B,p["indices"]).reshape(-1).astype(int) if "indices" in p else np.arange(len(P))
        out.append((P,U,I,p.get("material")))
    return out
