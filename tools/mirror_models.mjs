#!/usr/bin/env node
/* Retourne x dans les modeles statiques (decor, arbres, remontees) : x' = -x.
   Voir docs/REVERSE_ENGINEERING.md 9.17 : les modeles etaient convertis par (x, z, y), une reflexion ; on remet l'orientation d'origine.
   Par modele : sommets p (Int16, cm), indices i (deux sommets echanges par triangle pour garder la face avant), UV par coin de face (memes coins echanges),
   cercles de collision cc, boite b, emprise fp, centre ctr. Un modele deja retourne porte mirrored:1 (pas de double application).
   Usage : node tools/mirror_models.mjs web/models/props.js web/models/trees2.js ... */
import fs from "fs";

const swapCorners = (buf, perFace, n, size) => {   /* echange les coins 1 et 2 de chaque face dans un tableau a perFace valeurs par face */
  const out = Buffer.from(buf), w = size, k = perFace / 3;   /* valeurs par coin */
  for (let f = 0; f < n; f++) {
    const a = f * perFace * w + k * w, b = f * perFace * w + 2 * k * w;
    for (let j = 0; j < k * w; j++) { const t = out[a + j]; out[a + j] = out[b + j]; out[b + j] = t; }
  }
  return out;
};

function mirrorModel(m) {
  if (m.mirrored) return false;
  const p = Buffer.from(m.p, "base64"), pi = new Int16Array(p.buffer, p.byteOffset, p.length / 2);
  for (let k = 0; k < pi.length; k += 3) pi[k] = -pi[k];
  m.p = Buffer.from(pi.buffer, pi.byteOffset, pi.byteLength).toString("base64");
  m.i = swapCorners(Buffer.from(m.i, "base64"), 3, m.n, 2).toString("base64");
  if (m.uv) m.uv = swapCorners(Buffer.from(m.uv, "base64"), 6, m.n, 2).toString("base64");
  if (m.cc) m.cc = m.cc.map(c => [+(-c[0]).toFixed(4), c[1], c[2]]);
  if (m.b) m.b = [+(-m.b[3]).toFixed(4), m.b[1], m.b[2], +(-m.b[0]).toFixed(4), m.b[4], m.b[5]];
  if (m.fp) m.fp = [+(-m.fp[2]).toFixed(4), m.fp[1], +(-m.fp[0]).toFixed(4), m.fp[3]];
  if (m.ctr) m.ctr = [+(-m.ctr[0]).toFixed(4), m.ctr[1]];
  if (m.flipU) delete m.flipU;
  m.mirrored = 1;
  return true;
}

/* bloc {...} equilibre qui suit "models=" ou "Object.assign(S.models," (chaines JSON ignorees) */
function span(s, from) {
  let i = s.indexOf("{", from), d = 0, str = false;
  const st = i;
  for (; i < s.length; i++) {
    const c = s[i];
    if (str) { if (c === "\\") i++; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === "{") d++; else if (c === "}" && --d === 0) return [st, i + 1];
  }
  throw new Error("accolade non fermee");
}

for (const f of process.argv.slice(2)) {
  let s = fs.readFileSync(f, "utf8"), n = 0, pos = 0;
  for (;;) {
    const re = /models[=,]/g; re.lastIndex = pos; const mt = re.exec(s); if (!mt) break; const k = mt.index;
    const [a, b] = span(s, k), M = JSON.parse(s.slice(a, b));
    for (const key in M) if (mirrorModel(M[key])) n++;
    const t = JSON.stringify(M); s = s.slice(0, a) + t + s.slice(b); pos = a + t.length;
  }
  fs.writeFileSync(f, s);
  console.log(f, n, "modeles retournes");
}
