"""Variante de build_anims.py : exporte seulement les .skl que le jeu n'utilise pas (web/extras/models/anims_unmapped.js). Usage : Data_cleared web/extras/models (lit web/extras/models/anims.js ... voir --prev)
Exporte les animations .skl du surfeur (jeux Bone_Player_1 / Bone_Player_2) en models/anims.js.
Convention validee : rotation locale R = Rz(c)·Ry(b)·Rx(a) (angles .skl en radians, Max Z-haut), positions en cm dans le repere du parent."""
import sys, os, re, glob, json, base64, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sklib import load_skl
ROOT = sys.argv[1]; OUT = sys.argv[2]            # Data_cleared , models
CH = os.path.join(ROOT, "Characters")
def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def ci(d, name):
    for e in os.listdir(d):
        if e.lower() == name.lower(): return os.path.join(d, e)
def M(ax, a):
    c, s = np.cos(a), np.sin(a)
    return {'x': np.array([[1,0,0],[0,c,-s],[0,s,c]]), 'y': np.array([[c,0,s],[0,1,0],[-s,0,c]]), 'z': np.array([[c,-s,0],[s,c,0],[0,0,1]])}[ax]
def quat(R):
    t = np.trace(R)
    if t > 0:
        s = np.sqrt(t + 1) * 2; q = [(R[2,1]-R[1,2])/s, (R[0,2]-R[2,0])/s, (R[1,0]-R[0,1])/s, s/4]
    elif R[0,0] > R[1,1] and R[0,0] > R[2,2]:
        s = np.sqrt(1 + R[0,0] - R[1,1] - R[2,2]) * 2; q = [s/4, (R[0,1]+R[1,0])/s, (R[0,2]+R[2,0])/s, (R[2,1]-R[1,2])/s]
    elif R[1,1] > R[2,2]:
        s = np.sqrt(1 + R[1,1] - R[0,0] - R[2,2]) * 2; q = [(R[0,1]+R[1,0])/s, s/4, (R[1,2]+R[2,1])/s, (R[0,2]-R[2,0])/s]
    else:
        s = np.sqrt(1 + R[2,2] - R[0,0] - R[1,1]) * 2; q = [(R[0,2]+R[2,0])/s, (R[1,2]+R[2,1])/s, s/4, (R[1,0]-R[0,1])/s]
    q = np.array(q); return q / np.linalg.norm(q)          # x,y,z,w
out = {}
for setn, cfgname, dirname in ((1, "plrbnecnf_1.txt", "Bone_Player_1"), (2, "plrbnecnf_2.txt", "Bone_Player_2")):
    txt = open(ci(CH, cfgname), encoding="latin1").read()
    seqs = []
    for m in re.finditer(r'seq\s*\{([^}]*)\}', txt):
        b = m.group(1); h = re.search(r'handle\s*=\s*"([^"]+)"', b); f = re.search(r'filename\s*=\s*"([^"]+)"', b); bp = re.search(r'break_point\s*=\s*([0-9.]+)', b)
        if h and f: seqs.append((h.group(1), os.path.basename(f.group(1).replace("\\", "/")), float(bp.group(1)) if bp else None))
    seqs.append(("base", "turn_base.skl", None))
    D = ci(CH, dirname); clips = {}; ref = None
    def build(sk, ref, scale=None, restP=None):
        byn = {b["name"]: b for b in sk["bones"]}
        nf = max(len(b["keys"]) for b in sk["bones"]); n = len(ref["bones"]); Q = np.zeros((nf, n, 4)); P = np.zeros((nf, n, 3))
        for j, rb in enumerate(ref["bones"]):
            b = byn.get(rb["name"])
            for f in range(nf):
                if b is None: k = rb["keys"][0]
                else: k = b["keys"][min(f, len(b["keys"]) - 1)]
                Q[f, j] = quat(M('z', k[3]) @ M('y', k[2]) @ M('x', k[1])); P[f, j] = k[4:7]
                if scale is not None:   # retargetage : positions du squelette cible, sauf la racine (mise a l'echelle)
                    P[f, j] = P[f, j] * scale if rb["parent"] not in names0 else restP[j]
            for f in range(1, nf):
                if Q[f, j] @ Q[f - 1, j] < 0: Q[f, j] *= -1
        return Q, P
    names0 = set()
    for h, fn, bp in seqs:
        p = ci(D, fn)
        if not p: print("  absent", setn, h, fn); continue
        sk = load_skl(p)
        if ref is None: ref = sk
        Q, P = build(sk, ref); clips[h] = dict(Q=Q, P=P, bp=bp, file=fn)
    # clips supplementaires (non references par plrbnecnf_x) : (handle, dossier, fichier, break_point)
    ref = load_skl(ci(D, "turn_base.skl")); rest = np.array([b["keys"][0][4:7] for b in ref["bones"]]); rn = [b["name"] for b in ref["bones"]]
    def leg(sk):
        by = {b["name"]: np.linalg.norm(b["keys"][0][4:7]) for b in sk["bones"]}; return by["Bip01 L Thigh"] + by["Bip01 L Calf"] + by["Bip01 L Foot"]
    def retarget(sk, srcdir):
        sk0 = load_skl(ci(ci(CH, srcdir), "turn_base.skl")); b0 = {b["name"]: b for b in sk0["bones"]}; r = leg(ref) / leg(sk0)
        # racine : position source mise a l'echelle ; autres os : repos de la cible ; rotations : delta par rapport a la pose de base de chaque squelette
        byn = {b["name"]: b for b in sk["bones"]}; nf = max(len(b["keys"]) for b in sk["bones"]); Q = np.zeros((nf, len(rn), 4)); P = np.zeros((nf, len(rn), 3))
        for j, rb in enumerate(ref["bones"]):
            b = byn.get(rb["name"])
            for f in range(nf):
                k = b["keys"][min(f, len(b["keys"]) - 1)] if b else rb["keys"][0]
                R0f = M('z', k[3]) @ M('y', k[2]) @ M('x', k[1]); kb = b0[rb["name"]]["keys"][0] if rb["name"] in b0 else rb["keys"][0]
                R0b = M('z', kb[3]) @ M('y', kb[2]) @ M('x', kb[1]); kt = rb["keys"][0]; Rtb = M('z', kt[3]) @ M('y', kt[2]) @ M('x', kt[1])
                Q[f, j] = quat(Rtb @ R0b.T @ R0f)
                P[f, j] = np.array(k[4:7]) * r if rb["name"] == "Bip01" else rest[j]
            for f in range(1, nf):
                if Q[f, j] @ Q[f - 1, j] < 0: Q[f, j] *= -1
        return Q, P
    ALL = [dirname] + [d for d in ("Bone_Player_1", "Bone_Player_2", "Bone_Player") if d != dirname]
    # (handle, fichier, break_point, dossier source impose ou None = le dossier du jeu, sinon le premier dossier qui contient le fichier)
    for h, fn, bp, src in (("method1", "method1.skl", .55, None), ("tailgrab1", "tailgrab1.skl", .55, None),
                           ("z_indy_nosebone1", "indy_nosebone1.skl", .6, "Bone_Player"), ("z_indy_nosebone2", "indy_nosebone2.skl", .6, "Bone_Player"),
                           ("jump_ollie1", "jump_ollie1.skl", None, None), ("jump_prepare", "jump_prepare.skl", None, None), ("mellon2", "mellon2.skl", .55, None)):
        sd = src or next((d for d in ALL if ci(ci(CH, d), fn)), None)
        if not sd: print("  absent", h); continue
        sk = load_skl(ci(ci(CH, sd), fn))
        if sd == dirname: Q, P = build(sk, ref)
        else: Q, P = retarget(sk, sd); print("  retarget", setn, h, "<-", sd)
        clips[h] = dict(Q=Q, P=P, bp=bp, file=fn)
    have = {c["file"].lower() for c in clips.values()}; extra = {}
    for sd in ALL:
        for fn in sorted(os.listdir(ci(CH, sd))):
            if not fn.lower().endswith(".skl") or fn.lower() in have or fn.lower() in extra: continue
            extra[fn.lower()] = (fn, sd)
    UN = {}
    for fl, (fn, sd) in extra.items():
        sk = load_skl(ci(ci(CH, sd), fn)); h = os.path.splitext(fn)[0]
        try:
            Q, P = build(sk, ref) if sd == dirname else retarget(sk, sd)
        except Exception as e: print("  echec", h, e); continue
        UN[h] = dict(Q=Q, P=P, bp=None, file=fn, src=sd)
    ref = load_skl(ci(D, "turn_base.skl"))
    names = [b["name"] for b in ref["bones"]]; par = [names.index(b["parent"]) if b["parent"] in names else -1 for b in ref["bones"]]
    base = clips["base"]["P"][0]
    prev = json.loads(open("/home/claude/supremesnowboarding/web/models/anims.js").read().split(").anims=",1)[1].rstrip(";"))[str(setn)]
    vb = prev["vb"]; assert prev["bones"] == names
    ent = {}
    for h, c in UN.items():
        Qi = np.round(c["Q"] * 32767).astype(np.int16); Pi = np.clip(np.round(c["P"][:, vb] * 32), -32767, 32767).astype(np.int16)
        ent[h] = dict(f=int(c["Q"].shape[0]), bp=None, q=b64(Qi), p=b64(Pi), src=c["src"])
    out[str(setn)] = ent
    print("set", setn, len(ent), "clips non mappes")
js = "/* GENERE par tools/build_anims_unmapped.py : animations d'origine non reprises par le jeu (consultation dans l'editeur d'animations) */\n(window.SB=window.SB||{levels:{}}).animsExtra=" + json.dumps(out, separators=(",", ":")) + ";"
open(os.path.join(OUT, "anims_unmapped.js"), "w").write(js); print("anims_unmapped.js", len(js) // 1024, "Ko")
