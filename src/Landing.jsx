import {useRef,useEffect,useState,useMemo} from 'react';
import * as THREE from 'three';
import {Canvas,useFrame} from '@react-three/fiber';
import {gsap} from 'gsap';import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {fresh,reducer} from './store.js';import {analyze,redistribute} from './engine.js';
gsap.registerPlugin(ScrollTrigger);
const POS={HUB:[0,0,0],CG:[-5.5,0,-2],SM:[5.5,0,-2.5],LL:[-4,0,5],MC:[4.5,0,4.5]};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*Math.min(1,Math.max(0,t)));
const KF=[[0,[0,.8,0],[9,9,15]],[.17,POS.CG,[-11,4.5,5]],[.34,POS.SM,[11,4.5,3]],[.52,[0,.5,0],[0,6,11]],[.72,[0,.8,0],[-3,4,9]],[.88,POS.CG,[-10,5,6]],[1,[0,.8,0],[13,9,13]]];
const ease=t=>t*t*(3-2*t);
function cam(p){let i=0;while(i<KF.length-2&&p>KF[i+1][0])i++;const [p0,t0,c0]=KF[i],[p1,t1,c1]=KF[i+1],k=ease(Math.min(1,Math.max(0,(p-p0)/(p1-p0))));return [mix(t0,t1,k),mix(c0,c1,k)]}
const Wins=({w,h,d,cols=4,rows=6})=>{const a=[];for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)a.push(<mesh key={r+'-'+c} position={[(c+.5)/cols*w*.86-w*.43,.3+(r+.5)/rows*(h-.6),d/2+.012]}><planeGeometry args={[w*.14,.15]}/><meshBasicMaterial color={(r*7+c*3)%5?'#F3D79A':'#2B3D37'}/></mesh>);return <>{a}</>};
const Face=p=><><Wins {...p}/><group rotation={[0,Math.PI,0]}><Wins {...p}/></group></>;
const Cross=({y,s=1})=><group position={[0,y,0]} scale={s}><mesh><boxGeometry args={[.7,.18,.18]}/><meshBasicMaterial color="#F4EBD8"/></mesh><mesh><boxGeometry args={[.18,.7,.18]}/><meshBasicMaterial color="#F4EBD8"/></mesh></group>;
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.75,...o});
function Bldg({id,mat}){const [x,,z]=POS[id],pod=useMemo(()=>std('#C9BFA5'),[]),dark=useMemo(()=>std('#2A2A26'),[]),glass=useMemo(()=>std('#7FA39A',{transparent:true,opacity:.55,roughness:.1,metalness:.4}),[]);
 return <group position={[x,0,z]}>
  {id==='CG'&&<><mesh position={[0,.35,0]} material={pod}><boxGeometry args={[3.2,.7,2.4]}/></mesh>
   <group position={[-.5,.7,0]}><mesh position={[0,1.5,0]} material={mat}><boxGeometry args={[1.6,3,1.4]}/></mesh><group position={[0,0,0]}><Face w={1.6} h={3} d={1.4} cols={5} rows={8}/></group><Cross y={3.2} s={.8}/></group>
   <mesh position={[1,.72,0]} rotation={[-Math.PI/2,0,0]} material={dark}><circleGeometry args={[.6,32]}/></mesh><mesh position={[1,.73,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.42,.5,32]}/><meshBasicMaterial color="#F4EBD8"/></mesh></>}
  {id==='SM'&&<><mesh position={[0,.55,0]} material={mat}><boxGeometry args={[3,1.1,1.5]}/></mesh><Face w={3} h={1.1} d={1.5} cols={8} rows={2}/>
   <mesh position={[0,1.5,0]} material={glass}><cylinderGeometry args={[.9,.9,.8,24]}/></mesh><mesh position={[0,1.95,0]} material={dark}><cylinderGeometry args={[1,1,.08,24]}/></mesh><Cross y={2.3} s={.6}/></>}
  {id==='LL'&&[[1,1.1,0],[.8,.9,2.2],[.6,.7,3.5]].map(([r,h,y],i)=><mesh key={i} position={[0,y+h/2*(i?0:1)+(i?h/2:0),0]} material={i?pod:mat}><cylinderGeometry args={[r,r+.15,h*2.0/(i?2:1),10]}/></mesh>)}
  {id==='LL'&&<mesh position={[0,4.6,0]} material={dark}><cylinderGeometry args={[.03,.03,1.4,6]}/></mesh>}
  {id==='MC'&&<><mesh position={[-.7,.7,0]} material={mat}><boxGeometry args={[1.3,1.4,1.5]}/></mesh><mesh position={[.8,.5,0]} material={pod}><boxGeometry args={[1.5,1,1.3]}/></mesh><Face w={1.3} h={1.4} d={1.5} cols={4} rows={3}/>
   <mesh position={[.8,1.35,0]} material={dark}><cylinderGeometry args={[.3,.3,.7,12]}/></mesh><Cross y={1.7} s={.5}/></>}</group>}
function Hub(){const m=useMemo(()=>std('#F4EBD8'),[]),d=useMemo(()=>std('#2A2A26'),[]),g=useMemo(()=>std('#F5B33A'),[]),r=useRef();
 useFrame(({clock})=>{r.current.rotation.y=clock.elapsedTime*.5});
 return <group><mesh position={[0,.5,0]} material={m}><boxGeometry args={[3,1,2]}/></mesh>
  {[-1.1,-.55,0,.55,1.1].map(x=><mesh key={x} position={[x,1.08,0]} material={m}><boxGeometry args={[.45,.16,2.04]}/></mesh>)}
  {[-1,0,1].map(x=><mesh key={x} position={[x,.35,1.02]} material={d}><boxGeometry args={[.7,.7,.06]}/></mesh>)}
  {[[-1.6,.2],[-1.6,.6],[1.7,.2],[1.7,.55]].map(([x,y],i)=><mesh key={i} position={[x,y,1.3-i%2*.6]} material={g}><boxGeometry args={[.45,.35,.45]}/></mesh>)}
  <mesh ref={r} position={[0,1.6,0]}><torusGeometry args={[.5,.03,8,32]}/><meshBasicMaterial color="#F5B33A"/></mesh></group>}
const Road=({k})=>{const [x,,z]=POS[k],len=Math.hypot(x,z),a=Math.atan2(x,z);return <mesh position={[x/2,.02,z/2]} rotation={[0,a,0]}><boxGeometry args={[.55,.03,len]}/><meshStandardMaterial color="#25332E"/></mesh>};
function Van({k,sp,off}){const r=useRef(),[x,,z]=POS[k],a=Math.atan2(x,z);
 useFrame(({clock})=>{const t=(clock.elapsedTime*sp+off)%1,u=t<.5?t*2:2-t*2,s=t<.5?1:-1;r.current.position.set(x*u+Math.cos(a)*.14*s,.2,z*u-Math.sin(a)*.14*s);r.current.rotation.y=a+(t<.5?0:Math.PI)});
 return <group ref={r}><mesh><boxGeometry args={[.22,.2,.4]}/><meshStandardMaterial color="#F4EBD8"/></mesh><mesh position={[0,-.03,.24]}><boxGeometry args={[.2,.14,.12]}/><meshStandardMaterial color="#F5B33A"/></mesh></group>}
function Scene({prog}){
 const cg=useMemo(()=>std('#D63A22'),[]),sm=useMemo(()=>std('#1E8A5E'),[]),ll=useMemo(()=>std('#6B665B'),[]),mc=useMemo(()=>std('#8A7A55'),[]);
 const pk=useRef(),ring=useRef(),beam=useRef(),dust=useMemo(()=>{const a=new Float32Array(900);for(let i=0;i<900;i+=3){const r=4+Math.random()*16,t=Math.random()*6.28;a[i]=Math.cos(t)*r;a[i+1]=.5+Math.random()*8;a[i+2]=Math.sin(t)*r}return a},[]);
 useFrame(({camera,clock})=>{const p=prog.current,[t,c]=cam(p);camera.position.lerp(new THREE.Vector3(...c),.07);const look=new THREE.Vector3(...t);camera.userData.l=(camera.userData.l||look.clone()).lerp(look,.07);camera.lookAt(camera.userData.l);
  cg.color.set(p<.5?'#D63A22':p<.8?'#E69A0E':'#1E8A5E');sm.color.set(p>.25&&p<.5?'#F5B33A':'#1E8A5E');
  ring.current.visible=p>.25&&p<.5;ring.current.scale.setScalar(1+.12*Math.sin(clock.elapsedTime*4));
  beam.current.material.color.set(p<.5?'#D63A22':'#1E8A5E');beam.current.material.opacity=(p<.5?.3+.15*Math.sin(clock.elapsedTime*5):p<.9?.18:.08);
  const q=(p-.5)/.3;pk.current.visible=q>0&&q<1;if(pk.current.visible){const w=q<.5?mix(POS.SM,POS.HUB,q*2):mix(POS.HUB,POS.CG,(q-.5)*2);pk.current.position.set(w[0],.9+Math.sin(q*Math.PI)*1.1,w[2])}});
 return <><color attach="background" args={['#07211C']}/><fog attach="fog" args={['#07211C',16,40]}/>
  <ambientLight intensity={.45}/><directionalLight position={[8,12,5]} intensity={1.3} color="#FFE2B0"/><pointLight position={[0,3,0]} intensity={8} distance={9} color="#F5B33A"/>
  <mesh rotation={[-Math.PI/2,0,0]}><circleGeometry args={[16,64]}/><meshStandardMaterial color="#17291F"/></mesh><hemisphereLight args={['#FFE9C4','#0B3D33',.55]}/>
  <points><bufferGeometry><bufferAttribute attach="attributes-position" count={300} array={dust} itemSize={3}/></bufferGeometry><pointsMaterial size={.06} color="#F5B33A" transparent opacity={.6}/></points>
  {['CG','SM','LL','MC'].map(k=><Road key={k} k={k}/>)}<Hub/>
  <Bldg id="CG" mat={cg}/><Bldg id="SM" mat={sm}/><Bldg id="LL" mat={ll}/><Bldg id="MC" mat={mc}/>
  {['CG','SM','LL','MC'].map((k,i)=><Van key={k} k={k} sp={.07+i*.015} off={i*.27}/>)}
  <mesh ref={beam} position={[POS.CG[0]-.5,4,POS.CG[2]]}><cylinderGeometry args={[.5,.5,8,24,1,true]}/><meshBasicMaterial transparent side={THREE.DoubleSide} depthWrite={false}/></mesh>
  <mesh ref={ring} position={[POS.SM[0],.06,POS.SM[2]]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[2.2,2.4,48]}/><meshBasicMaterial color="#F5B33A"/></mesh>
  <mesh ref={pk}><boxGeometry args={[.4,.4,.4]}/><meshStandardMaterial color="#F5B33A" emissive="#F5B33A" emissiveIntensity={.8}/></mesh></>}
export default function Landing({onEnter}){
 const wrap=useRef(),prog=useRef(0),[ch,setCh]=useState(0);
 const gl=useMemo(()=>{try{return !!document.createElement('canvas').getContext('webgl')}catch{return false}},[]);
 const f=useMemo(()=>{const s0=fresh(),rows=analyze(s0),i=rows.find(r=>r.f==='CG'&&r.m==='INS'),sm=rows.find(r=>r.f==='SM'&&r.m==='INS'),rec=redistribute(s0,rows).find(r=>r.to==='CG'&&r.m==='INS');
  const s1=reducer(reducer(s0,{type:'approve',rec}),{type:'complete',id:'T1'}),a=analyze(s1).find(r=>r.f==='CG'&&r.m==='INS');
  return {b:i.days.toFixed(1),lead:i.lead,sm:sm.days.toFixed(0),q:rec.qty,mins:rec.mins,a:a.days.toFixed(1)}},[]);
 useEffect(()=>{const st=ScrollTrigger.create({trigger:wrap.current,start:'top top',end:'bottom bottom',scrub:.6,onUpdate:s=>{prog.current=s.progress;setCh(Math.min(5,Math.floor(s.progress*6)))}});return()=>st.kill()},[]);
 useEffect(()=>{gsap.fromTo('.chap > *',{y:36,opacity:0},{y:0,opacity:1,duration:.8,stagger:.09,ease:'power3.out'})},[ch]);
 const T=[0,['01 — Shortage forms',`City General holds ${f.b} days of insulin against a ${f.lead}-day resupply.`],['02 — Surplus, elsewhere',`Sunrise Medical Centre holds ${f.sm} days of the same medicine.`],['03 — A route opens',`${f.q} vials · ${f.mins} minutes · nearest-expiry batch checked for use-by.`],['04 — Medicine moves','Stock leaves the safe side of Sunrise and reaches City General before the stockout.'],['05 — Risk falls',`Insulin cover at City General: ${f.b} → ${f.a} days.`]];
 return <div ref={wrap} className="land"><div className="stage">
  {gl?<Canvas camera={{fov:40,position:[9,9,15]}} dpr={[1,1.5]}><Scene prog={prog}/></Canvas>:<div className="nogl">3D preview unavailable on this device.</div>}
  <header className="ltop"><div className="brand"><i/>VITALINK</div><button className="b gold" onClick={onEnter}>Enter workspace →</button></header>
  <ol className="rail" aria-hidden="true">{[0,1,2,3,4,5].map(i=><li key={i} className={i===ch?'on':''}/>)}</ol>
  <div className={"chap"+(ch===0?" hero":"")}>{ch===0?<><h1 className="wordmark">VITALINK</h1><p className="tag">The right medicine. The right place. Before it's needed.</p><h2 className="sub">Every medicine. Where it matters. Before it's needed.</h2><p className="copy">VITALINK connects healthcare facilities, anticipates medicine shortages and coordinates smarter supply decisions before patients are affected.</p>
   <div className="row"><button className="b gold" onClick={onEnter}>Explore VITALINK</button><button className="b ghost" onClick={()=>window.scrollTo({top:innerHeight*1.2,behavior:'smooth'})}>Discover how it works</button></div></>
   :<><p className="eyebrow">{T[ch][0]}</p><h2>{T[ch][1]}</h2>{ch===5&&<button className="b gold" onClick={onEnter}>Open the workspace</button>}</>}
   <small>Simulated data. Figures come from the same engine as the workspace.</small></div></div></div>}
