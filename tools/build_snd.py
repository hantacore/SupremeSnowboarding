#!/usr/bin/env python3
"""Sons d'origine (snd.zip) -> web/extras/snd/*.js (data embarquees, fonctionne en file://). Outil de generation seulement.
Format : SB.sndData["dossier/nom"]="rate|canaux|base64(mu-law 8 bits brut)". Tables de config lues dans Data_cleared (MATERIAL_CONFIGS, Object_Classes, speech_cfg).
usage : python3 tools/build_snd.py <dossier snd/> <dossier Data_cleared>"""
import sys,os,re,json,base64,subprocess,struct
SND=sys.argv[1] if len(sys.argv)>1 else "/home/claude/work/snd/snd"
DATA=sys.argv[2] if len(sys.argv)>2 else "/home/claude/work/data/Data_cleared"
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=f"{ROOT}/web/extras/snd";os.makedirs(OUT,exist_ok=True)
def au(path):
    d=open(path,"rb").read();assert d[:4]==b".snd",path
    off,size,enc,rate,ch=struct.unpack(">5I",d[4:24]);assert enc==1,(path,enc)
    return f"{rate}|{ch}|"+base64.b64encode(d[off:]).decode()
def wav(path):
    r=subprocess.run(["ffmpeg","-v","error","-i",path,"-f","mulaw","-ac","1","-ar","11025","-"],capture_output=True,check=True).stdout
    return "11025|1|"+base64.b64encode(r).decode()
def stem(p):return re.sub(r"\.(au|wav)$","",p.replace("\\","/").split("data/snd/")[-1],flags=re.I).lower()
def pack(names,fn):
    o={}
    for n in names:
        f=None
        for ext in(".au",".wav"):
            for cand in (n+ext,):
                pp=os.path.join(SND,cand)
                if os.path.exists(pp):f=pp
        if not f:
            # insensible a la casse
            d=os.path.dirname(os.path.join(SND,n)) or SND;b=os.path.basename(n).lower()
            for e in os.listdir(d):
                if os.path.splitext(e)[0].lower()==b and e.lower().endswith((".au",".wav")):f=os.path.join(d,e)
        if not f:print("absent",n);continue
        o[n]=wav(f) if f.endswith(".wav") else au(f)
    open(f"{OUT}/{fn}","w").write("(window.SB=window.SB||{levels:{}});SB.sndData=SB.sndData||{};Object.assign(SB.sndData,"+json.dumps(o,separators=(",",":"))+");\n");print(fn,len(o),"sons",os.path.getsize(f"{OUT}/{fn}")//1024,"Ko")
# --- materiaux ---
MAT={}
for f in os.listdir(f"{DATA}/Levels/MATERIAL_CONFIGS"):
    if not f.endswith("_Material.txt"):continue
    t=open(f"{DATA}/Levels/MATERIAL_CONFIGS/{f}",errors="ignore").read();g=lambda k,d=None:(re.search(r"^"+k+r"\s*=\s*\"?([^\";]+)\"?;",t,re.M) or [0,d])[1]
    m={}
    for k in("riding","canting","jump","landing"):
        s=g("sound_"+k);m[k]=[stem(s) if s.startswith("data/snd/") else "board_sounds/"+stem("data/snd/"+s) ,float(g("sound_%s_volume"%k,1)),float(g("sound_%s_frequency"%k,1))]
    for k in m:
        s=m[k][0];m[k][0]=s.replace("board_sounds/board_sounds/","board_sounds/")
    MAT[f[:-13].lower()]=m
# --- collisions d'objets ---
COL={}
t=open(f"{DATA}/GENERAL/Object_Classes.txt",errors="ignore").read()
for m in re.finditer(r"^(\w+?)_Class\s*\{(.*?)^\};",t,re.M|re.S):
    s=re.search(r"collision_sound_file\s*=\s*\"([^\"]+)\"",m.group(2))
    if s:COL[m.group(1)]=stem(s.group(1))
# --- voix ---
CH={};files=set()
for c in("Mike","Akiko","Karl","Keith","Ulrika","Vincent"):
    t=open(f"{DATA}/Characters/{c}/speech_cfg.txt",errors="ignore").read();d={}
    for m in re.finditer(r"^(\w+)_file\s*=\s*\"([^\"]+)\"",t,re.M):d[m.group(1)]=stem(m.group(2))
    bv=re.search(r"base_volume\s*=\s*([\d.]+)",t);d["_vol"]=float(bv.group(1)) if bv else 0.3
    CH[c.lower()]=d
# --- ecriture ---
core=["board_sounds/"+os.path.splitext(f)[0] for f in os.listdir(f"{SND}/BOARD_SOUNDS")]+sorted(set(COL.values())|{"beep","full_stop","falling2","sheep","snow_crunch","silence","wind_humm","wind_whistle","gen_coll","tree_crash"})
# BOARD_SOUNDS existe en majuscules dans l'archive : chemins normalises en minuscules cote jeu
def rn(n):return n.replace("board_sounds/","BOARD_SOUNDS/")
o={}
names=[n for n in core if n!="silence"]
def build_core():
    d={}
    for n in names:
        src=rn(n)
        for e in(".au",".wav"):
            p=os.path.join(SND,src+e)
            if os.path.exists(p):d[n]=wav(p) if e==".wav" else au(p)
        if n not in d:print("absent",n)
    open(f"{OUT}/core.js","w").write("(window.SB=window.SB||{levels:{}});SB.sndData=SB.sndData||{};Object.assign(SB.sndData,"+json.dumps(d,separators=(",",":"))+");\nSB.sndCfg={mat:"+json.dumps(MAT,separators=(",",":"))+",col:"+json.dumps(COL,separators=(",",":"))+",speech:"+json.dumps(CH,separators=(",",":"))+"};\n");print("core.js",len(d),"sons",os.path.getsize(f"{OUT}/core.js")//1024,"Ko")
build_core()
for c,d in CH.items():
    dd={}
    for fn in os.listdir(f"{SND}/{c}"):
        if fn.lower().endswith(".au"):dd[c+"/"+os.path.splitext(fn)[0].lower()]=au(f"{SND}/{c}/{fn}")
    open(f"{OUT}/voice_{c}.js","w").write("(window.SB=window.SB||{levels:{}});SB.sndData=SB.sndData||{};Object.assign(SB.sndData,"+json.dumps(dd,separators=(",",":"))+");\n");print("voice_"+c,len(dd),os.path.getsize(f"{OUT}/voice_{c}.js")//1024,"Ko")
