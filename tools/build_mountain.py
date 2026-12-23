#!/usr/bin/env python3
"""Genere web/extras/lib/mountain_data.js : pour chaque niveau jouable, nom + trace simplifiee (24 points : avancement t, ecart lateral
normalise par la longueur) utilises par le menu "massif" (web/extras/lib/sbmountain.js). Usage : python3 tools/build_mountain.py"""
import json,math,os
root=os.path.join(os.path.dirname(__file__),'..','web')
ids=[d for d in sorted(os.listdir(os.path.join(root,'levels'))) if not d.startswith('alpine_test')]
out=[]
for i in ids:
    L=json.load(open(os.path.join(root,'levels',i,'level.json')));p=L['path']
    a,b=p[0],p[-1];dx,dz=b[0]-a[0],b[1]-a[1];ln=math.hypot(dx,dz) or 1;ux,uz=dx/ln,dz/ln
    cum=[0]
    for k in range(1,len(p)):cum.append(cum[-1]+math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]))
    tot=cum[-1] or 1;pts=[]
    for n in range(24):
        s=tot*n/23;k=max(1,next((q for q in range(1,len(p)) if cum[q]>=s),len(p)-1));f=(s-cum[k-1])/max(1e-6,cum[k]-cum[k-1])
        x=p[k-1][0]+(p[k][0]-p[k-1][0])*f;z=p[k-1][1]+(p[k][1]-p[k-1][1])*f
        lat=((x-a[0])*uz-(z-a[1])*ux)/ln;pts.append([round(n/23,3),round(lat,3)])
    kind='pipe' if i.endswith('_pipe') else 'ramp' if i.endswith('_ramp') else i.split('_')[0]
    out.append({'id':i,'name':L.get('name',i),'kind':kind,'len':round(tot),'path':pts if tot>300 else []})
open(os.path.join(root,'extras','lib','mountain_data.js'),'w').write('/* GENERE par tools/build_mountain.py - ne pas modifier a la main. */\nwindow.SB=window.SB||{levels:{}};SB.MTN_LEVELS='+json.dumps(out,separators=(',',':'),ensure_ascii=False)+';\n')
print(len(out),'niveaux')
