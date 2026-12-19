import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {El} from './PlanStudio';

/* A purpose-built, miniature CAD viewport for the factory plan —
   WebGL scene: orbit/pan/zoom, extruded elements, shadows, click-select,
   and live simulation layers (fan spin, footpath flow, heat glow, airflow). */

const mat=(c:string,r=.6,m=.25)=>new THREE.MeshStandardMaterial({color:new THREE.Color(c),roughness:r,metalness:m});
const glass=(c:string,o=.3)=>new THREE.MeshStandardMaterial({color:new THREE.Color(c),roughness:.15,metalness:.1,transparent:true,opacity:o});

function labelSprite(text:string):THREE.Sprite{
 const cv=document.createElement('canvas');cv.width=256;cv.height=64;const g=cv.getContext('2d')!;
 g.fillStyle='rgba(255,255,255,.92)';g.beginPath();g.roundRect(4,10,248,44,10);g.fill();
 g.fillStyle='#223129';g.font='700 26px Manrope,Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(text.slice(0,16),128,32);
 const t=new THREE.CanvasTexture(cv);t.anisotropy=4;
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));sp.scale.set(1.9,.48,1);return sp;
}

function seg(e:El,y=.02,h=.03,w=.2){ // line item -> flat box along its run
 const len=Math.hypot(e.w,e.d)||.001;const m=new THREE.Mesh(new THREE.BoxGeometry(len,h,w),new THREE.MeshStandardMaterial({color:new THREE.Color(e.color),roughness:.7,transparent:e.kind==='path',opacity:e.kind==='path'?.55:1}));
 m.position.set(e.x+e.w/2,y,e.y+e.d/2);m.rotation.y=-Math.atan2(e.d,e.w);m.userData.id=e.id;return m;
}

function build(e:El):THREE.Object3D{
 const g=new THREE.Group();g.userData.id=e.id;
 const M=(geo:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=true;q.receiveShadow=true;g.add(q);return q};
 const w=e.w,d=e.d,h=e.h;
 switch(e.kind){
  case 'room':{
   M(new THREE.BoxGeometry(w,.08,d),mat('#e8ede9',.9,0),0,-.04,0).receiveShadow=true;
   const wm=glass('#aebdb4',.16);
   [[w,.14,0,-d/2],[w,.14,0,d/2],[.14,d,-w/2,0],[.14,d,w/2,0]].forEach(([a,b,x,z])=>M(new THREE.BoxGeometry(a,h,b),wm,x,h/2,z).castShadow=false);
   break}
  case 'machine':{M(new THREE.BoxGeometry(w,h,d),mat(e.color,.55,.35),0,h/2,0);M(new THREE.BoxGeometry(w*.4,h*.22,d*.55),mat('#222e28',.4,.5),w*.2,h+h*.11,0);M(new THREE.CylinderGeometry(Math.min(w,d)*.18,Math.min(w,d)*.18,d*.8,20),mat('#2c3833',.45,.5),-w*.28,h*.42,0).rotation.x=Math.PI/2;break}
  case 'workstation':case 'bench':{M(new THREE.BoxGeometry(w,.09,d),mat(e.color,.7,.15),0,h-.05,0);[[-w/2+.08,-d/2+.08],[w/2-.08,-d/2+.08],[-w/2+.08,d/2-.08],[w/2-.08,d/2-.08]].forEach(([x,z])=>M(new THREE.BoxGeometry(.09,h,.09),mat('#4a5750',.6,.3),x,(h-.1)/2,z));M(new THREE.BoxGeometry(w*.5,.25,d*.5),mat('#5a5648',.8,.05),0,h+.12,0);break}
  case 'compressor':{M(new THREE.BoxGeometry(w,.25,d),mat('#3a4750',.5,.4),0,.13,0);const c=M(new THREE.CylinderGeometry(d*.4,d*.4,w*.85,20),mat(e.color,.45,.5),0,.25+d*.4,0);c.rotation.z=Math.PI/2;break}
  case 'tank':case 'silo':{const r=Math.min(w,d)/2;M(new THREE.CylinderGeometry(r,r,h,28),mat(e.color,.35,.55),0,h/2,0);const t=M(new THREE.CylinderGeometry(r*.2,r,r*.35,28),mat(sh(e.color,-25),.4,.5),0,h+r*.17,0);t.name='cap';break}
  case 'fan':{M(new THREE.BoxGeometry(w,.25,.18),mat('#5d6d77',.5,.4),0,h+.6,0);const ring=M(new THREE.TorusGeometry(Math.min(w,d)*.42,.05,10,26),mat('#3b4b55',.4,.55),0,h+.6,d*.12);const blades=new THREE.Group();blades.name='blades';blades.position.set(0,h+.6,d*.12);for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(Math.min(w,d)*.72,.09,.02),mat('#c9d4da',.35,.6));b.rotation.z=i*Math.PI/4;blades.add(b)}g.add(ring,blades);break}
  case 'blower':{M(new THREE.BoxGeometry(w,h*.7,d),mat(e.color,.5,.4),0,h*.35,0);M(new THREE.CylinderGeometry(d*.2,d*.2,w*.3,16),mat(sh(e.color,-20),.5,.4),w*.5,h*.7,0).rotation.z=Math.PI/2;break}
  case 'duct':M(new THREE.BoxGeometry(w,h||.35,d),glass(e.color,.75),0,(h||.35)/2+1.8,0);break;
  case 'beam':M(new THREE.BoxGeometry(w,Math.max(h,.22),d),mat(e.color,.45,.6),0,h+.4,0);break;
  case 'column':M(new THREE.BoxGeometry(w,h,d),mat(e.color,.45,.6),0,h/2,0);break;
  case 'door':case 'exit':{const p=M(new THREE.BoxGeometry(w,h,.1),e.kind==='exit'?new THREE.MeshStandardMaterial({color:new THREE.Color(e.color),emissive:new THREE.Color(e.color),emissiveIntensity:.35}):mat(e.color,.6,.1),0,h/2,0);p.name='door';break}
  case 'window':M(new THREE.BoxGeometry(w,h||1.1,.08),glass('#bfe0ee',.45),0,(h||1.1)/2+.9,0);break;
  case 'office':{M(new THREE.BoxGeometry(w,h,d),mat(e.color,.75,.05),0,h/2,0);M(new THREE.BoxGeometry(w*.9,h*.4,.06),glass('#bcd8e6',.5),0,h*.55,d/2+.03);break}
  case 'socket':M(new THREE.BoxGeometry(.28,.34,.1),mat('#f4f6f4',.4,.1),0,.5,0);break;
  case 'adaptor':M(new THREE.BoxGeometry(.2,.14,.16),mat(e.color,.5,.2),0,.4,0);break;
  case 'db':M(new THREE.BoxGeometry(w,h,d),mat(e.color,.4,.4),0,h/2+.5,0);break;
  case 'light':{const bulb=M(new THREE.SphereGeometry(.12,14,10),new THREE.MeshStandardMaterial({color:'#fff4cc',emissive:'#ffd76e',emissiveIntensity:1.4}),0,2.4,0);bulb.castShadow=false;break}
  case 'water':{M(new THREE.CylinderGeometry(.06,.06,h,10),mat('#cfd8de',.35,.7),0,h/2,0);M(new THREE.TorusGeometry(.12,.035,8,16,Math.PI),mat('#cfd8de',.35,.7),0,h,0);break}
  case 'ppe':{M(new THREE.BoxGeometry(w,.55,d),mat(e.color,.65,.1),0,.28,0);break}
  case 'sign':{M(new THREE.CylinderGeometry(.03,.03,1.5,8),mat('#7d8a93',.4,.6),0,.75,0);const p=M(new THREE.BoxGeometry(.55,.4,.03),new THREE.MeshStandardMaterial({color:new THREE.Color(e.color),emissive:new THREE.Color(e.color),emissiveIntensity:.25}),0,1.45,0);p.rotation.y=Math.PI/4;break}
  case 'arrow':{const s=new THREE.Shape();s.moveTo(0,.2);s.lineTo(w*.65,.2);s.lineTo(w*.65,0);s.lineTo(w,.3);s.lineTo(w*.65,.6);s.lineTo(w*.65,.4);s.lineTo(0,.4);const m2=new THREE.Mesh(new THREE.ShapeGeometry(s),new THREE.MeshBasicMaterial({color:new THREE.Color(e.color),side:THREE.DoubleSide}));m2.rotation.x=-Math.PI/2;m2.position.y=.03;m2.userData.id=e.id;g.add(m2);break}
  case 'wood':{for(let i=0;i<3;i++)M(new THREE.BoxGeometry(w,.22,d*.28),mat(sh(e.color,i*12-10),.8,0),0,.12+i*.24,-d/3+i*d/3);break}
  case 'roof':M(new THREE.BoxGeometry(w,.07,d),glass(e.color,.5),0,h+2.6,0);break;
  case 'temp':{const m2=M(new THREE.BoxGeometry(w,1.6,d),new THREE.MeshStandardMaterial({color:new THREE.Color(e.color),transparent:true,opacity:.12,roughness:.9}),0,.8,0);m2.castShadow=false;m2.name='tempzone';break}
  case 'label':case 'plan':{const sp=labelSprite(e.label||'Label');sp.position.y=.6;g.add(sp);break}
  case 'elev':{M(new THREE.ConeGeometry(.22,.5,4),mat(e.color,.5,.4),0,2.2,0);break}
  default:M(new THREE.BoxGeometry(w,Math.max(h,.3),d),mat(e.color),0,Math.max(h,.3)/2,0);
 }
 if(e.kind!=='line'){g.position.set(e.x+e.w/2,0,e.y+e.d/2);if(e.rot)g.rotation.y=-e.rot*Math.PI/180}
 g.traverse(o=>{if(o instanceof THREE.Mesh&&o.name!=='tempzone'&&!((o.material as THREE.Material).transparent&&(o.material as any).opacity<.45)){o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,30),new THREE.LineBasicMaterial({color:new THREE.Color(sh(e.color,-70)),transparent:true,opacity:.45})))}})
 return g;
}
function sh(hex:string,p:number){const n=parseInt(hex.slice(1),16);const c=(v:number)=>Math.max(0,Math.min(255,v+p));return '#'+(((c(n>>16))<<16)|(c((n>>8)&255)<<8)|c(n&255)).toString(16).padStart(6,'0')}

export default function PlanStudio3D({items,L,W,H,sims,selId,onSelect}:{items:El[];L:number;W:number;H:number;sims:Record<string,boolean>;selId:string|null;onSelect:(id:string|null)=>void}){
 const host=useRef<HTMLDivElement>(null);
 const api=useRef<{scene:THREE.Scene;group:THREE.Group;controls:OrbitControls;cam:THREE.PerspectiveCamera;ren:THREE.WebGLRenderer;sims:Record<string,boolean>;fans:THREE.Object3D[];flow:THREE.Mesh[];heat:THREE.Mesh[];air:THREE.Points[];helper:THREE.BoxHelper|null;items:El[];ray:THREE.Raycaster;raf:number}|null>(null);

 useEffect(()=>{ // init once
  const el=host.current!;const scene=new THREE.Scene();scene.background=new THREE.Color('#eef2ef');scene.fog=new THREE.Fog('#eef2ef',30,90);
  const cam=new THREE.PerspectiveCamera(42,1,.1,200);cam.position.set(L*.9,H*3.2,W*1.5);
  const ren=new THREE.WebGLRenderer({antialias:true});ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=1.05;el.appendChild(ren.domElement);
  const ctl=new OrbitControls(cam,ren.domElement);ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.maxPolarAngle=Math.PI/2.05;ctl.minDistance=3;ctl.maxDistance=80;ctl.target.set(0,.5,0);
  scene.add(new THREE.HemisphereLight('#ffffff','#9aa89e',.85));
  const sun=new THREE.DirectionalLight('#fff',1.6);sun.position.set(L*.7,14,W*.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-L;sun.shadow.camera.right=L;sun.shadow.camera.top=W;sun.shadow.camera.bottom=-W;sun.shadow.bias=-.0004;scene.add(sun);
  const fill=new THREE.DirectionalLight('#dfe9ff',.35);fill.position.set(-8,6,-6);scene.add(fill);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({color:'#cfd8d1',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.06;ground.receiveShadow=true;scene.add(ground);
  const grid=new THREE.GridHelper(60,60,0xb9c6bd,0xd8e0da);grid.position.y=-.05;scene.add(grid);
  const axes=new THREE.AxesHelper(1.8);axes.position.set(-L/2,-.04,-W/2);scene.add(axes);
  const group=new THREE.Group();scene.add(group);
  const ray=new THREE.Raycaster();
  api.current={scene,group,controls:ctl,cam,ren,sims,fans:[],flow:[],heat:[],air:[],helper:null,items,ray,raf:0};
  const resize=()=>{const w=el.clientWidth,h2=el.clientHeight;cam.aspect=w/h2;cam.updateProjectionMatrix();ren.setSize(w,h2)};
  resize();const ro=new ResizeObserver(resize);ro.observe(el);
  const click=(ev:PointerEvent)=>{if(Math.abs(ev.movementX)+Math.abs(ev.movementY)>0)return;const r=ren.domElement.getBoundingClientRect();const m=new THREE.Vector2(((ev.clientX-r.left)/r.width)*2-1,-((ev.clientY-r.top)/r.height)*2+1);ray.setFromCamera(m,cam);const hits=ray.intersectObjects(group.children,true);const id=hits.map(h=>{let o:THREE.Object3D|null=h.object;while(o&&!o.userData.id)o=o.parent;return o?.userData.id}).find(Boolean);onSelect(id||null)};
  ren.domElement.addEventListener('pointerdown',(e2:any)=>{(e2.target as any)._ds=[e2.clientX,e2.clientY]});
  ren.domElement.addEventListener('pointerup',(e2:any)=>{const s=(e2.target as any)._ds;if(!s)return;if(Math.hypot(e2.clientX-s[0],e2.clientY-s[1])<5)click(e2)});
  let t=0;const clock=new THREE.Clock();
  const loop=()=>{const dt=clock.getDelta();t+=dt;const a=api.current;if(!a)return;
   if(a.sims.air!==false)a.fans.forEach(f=>f.rotation.z+=dt*7);
   a.flow.forEach((f,i)=>{const p=(t*.9+i*.13)%1;const e=f.userData.el as El;f.position.set(e.x+e.w*p-L/2,.06,e.y+e.d*p-W/2);f.rotation.y=-Math.atan2(e.d,e.w)});
   a.heat.forEach((m,i)=>{(m.material as THREE.MeshStandardMaterial).opacity=.10+Math.sin(t*2.4+i)*.05});
   a.air.forEach((pts)=>{const pos=pts.geometry.attributes.position as THREE.BufferAttribute;for(let i=0;i<pos.count;i++){let y=pos.getY(i)+dt*1.6;if(y>2.6)y=.1;pos.setY(i,y)}pos.needsUpdate=true});
   ctl.update();ren.render(scene,cam);a.raf=requestAnimationFrame(loop)};
  loop();
  return()=>{ro.disconnect();cancelAnimationFrame(api.current?.raf||0);ctl.dispose();ren.dispose();el.removeChild(ren.domElement);api.current=null};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);

 useEffect(()=>{ // rebuild geometry on item changes
  const a=api.current;if(!a)return;a.items=items;a.sims=sims;
  a.group.clear();a.fans=[];a.flow=[];a.heat=[];a.air=[];
  items.forEach(e=>{const o=e.line?seg(e):build(e);
   if(e.line){o.position.x-=L/2;o.position.z-=W/2;if(e.kind==='path'&&sims.flow){const chev=new THREE.Mesh(new THREE.ConeGeometry(.14,.4,4),new THREE.MeshBasicMaterial({color:'#e0a12e'}));chev.rotation.x=Math.PI/2;chev.userData.el=e;for(let i=0;i<3;i++){const c=chev.clone();a.flow.push(c);a.group.add(c)}}}
   else{o.position.x-=L/2;o.position.z-=W/2;
    if(e.kind==='fan'){const b=o.getObjectByName('blades');if(b)a.fans.push(b)}
    if(sims.heat&&['machine','compressor','silo'].includes(e.kind)){const hm=new THREE.Mesh(new THREE.SphereGeometry(Math.max(e.w,e.d)*.75,16,12),new THREE.MeshStandardMaterial({color:'#e0512c',transparent:true,opacity:.12,roughness:1}));hm.position.set(o.position.x,e.h+.4,o.position.z);a.heat.push(hm);a.group.add(hm)}
    if(sims.air&&(e.kind==='fan'||e.kind==='blower')){const n=26;const geo=new THREE.BufferGeometry();const arr=new Float32Array(n*3);for(let i=0;i<n;i++){arr[i*3]=o.position.x+(Math.random()-.5)*.5;arr[i*3+1]=Math.random()*2.4;arr[i*3+2]=o.position.z+(Math.random()-.5)*.5}geo.setAttribute('position',new THREE.BufferAttribute(arr,3));const pts=new THREE.Points(geo,new THREE.PointsMaterial({color:'#7ea8c4',size:.07,transparent:true,opacity:.7}));a.air.push(pts);a.group.add(pts)}
    if(['machine','office','tank','silo','room'].includes(e.kind)&&e.label&&e.w>=1.2){const sp=labelSprite(e.label);sp.position.set(o.position.x,(e.h||1)+.55,o.position.z);a.group.add(sp)}}
   a.group.add(o)});
  if(a.helper){a.scene.remove(a.helper);a.helper=null}
  const selObj=selId?a.group.children.map(o=>{let t:THREE.Object3D|null=o;while(t&&!t.userData.id)t=t.parent;return o}).find(o=>o.userData.id===selId):null;
  if(selObj){a.helper=new THREE.BoxHelper(selObj,0x0b8218);a.scene.add(a.helper)}
 },[items,sims,selId,L,W]);

 return <div ref={host} className="studio-3d"/>;
}
