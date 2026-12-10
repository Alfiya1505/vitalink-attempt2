import {XY,PAIRS,R,nodeLabel,route} from './src/netlayout.js';
const ids=Object.keys(XY),hit=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h,inR=(p,r)=>p[0]>r.x-4&&p[0]<r.x+r.w+4&&p[1]>r.y-4&&p[1]<r.y+r.h+4;
let bad=0;const chk=(c,m)=>{if(!c){bad++;console.log('FAIL',m)}};
for(const rec of [false,true])for(const rev of [false,true]){
 const rs=PAIRS.map(([a,b])=>({k:a+b,...route(a,b,{rec,rev,text:'327 Insulin Glargine · 45 min'})}));
 rs.forEach(r=>{r.pts.forEach(p=>{ids.forEach(i=>{chk(Math.hypot(p[0]-XY[i][0],p[1]-XY[i][1])>R+4,`route ${r.k} crosses node ${i}`);chk(!inR(p,nodeLabel(i)),`route ${r.k} crosses label of ${i}`)})});
  ids.forEach(i=>{const n=nodeLabel(i);chk(!hit(r.label,n),`route label ${r.k} overlaps node label ${i}`);chk(Math.hypot(r.label.cx-XY[i][0],r.label.cy-XY[i][1])>R+r.label.w/2*0+R,`route label ${r.k} on node ${i}`)})});
 for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++)chk(!hit(rs[i].label,rs[j].label),`labels ${rs[i].k}/${rs[j].k} overlap (rec=${rec})`)}
for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)chk(!hit(nodeLabel(ids[i]),nodeLabel(ids[j]))&&Math.hypot(XY[ids[i]][0]-XY[ids[j]][0],XY[ids[i]][1]-XY[ids[j]][1])>300,`nodes ${ids[i]}/${ids[j]} too close`);
console.log(bad?`${bad} geometry problems`:'network geometry: no overlaps (all 6 routes, plain + recommended, both directions)');process.exit(bad?1:0);
