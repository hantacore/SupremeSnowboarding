// Outil (v242) : decharge un FBX en JSON (sommets en metres, repere monde, UV) pour tools/build_shop.py.
// Usage : mkdir /tmp/fbxc && cd /tmp/fbxc && npm i three@0.160 && cp <repo>/tools/fbx_dump.mjs . && node fbx_dump.mjs <fichier.fbx> <sortie.json>
import fs from 'fs';
import * as THREE from 'three';
import {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js';
globalThis.self=globalThis;globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
const buf=fs.readFileSync(process.argv[2]);
const g=new FBXLoader().parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length),'');
g.updateMatrixWorld(true);const out=[];
g.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,u=o.geometry.attributes.uv,P=[],U=[];const v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);P.push(v.x*0.01,v.y*0.01,v.z*0.01);U.push(u.getX(i),u.getY(i));}
  out.push({name:o.name,mat:o.material.name,P,U});});
fs.writeFileSync(process.argv[3],JSON.stringify(out));console.log(out.map(m=>m.name+':'+m.P.length/9));
