// Ecrit web/lib/version.js a partir de la premiere entree de CHANGELOG.md ("## v21 (15/12/2026)").
// Source unique de la version : le CHANGELOG. Lance automatiquement avant chaque commit (tools/hooks/pre-commit).
import fs from "node:fs";
const root = new URL("..", import.meta.url).pathname;
const m = fs.readFileSync(root + "CHANGELOG.md", "utf8").match(/^## v(\d+)\s*\(([^)]*)\)/m);
if (!m) { console.error("CHANGELOG.md : aucune entree '## vN (date)'"); process.exit(1); }
const js = `/* GENERE par tools/stamp_version.mjs depuis CHANGELOG.md - ne pas modifier a la main. */
window.SB=window.SB||{levels:{}};SB.version=${JSON.stringify(m[1])};SB.date=${JSON.stringify(m[2])};
(function(){var t=function(){var v="v"+SB.version+" \\u00b7 "+SB.date;document.title="Supreme Snowboarding - proto web "+v;var e=document.getElementById("ver");if(e)e.textContent="proto web "+v;};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",t);else t();addEventListener("load",t);})();
`;
const f = root + "web/lib/version.js";
if (!fs.existsSync(f) || fs.readFileSync(f, "utf8") !== js) fs.writeFileSync(f, js);
console.log("version v" + m[1] + " (" + m[2] + ")");
