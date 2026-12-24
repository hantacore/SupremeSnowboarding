#!/usr/bin/env python3
"""Genere web/lib/judge_cfg.js a partir des judge.txt du jeu d'origine (Levels/<Biome>/{HALFPIPE,RAMP}/Easy et PRACTICE/Tracks/Easy).
Outil de developpement : le joueur n'en a pas besoin (le resultat est embarque dans le jeu)."""
import re,json,sys,os
SRC=sys.argv[1] if len(sys.argv)>1 else '/home/claude/work/data/Data_cleared/Levels'
MAP={'forest_pipe':'Forest/HALFPIPE/Easy','village_pipe':'Village/HALFPIPE/Easy','alpine_pipe':'Alpine/HALFPIPE/Easy',
     'forest_ramp':'Forest/RAMP/Easy','village_ramp':'Village/RAMP/Easy','alpine_ramp':'Alpine/RAMP/Easy','practice':'PRACTICE/Tracks/Easy'}
def parse(t):
    out={};cur=None
    for ln in t.replace('\r','').split('\n'):
        ln=ln.split('//')[0].strip()
        if not ln or ln in('{',): continue
        if ln.startswith('}'): cur=None;continue
        m=re.match(r'^(\w+)\s*=\s*([-0-9.eE]+)\s*;',ln)
        if m and cur is not None: out[cur][m.group(1)]=float(m.group(2));continue
        if re.match(r'^\w+$',ln): cur=ln;out[cur]={}
    return out
res={k:parse(open(os.path.join(SRC,v,'judge.txt')).read()) for k,v in MAP.items()}
js='/* genere par tools/build_judge_cfg.py a partir des judge.txt du jeu d\'origine */\n(window.SB=window.SB||{levels:{}}).judgeCfg='+json.dumps(res,separators=(',',':'))+';\n'
open('web/lib/judge_cfg.js','w').write(js);print(len(js),'octets',list(res))
