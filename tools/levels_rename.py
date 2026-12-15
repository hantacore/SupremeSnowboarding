"""Renomme les cartes de chaque niveau avec des noms lisibles (voir docs/CARTES.md). Outil de conversion : le joueur n'en a pas besoin."""
import json,os,glob,sys
M={"height.png":"relief.png","splat.png":"sol_materiaux.png","mask.png":"sol_zone_materiaux.png","pw.png":"sol_poudreuse.png","sh.png":"ombres_jour_coucher_nuit.png","shc.png":"ombres_nuageux.png","ice.png":"jeu_glace.png","snowpw.png":"jeu_poudreuse.png"}
for d in sorted(glob.glob("levels/*/")):
    jp=d+"level.json";J=json.load(open(jp))
    for k,v in M.items():
        if os.path.exists(d+k):os.rename(d+k,d+v)
    for f in os.listdir(d):
        if f.startswith("pop_") and f.endswith(".png"):os.rename(d+f,d+"densite_"+f[4:])
    if J.get("ground"):J["ground"]["files"]={k:M.get(v,v) for k,v in J["ground"]["files"].items()}
    if J.get("snow"):J["snow"]["ice"]=M.get(J["snow"]["ice"],J["snow"]["ice"]);J["snow"]["pw"]=M.get(J["snow"]["pw"],J["snow"]["pw"])
    for l in (J.get("pop") or {}).get("layers",[]):
        if l.get("map","").startswith("pop_"):l["map"]="densite_"+l["map"][4:]
    json.dump(J,open(jp,"w"),separators=(",",":"))
    print(d,sorted(os.listdir(d)))
