# Genere web/extras/snd/amb_fs_*.js et amb_cheers.js (voix et foule du freestyle fournies par le joueur) : mp3 mono re-encodes, base64, format SB.sndAmb.
# Usage : python3 tools/build_fs_snd.py DOSSIER  (DOSSIER contient *winner.mp3, *freestyle_competition_intro.mp3, *your_turn_to_shine.mp3, *show_us_what_you_got.mp3, *background_cheers.mp3). Necessite ffmpeg. Outil seulement.
import sys,glob,base64,subprocess,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D=R+"/web/extras/snd/";src=sys.argv[1]
def enc(pat,name,br,extra=()):
    g=glob.glob(f"{src}/*{pat}")
    if not g:print("absent :",pat);return
    f=g[0]
    subprocess.run(["ffmpeg","-v","error","-y","-i",f,"-ac","1","-ar","24000","-b:a",br,*extra,"/tmp/_fs.mp3"],check=True)
    b=base64.b64encode(open("/tmp/_fs.mp3","rb").read()).decode()
    open(D+f"amb_{name}.js","w").write('(window.SB=window.SB||{levels:{}});SB.sndAmb=SB.sndAmb||{};SB.sndAmb["%s"]="%s";\n'%(name,b))
    print(name,len(b)//1024,"Ko")
enc("winner.mp3","fs_winner","64k");enc("freestyle_competition_intro.mp3","fs_intro","64k");enc("your_turn_to_shine.mp3","fs_turn1","64k");enc("show_us_what_you_got.mp3","fs_turn2","64k")
enc("background_cheers.mp3","cheers","48k")
enc("small_cheer.mp3","fs_cheer1","64k");enc("medium_cheer.mp3","fs_cheer2","64k");enc("big_cheer.mp3","fs_cheer3","64k");enc("ending_cheer.mp3","fs_end","64k");enc("slam_gasp.mp3","fs_gasp","64k")   # v243
