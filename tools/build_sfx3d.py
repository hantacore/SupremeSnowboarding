#!/usr/bin/env python3
"""Sons 3D en boucle (helicoptere, drones, stations de remontee) -> web/extras/snd/amb_<nom>.js (mp3 mono 64 kb/s).
Un extrait de L secondes est pris dans le fichier fourni et rebouclé sans raccord (fondu enchaine de X s entre la fin et le debut).
Usage : python3 tools/build_sfx3d.py DOSSIER   (DOSSIER contient *helicopter_loop.mp3, *drone_fly_loop.mp3, *ski_lift_rotor_loop.mp3). Necessite ffmpeg, numpy."""
import sys,glob,base64,subprocess,os,numpy as np,wave
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D=R+"/web/extras/snd/";src=sys.argv[1]
SR=32000
def ff(*a):subprocess.run(["ffmpeg","-v","error","-y",*a],check=True)
for key,pat,L,X,t0 in (("helico","*helicopter_loop.mp3",12,1.5,20),("drone","*drone_fly_loop.mp3",8,1.0,10),("remontee","*ski_lift_rotor_loop.mp3",10,1.2,10)):
    f=glob.glob(f"{src}/{pat}")[0];ff("-ss",str(t0),"-t",str(L+X),"-i",f,"-ac","1","-ar",str(SR),"/tmp/_s.wav")
    w=wave.open("/tmp/_s.wav");a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768
    n=int(L*SR);x=int(X*SR);seg=a[:n+x];ph=np.linspace(0,np.pi/2,x)
    mix=seg[n:n+x]*np.cos(ph)+seg[:x]*np.sin(ph)   # fin (continuation) qui s'efface, debut qui apparait : l'extrait se raccorde sur lui-meme
    out=np.concatenate([seg[x:n],mix]);pk=np.abs(out).max();out=out/max(pk,1e-6)*0.9
    wv=wave.open("/tmp/_l.wav","wb");wv.setnchannels(1);wv.setsampwidth(2);wv.setframerate(SR);wv.writeframes((out*32767).astype(np.int16).tobytes());wv.close()
    ff("-i","/tmp/_l.wav","-b:a","64k","/tmp/_l.mp3")
    b=base64.b64encode(open("/tmp/_l.mp3","rb").read()).decode()
    open(D+f"amb_{key}.js","w").write('/* GENERE par tools/build_sfx3d.py */\n(window.SB=window.SB||{levels:{}});SB.sndAmb=SB.sndAmb||{};SB.sndAmb["%s"]="data:audio/mpeg;base64,%s";\n'%(key,b))
    print(key,len(b)//1024,"Ko")
