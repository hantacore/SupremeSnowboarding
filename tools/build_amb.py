# Regenere web/extras/snd/amb_ambianceN.js (mp3 re-encodes 80 kb/s) et steps.js (pas : mu-law mono 32 kHz) depuis les fichiers du joueur.
# Usage : python3 tools/build_amb.py DOSSIER   (DOSSIER contient *ambiance1..4.mp3 et *step1..3.mp3). Necessite ffmpeg. Outil seulement.
import sys,glob,base64,json,subprocess,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D=R+"/web/extras/snd/";src=sys.argv[1]
def ff(*a):return subprocess.run(["ffmpeg","-v","error","-y",*a],check=True)
for n in range(1,5):
    f=glob.glob(f"{src}/*ambiance{n}.mp3")[0];ff("-i",f,"-ac","2","-b:a","80k","-joint_stereo","1","/tmp/_amb.mp3")
    b=base64.b64encode(open("/tmp/_amb.mp3","rb").read()).decode()
    open(D+f"amb_ambiance{n}.js","w").write('(window.SB=window.SB||{levels:{}});SB.sndAmb=SB.sndAmb||{};SB.sndAmb["ambiance%d"]="%s";\n'%(n,b))
e={}
for n in (1,2,3):
    f=glob.glob(f"{src}/*step{n}.mp3")[0];ff("-i",f,"-ac","1","-ar","32000","-f","mulaw","-acodec","pcm_mulaw","/tmp/_s.ul")
    e[f"step_{n}"]="32000|1|"+base64.b64encode(open("/tmp/_s.ul","rb").read()).decode()
open(D+"steps.js","w").write("(window.SB=window.SB||{levels:{}});SB.sndData=SB.sndData||{};Object.assign(SB.sndData,"+json.dumps(e)+");\n")
