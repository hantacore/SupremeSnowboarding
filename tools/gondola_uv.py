# Donne a la cabine de telepherique une texture generique + UV en projection planaire (1 tuile = 2 m).
# Post-traite web/extras/models/gondola.js (idempotent). Texture : web/extras/textures/gondola__Cabine.png
# (a remplacer librement ; en http le manifest la prend, sans teinte de sommets).
import re,json,base64,io,hashlib,numpy as np,cv2,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
f=R+"/web/extras/models/gondola.js";s=open(f).read()
mm=re.search(r'SB.models.Lift_Gondola=(\{.*?\});\nSB',s,re.S);m=json.loads(mm.group(1))
d=lambda k,t:np.frombuffer(base64.b64decode(m[k]),t)
P=d('p',np.int16).reshape(-1,3)/100.0;I=d('i',np.uint16).reshape(-1,3)
us=m["us"];T=2.0;uv=np.zeros((len(I),3,2))
for t,(a,b,c) in enumerate(I):
    A,B,C=P[a],P[b],P[c];n=np.abs(np.cross(B-A,C-A));ax=int(np.argmax(n));k=[i for i in range(3) if i!=ax]
    for j,v in enumerate((A,B,C)):uv[t,j]=(v[k[0]]/T,v[k[1]]/T)
uv-=np.floor(uv.min(axis=(0,1)))   # decalage entier : UV positifs, repetition (RepeatWrapping)
assert uv.max()*us<32767,uv.max()
m["uv"]=base64.b64encode(np.round(uv*us).astype(np.int16).tobytes()).decode()
m["tx"]=["gondola/Cabine",None];m["tint"]=[]   # texture seule (blanc cassé) : plus de teinte jaune des couleurs de sommets
# texture generique : blanc cassé, panneaux et rivets discrets (niveaux de gris, teinte par couleurs de sommets)
N=256;img=np.full((N,N,3),236,np.uint8)
cv2.rectangle(img,(0,0),(N-1,N-1),(206,206,206),3);cv2.line(img,(N//2,0),(N//2,N-1),(222,222,222),1);cv2.line(img,(0,N//2),(N-1,N//2),(222,222,222),1)
for x in (12,N-13):
    for y in (12,N-13):cv2.circle(img,(x,y),3,(190,190,190),-1)
ok,png=cv2.imencode(".png",img);png=png.tobytes()
os.makedirs(R+"/web/extras/textures",exist_ok=True);open(R+"/web/extras/textures/gondola__Cabine.png","wb").write(png)
s=s[:mm.start(1)]+json.dumps(m,separators=(",",":"))+s[mm.end(1):]
s=re.sub(r'SB\.ptex\["gondola/Cabine"\]=.*?;\n','',s)
s=s.replace("SB.liftGondola=",'SB.ptex["gondola/Cabine"]="data:image/png;base64,'+base64.b64encode(png).decode()+'";\nSB.liftGondola=',1)
open(f,"w").write(s)
mf=R+"/web/extras/textures/manifest.json";j=json.load(open(mf));j["ptex"]["gondola/Cabine"]={"f":"gondola__Cabine.png","sha1":hashlib.sha1(png).hexdigest()};json.dump(j,open(mf,"w"),indent=1)
print("ok",uv.max())
