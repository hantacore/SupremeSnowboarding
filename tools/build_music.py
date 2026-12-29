#!/usr/bin/env python3
"""Radios du lobby : lit music_src/<station>/*.mp3 (un dossier = une "radio" de 2-3 morceaux d'un meme style) et genere
web/extras/music/music.js (liste des stations / morceaux) + web/extras/music/<station>__<n>.js (mp3 reencode 112 kb/s, base64 : marche en file://).
Ajouter une chanson : la deposer dans music_src/<station>/ puis relancer cet outil. Nouvelle radio : nouveau dossier.
Le nom du morceau = nom du fichier (prefixe "Lobby music - " retire). Ordre = ordre alphabetique ; prefixe numerique "1 - " accepte et retire.
Usage : python3 tools/build_music.py   (depuis la racine du depot ; ffmpeg requis ; outil seulement)"""
import os,re,json,base64,subprocess,glob,shutil
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));S=R+"/music_src";D=R+"/web/extras/music"
shutil.rmtree(D,ignore_errors=True);os.makedirs(D)
clean=lambda s:re.sub(r"^\d+\s*[-.]\s*","",re.sub(r"^Lobby music - ","",s)).strip()
stations=[]
for sd in sorted(glob.glob(S+"/*/")):
    sid=re.sub(r"[^a-z0-9]+","_",os.path.basename(sd.rstrip("/")).lower()).strip("_");tr=[]
    for n,f in enumerate(sorted(glob.glob(sd+"*.mp3"))):
        out=f"/tmp/_m{n}.mp3";subprocess.run(["ffmpeg","-v","error","-y","-i",f,"-vn","-ac","2","-ar","44100","-b:a","112k","-map_metadata","-1",out],check=True)
        b=base64.b64encode(open(out,"rb").read()).decode();key=f"{sid}__{n+1}"
        open(f"{D}/{key}.js","w").write('(window.SB=window.SB||{levels:{}});SB.musicData=SB.musicData||{};SB.musicData["%s"]="data:audio/mpeg;base64,%s";\n'%(key,b))
        tr.append({"key":key,"title":clean(os.path.splitext(os.path.basename(f))[0]),"file":f"extras/music/{key}.js"});print(sid,n+1,tr[-1]["title"],len(b)//1024,"Ko")
    if tr:stations.append({"id":sid,"name":os.path.basename(sd.rstrip("/")).replace("_"," "),"tracks":tr})
open(D+"/music.js","w").write("/* GENERE par tools/build_music.py */\n(window.SB=window.SB||{levels:{}});SB.musicList="+json.dumps(stations,ensure_ascii=False)+";\n")
