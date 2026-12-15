import sys,re,os,numpy as np
sys.path.insert(0,'/home/claude/proto3')
from sklib import load_skl
R='/home/claude/work/data/Data_cleared/'
def _M(ax,a):
    c,s=np.cos(a),np.sin(a)
    return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1]])}[ax]
def lrot(a):  # Rz*Ry*Rx (extrinsic X,Y,Z), validated by plausibility
    return _M('z',a[2])@_M('y',a[1])@_M('x',a[0])
def pose_at(sk,t):
    """world (R,p) per bone at time t (linear interp pos, slerp-free lerp of euler -> use nearest 2 keys with quaternion nlerp)"""
    W={'Scene Root':(np.eye(3),np.zeros(3))};
    for b in sk['bones']:
        K=b['keys'];ts=[k[0] for k in K]
        i=max(0,min(len(K)-2,int(np.searchsorted(ts,t))-1)) if len(K)>1 else 0
        k0=K[i];k1=K[min(i+1,len(K)-1)];f=0 if k1[0]==k0[0] else min(1,max(0,(t-k0[0])/(k1[0]-k0[0])))
        a=np.array(k0[1:4])*(1-f)+np.array(k1[1:4])*f;p=np.array(k0[4:7])*(1-f)+np.array(k1[4:7])*f
        Rp,tp=W.get(b['parent'],(np.eye(3),np.zeros(3)));W[b['name']]=(Rp@lrot(a),Rp@p+tp)
    return W
