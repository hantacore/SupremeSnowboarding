#!/usr/bin/env node
/* Fusionne les modeles FM<idx> (build_fences.py, deja retournes par mirror_models.mjs) dans web/models/props.js et leurs textures dans ptex.js.
   Usage : node tools/merge_fences.mjs <props_FM.js> <ptex_FM.js> web/models */
import fs from "fs";
const [pf, tf, dir] = process.argv.slice(2);
const span = (s, from) => { let i = s.indexOf("{", from), d = 0, str = false; const st = i; for (; i < s.length; i++) { const c = s[i]; if (str) { if (c === "\\") i++; else if (c === '"') str = false; continue; } if (c === '"') str = true; else if (c === "{") d++; else if (c === "}" && --d === 0) return [st, i + 1]; } throw new Error("accolade"); };
const load = (f, key) => { const s = fs.readFileSync(f, "utf8"), k = s.indexOf(key + "="), [a, b] = span(s, k); return { s, a, b, o: JSON.parse(s.slice(a, b)) }; };
const P = load(dir + "/props.js", "models"), N = load(pf, "models");
let n = 0; for (const k in N.o) if (/^(FM\d+|Tolppa)$/.test(k)) { const m = N.o[k]; if (k !== "Tolppa") m.cc = []; P.o[k] = m; n++; }
fs.writeFileSync(dir + "/props.js", P.s.slice(0, P.a) + JSON.stringify(P.o) + P.s.slice(P.b));
const T = load(dir + "/ptex.js", "ptex"), U = load(tf, "ptex"); let nt = 0;
for (const k in U.o) if (!(k in T.o)) { T.o[k] = U.o[k]; nt++; }
fs.writeFileSync(dir + "/ptex.js", T.s.slice(0, T.a) + JSON.stringify(T.o) + T.s.slice(T.b));
console.log(n, "modeles,", nt, "textures ajoutes");
