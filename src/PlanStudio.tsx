import {Suspense,lazy,useEffect,useMemo,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {AlertTriangle,ArrowRight,Box,Check,DoorOpen,Droplets,Fan,Grid2x2,Hammer,Lightbulb,Plug,Save,Square,Thermometer,Trash2,Type,Wind,Wrench,Zap,RotateCw,Copy,Plus} from 'lucide-react';
import {supabase} from './lib/supabase';
import {runCommand} from './PlanAI';
const PlanStudio3D=lazy(()=>import('./PlanStudio3D'));

/* ---------- model ---------- */
export type El={id:string;kind:string;x:number;y:number;w:number;d:number;h:number;rot:number;color:string;label:string;kw:number;line:boolean};
export type Tool={kind:string;name:string;cat:string;w:number;d:number;h:number;color:string;kw:number;line:boolean;icon:any};
export const uid=()=>Math.random().toString(36).slice(2,10);
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export const snap=(v:number,g=.25)=>Math.round(v/g)*g;

export function kwOf(text?:string|null){const m=(text||'').match(/(\d+(?:\.\d+)?)\s*kW/i);return m?Number(m[1]):0}
export function sizeOf(text?:string|null){const m=(text||'').match(/(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)/);if(!m)return null;let w=Number(m[1]),d=Number(m[2]);if(w>30||d>30){w/=1000;d/=1000}return{w:Math.min(w,20),d:Math.min(d,20)}}

/* ---------- palette ---------- */
const S='#8b98a3',G='#0b8218',D='#3d4a42';
export const TOOLS:Tool[]=[
 // structure
 {kind:'room',cat:'Structure',name:'Room / bay',w:8,d:6,h:2.8,color:'#dfe7e1',kw:0,line:false,icon:Square},
 {kind:'wall',cat:'Structure',name:'Wall / partition',w:4,d:.2,h:2.6,color:S,kw:0,line:true,icon:Square},
 {kind:'door',cat:'Structure',name:'Door',w:1,d:.3,h:2.1,color:'#7a8a80',kw:0,line:false,icon:DoorOpen},
 {kind:'window',cat:'Structure',name:'Window',w:1.4,d:.15,h:1.2,color:'#a9c8d6',kw:0,line:false,icon:Square},
 {kind:'beam',cat:'Structure',name:'Steel beam',w:4,d:.25,h:.4,color:'#6b7680',kw:0,line:false,icon:Square},
 {kind:'column',cat:'Structure',name:'Steel column',w:.4,d:.4,h:2.8,color:'#5b666f',kw:0,line:false,icon:Square},
 {kind:'wood',cat:'Structure',name:'Timber stock',w:1.6,d:.8,h:1,color:'#b98d5a',kw:0,line:false,icon:Box},
 {kind:'roof',cat:'Structure',name:'Roof section',w:4,d:3,h:.15,color:'#9aa7ae',kw:0,line:false,icon:Square},
 {kind:'office',cat:'Structure',name:'Office / control',w:3,d:2.4,h:2.6,color:'#cfd9d2',kw:0,line:false,icon:Square},
 {kind:'elev',cat:'Structure',name:'Elevation marker',w:.8,d:.8,h:0,color:'#74828f',kw:0,line:false,icon:ArrowRight},
 // machinery
 {kind:'machine',cat:'Machinery',name:'Machine (generic)',w:2,d:1.2,h:1.6,color:D,kw:3,line:false,icon:Wrench},
 {kind:'workstation',cat:'Machinery',name:'Workstation',w:1.8,d:.9,h:.9,color:'#5f7167',kw:.5,line:false,icon:Hammer},
 {kind:'bench',cat:'Machinery',name:'Workshop bench',w:1.6,d:.7,h:.85,color:'#7a6a52',kw:0,line:false,icon:Hammer},
 {kind:'compressor',cat:'Machinery',name:'Compressor',w:1.1,d:.7,h:1,color:'#4a5a68',kw:4,line:false,icon:Wind},
 {kind:'tank',cat:'Machinery',name:'Storage tank',w:1.4,d:1.4,h:2.2,color:'#6e8595',kw:0,line:false,icon:Droplets},
 {kind:'silo',cat:'Machinery',name:'Silo',w:1.8,d:1.8,h:4,color:'#8b9aa5',kw:0,line:false,icon:Box},
 // electrical
 {kind:'socket',cat:'Electrical',name:'Power socket',w:.4,d:.4,h:.3,color:G,kw:.5,line:false,icon:Plug},
 {kind:'wiring',cat:'Electrical',name:'Wiring run',w:3,d:0,h:0,color:'#c22',kw:0,line:true,icon:Zap},
 {kind:'cable',cat:'Electrical',name:'Cable tray',w:3,d:0,h:.1,color:'#8a5a2b',kw:0,line:true,icon:Zap},
 {kind:'db',cat:'Electrical',name:'Distribution board',w:.7,d:.25,h:1.4,color:'#b8c2cc',kw:0,line:false,icon:Zap},
 {kind:'light',cat:'Electrical',name:'Light fitting',w:.5,d:.5,h:.1,color:'#e8c23a',kw:.06,line:false,icon:Lightbulb},
 {kind:'adaptor',cat:'Electrical',name:'Adaptor / plug top',w:.3,d:.3,h:.15,color:'#2c8a34',kw:.2,line:false,icon:Plug},
 // utilities
 {kind:'water',cat:'Utilities',name:'Water supply',w:.5,d:.5,h:.9,color:'#2a7ab0',kw:0,line:false,icon:Droplets},
 {kind:'pipe',cat:'Utilities',name:'Pipe run',w:3,d:0,h:0,color:'#2a7ab0',kw:0,line:true,icon:Droplets},
 {kind:'fan',cat:'Utilities',name:'Extraction fan',w:.8,d:.8,h:.4,color:'#4f7ea6',kw:1.1,line:false,icon:Fan},
 {kind:'blower',cat:'Utilities',name:'Blower',w:.9,d:.7,h:.8,color:'#3e6e94',kw:3,line:false,icon:Wind},
 {kind:'duct',cat:'Utilities',name:'Air duct',w:3,d:.4,h:.4,color:'#93a5b1',kw:0,line:false,icon:Wind},
 // safety & flow
 {kind:'exit',cat:'Safety & flow',name:'Emergency exit',w:1.1,d:.3,h:2.1,color:'#1fa343',kw:0,line:false,icon:DoorOpen},
 {kind:'sign',cat:'Safety & flow',name:'Safety sign',w:.5,d:.05,h:1.6,color:'#d8a812',kw:0,line:false,icon:AlertTriangle},
 {kind:'path',cat:'Safety & flow',name:'Footpath lane',w:4,d:0,h:0,color:'#e0a12e',kw:0,line:true,icon:ArrowRight},
 {kind:'arrow',cat:'Safety & flow',name:'Direction arrow',w:1,d:.5,h:0,color:'#e0a12e',kw:0,line:false,icon:ArrowRight},
 {kind:'ppe',cat:'Safety & flow',name:'PPE / crew point',w:.8,d:.8,h:.6,color:'#c24a3b',kw:0,line:false,icon:Check},
 // annotation
 {kind:'label',cat:'Annotation',name:'Text label',w:1.6,d:.4,h:0,color:'#40514a',kw:0,line:false,icon:Type},
 {kind:'temp',cat:'Annotation',name:'Temperature zone',w:2.4,d:2,h:0,color:'#c96a3a',kw:0,line:false,icon:Thermometer},
 {kind:'plan',cat:'Annotation',name:'Plan note',w:1.4,d:.9,h:0,color:'#77879b',kw:0,line:false,icon:Type},
];
const CATS=['Structure','Machinery','Electrical','Utilities','Safety & flow','Annotation'];
const SWATCHES=['#3d4a42','#5f7167','#4a5a68','#6e8595','#8b98a3','#b98d5a','#7a6a52','#2a7ab0','#4f7ea6','#0b8218','#e0a12e','#c24a3b','#dfe7e1','#cfd9d2','#a9c8d6','#e8c23a'];

/* ---------- auto layout ---------- */
export function autoLayout(L:number,W:number,H:number,machines:any[]):El[]{
 const out:El[]=[];const add=(kind:string,x:number,y:number,w:number,d:number,extra?:Partial<El>)=>{const t=TOOLS.find(t=>t.kind===kind)||TOOLS[0];out.push({id:uid(),kind,x,y,w,d,h:t.h,rot:0,color:t.color,label:extra?.label??t.name,kw:extra?.kw??t.kw,line:t.line,...extra} as El);return out[out.length-1]};
 add('room',0,0,L,W,{h:H,label:'Production hall'});
 add('door',.6,W-.3,1.2,.3,{label:'Main entrance'});
 add('exit',L-.4,W/2-.55,.4,1.1,{label:'Emergency exit',rot:90});
 add('window',L*.3,0,1.4,.15);add('window',L*.65,0,1.4,.15);
 add('office',L-3.2,.4,2.8,2,{label:'Office / control'});
 add('db',.3,.3,.7,.25,{label:'DB board'});
 const mz=Math.max(1.6,W*.22); // machine row vertical band
 const n=Math.max(machines.length,1);const span=L-4.4;const step=Math.min(3.4,span/n);
 machines.forEach((m:any,i)=>{const s=sizeOf(m.dimensions)||sizeOf(m.space_requirements)||{w:1.8,d:1.1};add('machine',2+i*step,mz+(W-mz*2)/2- s.d/2,Math.min(s.w,3),Math.min(s.d,3),{label:m.name,kw:kwOf(m.power_requirements)||3});add('socket',2+i*step+Math.min(s.w,3)+.25,mz+(W-mz*2)/2,.4,.4)});
 add('workstation',L-3, W-2.4,1.8,.9,{label:'QC / packing bench'});
 add('tank',.6,.8,1.2,1.2,{label:'Raw materials'});
 add('water',.25,W/2,.4,.4);
 add('fan',L/2-.4,.1,.8,.8);
 for(let x=2;x<L-1;x+=3)for(let y=2;y<W-1;y+=3)add('light',x,y,.5,.5);
 add('path',1.2,W-1.2,L-2.4,0);
 machines.forEach((_:any,i:number)=>add('wiring',.65,.55,2+i*step-.65,mz+(W-mz*2)/2-.55));
 return out;
}

/* ---------- 2D glyphs ---------- */
function Glyph({e,S}:{e:El;S:number}){
 const w=e.w*S,d=e.d*S,c=e.color;
 switch(e.kind){
  case 'room':return <g><rect width={w} height={d} fill={c} fillOpacity={.35} stroke="#40514a" strokeWidth={2.5}/></g>;
  case 'door':case 'exit':return <g><rect width={w} height={Math.max(d,4)} fill="#fff" stroke={c} strokeWidth={1.5}/><path d={`M0 ${Math.max(d,4)} A ${w} ${w} 0 0 1 ${w} ${Math.max(d,4)-w}`} fill="none" stroke={c} strokeWidth={1} strokeDasharray="3 3"/></g>;
  case 'window':return <g><rect width={w} height={Math.max(d,4)} fill="#dceef5" stroke={c} strokeWidth={1.5}/><line x1={w/2} y1={0} x2={w/2} y2={Math.max(d,4)} stroke={c}/></g>;
  case 'wall':return <line x1={0} y1={0} x2={w} y2={d} stroke={c} strokeWidth={5} strokeLinecap="square"/>;
  case 'wiring':return <line x1={0} y1={0} x2={w} y2={d} stroke={c} strokeWidth={1.6} strokeDasharray="6 3"/>;
  case 'cable':return <line x1={0} y1={0} x2={w} y2={d} stroke={c} strokeWidth={3.5}/>;
  case 'pipe':return <line x1={0} y1={0} x2={w} y2={d} stroke={c} strokeWidth={3} strokeDasharray="8 3"/>;
  case 'path':return <g><line x1={0} y1={0} x2={w} y2={d} stroke={c} strokeWidth={10} strokeOpacity={.28} className="sim-path-line"/><line x1={0} y1={0} x2={w} y2={d} stroke={c} strokeWidth={1.4} strokeDasharray="5 5" className="sim-path-dash"/></g>;
  case 'beam':return <g><rect width={w} height={Math.max(d,4)} fill={c}/><line x1={0} y1={Math.max(d,4)/2} x2={w} y2={Math.max(d,4)/2} stroke="#fff" strokeOpacity={.5} strokeDasharray="4 4"/></g>;
  case 'column':return <g><rect width={Math.max(w,6)} height={Math.max(d,6)} fill={c}/><line x1={0} y1={0} x2={Math.max(w,6)} y2={Math.max(d,6)} stroke="#fff" strokeOpacity={.6}/><line x1={Math.max(w,6)} y1={0} x2={0} y2={Math.max(d,6)} stroke="#fff" strokeOpacity={.6}/></g>;
  case 'machine':case 'compressor':case 'silo':case 'tank':return <g><rect width={w} height={d} rx={e.kind==='tank'||e.kind==='silo'?w/2:4} fill={c}/><rect width={w} height={d} rx={e.kind==='tank'||e.kind==='silo'?w/2:4} fill="none" stroke="#00000033"/><circle cx={w*.25} cy={d*.3} r={Math.min(w,d)*.14} fill="#ffffff2e"/><rect x={w*.55} y={d*.18} width={w*.32} height={d*.16} rx={2} fill="#ffffff22"/></g>;
  case 'workstation':case 'bench':return <g><rect width={w} height={d} rx={3} fill={c}/><rect x={4} y={4} width={w-8} height={d-8} rx={2} fill="none" stroke="#ffffff4d"/></g>;
  case 'office':return <g><rect width={w} height={d} fill={c} stroke="#40514a"/><rect x={6} y={6} width={w*.38} height={d*.4} fill="#fff" opacity={.55}/><rect x={w*.55} y={6} width={w*.36} height={d*.28} fill="#40514a" opacity={.3}/></g>;
  case 'socket':return <g><rect width={Math.max(w,10)} height={Math.max(d,10)} rx={2} fill="#fff" stroke={c} strokeWidth={1.6}/><circle cx={Math.max(w,10)*.35} cy={Math.max(d,10)*.5} r={1.4} fill={c}/><circle cx={Math.max(w,10)*.65} cy={Math.max(d,10)*.5} r={1.4} fill={c}/></g>;
  case 'adaptor':return <g><rect width={Math.max(w,8)} height={Math.max(d,8)} rx={2} fill={c}/></g>;
  case 'db':return <g><rect width={Math.max(w,14)} height={Math.max(d,10)} fill={c} stroke="#4a5560"/><line x1={Math.max(w,14)*.2} y1={3} x2={Math.max(w,14)*.2} y2={Math.max(d,10)-3} stroke="#4a5560"/><line x1={Math.max(w,14)*.45} y1={3} x2={Math.max(w,14)*.45} y2={Math.max(d,10)-3} stroke="#4a5560"/><line x1={Math.max(w,14)*.7} y1={3} x2={Math.max(w,14)*.7} y2={Math.max(d,10)-3} stroke="#4a5560"/></g>;
  case 'light':return <g><circle cx={Math.max(w,10)/2} cy={Math.max(d,10)/2} r={Math.min(Math.max(w,10),Math.max(d,10))/2} fill={c} fillOpacity={.85}/><circle cx={Math.max(w,10)/2} cy={Math.max(d,10)/2} r={Math.min(Math.max(w,10),Math.max(d,10))/2+4} fill="none" stroke={c} strokeOpacity={.4}/></g>;
  case 'water':return <g><rect width={Math.max(w,10)} height={Math.max(d,10)} rx={2} fill={c}/><path d={`M${Math.max(w,10)*.3} ${Math.max(d,10)*.35} q${Math.max(w,10)*.2} ${Math.max(d,10)*.3} 0 ${Math.max(d,10)*.35}`} stroke="#fff" fill="none" strokeWidth={1.4}/></g>;
  case 'fan':return <g><circle cx={Math.max(w,16)/2} cy={Math.max(d,16)/2} r={Math.min(Math.max(w,16),Math.max(d,16))/2} fill={c}/><g className="sim-fan-blades" style={{transformOrigin:`${Math.max(w,16)/2}px ${Math.max(d,16)/2}px`}}>{[0,90,180,270].map(a=><rect key={a} x={Math.max(w,16)/2-1.5} y={Math.max(d,16)/2-Math.min(Math.max(w,16),Math.max(d,16))/2+2} width={3} height={Math.min(Math.max(w,16),Math.max(d,16))/2-3} rx={1.5} fill="#ffffffcc" transform={`rotate(${a} ${Math.max(w,16)/2} ${Math.max(d,16)/2})`}/>)}</g></g>;
  case 'blower':return <g><rect width={w} height={d} rx={d/2.5} fill={c}/><circle cx={w*.3} cy={d/2} r={d*.28} fill="#ffffff55"/></g>;
  case 'duct':return <g><rect width={w} height={Math.max(d,6)} fill={c} opacity={.7}/><line x1={0} y1={Math.max(d,6)/2} x2={w} y2={Math.max(d,6)/2} stroke="#ffffff88" strokeDasharray="3 4"/></g>;
  case 'sign':return <g><rect width={2.5} height={Math.max(d*8,14)} fill="#8a8a8a"/><polygon points={`${Math.max(w,14)/2+1},0 ${Math.max(w,14)+2},${Math.max(d*8,14)*.55} 0,${Math.max(d*8,14)*.55}`} fill={c} transform={`translate(-1 ${-Math.max(d*8,14)*.35})`}/></g>;
  case 'arrow':return <g><path d={`M0 ${d/2} h${w*.7} M${w*.6} ${d*.15} L${w} ${d/2} L${w*.6} ${d*.85}`} stroke={c} strokeWidth={3} fill="none" strokeLinecap="round" className="sim-path-dash"/></g>;
  case 'ppe':return <g><rect width={w} height={d} rx={3} fill={c}/><text x={w/2} y={d*.68} textAnchor="middle" fontSize={Math.min(w,d)*.55} fill="#fff" fontWeight={800}>✚</text></g>;
  case 'wood':return <g><rect width={w} height={d} rx={2} fill={c}/>{[.25,.5,.75].map(f=><line key={f} x1={0} y1={d*f} x2={w} y2={d*f} stroke="#00000022"/>)}</g>;
  case 'roof':return <g><rect width={w} height={d} fill={c} opacity={.45} stroke={c} strokeDasharray="4 3"/></g>;
  case 'elev':return <g><circle cx={w/2} cy={Math.max(d,14)/2} r={Math.min(w,Math.max(d,14))/2} fill="none" stroke={c} strokeWidth={1.6}/><path d={`M${w*.2} ${Math.max(d,14)/2} h${w*.6} M${w*.62} ${Math.max(d,14)*.3} L${w*.8} ${Math.max(d,14)/2} L${w*.62} ${Math.max(d,14)*.7}`} stroke={c} strokeWidth={1.6} fill="none"/></g>;
  case 'temp':return <g><rect width={w} height={d} rx={6} fill={c} fillOpacity={.14} stroke={c} strokeDasharray="5 4"/><text x={8} y={14} fontSize={10} fill={c} fontWeight={700}>{e.label||'Zone'} · 24°C</text></g>;
  case 'label':case 'plan':return <g><rect width={w} height={Math.max(d,14)} rx={3} fill="#ffffffcc" stroke={c}/><text x={6} y={Math.max(d,14)*.68} fontSize={Math.min(Math.max(d,14)*.55,11)} fill="#2c3a33" fontWeight={700}>{e.label||'Label'}</text></g>;
  default:return <rect width={w} height={d} fill={c}/>;
 }
}

/* ---------- studio ---------- */
export default function PlanStudio({L=12,W=8,H=3,machines=[],draft,projectId,supply}:{L?:number;W?:number;H?:number;machines?:any[];draft?:any;projectId?:string;supply?:string}){
 const S=46;
 const[items,setItems]=useState<El[]>(()=>autoLayout(L,W,H,machines));
 const[tool,setTool]=useState<Tool|null>(null);
 const[sel,setSel]=useState<string|null>(null);
 const[view,setView]=useState<'2d'|'3d'>('2d');
 const[zoom,setZoom]=useState(1);
 const[cat,setCat]=useState('Machinery');
 const[sims,setSims]=useState<Record<string,boolean>>({heat:true,air:true,flow:true,power:false,temps:false});
 const[lineStart,setLineStart]=useState<{x:number;y:number}|null>(null);
 const[drag,setDrag]=useState<{id:string;dx:number;dy:number;mode:'move'|'resize'}|null>(null);
 const[msg,setMsg]=useState('');const[saving,setSaving]=useState(false);
 const[aiIn,setAiIn]=useState('');const[aiLog,setAiLog]=useState<{q:string;a:string}[]>([]);
 const svgRef=useRef<SVGSVGElement>(null);
 useEffect(()=>{const f=(e:KeyboardEvent)=>{if(e.key==='Escape'){setTool(null);setSel(null)}if((e.key==='Delete'||e.key==='Backspace')&&sel)setItems(p=>p.filter(i=>i.id!==sel))};window.addEventListener('keydown',f);return()=>window.removeEventListener('keydown',f)},[sel]);
 const selEl=items.find(i=>i.id===sel)||null;
 const vw=(L+4)*S,vh=(W+4)*S;
 const allTools=useMemo(()=>{const catMachines=toolsFor(machines);return [...TOOLS,...catMachines]},[machines]);
 function toolsFor(ms:any[]):Tool[]{return ms.map((m:any)=>{const s=sizeOf(m.dimensions)||sizeOf(m.space_requirements)||{w:1.8,d:1.1};return{kind:'machine',cat:'Catalogue',name:m.name,w:clamp(s.w,.6,4),d:clamp(s.d,.6,4),h:1.6,color:'#3d4a42',kw:kwOf(m.power_requirements)||3,line:false,icon:Wrench}})}
 const palette=allTools.filter(t=>t.cat===cat||(cat==='Catalogue'&&t.cat==='Catalogue'));
 const cats=[...CATS.slice(0,2),'Catalogue',...CATS.slice(2)];

 function toM(e:any){const r=svgRef.current!.getBoundingClientRect();return{x:(e.clientX-r.left)/(S*zoom)-2,y:(e.clientY-r.top)/(S*zoom)-2}}
 function place(x:number,y:number){if(!tool)return;const el:El={id:uid(),kind:tool.kind,x:snap(x-tool.w/2),y:snap(y-tool.d/2),w:tool.w,d:tool.d,h:tool.h,rot:0,color:tool.color,label:tool.name,kw:tool.kw,line:tool.line};setItems(p=>[...p,el]);setSel(el.id);if(!lineTool)setTool(null)}
 let lineTool=tool?.line;
 function down(e:any){const p=toM(e);if(tool){if(tool.line){setLineStart(p);}else place(p.x,p.y);return}
  const t=(e.target as Element).closest('[data-el]') as HTMLElement|null;
  if(t){const id=t.dataset.el!;setSel(id);const el=items.find(i=>i.id===id)!;const mode=(e.target as Element).getAttribute('data-resize')?'resize':'move';setDrag({id,dx:p.x-el.x,dy:p.y-el.y,mode});}else setSel(null)}
 function move(e:any){if(lineStart&&tool){/* preview handled by state */return}if(!drag)return;const p=toM(e);setItems(prev=>prev.map(i=>{if(i.id!==drag.id)return i;if(drag.mode==='resize')return{...i,w:Math.max(.2,snap(p.x-i.x)),d:i.line?Math.max(0,snap(p.y-i.y)):Math.max(.2,snap(p.y-i.y))};return{...i,x:snap(p.x-drag.dx),y:snap(p.y-drag.dy)}}))}
 function up(e:any){if(lineStart&&tool){const p=toM(e);const w=snap(p.x-lineStart.x),d=snap(p.y-lineStart.y);if(Math.hypot(w,d)>.4){const el:El={id:uid(),kind:tool.kind,x:lineStart.x,y:lineStart.y,w,d,h:tool.h,rot:0,color:tool.color,label:tool.name,kw:tool.kw,line:true};setItems(prev=>[...prev,el]);setSel(el.id)}setLineStart(null);setTool(null);return}setDrag(null)}
 function upd(id:string,patch:Partial<El>){setItems(p=>p.map(i=>i.id===id?{...i,...patch}:i))}
 const load=items.reduce((a,b)=>a+b.kw,0);
 const supplyKw=supply==='Three-phase electricity'?30:supply==='Single-phase electricity'?7:supply==='Solar or alternative supply'?8:supply?4:0;

 /* feedback */
 const checks=useMemo(()=>{const out:{ok:boolean;t:string}[]=[];
  const room=items.find(i=>i.kind==='room');const inside=(i:El)=>!room||(i.x>=room.x-.05&&i.y>=room.y-.05&&i.x+(i.line?0:i.w)<=room.x+room.w+.05&&i.y+(i.line?0:i.d)<=room.y+room.d+.05);
  out.push({ok:!!room,t:room?'Production space defined.':'Add a room/bay to bound the layout.'});
  out.push({ok:items.some(i=>i.kind==='door'),t:'Personnel door placed.'});
  out.push({ok:items.some(i=>i.kind==='exit'),t:'Emergency exit marked (required for staffed plants).'});
  const machs=items.filter(i=>i.kind==='machine');const powered=machs.filter(m=>items.some(s=>(s.kind==='socket'||s.kind==='wiring')&&Math.hypot((s.x+(s.line?0:s.w/2))-(m.x+m.w/2),(s.y+(s.line?0:s.d/2))-(m.y+m.d/2))<2.4));
  out.push({ok:!machs.length||powered.length===machs.length,t:machs.length?`${powered.length}/${machs.length} machines within reach of power.`:'No machines placed yet.'});
  out.push({ok:items.some(i=>i.kind==='light'),t:'Lighting specified.'});
  out.push({ok:items.some(i=>i.kind==='path'||i.kind==='arrow'),t:'Operator footpaths marked.'});
  out.push({ok:items.some(i=>i.kind==='fan'||i.kind==='blower'||i.kind==='duct'),t:'Ventilation / extraction included.'});
  out.push({ok:supplyKw===0||load<=supplyKw,t:supplyKw?`Electrical load ${load.toFixed(1)} kW vs ~${supplyKw} kW available.`:`Electrical load ${load.toFixed(1)} kW — supply capacity unknown.`});
  let clash=false;for(let i=0;i<machs.length;i++)for(let j=i+1;j<machs.length;j++){const a=machs[i],b=machs[j];if(Math.abs(a.x+a.w/2-(b.x+b.w/2))<(a.w+b.w)/2+.7&&Math.abs(a.y+a.d/2-(b.y+b.d/2))<(a.d+b.d)/2+.7)clash=true}
  out.push({ok:!clash,t:clash?'Machines under 0.7 m apart — allow operator clearance.':'Machine clearances acceptable.'});
  out.push({ok:items.every(inside),t:'All elements inside the building footprint.'});
  return out},[items,load,supplyKw]);

 /* save */
 async function save(){setSaving(true);setMsg('');const layout={items,room:{L,W,H}};
  if(!supabase){setMsg('Supabase is not configured.');setSaving(false);return}
  const{data:{user}}=await supabase.auth.getUser();
  if(!user){localStorage.setItem('zimequip_planner_draft',JSON.stringify({...(draft||{name:'Factory plan',status:'planning'}),layout,equipment:machines.map((m:any)=>m.id)}));setMsg('signin');setSaving(false);return}
  try{
   if(projectId){const{error}=await supabase.from('factory_projects').update({layout}).eq('id',projectId);if(error)throw error}
   else{const{data,error}=await supabase.from('factory_projects').insert({...(draft||{name:'Factory plan'}),layout,customer_id:user.id}).select('id').single();if(error)throw error;const eq=machines.map((m:any)=>m.id);if(eq.length)await supabase.from('factory_project_equipment').insert(eq.map((pid:string)=>({project_id:data.id,product_id:pid,quantity:1,notes:'Added from Plan Studio.'})))}
   setMsg('saved')}catch(err:any){if(String(err?.message||'').includes('layout'))setMsg('The layout column is not in the database yet — run migration 202612190001_factory_project_layout.sql in Supabase.');else setMsg(err?.message||'Save failed.')}
  setSaving(false)}

 /* ---------- 3D viewport (three.js) ---------- */

 return <div className="studio">
  <div className="studio-bar">
   <div className="studio-bar-l"><b>Plan Studio</b><span className="studio-dims">{L} m × {W} m × {H} m</span></div>
   <div className="studio-sims">
    {[['heat','Heat zones'],['air','Airflow'],['flow','Footpaths'],['power','Power load'],['temps','Temperature']].map(([k,n])=><button key={k} className={'sim-chip'+(sims[k]?' on':'')} onClick={()=>setSims(s=>({...s,[k]:!s[k]}))}>{n}</button>)}
   </div>
   <div className="studio-bar-r">
    <button className={'view-btn'+(view==='2d'?' on':'')} onClick={()=>setView('2d')}><Grid2x2 size={13}/> 2D plan</button>
    <button className={'view-btn'+(view==='3d'?' on':'')} onClick={()=>setView('3d')}><Box size={13}/> 3D preview</button>
    <button className="view-btn" onClick={()=>setZoom(z=>clamp(z-.15,.5,2))}>−</button><span className="studio-zoom">{Math.round(zoom*100)}%</span><button className="view-btn" onClick={()=>setZoom(z=>clamp(z+.15,.5,2))}><Plus size={12}/></button>
    <button className="view-btn danger" onClick={()=>{setItems([]);setSel(null)}}>Clear</button>
    <button className="btn primary studio-save" disabled={saving} onClick={save}><Save size={14}/>{saving?'Saving…':'Save plan'}</button>
   </div>
  </div>
  <form className="studio-ai" onSubmit={e=>{e.preventDefault();if(!aiIn.trim())return;const r=runCommand(aiIn,items,allTools.filter(t=>t.cat==='Catalogue'),L,W);if(r.items!==items)setItems(r.items);if(r.sel)setSel(r.sel);setAiLog(l=>[{q:aiIn,a:r.reply==='__checks__'?(checks.filter(c=>!c.ok).map(c=>'⚠ '+c.t).join(' ')||'All engineering checks pass — the layout looks complete.'):r.reply},...l].slice(0,4));setAiIn('')}}>
   <span className="ai-badge"><Zap size={12}/> AI</span>
   <input value={aiIn} onChange={e=>setAiIn(e.target.value)} placeholder='Tell the studio what to do — "add a compressor near the door", "paint the mill blue", "what is missing"'/>
   <button type="submit">Send</button>
  </form>
  {aiLog.length>0&&<div className="studio-ai-log">{aiLog.map((l,i)=><div key={i} className={i===0?'fresh':''}><b>You:</b> {l.q}<br/><b>Studio:</b> {l.a}</div>)}</div>}
  {msg==='signin'&&<div className="studio-note warn">Your layout is stored on this device — <Link to="/login">sign in</Link> or <Link to="/register">register</Link> to save it to My Factory and tweak it later.</div>}
  {msg&&msg!=='signin'&&msg!=='saved'&&<div className="studio-note warn">{msg}</div>}
  {msg==='saved'&&<div className="studio-note ok">Plan saved to My Factory.</div>}
  <div className="studio-main">
   <aside className="studio-pal">
    {cats.map(c=><div key={c} className="pal-cat"><button className={cat===c?'on':''} onClick={()=>setCat(c)}>{c}</button></div>)}
    <div className="pal-items">
     {palette.map(t=>{const Ic=t.icon;return <button key={t.name} className={'pal-item'+(tool?.name===t.name?' on':'')} onClick={()=>setTool(tool?.name===t.name?null:t)} title={t.line?'Click and drag on the canvas to draw':'Click, then click the canvas to place'}><Ic size={15}/><span>{t.name}</span>{t.kw? <em>{t.kw}kW</em>:null}</button>})}
    </div>
    {tool&&<p className="pal-hint">{tool.line?'Drag on the canvas to draw the run.':'Click the canvas to place — Esc to cancel.'}</p>}
   </aside>
   <div className="studio-canvas-wrap">
    {view==='2d'?<svg ref={svgRef} className="studio-canvas" viewBox={`0 0 ${vw} ${vh}`} style={{width:vw*zoom,height:vh*zoom}} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={()=>setDrag(null)} onKeyDown={e=>{if(e.key==='Escape'){setTool(null);setSel(null)}}} tabIndex={0}>
     <defs><pattern id="sgrid" width={S*.5} height={S*.5} patternUnits="userSpaceOnUse" patternTransform="translate(92 92)"><path d={`M ${S*.5} 0 H 0 V ${S*.5}`} fill="none" stroke="#e6ece7" strokeWidth={.7}/></pattern><radialGradient id="heat"><stop offset="0%" stopColor="#e0512c" stopOpacity={.32}/><stop offset="100%" stopColor="#e0512c" stopOpacity={0}/></radialGradient></defs>
     <rect x={2*S} y={2*S} width={L*S} height={W*S} fill="url(#sgrid)"/>
     <rect x={0} y={0} width={vw} height={vh} fill="none"/>
     {items.map(e=>{const rot=e.rot?`rotate(${e.rot} ${e.x*S+2*S+(e.line?0:e.w*S/2)} ${e.y*S+2*S+(e.line?0:e.d*S/2)})`:'';
      return <g key={e.id} data-el={e.id} transform={`translate(${e.x*S+2*S} ${e.y*S+2*S}) ${rot}`} style={{cursor:tool?'crosshair':'grab'}}>
       <Glyph e={e} S={S}/>
       {e.kind!=='label'&&e.kind!=='plan'&&e.kind!=='temp'&&e.label&&!e.line&&e.w*S>44&&<text x={e.w*S/2} y={e.d*S+12} textAnchor="middle" fontSize={9} fill="#5a6a62" fontWeight={700} style={{pointerEvents:'none'}}>{e.label.slice(0,20)}</text>}
       {sel===e.id&&!e.line&&<g><rect x={-3} y={-3} width={e.w*S+6} height={e.d*S+6} fill="none" stroke="#0b8218" strokeWidth={1.6} strokeDasharray="5 3"/><rect data-resize="1" x={e.w*S-5} y={e.d*S-5} width={12} height={12} rx={2} fill="#0b8218" style={{cursor:'nwse-resize'}}/></g>}
       {sel===e.id&&e.line&&<line x1={0} y1={0} x2={e.w*S} y2={e.d*S} stroke="#0b8218" strokeWidth={9} strokeOpacity={.2}/>}
      </g>})}
     {lineStart&&tool&&<circle cx={lineStart.x*S+2*S} cy={lineStart.y*S+2*S} r={4} fill={tool.color}/>}
     {/* simulations */}
     {sims.heat&&items.filter(i=>['machine','compressor','silo'].includes(i.kind)).map(e=><ellipse key={'h'+e.id} className="sim-heat" cx={(e.x+e.w/2)*S+2*S} cy={(e.y+e.d/2)*S+2*S} rx={e.w*S*.95} ry={e.d*S*1.05} fill="url(#heat)" style={{pointerEvents:'none'}}/>)}
     {sims.air&&items.filter(i=>i.kind==='fan'||i.kind==='blower').map(e=>[0,1,2].map(k=><path key={'a'+e.id+k} className="sim-air" d={`M ${(e.x+e.w/2)*S+2*S} ${(e.y+e.d)*S+2*S+6} q ${8+k*10} ${14+k*8} 0 ${30+k*14}`} stroke="#4f7ea6" strokeWidth={1.4} fill="none" style={{pointerEvents:'none',animationDelay:k*.35+'s'}}/>))}
     {sims.temps&&items.filter(i=>i.kind==='temp').map(e=><rect key={'t'+e.id} x={e.x*S+2*S} y={e.y*S+2*S} width={e.w*S} height={e.d*S} fill={e.color} fillOpacity={.08} style={{pointerEvents:'none'}}/>)}
    </svg>
    :<Suspense fallback={<div className="studio-3d studio-3d-loading">Loading 3D viewport…</div>}><PlanStudio3D items={items} L={L} W={W} H={H} sims={sims} selId={sel} onSelect={id=>setSel(id)}/></Suspense>}
   </div>
   <aside className="studio-props">
    {selEl?<><b>{selEl.label}</b>
     <label>Label<input value={selEl.label} onChange={e=>upd(selEl.id,{label:e.target.value})}/></label>
     {!selEl.line&&<div className="two"><label>L (m)<input type="number" step=".1" value={selEl.w} onChange={e=>upd(selEl.id,{w:Math.max(.1,Number(e.target.value))})}/></label><label>W (m)<input type="number" step=".1" value={selEl.d} onChange={e=>upd(selEl.id,{d:Math.max(.1,Number(e.target.value))})}/></label></div>}
     <label>H (m)<input type="number" step=".1" value={selEl.h} onChange={e=>upd(selEl.id,{h:Math.max(0,Number(e.target.value))})}/></label>
     <div className="two"><label>Rotate<button type="button" className="mini" onClick={()=>upd(selEl.id,{rot:(selEl.rot+90)%360})}><RotateCw size={12}/> {selEl.rot}°</button></label><label>Load (kW)<input type="number" step=".1" value={selEl.kw} onChange={e=>upd(selEl.id,{kw:Math.max(0,Number(e.target.value))})}/></label></div>
     <div className="swatches">{SWATCHES.map(c=><button key={c} style={{background:c}} className={selEl.color===c?'on':''} onClick={()=>upd(selEl.id,{color:c})}/>)}</div>
     <div className="prop-actions"><button className="mini" onClick={()=>{const c={...selEl,id:uid(),x:selEl.x+.5,y:selEl.y+.5};setItems(p=>[...p,c]);setSel(c.id)}}><Copy size={12}/> Duplicate</button><button className="mini danger" onClick={()=>{setItems(p=>p.filter(i=>i.id!==selEl.id));setSel(null)}}><Trash2 size={12}/> Delete</button></div>
    </>:<><b>Nothing selected</b><p className="muted">Pick a tool on the left and click the canvas, or select an element to edit its size, height, rotation and colour.</p></>}
    <div className="studio-checks"><b>Engineering checks</b>{checks.map((c,i)=><div key={i} className={'chk '+(c.ok?'ok':'warn')}>{c.ok?<Check size={12}/>:<AlertTriangle size={12}/>}<span>{c.t}</span></div>)}</div>
   </aside>
  </div>
 </div>
}
