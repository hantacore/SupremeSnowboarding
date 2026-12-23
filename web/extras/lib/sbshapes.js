/* sbshapes.js : formes de terrain de l'editeur (half-pipe, quarter-pipe, kicker) : geometrie partagee entre l'editeur (sculpture du relief)
   et le jeu (murs invisibles de tricks). Une forme : {t:"pipe"|"quarter"|"kicker", a:[x,z], b:[x,z], w, h, r, side, y0, y1}
   a->b = axe (sens de la descente pour un kicker) ; w = largeur du fond (pipe, quarter) ou du kicker ; h = hauteur ; r = rayon de la courbe ; side = cote du mur (quarter) ;
   y0 / y1 = altitude du fond en a et b (relief sous la forme : pente reguliere). */
(function(){const SB=window.SB=window.SB||{levels:{}};
function frame(s){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],len=Math.hypot(dx,dz)||1,tx=dx/len,tz=dz/len;return {len,tx,tz,nx:-tz,nz:tx};}
const R_=s=>Math.max(0.5,s.r||s.h);
/* distance horizontale entre le pied de la paroi et son sommet (arc de cercle de rayon r, puis pente raide si h>r) */
function qTop(r,h){r=Math.max(0.5,r);return h<=r?Math.sqrt(Math.max(0,r*r-(r-h)*(r-h))):r+(h-r)/3;}
function wallY(q,r,h){r=Math.max(0.5,r);if(q<=0)return 0;if(q<r){const y=r-Math.sqrt(Math.max(0,r*r-q*q));return Math.min(y,h);}return Math.min(h,r+(q-r)*3);}
/* hauteur relative au fond selon la coordonnee laterale u (0 = axe) */
function lat(s,u){if(s.t==="pipe")return wallY(Math.abs(u)-s.w/2,R_(s),s.h);if(s.t==="quarter")return wallY(u*(s.side||1),R_(s),s.h);return 0;}
/* [u du sommet, signe] de chaque mur */
function ledges(s){const qt=qTop(R_(s),s.h);if(s.t==="pipe")return [[-(s.w/2+qt),-1],[s.w/2+qt,1]];if(s.t==="quarter"){const sg=s.side||1;return [[sg*qt,sg]];}return [];}
function base(s,t){const f=frame(s);return s.y0+(s.y1-s.y0)*Math.max(0,Math.min(1,t/f.len));}
/* murs : un tableau de points [x,z,nx,nz,y] par cote (normale sortante) */
function walls(s){const f=frame(s),n=Math.max(2,Math.ceil(f.len/2)),res=[];
  for(const [u,sg] of ledges(s)){const pts=[];for(let k=0;k<=n;k++){const t=f.len*k/n;pts.push([s.a[0]+f.tx*t+f.nx*u,s.a[1]+f.tz*t+f.nz*u,f.nx*sg,f.nz*sg,base(s,t)+s.h]);}res.push(pts);}
  return res;}
const sm=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
SB.shape={frame,lat,qTop,wallY,ledges,base,walls,sm,R_};
})();
