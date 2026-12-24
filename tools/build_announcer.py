#!/usr/bin/env python3
"""Commentateur d'origine (snd/announcer + lines.txt) -> web/extras/snd/announcer.js
(SB.annRules = grammaire de lines.txt, SB.sndData["announcer/<nom>"] = echantillons). Outil de generation seulement.
usage : python3 tools/build_announcer.py <dossier snd/> <dossier Data_cleared>"""
import sys,os,re,json,base64,struct
SND=sys.argv[1] if len(sys.argv)>1 else "/home/claude/work/snd/snd"
DATA=sys.argv[2] if len(sys.argv)>2 else "/home/claude/work/data/Data_cleared"
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=f"{ROOT}/web/extras/snd/announcer.js"
txt=open(f"{DATA}/snd/announcer/lines.txt",errors="ignore").read()
txt=re.sub(r"//[^\n]*","",txt)
rules={}
for m in re.finditer(r"([A-Za-z_0-9]+)\s*\{(.*?)\}\s*;",txt,re.S):
    name,body=m.group(1),m.group(2)
    if name in("debug","dirty_act"):continue
    alts=[]
    for line in [l.strip() for l in body.split("\n") if l.strip()]:
        toks=re.findall(r'"[^"]+"|[A-Za-z_0-9]+',line);w=1
        if toks and re.fullmatch(r"\d+",toks[0]) and name not in("180","360"):w=int(toks.pop(0))
        seq=["@"+t.strip('"')[:-3].lower() if t.startswith('"') else t for t in toks]
        alts.append([w,seq])
    if len(alts)==1 and body.count("\n")<=1:alts=[[1,alts[0][1]]]
    rules[name]=alts
# la regle "180 { ... }" : un nombre seul n'est pas un poids
files=sorted({t[1:] for a in rules.values() for _,s in a for t in s if t.startswith("@")})
def au(path):
    d=open(path,"rb").read();assert d[:4]==b".snd",path
    off,size,enc,rate,ch=struct.unpack(">5I",d[4:24]);assert enc==1,(path,enc)
    return f"{rate}|{ch}|"+base64.b64encode(d[off:]).decode()
snd={};lst={f.lower():f for f in os.listdir(f"{SND}/announcer")}
for f in files:
    k=lst.get(f+".au")
    if not k:print("absent",f);continue
    snd["announcer/"+f]=au(f"{SND}/announcer/{k}")
open(OUT,"w").write("(window.SB=window.SB||{levels:{}});SB.sndData=SB.sndData||{};SB.annRules="+json.dumps(rules,separators=(",",":"))+";Object.assign(SB.sndData,"+json.dumps(snd,separators=(",",":"))+");\n")
print(len(rules),"regles",len(snd),"sons",os.path.getsize(OUT),"octets")
