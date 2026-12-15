"""Lecteur de fichiers .skl (Bone_Import::Sequence) de Supreme Snowboarding.
Format (little endian) : 'BONE\\0' int32 nbones float32 dt ; puis pour chaque os : 'SIGN\\0' nom\\0 parent\\0 int32 3 int32 b ; puis des cles de 7 float32
[temps, rx, ry, rz (euler, radians), px, py, pz (cm, repere du parent)] jusqu'au 'SIGN\\0' suivant / fin de fichier."""
import struct, collections
def load_skl(path):
    d = open(path, "rb").read(); assert d[:5] == b"BONE\0"
    nb, dt = struct.unpack_from("<If", d, 5); p = 13; bones = []
    for _ in range(nb):
        assert d[p:p+5] == b"SIGN\0", (path, p, d[p:p+8])
        p += 5; q = d.index(b"\0", p); name = d[p:q].decode(); p = q + 1
        q = d.index(b"\0", p); par = d[p:q].decode(); p = q + 1
        a, b = struct.unpack_from("<2i", d, p); p += 8
        e = d.find(b"SIGN\0", p); e = len(d) if e < 0 else e
        n = (e - p) // 28; assert (e - p) % 28 == 0, (path, name, e - p)
        keys = [struct.unpack_from("<7f", d, p + 28 * i) for i in range(n)]; p = e
        bones.append(dict(name=name, parent=par, a=a, b=b, keys=keys))
    return dict(n=nb, dt=dt, bones=bones)
