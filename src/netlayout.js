// Pure geometry for the Network Explorer map (testable without a browser).
export const W=1000,H=640,R=44;
export const XY={LL:[180,150],MC:[820,170],SM:[230,490],CG:[780,490]};
export const PAIRS=[['CG','SM'],['CG','LL'],['CG','MC'],['SM','LL'],['SM','MC'],['LL','MC']];
const TP={'CG-LL':.3,'SM-MC':.3};
export const nodeLabel=id=>{const [x,y]=XY[id];return {x:x-125,y:y<320?y-R-58:y+R+10,w:250,h:48}};
const q=(a,c,b,t)=>[(1-t)**2*a[0]+2*(1-t)*t*c[0]+t*t*b[0],(1-t)**2*a[1]+2*(1-t)*t*c[1]+t*t*b[1]];
const cut=(p,o,r)=>{const d=Math.hypot(o[0]-p[0],o[1]-p[1]);return [p[0]+(o[0]-p[0])*r/d,p[1]+(o[1]-p[1])*r/d]};
export function route(a,b,{rec=false,text='',rev=false}={}){
 const A=XY[a],B=XY[b],dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy),off=rec?60:0,c=[(A[0]+B[0])/2-dy/L*off,(A[1]+B[1])/2+dx/L*off];
 const [P,Q]=rev?[B,A]:[A,B],S=cut(P,c,R+8),E=cut(Q,c,R+16);
 const lp=q(A,c,B,TP[a+'-'+b]??.5),w=rec?text.length*7+22:64;
 const pts=[];for(let t=0;t<=1;t+=.04)pts.push(q(S,c,E,t));
 return {d:`M${S[0]} ${S[1]}Q${c[0]} ${c[1]} ${E[0]} ${E[1]}`,label:{x:lp[0]-w/2,y:lp[1]-12,w,h:24,cx:lp[0],cy:lp[1]},pts}}
